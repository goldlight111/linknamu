import { connection } from "next/server";
import { linkIds } from "@/lib/links";
import { clicksCollection, recentKstDays } from "@/lib/mongodb";
import { isStatsAuthorized, statsUnauthorized } from "@/lib/statsAuth";

const DAYS = 7;

// 최근 7일(KST) 링크별 클릭 수: { days: ["2026-12-17", ...], links: { github: [0,3,...], ... } }
export async function GET(request: Request) {
  await connection();
  // proxy 에서도 막지만, matcher 가 바뀌어도 열리지 않게 여기서 한 번 더 확인한다
  if (!isStatsAuthorized(request.headers.get("authorization"))) return statsUnauthorized();
  try {
    const days = recentKstDays(DAYS);
    const col = await clicksCollection();
    // 날짜 map 전체 대신 필요한 7일 키만 골라 가져온다 (문서가 몇 년 치로 커져도 전송량은 일정)
    const projection = Object.fromEntries(days.map((d) => [`daily.${d}`, 1]));
    const docs = await col.find({ _id: { $in: [...linkIds] } }, { projection }).toArray();
    const byId = new Map(docs.map((doc) => [doc._id, doc.daily ?? {}]));
    const links = Object.fromEntries(
      linkIds.map((id) => [id, days.map((d) => byId.get(id)?.[d] ?? 0)]),
    );
    return Response.json({ days, links }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[clicks stats GET]", err);
    return Response.json({ error: "통계를 불러오지 못했습니다" }, { status: 500 });
  }
}
