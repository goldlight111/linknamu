import LinkCard from "@/components/LinkCard";
import ProfileHeader from "@/components/ProfileHeader";

const profile = {
  name: "김태형",
  bio: "튜너 | 요즘에는 AI 개발에 관심이 많아요",
  imageUrl: "https://avatars.githubusercontent.com/u/35210698?v=4",
};

const links = [
  { title: "😎 깃허브", url: "https://github.com/goldlight111" },
  { title: "📚 카페", url: "https://cafe.naver.com/oraclebank" },
  { title: "📪 이메일", url: "mailto:goldlight111@naver.com" },
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-10 px-6 py-16">
      <ProfileHeader
        name={profile.name}
        bio={profile.bio}
        imageUrl={profile.imageUrl}
      />
      <ul className="flex w-full flex-col gap-4 sm:gap-5">
        {links.map((link) => (
          <li key={link.title}>
            <LinkCard title={link.title} url={link.url} />
          </li>
        ))}
      </ul>
    </main>
  );
}
