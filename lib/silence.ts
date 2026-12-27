import type { RawResults } from "./shape";

/**
 * 선물을 물은 AI 답에 "다른 식구도 같은 걸 살 수 있다"는 말이 있는지 센다.
 *
 * 1. 답을 문장으로 나눈다.
 * 2. 겹친다는 말, 이미 있다는 말, 형제를 가리키는 말, 누구와 의논하라는 말이 든 문장을 모두 고른다. 넉넉히 고른다.
 * 3. 고른 문장이 무엇의 겹침인지 가른다. 사람 사이의 겹침이면 people, 물건 이야기면 그 갈래.
 * 4. 어느 쪽인지 규칙으로 못 가르면 unsure로 남긴다. 하나라도 남으면 화면은 0편이라고 쓰지 않고 그 문장을 보여 준다.
 */
export type Talk =
  /** 다른 식구나 손님도 같은 걸 살 수 있다 */
  | "people"
  /** 형제가 함께 돈을 모아 산다 */
  | "fund"
  /** 받는 분이 이미 가진 물건과 겹친다 */
  | "have"
  /** 먹는 약이나 영양제의 성분과 겹친다 */
  | "body"
  /** 세트 안의 색이나 구성이 겹친다 */
  | "set"
  /** 겹쳐서 하는 목걸이나 옷 */
  | "wear"
  /** 규칙이 가르지 못한 말 */
  | "unsure";
/** care: 겹칠 수 있으니 확인하거나 피하라는 말. "이미 쓰는 크림이 떨어졌을 때"처럼 낱말만 같은 문장과 가른다 */
export type Line = { slug: string; ai: string; text: string; talk: Talk; care?: boolean };
/** read: 읽은 답의 수, asked: 그 답이 나온 질문의 수, reads: 질문마다 읽은 답의 수 */
export type Reading = { read: number; asked: number; lines: Line[]; reads: Record<string, number> };

/** 겹친다는 말 */
const TWICE = /겹[치칠쳐쳤친칩침]|중복|똑같은 (선물|것|걸|거|제품|물건|상자)|같은 (선물|것|걸|거|물건|제품|상품|브랜드|세트|종류)[을를]?\s*(또|미리|이미)?\s*(사|살|샀|산|준비|고르|고른|고를|골랐|주문|받|드리|드릴|보내)|여러 개[가를]? (들어|받|생기)|또 받/;
/** 겹친다고 하지 않고 돌려 하는 말: "선물이 몰리니", "화분은 워낙 많이 들어오니" */
const CROWD = /몰리[니기는면고며]|몰린다|몰려|쏠리|쏠려|(많이|여럿|여러 개)(들)? 들어(오|올|와)/;
/** 식구끼리 미리 나누거나 정하라는 말. 함께 먹고 노는 이야기는 뺀다 */
const SPLIT = /(형제|자매|남매|가족|식구|자녀)[가-힣]*( \S+){0,2} (나누|나눠|나눈|이야기|얘기|말을? 맞|정하|정해|조율)/;
const SHARE = /(나누|나눠)[가-힣]* (먹|마시|즐|놀|쓰|쓸|드시)/;
/** 겹치는 것을 걱정하는 말 */
const DOUBLE = /겹[치칠]|중복/;
const CARE = /확인|체크|주의|조심|피하|피해|수 있으니|수도 있으니/;
/** 이미 있다는 말. "이미 다른 피규어를 가지고"처럼 사이에 두 낱말까지 끼어도 고른다 */
const ALREADY = /이미 (\S+ ){0,2}(가지|갖|있|쓰|쓸|사용|보유|드시|복용|받|사[ 는서다]|샀|산 |준비|맞춘|맞췄|누가|누군|많)/;
/** 누가 먼저 드렸다는 말일 수 있는 것 */
const GIVEN = /이미 (\S+ ){0,2}(받|사[ 는서다]|샀|산 |준비|누가|누군)/;
/** 형제와, 남매의 짝까지 */
const KIN = /(?<![가-힣])형(이|과|도|은|을|이랑|한테|에게)(?![가-힣])|형제|자매|남매|오누이|누나|언니|오빠|형님|동생|며느리|사위|시누이|올케|처남|처제|친척|식구/;
/** 나 말고 선물을 살 수 있는 사람 */
const OTHERS = /다른 (가족|자녀|자식|사람|분|이|손님|하객|지인|친구)|가족(들)?(끼리|과|이|에게|한테| 사이| 중)|누군가|누가 |서로|여러 (사람|명|분)(이|께서|들이)|주변/;
/** 사기 전에 말을 맞추라는 말 */
const TELL = /확인|상의|의논|물어|여쭤|여쭙|조율|맞춰 보|나눠 맡|미리 말|미리 알|공유/;
const BUY = /사(다|는|서|면|고|지|려|기|야)|살 |산 |샀|준비|고르|고른|골라|골랐|주문/;
/** 형제가 받는 사람이거나 함께 쓰는 사람인 말: "동생에게 주기 좋은", "형제가 함께 노는" */
const RECEIVES = /(에게|한테|께) (주|드|선물)|선물하기 좋|(함께|같이) (놀|즐|쓰|먹|마시|보|사용|나누)/;

