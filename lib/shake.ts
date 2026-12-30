import { addDays, daysBetween } from "./dates";
import { isPack, packsSaid, type Dose } from "./dose";
import { DAY_NAME, datesOf, givenName, lastTime, leftOf, ORDER, START, type Birth, type Day, type Given } from "./hongsam";
import { COUNT } from "./story";
import { josa, koreanDate } from "./words";

/**
 * 흔들어 보는 상자. 지난번에 드린 홍삼에서 오늘까지 드신 포를 빼고, 다음에 드리는 날까지 하루 한 포씩 더 뺀다.
 *
 * 상자의 크기는 이번 주 AI 답에서 읽은 포 수이고, 날짜는 휴대폰의 음력 달력으로 센다. 두 가지를 이어야 "추석에 드린 게 설에도 남는다"가 나온다.
 * 실제로 드신 날이 아니라 셈한 날이다. 세는 법은 leftOf 하나뿐이라 달력 화면과 수가 어긋나지 않는다.
 */

/** 이보다 많으면 한 상자가 아니라 묶음으로 본다 */
const ONE_BOX = 60;
/** 답에 나온 상자 가운데 오늘 흔들어 볼 것: 아직 남아 있을 상자 가운데 작은 것. 다 떨어졌으면 가장 큰 것 */
export function sample(dose: Dose | null | undefined, now: string, kids = START.kids): Given {
  const day = latest(null, now);
  const said = packsSaid(dose).map((p) => p.count).filter((n) => n <= ONE_BOX);
  const packs = said.length ? said : [START.pack];
  const base = { day: day.day, date: day.date, boxes: kids, eaters: 1 };
  const pack = packs.find((p) => leftOf({ ...base, pack: p }, now).left > 0) ?? packs.at(-1)!;
  return { ...base, pack };
}

/** 오늘 남은 포가 없는 상자인지 */
export const empty = (g: Given, now: string) => leftOf(g, now).left === 0;

/** 가장 가까이 지난 명절. 생신은 적어 두었을 때만 */
export function latest(birth: Birth | null, now: string): { day: Day; date: string } {
  const past = ORDER.flatMap((day) => {
    const date = lastTime(day, birth, now);
    return date ? [{ day, date }] : [];
  });
  return past.sort((a, b) => (a.date < b.date ? 1 : -1))[0] ?? { day: "parents", date: `${Number(now.slice(0, 4)) - (now < `${now.slice(0, 4)}-05-08` ? 1 : 0)}-05-08` };
}

export type Next = { name: string; date: string; days: number };
/** 다음에 드리는 날. 생신을 적지 않았으면 명절과 어버이날만 본다 */
export function nextOf(birth: Birth | null, now: string): Next | null {
  const days = ORDER.filter((d) => d !== "birth" || birth);
  const [first] = datesOf({ ...START, days, birth }, addDays(now, 1)).sort((a, b) => (a.date < b.date ? -1 : 1));
  return first ? { name: DAY_NAME[first.day], date: first.date, days: daysBetween(now, first.date) } : null;
}

/** 다음에 드리는 날 새로 사는 상자 수. 저마다 하나씩, 한 사람만, 홍삼은 쉬기 */
export type Buy = "each" | "one" | "rest";
export type Box = {
  /** 처음에 드린 포. 상자의 크기를 이것으로 맞춘다 */
  all: number;
  left: number;
  /** 마지막 포를 드시는 날 */
  last: string;
  next: (Next & { left: number }) | null;
};
export function boxOf(g: Given, birth: Birth | null, now: string): Box {
  const { all, left, last } = leftOf(g, now);
  const next = nextOf(birth, now);
  return { all, left, last, next: next && { ...next, left: leftOf(g, next.date).left } };
}
/** 다음 날에 새로 온 포까지 더한 수와, 그것을 다 드시는 날 */
export function after(b: Box, g: Given, buy: Buy, kids: number): { added: number; total: number; last: string | null } {
  if (!b.next) return { added: 0, total: b.left, last: b.left ? b.last : null };
  const added = buy === "each" ? kids * g.pack : buy === "one" ? g.pack : 0;
  const total = b.next.left + added;
  return { added, total, last: total ? addDays(b.next.date, Math.ceil(total / g.eaters) - 1) : null };
}

/** 흔들기 전. 보기로 둔 상자에서는 왜 형제끼리 겹치는지부터 말한다. ahead: "AI 여섯 곳이 모두 정관장부터 권합니다." */
export const closed = (ahead: string | null, never: string | null = null): { title: string; lead: string } => ({
  title: "엄마\u00a0선물 또\u00a0홍삼? 사기\u00a0전에 흔들어\u00a0보세요",
  lead: never ?? `${ahead ?? "지난번 것이 남았을지 모릅니다."}\n형제가 또 사기 전에 몇 포 남았는지 들어 보세요.`,
});

