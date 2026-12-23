import { createHmac } from "node:crypto";
import { connection } from "next/server";
import { linkIds } from "@/lib/links";
import { clicksCollection, guardsCollection, kstDay } from "@/lib/mongodb";

function isDuplicateKey(err: unknown): boolean {
  return (err as { code?: number }).code === 11000;
}

// 모든 링크의 클릭 수를 한 번에 돌려준다: { github: 42, cafe: 7, ... }
export async function GET() {
  await connection(); // 빌드 때 미리 만들지 말고 요청마다 DB 를 읽게 한다
  try {
    const col = await clicksCollection();
    // _id 는 기본 인덱스라 $in 조회는 인덱스로 바로 찾는다. 날짜별 map 은 필요 없으니 count 만 가져온다
    const docs = await col
      .find({ _id: { $in: [...linkIds] } }, { projection: { count: 1 } })
      .toArray();
    const counts: Record<string, number> = Object.fromEntries(linkIds.map((id) => [id, 0]));
    for (const doc of docs) counts[doc._id] = doc.count ?? 0;
    return Response.json(counts, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[clicks GET]", err);
    return Response.json({ error: "클릭 수를 불러오지 못했습니다" }, { status: 500 });
  }
}

// 한 링크의 클릭 수를 1 올린다. body: { id: "github" }
// 응답: { counted: true } 셌음 / { counted: false } 짧은 시간 안의 반복이라 세지 않음
export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const id =
    typeof body === "object" && body !== null && "id" in body ? (body as { id: unknown }).id : null;
  // 목록에 있는 id 만 받아서, 임의의 키로 문서가 쌓이는 것을 막는다
  if (typeof id !== "string" || !linkIds.includes(id)) {
    return Response.json({ error: "알 수 없는 링크입니다" }, { status: 400 });
  }

  // Vercel 은 x-forwarded-for 를 자기 값으로 덮어써서 첫 값이 실제 접속 IP 다.
  // IP 원문은 저장하지 않는다. 그냥 sha256 은 IPv4 전수 대입으로 되돌릴 수 있으므로
  // 서버에만 있는 비밀값(MONGODB_URI)을 키로 한 HMAC 을 쓴다
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const guardKey = ip
    ? `${id}:${createHmac("sha256", process.env.MONGODB_URI ?? "").update(ip).digest("hex").slice(0, 16)}`
    : null; // IP 를 모르면 모두가 한 키를 나눠 써서 덜 세지므로, 반복 방지를 건너뛴다

  let guards: Awaited<ReturnType<typeof guardsCollection>> = null;
  try {
    // 1) 반복 클릭 확인: 같은 _id 가 아직 TTL 로 지워지지 않았으면 E11000 → 세지 않는다
    guards = guardKey ? await guardsCollection() : null;
    if (guards && guardKey) {
      try {
        await guards.insertOne({ _id: guardKey, at: new Date() });
      } catch (err) {
        if (isDuplicateKey(err)) return Response.json({ counted: false });
        throw err;
      }
    }

    // 2) 전체 수와 오늘(KST) 수를 한 번의 원자 연산으로 함께 올린다. 첫 클릭이면 upsert 로 만든다
    const col = await clicksCollection();
    const inc = () =>
      col.updateOne(
        { _id: id },
        { $inc: { count: 1, [`daily.${kstDay()}`]: 1 } },
        { upsert: true },
      );
    try {
      await inc();
    } catch (err) {
      // 첫 클릭이 동시에 두 번 오면 두 upsert 가 같은 _id 를 만들려다 E11000 이 날 수 있다.
      // 이때는 이미 문서가 생겼으므로 한 번 더 하면 $inc 로 처리된다
      if (!isDuplicateKey(err)) throw err;
      await inc();
    }
    return Response.json({ counted: true });
  } catch (err) {
    console.error("[clicks POST]", err);
    // 세지 못했는데 guard 만 남으면 다시 누른 클릭도 1분간 무시되므로 지운다 (실패해도 TTL 이 지움)
    if (guards && guardKey) await guards.deleteOne({ _id: guardKey }).catch(() => {});
    return Response.json({ error: "클릭 수를 저장하지 못했습니다" }, { status: 500 });
  }
}
