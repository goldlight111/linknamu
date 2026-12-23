import { MongoClient, type Collection } from "mongodb";

// 링크마다 문서 하나: 전체 수와 날짜(KST)별 수를 함께 두어 한 번의 $inc 로 같이 올린다
// 예: { _id: "github", count: 42, daily: { "2026-12-23": 5 } }
type ClickDoc = { _id: string; count: number; daily?: Record<string, number> };

// 같은 사람의 반복 클릭을 막는 기록. TTL 인덱스가 at 기준으로 자동 삭제한다
type GuardDoc = { _id: string; at: Date };

// 같은 링크를 같은 IP 에서 이 시간 안에 다시 누르면 세지 않는다.
// (TTL 삭제는 약 60초마다 돌아서 실제로는 이 값 ~ +60초 사이에 풀린다)
export const GUARD_SECONDS = 60;

// 시험은 MONGODB_DB=linknamu_test 로 띄워 실제 데이터와 분리한다 (tests/e2e.mjs)
const DB_NAME = process.env.MONGODB_DB || "linknamu";

// 개발 서버는 파일이 바뀔 때마다 모듈을 다시 읽으므로, 연결을 globalThis 에 보관해
// 새로고침마다 연결 풀이 늘어나지 않게 한다. (서버리스 배포에서도 인스턴스 재사용 시 연결을 이어 씀)
const globalForMongo = globalThis as typeof globalThis & {
  _mongoClientPromise?: Promise<MongoClient>;
  _guardIndexPromise?: Promise<string>;
};

function getClient(): Promise<MongoClient> {
  if (!globalForMongo._mongoClientPromise) {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error("MONGODB_URI 환경 변수가 없습니다 (.env.local 확인)");
    globalForMongo._mongoClientPromise = new MongoClient(uri, {
      serverSelectionTimeoutMS: 5000, // DB 장애 때 기본 30초를 기다리지 않고 빨리 실패
      maxPoolSize: 5, // 서버리스 인스턴스가 늘어도 Atlas 접속 한도를 넘지 않게
    }).connect().catch((err) => {
      // 연결 실패를 캐시하지 않아야 다음 요청에서 다시 시도한다
      globalForMongo._mongoClientPromise = undefined;
      throw err;
    });
  }
  return globalForMongo._mongoClientPromise;
}

export async function clicksCollection(): Promise<Collection<ClickDoc>> {
  const client = await getClient();
  return client.db(DB_NAME).collection<ClickDoc>("clicks");
}

// TTL 인덱스를 만들지 못하면 null: guard 기록이 지워지지 않아 클릭이 영원히 막히므로,
// 이때는 반복 방지를 건너뛰고 세는 쪽을 택한다 (과다 집계 < 집계 중단)
// GUARD_SECONDS 를 바꾸면 기존 인덱스와 옵션이 달라 IndexOptionsConflict 가 난다 →
// Atlas 에서 collMod 로 expireAfterSeconds 를 바꾸거나 인덱스를 지운 뒤 배포할 것
export async function guardsCollection(): Promise<Collection<GuardDoc> | null> {
  const client = await getClient();
  const col = client.db(DB_NAME).collection<GuardDoc>("click_guards");
  // createIndex 는 이미 있으면 아무것도 하지 않지만, 요청마다 부르지 않게 인스턴스당 한 번만
  if (!globalForMongo._guardIndexPromise) {
    globalForMongo._guardIndexPromise = col
      .createIndex({ at: 1 }, { expireAfterSeconds: GUARD_SECONDS })
      .catch((err) => {
        globalForMongo._guardIndexPromise = undefined;
        throw err;
      });
  }
  try {
    await globalForMongo._guardIndexPromise;
    return col;
  } catch (err) {
    console.error("[click_guards] TTL 인덱스 생성 실패, 반복 방지 없이 진행", err);
    return null;
  }
}

// 한국 시간 기준 날짜 키 "YYYY-MM-DD" (en-CA 형식이 정확히 이 모양)
export function kstDay(date: Date = new Date()): string {
  return date.toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" });
}

// 오늘 포함 최근 n일의 날짜 키, 오래된 날부터
export function recentKstDays(n: number): string[] {
  const now = Date.now();
  return Array.from({ length: n }, (_, i) => kstDay(new Date(now - (n - 1 - i) * 86_400_000)));
}