/** 흔든 다음 눌러 바꿔 볼 상자. AI마다 다르게 말한 크기 가운데 한 상자로 볼 수 있는 것 */
export const sizesSaid = (dose: Dose | null | undefined) => packsSaid(dose).filter((p) => p.count <= ONE_BOX);
/** AI가 말한 크기마다 오늘 어떻게 되어 있는지: "50포 상자(ChatGPT)면 2월 21일까지 드시고, 30포 상자(Claude)면 12월 23일에 벌써 다 드셨습니다." 하나뿐이면 말하지 않는다 */
export function sizesLine(dose: Dose | null | undefined, g: Given, now: string): string | null {
  const all = sizesSaid(dose).map((p) => ({ ...p, ...leftOf({ ...g, pack: p.count }, now) })).sort((a, b) => b.count - a.count);
  if (all.length < 2) return null;
  return all.map((p, i) => {
    const [name, end] = [`${p.count}포 상자(${p.ais.join(", ")})면 ${koreanDate(p.last)}`, i === all.length - 1];
    return p.left ? `${name}까지 ${end ? "드십니다." : "드시고,"}` : `${name}에 벌써 다 ${end ? "드셨습니다." : "드셨고,"}`;
  }).join(" ");
}

/** 같은 날 같은 수를 드려도 상자 크기를 어느 AI에게 들었느냐에 따라 마지막 포가 며칠 어긋나는지 */
export function sizesApart(dose: Dose | null | undefined, g: Given, now: string): number {
  const ends = sizesSaid(dose).map((p) => leftOf({ ...g, pack: p.count }, now).last).sort();
  return ends.length < 2 ? 0 : daysBetween(ends[0]!, ends.at(-1)!);
}

const who = (g: Given) => (g.boxes > 1 ? `${josa(COUNT[g.boxes]!, "이", "가")} ` : "");
/** "추석(9월 25일)에 셋이 50포씩 드렸다면" */
export const gaveLine = (g: Given) => `${g.day === "other" ? koreanDate(g.date) : `${givenName(g)}(${koreanDate(g.date)})`}에 ${who(g)}${g.pack}포${g.boxes > 1 ? "씩" : "를"} 드렸다면`;

/** 흔들고 나서 */
export function shaken(b: Box, g: Given, now: string): { title: string; lead: string } {
  const gave = gaveLine(g);
  if (b.left === 0) return { title: "아무 소리도 안\u00a0납니다", lead: `${gave} ${koreanDate(b.last)}에 다 드셨습니다.` };
  const end = b.last === now ? "오늘이 마지막 포입니다." : `${koreanDate(b.last)}까지 드십니다.`;
  return { title: `아직 ${b.left}포 남았습니다`, lead: `${gave} ${end}` };
}
/** 다음에 드리는 날까지 넘기고 나서 */
export function arrived(b: Box, g: Given): { title: string; lead: string } {
  const n = b.next!;
  if (n.left > 0) return { title: `${n.name}\u00a0아침에도 ${n.left}포가 남습니다`, lead: `오늘부터 ${n.days}일 동안 하루 ${g.eaters > 1 ? "두 포" : "한 포"}씩 드신 뒤입니다.` };
  const bare = daysBetween(b.last, n.date) - 1;
  return { title: `${n.name}\u00a0전에 다 드십니다`, lead: bare > 0 ? `${koreanDate(b.last)}이 마지막 포이고, ${n.name}까지 ${bare}일은 홍삼이 없습니다.` : `바로 앞날인 ${koreanDate(b.last)}이 마지막 포입니다.` };
}
/** 새로 산 것을 부은 뒤 */
export function poured(b: Box, g: Given, buy: Buy, kids: number): { title: string; lead: string; over: boolean } {
  const { total, last, added } = after(b, g, buy, kids);
  const over = total > b.all;
  const until = last ? `${koreanDate(last)}까지 드십니다.` : "";
  const day = b.next?.name ?? "이번";
  if (buy === "rest") return b.next?.left ? { title: "홍삼은 이번에 쉬어도 됩니다", lead: `남은 ${b.next.left}포로 ${until}`, over: false } : { title: "이번엔 다른 선물", lead: "홍삼은 그 전에 다 드십니다. 무엇을 골라도 됩니다.", over: false };
  if (buy === "one") return over
      ? { title: `한 사람만 사도 ${total}포`, lead: `${until} 이번에는 다른 선물이 낫습니다.`, over }
      : { title: "한\u00a0사람만\u00a0사면 상자가\u00a0닫힙니다", lead: `모두 ${total}포, ${until}\n누가 사나요? 누르면 찜합니다.`, over };
  return { title: over ? `${total}포, 상자가 안\u00a0닫힙니다` : `한꺼번에 ${total}포가 됩니다`, lead: `${day}에 ${josa(COUNT[kids]!, "이", "가")} 또 ${added}포를 더하면 ${until}`, over };
}

