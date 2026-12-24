import { after, brandAhead, cases, firsts, kin, sameStart, siblings } from "./odds";
import { PARENTS } from "./questions";
import { firstBy, head, plain } from "./shape";
import type { Gift, Question } from "./types";
import { aheadOf, josa, names, withKind } from "./words";

export type Mood = "blank" | "side" | "smile" | "wow";
export type Verdict = { title: string; lead: string; mood: Mood };

/** 답은 했지만 이름이 기록되지 않은 AI가 있으면, 몇 곳으로 셌는지 그대로 밝힌다 */
export const askedOf = (q: Question) => `${q.silent.length ? "이름이 기록된 " : ""}AI ${q.ais.length}곳`;

/** 이 선물을 사려는 사람에게 하는 말. 겹치는지는 '맨 먼저 말한 AI'로 따진다. */
export function giftVerdict(gift: Gift, q: Question): Verdict {
  const name = plain(gift.name);
  const [said, asked, first, ais] = [gift.said.length, q.ais.length, firstBy(gift), askedOf(q)];
  if (first === asked && asked > 1)
    return { title: `${name}, 또 그거입니다`, lead: `같은 질문에 ${ais}이 모두 이것부터 권했습니다. 다른 식구도 AI에게 물었다면 같은 이름을 들었을 수 있습니다.`, mood: "blank" };
  if (first > 1)
    return { title: `${name}, 겹치기 쉽습니다`, lead: `${ais} 가운데 ${first}곳이 맨 먼저 권했습니다. 사기 전에 식구들에게 먼저 말해 두세요.`, mood: "side" };
  const only = q.ais.find((a) => a.id === gift.said[0]?.ai)?.label;
  // 적힌 이름은 드물어도 같은 브랜드를 여러 곳이 말했으면 덜 겹친다고 하지 않는다
  const near = kin(q, gift);
  if (near && (said === 1 || firstBy(near) > 1 || near.said.length > said)) {
    const early = firstBy(near) > 1;
    const brand = plain(near.name);
    const other = early || near.said.length > 1 ? `브랜드가 같은 ${josa(brand, "은", "는")} ${early ? `${firstBy(near)}곳이 맨 먼저 권했습니다` : `${near.said.length}곳이 말했습니다`}` : `다른 한 곳이 브랜드가 같은 ${josa(brand, "을", "를")} 말했습니다`;
    return { title: `${name}, ${early ? "겹치기 쉽습니다" : "겹칠 수도 있습니다"}`, lead: `${ais} 가운데 이 이름은 ${said > 1 ? `${said}곳이` : `${only ?? "한 곳"}만`} 말했지만, ${other}.`, mood: "side" };
  }
  if (said > 1)
    return { title: `${name}, 겹칠 수도 있습니다`, lead: `${ais} 가운데 ${said}곳의 답에 나옵니다. 맨 먼저 말한 곳은 ${first ? `${first}곳뿐입니다` : "없습니다"}.`, mood: "side" };
  const start = sameStart(q, gift);
  if (start)
    return { title: `${name}, 겹칠 수도 있습니다`, lead: `${ais} 가운데 이 이름은 ${only ?? "한 곳"}만 말했지만, 첫 낱말이 같은 이름을 다른 ${start.count > 1 ? `${start.count}곳` : "한 곳"}도 말했습니다(${plain(start.top.name)}).`, mood: "side" };
  return { title: `${name}, 덜 겹칩니다`, lead: `${ais} 가운데 ${only ?? "한 곳"}만 말한 이름입니다.`, mood: "smile" };
}

