"use client";

import { useEffect, useState } from "react";
import { links } from "@/lib/links";

type Stats = { days: string[]; links: Record<string, number[]> };

export default function ClickStats() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/clicks/stats", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data: Stats) => {
        if (!cancelled) setStats(data);
      })
      .catch((err) => {
        console.error("통계 불러오기 실패", err);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (failed) return <p className="text-sm opacity-60">통계를 불러오지 못했습니다.</p>;
  if (!stats) return <p className="animate-pulse text-sm opacity-40">불러오는 중…</p>;

  // 모든 링크가 같은 눈금을 쓰도록 전체 최댓값 기준으로 막대 높이를 정한다
  const max = Math.max(1, ...Object.values(stats.links).flat());

  return (
    <ul className="flex w-full flex-col gap-4">
      {links.map((link) => {
        const series = stats.links[link.id] ?? [];
        const total = series.reduce((a, b) => a + b, 0);
        return (
          <li
            key={link.id}
            className="rounded-2xl border border-white/70 bg-white/45 px-5 py-4 shadow-[0_4px_20px_-6px_rgb(120_70_30/0.18)] backdrop-blur-md"
          >
            <div className="mb-3 flex items-baseline justify-between">
              <span className="font-medium">{link.title}</span>
              <span className="text-xs tabular-nums opacity-60">7일 {total.toLocaleString("ko-KR")}회</span>
            </div>
            <div className="flex h-20 items-end gap-1.5">
              {series.map((n, i) => (
                <div key={stats.days[i]} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-[10px] tabular-nums opacity-60">{n || ""}</span>
                  <div
                    className="w-full rounded-t-md bg-orange-400/70"
                    style={{ height: `${Math.max(2, (n / max) * 48)}px` }}
                    title={`${stats.days[i]}: ${n}회`}
                  />
                  {/* 날짜는 "12/23" 처럼 월/일만 */}
                  <span className="text-[10px] tabular-nums opacity-50">
                    {stats.days[i].slice(5).replace("-", "/")}
                  </span>
                </div>
              ))}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
