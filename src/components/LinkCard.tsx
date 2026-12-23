type LinkCardProps = {
  title: string;
  url: string;
};

export default function LinkCard({ title, url }: LinkCardProps) {
  // mailto: 는 새 탭으로 열면 빈 탭이 남으므로 웹 주소일 때만 새 탭으로 연다
  const isWeb = url.startsWith("http");
  return (
    <a
      href={url}
      {...(isWeb && { target: "_blank", rel: "noopener noreferrer" })}
      className="flex h-14 w-full items-center justify-center rounded-xl border-2 border-zinc-800 bg-white font-medium text-zinc-900 transition-colors hover:bg-zinc-100 dark:border-zinc-300 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
    >
      {title}
    </a>
  );
}
