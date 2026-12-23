import { NextResponse, type NextRequest } from "next/server";
import { isStatsAuthorized, statsUnauthorized } from "@/lib/statsAuth";

// 통계 화면과 통계 API 만 로그인 창으로 막는다 (메인 페이지 · 클릭 기록 API 는 그대로 공개)
export function proxy(request: NextRequest) {
  if (!isStatsAuthorized(request.headers.get("authorization"))) return statsUnauthorized();
  return NextResponse.next();
}

export const config = {
  matcher: ["/stats", "/stats/:path*", "/api/clicks/stats"],
};
