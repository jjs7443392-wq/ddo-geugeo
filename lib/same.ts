/** 같은 것을 부르는 다른 말. AI는 영문으로 적고 사람은 한글로 찾는 이름이 많아 맨 앞의 말로 모은다. */
const SAME = `안마기 마사지기
금전수 돈나무
gucci 구찌
hermes 에르메스
dior 디올
burberry 버버리
chanel 샤넬
maxmara 막스마라
toryburch 토리버치
coach 코치
cartier 까르띠에 카르티에
helenkaminski 헬렌카민스키
swarovski 스와로브스키
stonehenge 스톤헨지
didierdubot 디디에두보
jestina j.estina 제이에스티나
lloyd 로이드
thehistoryofwhoo 더히스토리오브후 더후 후
esteelauder 에스티로더
iope 아이오페
hanyul 한율
aestura 에스트라
drg dr.g 닥터지
nonfiction 논픽션
godiva 고디바
neuhaus 노이하우스
osulloc 오설록
ballantines ballantine's 발렌타인
chivasregal 시바스리갈
monkeyshoulder 몽키숄더
wildturkey 와일드터키
lego 레고
nendoroid 넨도로이드
송월타올 송월타월
genshinimpact 원신
sanrio 산리오
samsung 삼성
galaxy 갤럭시
apple 애플
airpods 에어팟
nintendo 닌텐도
xiaomi 샤오미
anker 앤커
dyson 다이슨
marshall 마샬
lexon 렉슨
parker 파커
waterman 워터맨
jetstream 제트스트림
lamy 라미
skechers 스케쳐스`
  .split("\n")
  .flatMap((line) => {
    const [base = "", ...others] = line.split(" ");
    return others.map((other) => [other, base] as const);
  })
  .sort((a, b) => b[0].length - a[0].length);
const BASE = new Map(SAME);
const MOST = 5;
/** 브랜드 이름으로 시작하지만 그 브랜드가 아닌 낱말 */
const OTHER = /^(애플(망고|민트|파이|주스|잼|수박|사이다|티)|발렌타인데이|라미네이트|코치(님|진)|삼성(동|역|출판사))/;
/** 겉옷도 파카라서, 필기구 이름과 함께 적었을 때만 파커로 본다 */
const PEN = /펜|만년필|조터|소네트|어번|벡터|듀오폴드|^im$/;

/** 영문자 위아래에 붙은 점과 기호를 뗀다: è → e */
export const bare = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC");

/** "삼성갤럭시A37"처럼 붙여 적은 낱말은 앞에서부터 바꾼다 */
function glued(w: string): string {
  const pair = OTHER.test(w) ? undefined : SAME.find(([other]) => other.length > 1 && w.startsWith(other));
  return pair ? pair[1] + glued(w.slice(pair[0].length)) : w;
}

/** 적힌 그대로의 낱말. 기호만 뗀다. */
const cut = (s: string) => bare(s).toLowerCase().replace(/[’'.]/g, "").split(/[\s·・\-_()]+/).filter(Boolean);

/** 다르게 부르는 말은 하나로 모은다. 낱말 가운데 글자는 바꾸지 않는다: 파인애플은 애플이 아니다. */
function gather(words: string[]): string[] {
  const pen = words.some((w) => PEN.test(w));
  const out: string[] = [];
  for (let i = 0; i < words.length; ) {
    // "더 히스토리 오브 후"처럼 띄어 적은 이름은 이어 붙여 본다
    let n = Math.min(MOST, words.length - i);
    while (n > 0 && !BASE.has(words.slice(i, i + n).join(""))) n--;
    if (n > 0) {
      out.push(BASE.get(words.slice(i, i + n).join(""))!);
      i += n;
      continue;
    }
    const w = words[i++]!;
    out.push(glued(pen && w.startsWith("파카") ? w.replace("파카", "파커") : w));
  }
  return out;
}

const BRANDS = new Set(BASE.values());
/** 첫 낱말이어도 브랜드가 아닌 말 */
const PLAIN = /^(프리미엄|고급|선물|수제|국내산|호텔|천연|명품|안마기)/;
/**
 * 적힌 이름은 달라도 브랜드가 같은 것들. "삼성 갤럭시 A37"과 "갤럭시 A18"은 갤럭시로 묶인다.
 * 첫 낱말이 같거나, 앞의 두 낱말에 아는 브랜드가 함께 있을 때만 같다고 본다. at은 그 자리들
 */
export function sameBrand(list: string[]): { name: string; at: number[] } | null {
  const at = new Map<string, number[]>();
  list.forEach((n, i) => {
    for (const w of new Set(wordsOf(n).slice(0, 2).filter((w, k) => !PLAIN.test(w) && (k === 0 || BRANDS.has(w))))) at.set(w, [...(at.get(w) ?? []), i]);
  });
  const [best] = [...at].filter(([, where]) => where.length > 1).sort((a, b) => b[1].length - a[1].length);
  if (!best) return null;
  const [word, where] = best;
  const spoken = SAME.find(([other, base]) => base === word && /[가-힣]/.test(other))?.[0];
  return { name: spoken ?? list[where[0]!]!.split(/\s+/)[0]!, at: where };
}

const seen = new Map<string, { words: string[]; line: string; raw: string }>();
/** 찜 화면은 이름 칠백 개를 글자를 칠 때마다 견주므로 한 번 나눈 것은 돌려쓴다 */
function read(s: string) {
  const have = seen.get(s);
  if (have) return have;
  if (seen.size > 4000) seen.clear();
  const written = cut(s);
  const words = gather(written);
  const out = { words, line: words.join(""), raw: written.join("") };
  seen.set(s, out);
  return out;
}
export const wordsOf = (s: string) => read(s).words;
/** 이름을 견주기 좋게 띄어쓰기와 기호 없이 한 줄로 */
export const canon = (s: string) => read(s).line;
/**
 * 적힌 글자가 띄어쓰기만 다르거나, 한쪽이 다른 쪽의 앞부분인지. "유니제트스트림"처럼 뒤에 든 브랜드를 나누지 못한 이름을 여기서 잡는다.
 * 짧은 쪽이 브랜드 이름뿐이면 믿지 않는다: 애플과 애플망고는 다르다.
 */
export function sameLetters(a: string, b: string): boolean {
  const [x, y] = [read(a).raw, read(b).raw];
  const short = x.length < y.length ? x : y;
  return x === y || (short.length > 1 && !BASE.has(short) && x.startsWith(short) && y.startsWith(short));
}

/** 토씨가 붙은 문장에서 이름을 찾을 때. 낱말 속까지 바꾼다. */
export function loose(s: string): string {
  let out = bare(s).toLowerCase().replace(/[\s·・\-_’()]/g, "");
  for (const [other, base] of SAME) if (other.length > 1) out = out.replaceAll(other, base);
  return out.replace(/['.]/g, "");
}

/** 찾을 때만 한 갈래로 보는 말. 안마의자와 마사지건은 겹치는 선물이 아니다. */
export const KIND_OF: Record<string, string> = { 안마의자: "안마기", 마사지건: "안마기" };
