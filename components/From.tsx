import { genrankQuestion, koreanDate } from "@/lib/words";

/** 바로 앞에 보여 준 값이 나온 GenRank.com 질문 페이지와 잰 주 */
export function From({ slug, week }: { slug: string; week: string }) {
  return <a className="from" href={genrankQuestion(slug)} target="_blank" rel="noreferrer">GenRank.com {koreanDate(week)} 주</a>;
}
