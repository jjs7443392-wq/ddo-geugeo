import { toIndex } from "@/lib/find";
import { giftBook } from "@/lib/genrank";
import { toTopics, wordsOfTopic } from "@/lib/odds";

export const revalidate = 3600;

/**
 * 이름 찾기 목록. GenRank.com 키는 서버에만 있고 여기에는 이름과 개수만 나간다.
 * 답을 못 받으면 오류를 그대로 던진다. 503으로 답하면 Next.js가 그 실패를 한 시간 저장하지만, 던지면 저장하지 않고 앞에 만든 목록이 있으면 그것을 준다.
 */
export async function GET() {
  const book = await giftBook();
  const names = toIndex(book);
  return Response.json({ week: book.week, names, topics: toTopics(book, names), late: (book.gaps ?? []).map(wordsOfTopic) });
}
