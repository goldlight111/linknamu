// 링크 목록: id 는 클릭 수를 저장하는 DB 키이므로 한 번 정하면 바꾸지 않는다
export const links = [
  { id: "github", title: "😎 깃허브", url: "https://github.com/goldlight111" },
  { id: "cafe", title: "📚 카페", url: "https://cafe.naver.com/oraclebank" },
  { id: "email", title: "📪 이메일", url: "mailto:goldlight111@naver.com" },
] as const;

export type LinkId = (typeof links)[number]["id"];

export const linkIds: readonly string[] = links.map((link) => link.id);
