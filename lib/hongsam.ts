import { addDays, canLunar, daysBetween, lastDate, nextDates, type When } from "./dates";
import { isPack, MAKER_PACK, packsSaid, type Dose } from "./dose";
import { PARENTS } from "./questions";
import { canon } from "./same";
import { head, plain, rows } from "./shape";
import { COUNT } from "./story";
import type { Book } from "./types";
import { josa, ko, koreanDate, wantPath } from "./words";

/**
 * 엄마의 홍삼 달력. 한 상자에 든 포를 하루 한 포씩 드신다고 보고, 다음에 드리는 날부터 1년을 하루하루 센다.
 *
 * 세는 법은 하나다. 드린 날이 첫날이다. 90포를 2월 7일에 드리면 마지막 포가 5월 7일이고 5월 8일에는 없다.
 * 앞 상자가 남아 있으면 이어서 드시고, 1년을 넘긴 포는 버리지 않고 따로 말한다.
 * 실제로 드신 날이 아니라 셈한 날이다. 홍삼 말고 다른 선물은 며칠 치인지 알 수 없어 세지 않는다.
 */
export type Day = "seol" | "birth" | "parents" | "chuseok";
export type Birth = { kind: "solar" | "lunar"; month: number; day: number };
/** birth가 null이면 아직 적지 않은 것이라 보기 날짜로 세고, 화면이 그렇게 알린다. one: 때마다 한 사람만 홍삼을 사고 나머지는 다른 선물을 산다 */
export type Setup = { kids: number; days: Day[]; pack: number; eaters: number; birth: Birth | null; one?: boolean };

export const ORDER: Day[] = ["seol", "birth", "parents", "chuseok"];
export const DAY_NAME: Record<Day, string> = { seol: "설", birth: "생신", parents: "어버이날", chuseok: "추석" };
const PACKS = [30, 50, 100];
/** 고를 수 있는 상자의 크기: 지금 것, 이번 주 답에 나온 것, 흔한 것 가운데 넷까지 */
export const packChoices = (dose: Dose | undefined, now: number) => [...new Set([now, ...packsSaid(dose).slice(0, 2).map((p) => p.count), ...PACKS])].slice(0, 4).sort((a, b) => a - b);
/** 생신을 적기 전에 보기로 쓰는 날. 찜 목록에서 생신을 고를 때 처음 나오는 날과 같다 */
export const GUESS: Birth = { kind: "lunar", month: 3, day: 15 };
/** pack은 화면이 이번 주 답에 나온 크기(packOf)로 바꿔 쓴다 */
export const START: Setup = { kids: 3, days: ORDER, pack: MAKER_PACK, eaters: 1, birth: null };

/** AI 답과 맞춰 볼 제품. 정관장몰은 제조사(한국인삼공사)가 직접 파는 곳이다. */
export const LABEL = { url: "https://www.kgcshop.co.kr/shop/goodsView?itemId=107625", name: "에브리타임 (30일분) 10ml*30포", how: "1일1회 섭취", seen: "2026-12-23" };

/** 정관장과 정관장 홍삼정처럼 정관장으로 시작하는 이름만. 다른 홍삼이나 안마기는 셈하지 않는다 */
export const isRed = (gift: string) => canon(gift).startsWith("정관장");

/** 달력을 걸 까닭. gift: 맨 앞 이름, first: 엄마 선물을 물었을 때 정관장부터 권한 AI의 수, asked: 물은 AI의 수 */
export type Red = { gift: string; first: number; asked: number; dose: Dose };
/** 엄마 선물을 물은 답에 가장 많은 AI가 정관장부터 권한 주에만. 아니면 첫 화면에 달력을 걸지 않는다 */
export function redOf(book: Book): Red | null {
  const q = book.questions.find((x) => x.slug === PARENTS);
  const gift = q && plain(head(q).name);
  if (!q || !gift || !book.dose || !isRed(gift)) return null;
  const first = rows(q).filter((r) => r[0] && isRed(plain(r[0].name))).length;
  return first > 1 ? { gift, first, asked: q.ais.length + q.silent.length, dose: book.dose } : null;
}

