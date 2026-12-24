import { genrankQuestion, koreanDate } from "@/lib/words";

/** 바로 앞에 보여 준 값이 나온 GenRank.com 질문 페이지와 잰 주. since: 여러 주를 셌으면 첫 주 */
export function From({ slug, week, since }: { slug: string; week: string; since?: string }) {
  return <a className="from" href={genrankQuestion(slug)} target="_blank" rel="noreferrer">GenRank.com {since && `${koreanDate(since)} 주부터 `}{koreanDate(week)} 주{since && "까지"}</a>;
}
