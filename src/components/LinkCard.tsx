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
      className="flex h-16 w-full items-center justify-center rounded-2xl border border-white/70 bg-white/45 px-6 text-base font-medium shadow-[0_4px_20px_-6px_rgb(120_70_30/0.18)] backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:bg-white/65 hover:shadow-[0_8px_24px_-6px_rgb(120_70_30/0.24)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-400 active:translate-y-0"
    >
      {title}
    </a>
  );
}