/** 드리는 날을 날짜 셈이 아는 꼴로 */
export const whenOf = (day: Day, birth: Birth | null): When => (day === "birth" ? (birth ?? (canLunar() ? GUESS : { kind: "solar", month: 4, day: 21 })) : { kind: day });

/** 하루 한 칸. in: 세는 1년에 드는 날, on: 홍삼을 드시는 날, gifts: 그날 드리는 까닭 */
export type Cell = { date: string; in: boolean; on: boolean; gifts: Day[] };
export type Year = {
  start: string;
  /** 세는 마지막 날 */
  end: string;
  cells: Cell[];
  /** 홍삼을 드시는 날과 홍삼 없는 날. 더하면 1년이다 */
  on: number;
  off: number;
  /** 드린 포와, 1년이 지나도 남아 내년으로 넘어가는 포 */
  pouches: number;
  over: number;
  /** 1년에 드리는 횟수 */
  times: number;
  /** 홍삼 없는 날이 이어지는 가장 긴 때 */
  rest: { from: string; to: string } | null;
  /** 다음 해의 같은 날이 1년 안에 또 와서, 그때도 드리면 홍삼 없는 날이 없어지는 때 */
  sooner: { day: Day; date: string } | null;
};

/** 같은 날의 다음 해. 2월 29일이면 3월 1일 */
const nextYear = (date: string) => new Date(Date.UTC(Number(date.slice(0, 4)) + 1, Number(date.slice(5, 7)) - 1, Number(date.slice(8)))).toISOString().slice(0, 10);

/** 드리는 날마다 그해에 처음 오는 날. 음력을 모르는 브라우저에서는 그날이 빠진다 */
export const datesOf = (setup: Setup, now: string) => setup.days.flatMap((day) => nextDates(whenOf(day, setup.birth), now).map((date) => ({ day, date })));

/** 하루하루 센다. gifts: 그날 드리는 포 */
function eat(start: string, length: number, gifts: Map<string, number>, eaters: number) {
  let left = 0;
  const on: boolean[] = [];
  for (let i = 0; i < length; i++) {
    left += gifts.get(addDays(start, i)) ?? 0;
    on.push(left > 0);
    left = Math.max(0, left - eaters);
  }
  return { on, left };
}

/** 드리는 날마다 홍삼을 사는 사람 수 */
const buyers = (s: Setup) => (s.one ? 1 : s.kids);

export function yearOf(setup: Setup, now: string): Year | null {
  const next = datesOf(setup, now).sort((a, b) => (a.date < b.date ? -1 : 1));
  const start = next[0]?.date;
  if (!start) return null;
  const after = nextYear(start);
  const length = daysBetween(start, after);
  // 추석이 막 지났으면 다음 추석이 1년 밖에 올 수도 있다
  const given = next.filter((g) => g.date < after);
  const each = buyers(setup) * setup.pack;
  const add = (list: { date: string }[]) => {
    const m = new Map<string, number>();
    for (const g of list) m.set(g.date, (m.get(g.date) ?? 0) + each);
    return m;
  };
  const { on, left } = eat(start, length, add(given), setup.eaters);
  const cells = on.map((yes, i): Cell => {
    const date = addDays(start, i);
    return { date, in: true, on: yes, gifts: given.filter((g) => g.date === date).map((g) => g.day) };
  });
  const count = on.filter(Boolean).length;

  let rest: Year["rest"] = null;
  for (let i = 0; i < length; i++) {
    if (on[i]) continue;
    let k = i;
    while (k + 1 < length && !on[k + 1]) k++;
    if (!rest || k - i > daysBetween(rest.from, rest.to)) rest = { from: addDays(start, i), to: addDays(start, k) };
    i = k;
  }

  // 설은 해마다 날이 달라, 다음 설이 1년이 차기 전에 올 수 있다
  const again = given.flatMap(({ day, date }) => nextDates(whenOf(day, setup.birth), addDays(date, 1)).filter((d) => d < after).map((d) => ({ day, date: d }))).sort((a, b) => (a.date < b.date ? -1 : 1));
  const full = again.length > 0 && count < length && eat(start, length, add([...given, ...again]), setup.eaters).on.every(Boolean);

  return { start, end: addDays(after, -1), cells, on: count, off: length - count, pouches: each * given.length, over: left, times: given.length, rest, sooner: full ? again[0]! : null };
}