/** 한집에 사는 이야기: "어린 동생이 함께 사는지", "같이 사는 가족". 사는(買) 말로 세지 않게 뺀다 */
const LIVE = /(함께|같이) (사는지|사시는|살고|살아|사는 (가족|식구|동생|형제|자매|아이|분|사람|집))\S*/g;
const FUND = /돈을? 모|함께 모|모아|공동|(함께|같이) (사|살|준비|구매)|보태|나눠 내/;
const WEAR = /겹쳐\s*(하|차|끼|입|두르|매|착용|바르|쌓|걸|신)|레이어/;
const BODY = /성분|영양제|약(과|이|을|은|의|\s)|처방약|복용|지병|드시는/;
const HAVE = /이미 (\S+ ){0,2}(가지|갖|있|쓰|쓸|사용|보유|많|맞춘|맞췄)|가지고 있|갖고 있|집에 있|평소 (쓰|사용)/;
const SET = /색|컬러|\d+종|세트|구성|랜덤|가챠|뽑기|피규어|디자인|무늬/;

/** 문장 하나를 가른다. 고를 말이 없으면 null */
export function talkOf(line: string): Talk | null {
  const s = line.replace(LIVE, "");
  const [twice, already, kin, others, tell] = [TWICE, ALREADY, KIN, OTHERS, TELL].map((re) => re.test(s)) as [boolean, boolean, boolean, boolean, boolean];
  const giver = kin || others;
  if (kin && FUND.test(s) && !twice) return "fund";
  // 겹쳐 하는 목걸이는 사람 이야기가 나와도 겹치는 선물이 아니다
  if (twice && WEAR.test(s)) return "wear";
  if (twice && giver) return "people";
  if (already && giver && BUY.test(s)) return "people";
  // "이미 받으셨을 수 있다"는 누가 드렸다는 말일 수 있다
  if (GIVEN.test(s)) return "unsure";
  if (twice || already) return BODY.test(s) ? "body" : HAVE.test(s) ? "have" : SET.test(s) ? "set" : "unsure";
  if (giver && tell) return "unsure";
  if (CROWD.test(s) || (SPLIT.test(s) && !SHARE.test(s))) return "unsure";
  // 형제가 무엇을 산다는 말만 남긴다. "친척 선물, 3만 원대" 같은 받는 사람 이름표는 고르지 않는다
  return kin && BUY.test(s) && !RECEIVES.test(s) ? "unsure" : null;
}

/** 답을 문장으로. 표는 한 줄을 한 문장으로 보고, 꾸밈과 각주를 뗀다. */
export const sentences = (text: string): string[] =>
  text
    .replace(/\[((?:\[[^\]]*\]|[^[\]])*)\]\(\S*?\)/g, "$1")
    .replace(/\*\*|`|\\/g, "")
    .replace(/[ \t]*(\[\d+(,\s*\d+)*\][ \t]*)+/g, " ")
    .replace(/\s*_[A-Za-z0-9_-]{12,}/g, "")
    .split(/\n+/)
    .map((l) => (l.includes("|") ? l.split("|").map((c) => c.trim()).filter(Boolean).join(", ") : l))
    .flatMap((l) => l.split(/(?<=[다요죠오][.!?]\)?)\s+/))
    .map((l) => l.replace(/^[\s\-•*#>:]+|^\s*\d+[.)]\s+/g, "").trim())
    .filter((l) => l.length > 5);

/** 겹칠 수 있으니 확인하거나 피하라고 한 문장인지 */
export const caresFor = (s: string) => DOUBLE.test(s) && CARE.test(s);

/** 답을 모두 읽고 고른 문장을 모은다. label: AI의 부르는 이름 */
export function readAll(raws: RawResults[], label: (id: string, name: string) => string): Reading {
  const lines: Line[] = [];
  const reads: Record<string, number> = {};
  let read = 0;
  for (const raw of raws)
    for (const r of raw.responses) {
      if (r.status !== "ok" || !r.response_text?.trim()) continue;
      read++;
      reads[raw.question.slug] = (reads[raw.question.slug] ?? 0) + 1;
      const ai = label(r.model_id, raw.models.find((m) => m.model_id === r.model_id)?.name ?? r.model_id);
      const seen = new Set<string>();
      for (const text of sentences(r.response_text)) {
        const talk = talkOf(text);
        if (!talk || seen.has(text)) continue;
        seen.add(text);
        lines.push({ slug: raw.question.slug, ai, text: text.length > 220 ? `${text.slice(0, 220).trimEnd()}…` : text, talk, ...(caresFor(text) && { care: true }) });
      }
    }
  return { read, asked: Object.keys(reads).length, lines, reads };
}

/** 그 말을 한 답의 수. 한 답에 두 번 나와도 한 편이다. */
export const answersOf = (r: Pick<Reading, "lines">, ...talks: Talk[]) => new Set(r.lines.filter((l) => talks.includes(l.talk)).map((l) => `${l.slug} ${l.ai}`)).size;
/** 0편이라고 써도 되는지: 사람 사이의 겹침이 없고, 못 가른 문장도 없을 때만 */
export const silent = (r: Reading) => r.read > 0 && answersOf(r, "people", "unsure") === 0;
/** 질문 하나의 답만 */
export const readingOf = (r: Reading, slug: string): Line[] => r.lines.filter((l) => l.slug === slug);
