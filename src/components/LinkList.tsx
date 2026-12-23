"use client";

import { useEffect, useRef, useState } from "react";
import LinkCard from "@/components/LinkCard";
import { links } from "@/lib/links";

// 서버(GUARD_SECONDS)와 같은 값: 이 안에 같은 카드를 다시 누르면 화면 수도 올리지 않는다
const REPEAT_MS = 60_000;

export default function LinkList() {
  // 받기 전에는 모두 0회로 보이고, loading 동안 흐리게 깜빡인다
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const lastClick = useRef<Record<string, number>>({});

  useEffect(() => {
    let cancelled = false;
    fetch("/api/clicks", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data: Record<string, number>) => {
        if (!cancelled) setCounts(data);
      })
      .catch((err) => console.error("클릭 수 불러오기 실패", err))
      .finally(() => {
        // 실패해도 깜빡임은 멈추고 0회로 둔다
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // now = 클릭 이벤트의 timeStamp (페이지가 열린 뒤 지난 ms, 단조 증가)
  function handleClick(id: string, now: number) {
    if (now - (lastClick.current[id] ?? -Infinity) < REPEAT_MS) return; // 서버도 세지 않으니 요청도 보내지 않는다
    lastClick.current[id] = now;
    setCounts((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));
    // keepalive: 링크로 이동해 페이지가 바뀌어도 요청이 끝까지 전송된다
    fetch("/api/clicks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
      keepalive: true,
    }).catch((err) => console.error("클릭 기록 실패", err));
  }

  return (
    <ul className="flex w-full flex-col gap-4 sm:gap-5">
      {links.map((link) => (
        <li key={link.id}>
          <LinkCard
            title={link.title}
            url={link.url}
            count={counts[link.id] ?? 0}
            loading={loading}
            onClick={(e) => handleClick(link.id, e.timeStamp)}
          />
        </li>
      ))}
    </ul>
  );
}