/** 이 질문을 저마다 물어보면 벌어지는 일 */
export function questionVerdict(q: Question): Verdict {
  const top = head(q);
  const name = plain(top.name);
  const [said, asked, first, ais] = [top.said.length, q.ais.length, firstBy(top), askedOf(q)];
  const { all, hit } = cases(q, 3);
  if (first === asked && asked > 1)
    return { title: `다들 ${name}부터 말합니다`, lead: `${ais}이 모두 ${josa(name, "을", "를")} 맨 먼저 권했습니다. 저마다 물어보고 첫 추천대로 사면 똑같은 것만 모입니다.`, mood: "blank" };
  // 맨 먼저 말한 이름이 기록된 답이 셋도 안 되면, 맨 먼저가 겹치는지는 말하지 않는다
  const known = firsts(q).length;
  if (known < 3)
    return { title: "첫 추천이 겹치는지는 셀 수 없습니다", lead: `${ais} 가운데 맨 먼저 말한 이름을 알 수 있는 곳이 ${known ? `${known}곳뿐입니다` : "없습니다"}. ${said > 1 ? `여러 곳의 답에 함께 나온 이름은 ${josa(name, "으로", "로")}, ${said}곳이 말했습니다.` : "여러 곳의 답에 함께 나온 이름도 없습니다."}`, mood: "side" };
  if (first > 1) {
    // 겹친 이름이 셋이면 셋을 다 적는다
    const rivals = q.gifts.filter((g) => g.id !== top.id && firstBy(g) > 1).sort((a, b) => firstBy(b) - firstBy(a));
    const each = [name, ...rivals.map((g) => plain(g.name))];
    return {
      title: hit * 2 < all ? `첫 추천이 겹친 이름은 ${names(each)}입니다` : each.length > 2 ? `${names(each)} 가운데 하나입니다` : rivals.length ? `${each.join(" 아니면 ")}입니다` : `${name}부터 겹칩니다`,
      lead: `${ais} 가운데 ${[top, ...rivals].map((g) => `${firstBy(g)}곳이 ${plain(g.name)}`).join(", ")}부터 말했습니다.`,
      mood: "side",
    };
  }
  const brand = brandAhead(q);
  if (brand)
    return { title: `이름은 달라도 ${josa(brand.name, "이", "가")} 겹칩니다`, lead: `맨 먼저 권한 이름은 저마다 다르지만, ${known < asked ? `그 이름이 기록된 AI ${known}곳` : ais} 가운데 ${brand.at.length}곳이 ${brand.name} 제품을 권했습니다.`, mood: "side" };
  if (said * 2 >= asked)
    return { title: "맨 먼저 듣는 이름은 저마다 다릅니다", lead: `${known < asked ? `맨 먼저 말한 이름이 기록된 ${known}곳으로 셌습니다. ` : ""}다만 ${josa(name, "은", "는")} ${ais} 가운데 ${said}곳의 답 어딘가에 들어 있습니다.`, mood: "smile" };
  return { title: "이 선물은 잘 안 겹칩니다", lead: said > 1 ? `가장 많이 나온 ${name}도 ${ais} 가운데 ${said}곳뿐입니다.` : `${ais}이 저마다 다른 이름을 댔습니다.`, mood: "smile" };
}

/** 첫 화면과 공유 그림을 여는 질문: 부모님 선물 브랜드. 그 답이 없는 주에는 다른 부모님 선물 질문 */
export const leadOf = (questions: Question[]) => questions.find((q) => q.slug === PARENTS) ?? questions.find((q) => q.occasion === "부모님") ?? questions[0];

/** 이 앱이 무엇을 하는지 한 줄로. 첫 화면의 제목 */
export const HOME_LINE = "형제끼리 엄마\u00a0선물, 안\u00a0겹치게 찜하기";

/** 공유 그림의 큰 글: AI들이 맨 먼저 권한 이름. 화장품을 물은 답을 엄마 선물 전체의 답처럼 적지 않는다. */
export function homeTitle(q: Question): string {
  const [name, first, asked, ais] = [plain(head(q).name), firstBy(head(q)), q.ais.length, askedOf(q)];
  if (first < 2 || q.occasion !== "부모님") return "엄마 선물, 형제끼리 겹치지 않게 사세요";
  const what = q.slug === PARENTS ? "엄마 선물" : topic(q.text);
  return first === asked ? `${what}, ${ais}이 모두 ${name}부터 권했습니다` : `${what}, ${ais} 가운데 ${first}곳이 ${name}부터 권했습니다`;
}

/** 한 사람이 이 선물을 맡으면 남은 식구에게 벌어지는 일 */
export function afterVerdict(gift: Gift, q: Question): { title: string; lead: string; next: Gift[] } {
  const name = plain(gift.name);
  const then = after(q, gift);
  const took = siblings(q, gift).length ? `${josa(name, "과", "와")} 그 브랜드의 다른 이름을` : josa(name, "을", "를");
  if (then.count > 1) {
    return { title: `${josa(name, "을", "를")} 빼면 ${aheadOf({ names: then.items.map((g) => withKind(plain(g.name), g.kinds)), count: then.count })} 맨 앞에 둡니다`, lead: `한 사람이 ${josa(name, "을", "를")} 맡은 다음 이야기입니다. AI 답에서 ${took} 빼고 남은 이름의 맨 앞을 세었습니다. 이것도 한 사람이 먼저 찜해 두세요.`, next: then.items };
  }
  return { title: `${josa(name, "은", "는")} 한 사람만 맡으면 됩니다`, lead: `AI 답에서 ${took} 빼고 남은 이름의 맨 앞을 보면 저마다 다릅니다.`, next: [] };
}

/** "부모님 선물로 인기 있는 브랜드 추천해 줘" → "부모님 선물로 인기 있는 브랜드" */
export const topic = (text: string) => text.replace(/\s*(추천해\s?줘|뭐 있어\?|알려\s?줘)$/, "").replace(/(은|는)\?$/, "").trim();

const SHORT: Record<string, string> = { "네이버 AI 브리핑": "네이버 브리핑" };
export const shortLabel = (label: string) => SHORT[label] ?? label;

/** 셋이 저마다 물었을 때 첫 추천이 겹치는 정도를 사람 말로. level이 클수록 잘 겹친다 */
export function clashOf(q: Question): { level: 0 | 1 | 2 | 3; all: number; hit: number } {
  const { all, hit } = cases(q, 3);
  return { level: all === 0 ? 0 : hit === all ? 3 : hit > 0 ? 2 : 1, all, hit };
}
