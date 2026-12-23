import { toIndex } from "@/lib/find";
import { giftBook, trailsOf } from "@/lib/genrank";
import { toTopics, wordsOfTopic } from "@/lib/odds";
import { PARENTS } from "@/lib/questions";

export const revalidate = 3600;
/** 지난 기록까지 붙일 질문. 작년에 드린 선물로 많이 고를 만한 둘만 받아 한도를 아낀다 */
const LONG = [PARENTS, "beauty-best-general-4"];

/**
 * 이름 찾기 목록. GenRank.com 키는 서버에만 있고 여기에는 이름과 개수만 나간다.
 * 답을 못 받으면 오류를 그대로 던진다. 503으로 답하면 Next.js가 그 실패를 한 시간 저장하지만, 던지면 저장하지 않고 앞에 만든 목록이 있으면 그것을 준다.
 */
export async function GET() {
  const book = await giftBook();
  const trails = Object.fromEntries(await Promise.all(LONG.map(async (slug) => [slug, await trailsOf(slug, book.week)] as const)));
  const names = toIndex(book, trails);
  return Response.json({ week: book.week, names, topics: toTopics(book, names), late: (book.gaps ?? []).map(wordsOfTopic) });
}