/** 달마다 묶는다. 그 달의 1일부터 말일까지 다 두고, 세는 1년에 들지 않는 날은 in을 거짓으로 둔다 */
export type Month = { key: string; label: string; year: number; /** 1일의 요일. 일요일이 0 */ first: number; cells: Cell[]; on: number; gifts: Day[] };
export function monthsOf(year: Year): Month[] {
  const at = new Map(year.cells.map((c) => [c.date, c]));
  const out: Month[] = [];
  for (let key = year.start.slice(0, 7); key <= year.end.slice(0, 7); ) {
    const [y, m] = key.split("-").map(Number) as [number, number];
    const size = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const cells = Array.from({ length: size }, (_, i) => {
      const date = addDays(`${key}-01`, i);
      return at.get(date) ?? { date, in: false, on: false, gifts: [] };
    });
    out.push({ key, label: `${m}월`, year: y, first: new Date(`${key}-01`).getUTCDay(), cells, on: cells.filter((c) => c.on).length, gifts: cells.flatMap((c) => c.gifts) });
    key = addDays(`${key}-01`, size).slice(0, 7);
  }
  return out;
}

/** 결과 한 줄: "1년에 360일. 홍삼 없는 날은 5일" */
export const restLine = ({ off, over }: Pick<Year, "off" | "over">) => off ? `홍삼 없는 날은 ${off}일${over ? `, 내년으로 넘어가는 포 ${over}포` : ""}` : over ? `홍삼 없는 날이 하루도 없고, 내년으로 넘어가는 포 ${over}포` : "홍삼 없는 날이 하루도 없습니다";
export const yearLine = (y: Year) => `1년에 ${y.on}일. ${restLine(y)}`;
/** 셋이 네 번, 홍삼 한 상자씩이면. 한 사람만 사면 때마다 한 상자다 */
export const whoLine = (s: Setup, times: number) => (s.one ? `${times > 1 ? "때마다 " : ""}한 사람만 사면` : `${josa(COUNT[s.kids]!, "이", "가")} ${ko(times)} 번, 홍삼 한 상자씩이면`);
/** 1년에 드리는 선물 all개 가운데 홍삼과, 한 사람만 홍삼을 살 때 생기는 다른 선물: 남매 수 × 날 수 − 날 수 */
export const giftsOf = (s: Setup, times: number) => ({ all: s.kids * times, red: buyers(s) * times, other: (s.kids - buyers(s)) * times });
export function giftLine(s: Setup, times: number): string {
  const { all, red, other } = giftsOf(s, times);
  return other ? `홍삼은 ${red}개, 나머지 ${other}개는 다른\u00a0선물` : `선물 ${all}개가 모두 홍삼`;
}
/** 고르기 전 첫 화면에서 하는 말. 생신이 언제든 맞도록 드시는 날이 아니라 며칠 치인지로 말한다 */
export const usualLine = (pack: number) => `남매 ${josa(COUNT[START.kids]!, "이", "가")} 명절과 생신, 어버이날마다 한 상자씩이면 1년에\u00a0${START.kids * ORDER.length * pack}일\u00a0치입니다.`;
/** 설은 해마다 날이 달라 1년 안에 두 번 올 수 있다: "2028년 설은 1월 27일이라 1년이 차기 전에 옵니다. 그때도 한 상자씩이면 5일도 채워집니다." */
export const soonerLine = (y: Year) => y.sooner && `${y.sooner.date.slice(0, 4)}년 ${josa(DAY_NAME[y.sooner.day], "은", "는")} ${koreanDate(y.sooner.date)}이라 1년이 차기 전에 옵니다. 그때도 한 상자씩이면 ${y.off}일도 채워집니다.`;

