type LinkCardProps = {
  title: string;
  url: string;
  count: number;
  loading?: boolean;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
};

export default function LinkCard({ title, url, count, loading = false, onClick }: LinkCardProps) {
  // mailto: 는 새 탭으로 열면 빈 탭이 남으므로 웹 주소일 때만 새 탭으로 연다
  const isWeb = url.startsWith("http");
  return (
    <a
      href={url}
      onClick={onClick}
      {...(isWeb && { target: "_blank", rel: "noopener noreferrer" })}
      className="relative flex h-16 w-full items-center justify-center rounded-2xl border border-white/70 bg-white/45 px-16 text-base font-medium shadow-[0_4px_20px_-6px_rgb(120_70_30/0.18)] backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:bg-white/65 hover:shadow-[0_8px_24px_-6px_rgb(120_70_30/0.24)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-400 active:translate-y-0"
    >
      {title}
      {/* 제목은 가운데에 두고, 클릭 수는 오른쪽 끝에 작게 띄운다 */}
      {/* 불러오는 중에는 더 흐리게 깜빡여서 '진짜 0회' 와 구분되게 한다 */}
      <span
        aria-busy={loading}
        className={`absolute right-5 text-xs font-normal tabular-nums transition-opacity duration-500 ${
          loading ? "animate-pulse opacity-30" : "opacity-55"
        }`}
      >
        {count.toLocaleString("ko-KR")}회
      </span>
    </a>
  );
}
