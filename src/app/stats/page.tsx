import type { Metadata } from "next";
import Link from "next/link";
import ClickStats from "@/components/ClickStats";

export const metadata: Metadata = { title: "클릭 통계 | 링크나무" };

export default function StatsPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-6 py-16">
      <div className="flex items-baseline justify-between">
        <h1 className="text-xl font-semibold">최근 7일 클릭</h1>
        <Link href="/" className="text-sm opacity-60 hover:opacity-100">
          ← 돌아가기
        </Link>
      </div>
      <ClickStats />
    </main>
  );
}