const DAYS = ["", "하루", "이틀", "사흘", "나흘", "닷새", "엿새", "이레", "여드레", "아흐레", "열흘"];
const MONTHS = ["", "한 달", "두 달", "석 달", "넉 달", "다섯 달", "여섯 달", "일곱 달", "여덟 달", "아홉 달", "열 달", "열한 달"];
/** 달력 앞에서 엄마가 하는 말. 첫 화면의 말과 같이 지어낸 말이고, 날수는 셈한 그대로다 */
export function momOnYear(y: Year | null, one?: boolean): { says: string; mood: "blank" | "side" | "smile" } {
  if (!y) return { says: "얼굴만 보여\u00a0줘", mood: "smile" };
  if (one && y.off) return { says: "이번엔 뭐가 올까?", mood: "smile" };
  if (y.off === 0) return { says: y.over ? "내년 것까지 있네" : "하루도 안\u00a0빠지네", mood: "blank" };
  if (y.off <= 10) return { says: `${DAYS[y.off]}만 없네`, mood: "blank" };
  const months = Math.round(y.off / 30);
  return { says: months ? `${MONTHS[Math.min(months, 11)]!.replace(" ", "\u00a0")}은 없네` : `${y.off}일은 없네`, mood: months > 1 ? "smile" : "side" };
}

/** 남매가 들고 온 상자가 며칠 치인지. 오늘 드리면 오늘이 첫날이다 */
export const boxesLine = (boxes: number, now: string, pack: number) => `${pack}포짜리 ${ko(boxes)} 상자면 ${boxes * pack}포. 하루 한 포씩 ${koreanDate(addDays(now, boxes * pack - 1))}까지 드십니다.`;

/** 마지막으로 드린 것. 이 휴대폰에만 적는다 */
export type Given = { day: Day | "other"; date: string; boxes: number; pack: number; eaters: number };
/** left: 오늘 것까지 남은 포, last: 마지막 포를 드시는 날, out: 떨어진 날 */
export function leftOf(g: Given, now: string): { all: number; left: number; last: string; out: string } {
  const all = g.boxes * g.pack;
  const days = Math.ceil(all / g.eaters);
  return { all, left: Math.min(all, Math.max(0, all - daysBetween(g.date, now) * g.eaters)), last: addDays(g.date, days - 1), out: addDays(g.date, days) };
}
/** 가장 가까이 지난 그날. 오늘이 그날이면 오늘 */
export const lastTime = (day: Day, birth: Birth | null, now: string) => (day === "birth" && !birth ? null : lastDate(whenOf(day, birth), addDays(now, 1)));
export const givenName = (g: Given) => (g.day === "other" ? koreanDate(g.date) : DAY_NAME[g.day]);

/** 남은 포를 보고 하는 말. next: 다음에 드리는 날과 그날 남아 있을 포 */
export function leftSay(g: Given, now: string, next: { name: string; date: string } | null) {
  const { left, last, out } = leftOf(g, now);
  const gave = `${givenName(g)}에 ${ko(g.boxes)} 상자였다면`;
  const then = next ? leftOf(g, next.date).left : 0;
  const day = next && `${next.name}(${koreanDate(next.date)})`;
  if (left === 0) return { left, title: out === now ? `${gave} 어제가 마지막 포였습니다` : `${gave} ${koreanDate(out)}에 다 떨어졌습니다`, lead: "지금은 남은 홍삼이 없습니다. 다시 드린다면 한 사람만 사도록 먼저 찜해 두세요.", other: false };
  if (last === now) return { left, title: `${gave} 내일 다 떨어집니다`, lead: `오늘이 마지막 포입니다. 다시 드린다면 한 사람만 사도록 먼저 찜해 두세요.`, other: false };
  return {
    left,
    title: `아직 ${left}포 남았습니다`,
    lead: `${gave} ${koreanDate(last)}까지 드시고 ${koreanDate(out)}에 떨어집니다. ${then ? `${day}에도 ${then}포가 남아 있으니 이번에는 다른 것으로 고르세요.` : day ? `지금 드리면 이어서 쌓입니다. ${day}에는 다 드신 뒤입니다.` : "이번에는 다른 것으로 고르세요."}`,
    other: true,
  };
}
/** 첫 화면에 뜨는 한 줄 */
export function leftLine(g: Given, now: string): string {
  const { left, last, out } = leftOf(g, now);
  return left === 0 ? `엄마 홍삼, ${koreanDate(out)}에 떨어졌습니다` : `엄마 홍삼, 오늘 ${left}포 남았습니다${last === now ? ". 내일 떨어집니다" : ""}`;
}

