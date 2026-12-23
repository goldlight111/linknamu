type ProfileHeaderProps = {
  name: string;
  bio: string;
  imageUrl?: string;
};

export default function ProfileHeader({ name, bio, imageUrl }: ProfileHeaderProps) {
  return (
    <header className="flex flex-col items-center gap-4 text-center">
      {imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt={`${name} 프로필 사진`}
          className="h-32 w-32 rounded-full border-2 border-zinc-300 object-cover"
        />
      ) : (
        // 더미 프로필: 사진이 없을 때 이름 첫 글자를 보여 준다
        <div
          aria-label={`${name} 프로필 사진`}
          className="flex h-32 w-32 items-center justify-center rounded-full border-2 border-zinc-300 bg-zinc-200 text-5xl font-semibold text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400"
        >
          {name.charAt(0)}
        </div>
      )}
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">{name}</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">{bio}</p>
      </div>
    </header>
  );
}
