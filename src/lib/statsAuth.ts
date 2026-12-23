import { createHash, timingSafeEqual } from "node:crypto";

// 통계 페이지 · API 의 Basic Auth 검사. 값은 .env.local / Vercel 환경 변수:
//   STATS_USER=...  STATS_PASSWORD=...
// 둘 중 하나라도 없으면 아무도 통과시키지 않는다 (설정을 빠뜨려도 열리지 않게)

// 길이가 다르면 timingSafeEqual 이 예외를 내므로, 해시해서 길이를 맞춘 뒤 비교한다
function safeEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function isStatsAuthorized(authorization: string | null): boolean {
  const user = process.env.STATS_USER;
  const password = process.env.STATS_PASSWORD;
  if (!user || !password || !authorization?.startsWith("Basic ")) return false;

  const decoded = Buffer.from(authorization.slice(6), "base64").toString("utf8");
  const sep = decoded.indexOf(":"); // 비밀번호에는 ':' 가 들어갈 수 있으니 첫 번째에서만 자른다
  if (sep < 0) return false;
  // 아이디 · 비밀번호를 둘 다 비교해 어느 쪽이 틀렸는지 시간 차이로 드러나지 않게 한다
  const userOk = safeEqual(decoded.slice(0, sep), user);
  const passOk = safeEqual(decoded.slice(sep + 1), password);
  return userOk && passOk;
}

// 브라우저가 로그인 창을 띄우게 하는 401 응답
export function statsUnauthorized(): Response {
  return new Response("인증이 필요합니다", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="linknamu-stats", charset="UTF-8"' },
  });
}
