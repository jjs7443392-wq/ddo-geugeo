import { HEALTH, PARENTS } from "@/lib/questions";
import { genrankName, genrankQuestion, koreanDate } from "@/lib/words";

/** 링크가 어느 질문으로 가는지 누르기 전에 알 수 있게 적는 이름. 첫 화면의 숫자는 이 두 질문의 답에서 나온다 */
const ASKED: Record<string, string> = { [PARENTS]: "부모님 선물", [HEALTH]: "건강 선물" };

/** 바로 앞에 보여 준 값이 나온 GenRank.com 질문 페이지와 잰 주. since: 여러 주를 셌으면 첫 주. of: 목록에서 이름 옆에 짧게 붙일 때 그 이름. 잰 주는 목록 위에 적는다 */
export function From({ slug, week, since, of }: { slug: string; week: string; since?: string; of?: string }) {
  if (of) return <a className="from" href={genrankQuestion(slug)} target="_blank" rel="noreferrer" aria-label={`GenRank.com에서 ${of} 답 보기, ${koreanDate(week)} 주`}>GenRank.com</a>;
  return <a className="from" href={genrankQuestion(slug)} target="_blank" rel="noreferrer">GenRank.com {ASKED[slug] && `‘${ASKED[slug]}’ 질문, `}{since && `${koreanDate(since)}~`}{koreanDate(week)} 주</a>;
}

/** 그 이름이 어느 질문의 답에 나왔는지 모아 둔 GenRank.com 페이지 */
export function Record({ slug, name }: { slug: string; name: string }) {
  return <a className="from" href={genrankName(slug)} target="_blank" rel="noreferrer">GenRank.com {name} 기록</a>;
}
