import LinkList from "@/components/LinkList";
import ProfileHeader from "@/components/ProfileHeader";

const profile = {
  name: "김태형",
  bio: "튜너 | 요즘에는 AI 개발에 관심이 많아요",
  imageUrl: "https://avatars.githubusercontent.com/u/35210698?v=4",
};

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-10 px-6 py-16">
      <ProfileHeader
        name={profile.name}
        bio={profile.bio}
        imageUrl={profile.imageUrl}
      />
      <LinkList />
    </main>
  );
}
