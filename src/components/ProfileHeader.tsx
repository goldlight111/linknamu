import Image from "next/image";

type ProfileHeaderProps = {
  name: string;
  bio: string;
  imageUrl?: string;
};

// 둥근 사진 + 흰 테두리 + 부드러운 그림자로 살짝 떠 있는 느낌
const photoClass =
  "h-[150px] w-[150px] rounded-full border-4 border-white/90 shadow-[0_12px_32px_-8px_rgb(120_70_30/0.35),0_2px_6px_rgb(120_70_30/0.12)]";

export default function ProfileHeader({ name, bio, imageUrl }: ProfileHeaderProps) {
  return (
    <header className="flex flex-col items-center gap-6 text-center">
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt={`${name} 프로필 사진`}
          width={150}
          height={150}
          priority
          className={`${photoClass} object-cover`}
        />
      ) : (
        // 사진이 없을 때 이름 첫 글자를 보여 준다
        <div
          aria-label={`${name} 프로필 사진`}
          className={`${photoClass} flex items-center justify-center bg-gradient-to-br from-orange-100 to-orange-200 text-5xl font-semibold text-orange-800/70`}
        >
          {name.charAt(0)}
        </div>
      )}
      <div className="flex flex-col gap-2">
        <h1 className="text-[1.65rem] font-bold tracking-tight">{name}</h1>
        <p className="max-w-[18rem] text-[0.95rem] leading-relaxed text-muted">
          {bio}
        </p>
      </div>
    </header>
  );
}