/** 상자 옆에 적는 크기의 출처: "30포 상자는 Claude, 50포 상자는 ChatGPT 답에 나온 크기입니다." 지난 주의 답에서 읽은 것에는 그 주를 붙인다 */
export function sizeLine(dose: Dose | null | undefined): string | null {
  const said = packsSaid(dose);
  if (!said.length) return null;
  return `${said.map((p) => {
    const old = dose!.packs.find((d) => d.count === p.count)?.week;
    return `${p.count}포 상자는 ${old ? `${koreanDate(old)} 주의 ` : ""}${p.ais.join(", ")}`;
  }).join(", ")} 답에 나온 크기입니다.`;
}
/** 화면 아래에 적는 세는 법 */
export const howLine = (g: Given) => `${g.eaters > 1 ? "두 분이 하루 한 포씩" : "하루 한 포씩"} 드신다고 치고 셌습니다. 셈한 날이지 실제로 드신 날은 아닙니다.`;

// 단톡방에 보내는 상자. 언제 몇 상자를 드렸는지만 주소의 # 뒤에 담는다. # 뒤는 서버로 가지 않는다
// guess: 우리 집 것이 아니라 보기로 둔 상자라는 표시. 받은 식구가 다시 보내도 우리 집 일처럼 적히지 않게 한다
export const codeOfBox = (g: Given, guess = false) => `#s=${[g.day, g.date, g.boxes, g.pack, g.eaters, ...(guess ? ["guess"] : [])].join(".")}`;
export const isGuess = (hash: string) => hash.startsWith("#s=") && hash.endsWith(".guess");
/** 받은 주소의 상자. 앞날에 드렸다거나 있을 수 없는 크기면 없는 것으로 */
export function boxFrom(hash: string, now: string): Given | null {
  const m = /^#s=(seol|birth|parents|chuseok|other)\.(\d{4}-\d{2}-\d{2})\.([1-4])\.(\d{2,3})\.([12])(?:\.guess)?$/.exec(hash);
  if (!m || !isPack(Number(m[4])) || Number.isNaN(Date.parse(m[2]!)) || m[2]! > now) return null;
  return { day: m[1] as Given["day"], date: m[2]!, boxes: Number(m[3]), pack: Number(m[4]), eaters: Number(m[5]) };
}
/** 상자와 함께 보내는 글. guess: 우리 집 것을 적지 않고 보기로 둔 상자를 그대로 보낼 때. 지어낸 상자를 우리 집 일처럼 적지 않는다 */
export function boxNote(b: Box, g: Given, guess = false): string {
  const n = b.next;
  if (guess) {
    const left = b.left === 0 ? "벌써 다 드셨을 거래요" : `오늘 ${b.left}포 남았고 ${n && n.left > 0 ? `${n.name} 아침에도 ${n.left}포가 남는대요` : `${koreanDate(b.last)}에 다 드신대요`}`;
    return `${givenName(g)}에 ${who(g)}홍삼을 ${g.pack}포${g.boxes > 1 ? "씩" : ""} 드렸다면 ${left}.\n우리 집은 어떤지 사기 전에 흔들어 보세요.`;
  }
  const left = b.left === 0 ? "엄마 댁 홍삼은 벌써 다 드셨을 거래요." : n && n.left > 0 ? `엄마 댁 홍삼, 오늘 ${b.left}포 남았고 ${n.name} 아침에도 ${n.left}포가 남는대요.` : `엄마 댁 홍삼, 오늘 ${b.left}포 남았고 ${koreanDate(b.last)}에 다 드신대요.`;
  return `${left}\n사기 전에 흔들어 보세요. ${givenName(g)}에 드린 걸로 셌어요.`;
}

/** 우리 집 상자를 다시 열었을 때: 지난번에 연 날보다 몇 포 줄었는지. 같은 날 다시 열었거나, 상자를 고쳤거나, 줄지 않았으면 없음 */
export function sinceLine(seen: { box: string; date: string; left: number } | null, g: Given, left: number, now: string): string | null {
  if (!seen || seen.box !== codeOfBox(g) || seen.date >= now || seen.left <= left) return null;
  return left === 0 ? `${koreanDate(seen.date)}에 열었을 때 남아 있던 ${seen.left}포를 그사이 다 드셨습니다.` : `${koreanDate(seen.date)}에 열었을 때보다 ${seen.left - left}포 줄었습니다.`;
}

/** 받는 날의 답은 직접 흔들어 연 뒤에만 알려 준다. */
export function askBox(g: Given): string {
  return `${gaveLine(g)}, 오늘 몇 포 남았을까요?\n휴대폰을 흔들어 보세요.`;
}

/** 저장한 조건 그대로 내일 다시 열었을 때. 두 분이면 두 포씩 빼되 마지막 날에는 0에서 멈춘다. */
export function tomorrowLine(g: Given, now: string): string {
  const { left, out } = leftOf(g, now);
  if (!left) return `${koreanDate(out)}에 떨어졌습니다. 새로 드린 날을 적어 주세요.`;
  const tomorrow = leftOf(g, addDays(now, 1)).left;
  return `오늘 ${left}포, 내일 열면 ${tomorrow}포입니다. ${koreanDate(out)}에 떨어집니다.`;
}