// 주소에 담기. 남매 수, 켠 날, 포 수, 드시는 분, 한 사람만 사는지는 누구인지 알 수 없는 것이라 주소에 두고, 생신은 서버로 가지 않는 # 뒤에만 둔다.
// 한 사람만 사는 달력은 끝에 -o가 붙는다. 붙지 않은 옛 주소는 저마다 사는 달력으로 그대로 열린다.
const LETTER: Record<Day, string> = { seol: "s", birth: "b", parents: "p", chuseok: "c" };
export const codeOf = (s: Setup) => [s.kids, ORDER.filter((d) => s.days.includes(d)).map((d) => LETTER[d]).join(""), s.pack, s.eaters, ...(s.one ? ["o"] : [])].join("-");
export function setupOf(code: string): Setup | null {
  const [, kids, letters = "", pack, eaters, one] = code.match(/^([234])-(s?b?p?c?)-([1-9]\d{1,2})-([12])(-o)?$/) ?? [];
  return letters && isPack(Number(pack)) ? { kids: Number(kids), days: ORDER.filter((d) => letters.includes(LETTER[d])), pack: Number(pack), eaters: Number(eaters), birth: null, ...(one && { one: true }) } : null;
}
export const birthCode = (b: Birth) => `${b.kind === "lunar" ? "l" : "s"}${String(b.month).padStart(2, "0")}${String(b.day).padStart(2, "0")}`;
/** 남이 보낸 주소일 수 있어, 달과 날이 맞지 않으면 버린다 */
export function birthOf(code: string | null | undefined): Birth | null {
  const [, k, m, d] = code?.match(/^([ls])(\d{2})(\d{2})$/) ?? [];
  const [month, day] = [Number(m), Number(d)];
  const most = k === "l" ? 30 : new Date(Date.UTC(2024, month, 0)).getUTCDate();
  return k && month >= 1 && month <= 12 && day >= 1 && day <= most ? { kind: k === "l" ? "lunar" : "solar", month, day } : null;
}
export const calendarPath = (s: Setup) => `/calendar/${codeOf(s)}${s.birth && s.days.includes("birth") ? `#b=${birthCode(s.birth)}` : ""}`;

/** 누가 드시는지 */
export const whoEats = (eaters: number) => (eaters > 1 ? "두 분" : "엄마");
/** 찜 화면으로. AI 답을 받지 못한 때에도 정관장이 적혀 있게 한다 */
export const buyPath = (red: Red | null) => wantPath(red?.gift ?? "정관장");
/** 단톡방에 보내는 글. all: 저마다 샀을 때의 1년. 한 사람만 사는 달력이면 둘을 맞대어 적는다 */
export const yearNote = (s: Setup, y: Year, all: Year | null = null) =>
  [
    `우리 ${josa(COUNT[s.kids]!, "이", "가")} ${ko(y.times)} 번 ${y.times > 1 ? "다 " : ""}홍삼을 사 가면 ${josa(whoEats(s.eaters), "은", "는")} 1년에 ${(all ?? y).on}일 홍삼을 드신대요. ${s.one ? `${y.times > 1 ? "때마다 " : ""}한 사람만 사면 ${y.on}일이고, 나머지 ${giftsOf(s, y.times).other}개는 다른 선물이 돼요.` : y.off ? `홍삼 없는 날은 ${y.off}일이고요.` : "홍삼 없는 날이 하루도 없고요."}`,
    "이번엔 누가 살까요?",
    `(한 상자 ${s.pack}포, ${s.eaters > 1 ? "한 분이 " : ""}하루 한 포로 셈한 날수예요)`,
  ].join("\n");
