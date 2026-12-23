import { alike, findTopics, type Entry, type Topic } from "./find";
import { ASK, PARENTS } from "./questions";
import { canon, KIND_OF } from "./same";
import { plain } from "./shape";
import { josa, ko, names as list } from "./words";

/** 지난번에 드린 선물을 새로 잰 답과 맞댄 말. again: 여러 AI가 또 그것부터 권하는지, q: 그 수가 나온 질문 */
export type Again = { title: string; lead: string; again: boolean; q: string | null };

/** 아빠 목록에서 "엄마 선물을 물으면"이라고 하지 않는다. 물은 말은 모두 부모님 선물이다 */
const askFor = (slug: string, to: string) => (slug === PARENTS && to !== "엄마" ? "부모님 선물" : ASK[slug]!);

/** 아직 아무것도 찜하지 않은 부모님 목록에서 하는 말: 새로 잰 답이 맨 먼저 권하는 이름 */
export function freshFirst(entries: Entry[], topics: Topic[], to = "엄마"): { lead: string; q: string } | null {
  const t = topics.find((x) => x.slug === PARENTS);
  const top = t && entries.filter((e) => e.q === t.slug).sort((a, b) => b.first - a.first)[0];
  if (!t || !top || t.first < 2 || top.first !== t.first) return null;
  const how = t.first === t.asked ? `AI ${ko(t.first)} 곳이 모두` : `AI ${ko(t.asked)} 곳 가운데 ${ko(t.first)} 곳이`;
  return { lead: `새로 잰 답도 ${josa(askFor(t.slug, to), "을", "를")} 물으면 ${how} ${plain(top.name)}부터 권합니다.`, q: t.slug };
}

/** 작년, 올해, 2024년 */
export const yearWord = (year: number, now: number) => (year === now - 1 ? "작년" : year === now ? "올해" : `${year}년`);

/**
 * 드린 선물이 이번 답에서 어디쯤 나오는지. 부모님 선물을 물은 질문 가운데 그 이름을 가장 많이 권한 질문으로 말한다.
 * 브랜드가 같은 이름(정관장 홍삼정)은 함께 세고, 안마기처럼 갈래를 적었으면 그 갈래의 이름을 모두 센다.
 */
export function lastGift(gift: string, when: string, entries: Entry[], topics: Topic[], to = "엄마"): Again {
  const kind = KIND_OF[canon(gift)] ?? canon(gift);
  const byKind = entries.some((e) => e.kinds?.includes(kind));
  const at = alike(entries, gift);
  const [best] = topics
    .filter((t) => ASK[t.slug])
    .map((t) => {
      const [first, seen] = [t.order.filter((r) => r.length && at.has(r[0]!)), t.order.filter((r) => r.some((i) => at.has(i)))];
      const named = [...new Set([...first.map((r) => r[0]!), ...seen.flat().filter((i) => at.has(i))])].map((i) => entries[i]!);
      // 순서를 모르는 답은 order에 없으므로, 이름 하나의 수가 더 크면 그것을 쓴다
      return { t, first: first.length, named, said: Math.max(seen.length, ...[...at].map((i) => entries[i]!).filter((e) => e.q === t.slug).map((e) => e.said)) };
    })
    .filter((x) => x.named.length > 0)
    .sort((a, b) => b.first - a.first || b.said - a.said);
  const gave = `${when}에는 ${josa(gift, "을", "를")} 드렸습니다`;
  const tell = "올해 같은 걸 다시 찜하면 알려 드립니다.";
  if (!best) return { title: gave, lead: findTopics(topics, gift).length ? `어떤 이름이었는지까지 적으면 새로 잰 답과 맞대 볼 수 있습니다. ${tell}` : `새로 잰 부모님 선물 답에서는 이 이름을 찾지 못했습니다. ${tell}`, again: false, q: null };

  const { t, first, said, named } = best;
  const top = named[0]!;
  // "정관장 홍삼정"을 드렸어도 AI가 말한 이름은 정관장이다
  const name = canon(gift) !== canon(plain(top.name)) && canon(gift).startsWith(canon(plain(top.name))) ? plain(top.name) : gift;
  const ask = josa(askFor(t.slug, to), "을", "를");
  const span = byKind || canon(name) !== canon(plain(top.name)) ? undefined : top.weeks;
  const weeks = !span ? "" : span[0] === span[1] ? ` 지난 ${span[1]}주 내내 나온 이름입니다.` : span[0] * 2 > span[1] ? ` 지난 ${span[1]}주 가운데 ${span[0]}주에 나온 이름입니다.` : "";
  const other = "올해는 다른 걸로 찜해 두세요.";
  if (first > 1) {
    const how = first === t.asked ? `AI ${ko(first)} 곳이 모두` : `AI ${ko(t.asked)} 곳 가운데 ${ko(first)} 곳이`;
    // 셋이 정관장을 들고 온 화면에서도 무엇이 또 그거인지 알게, 엄마 선물이 아니면 물은 것을 적는다
    return { title: `${when}에도 ${name}, 이번에도 ${t.slug === PARENTS ? "" : `${josa(ASK[t.slug]!, "은", "는")} `}또\u00a0그거입니다`, lead: `새로 잰 답도 ${ask} 물으면 ${how} ${name}${byKind ? `(${plain(top.name)})` : ""}부터 권합니다.${weeks} ${other}`, again: true, q: t.slug };
  }
  const few = said < t.asked ? `${ko(t.asked)} 편 가운데 ${ko(said)} 편에` : `${ko(said)} 편에 모두`;
  const what = byKind ? ` ${josa(kind, "이", "가")} 나옵니다(${list(named.slice(0, 3).map((e) => plain(e.name)))} 같은 이름).` : " 나옵니다.";
  return { title: said > 1 ? `${when}에 드린 ${name}, 이번에도 또\u00a0나옵니다` : gave, lead: `새로 잰 답도 ${ask} 물은 답 ${few}${what}${weeks} ${said > 1 ? other : tell}`, again: said > 1, q: t.slug };
}
