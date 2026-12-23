import { answersOf, silent, type Line, type Reading, type Talk } from "@/lib/silence";
import { ASK } from "@/lib/questions";
import type { Question } from "@/lib/types";
import { topic } from "@/lib/verdict";
import { genrankQuestion, josa, ko, koreanDate } from "@/lib/words";

/** 물건 이야기인 갈래를 부르는 말 */
const THING: Partial<Record<Talk, string>> = { have: "이미 가진 물건", set: "뽑기나 세트에 든 것", body: "드시는 약과 영양제", wear: "겹쳐 하는 목걸이" };
const TAG: Record<Talk, string> = { people: "다른 식구나 손님과 겹침", unsure: "규칙이 가르지 못함", fund: "형제가 함께 돈을 모음", have: THING.have!, body: THING.body!, set: THING.set!, wear: THING.wear! };
const ORDER: Talk[] = ["people", "unsure", "have", "set", "body", "wear", "fund"];

type Props = { reading: Reading; questions: Pick<Question, "slug" | "text">[]; week: string };

/** 첫 화면의 말이 어디서 나왔는지. 답 원문을 모두 읽고, 겹칠까 봐 걱정한 답이 무엇을 걱정했는지 센다. 뜻을 가르지 못한 문장이 있으면 0이라고 쓰지 않는다. */
export function Nobody({ reading, questions, week }: Props) {
  const { read, asked, lines, reads } = reading;
  if (!read) return null;
  const zero = silent(reading);
  const [people, unsure, fund] = [answersOf(reading, "people"), answersOf(reading, "unsure"), answersOf(reading, "fund")];
  // 겹칠 수 있으니 확인하거나 피하라고 한 답만. 낱말만 같은 문장은 접어 둔 근거에 둔다
  const cares = lines.filter((l) => l.care && THING[l.talk]);
  const kinds = (["have", "set", "body", "wear"] as const).map((t) => ({ t, n: answersOf({ lines: cares }, t) })).filter((k) => k.n);
  const worried = answersOf({ lines: cares }, "have", "set", "body", "wear");
  const parents = Object.entries(reads).reduce((n, [slug, c]) => n + (ASK[slug] ? c : 0), 0);
  const sort = (a: Line, b: Line) => ORDER.indexOf(a.talk) - ORDER.indexOf(b.talk);
  const shown = (zero ? cares : lines.filter((l) => l.talk === "people" || l.talk === "unsure")).sort(sort);
  // 위에서 말한 형제 이야기가 먼저 보이게
  const others = lines.filter((l) => !shown.includes(l)).sort((a, b) => Number(b.talk === "fund") - Number(a.talk === "fund") || sort(a, b));
  // 답 한 편이 종이 한 장
  const slips = [...Array<string>(people + unsure).fill("red"), ...Array<string>(worried).fill("ochre"), ...Array<undefined>(Math.max(0, read - people - unsure - worried))];
  const title = zero
    ? worried
      ? `AI가 겹칠까 봐 걱정한 답은 ${worried}편, 모두 물건 이야기였습니다`
      : `다른 식구도 같은 걸 살 수 있다고 알려 준 답은 ${read}편 가운데 0편입니다`
    : unsure
      ? "다른 식구와 겹칠 수 있다는 말인지 직접 봐 주셔야 할 문장이 있습니다"
      : `다른 식구도 같은 걸 살 수 있다고 알려 준 답은 ${read}편 가운데 ${people}편입니다`;

  return (
    <section className="nobody" id="nobody">
      <h2>{title}</h2>
      <p>
        {kinds.length > 0 && zero && `${kinds.map((k) => `${THING[k.t]} ${k.n}편`).join(", ")}입니다. `}
        {zero && `다른 식구도 같은 걸 살 수 있으니 물어보라는 답은 ${read}편 가운데 0편입니다. `}
        {koreanDate(week)} 주의 답입니다. <a href="#asked">물은 질문 {asked}개 보기</a>
      </p>
      <div className="slips" role="img" aria-label={`답 ${read}편을 종이 한 장씩으로 놓았습니다. 다른 식구와 겹친다는 답 ${people}장, 물건이 겹칠까 봐 걱정한 답 ${worried}장${unsure ? `, 가르지 못한 답 ${unsure}장` : ""}`}>
        {slips.map((t, i) => <i key={i} data-on={t} />)}
      </div>
      <p className="fine">
        종이 한 장이 답 한 편입니다. {worried > 0 && "황토색 종이는 물건이 겹칠까 봐 걱정한 답입니다."}{!zero && " 빨간 종이는 다른 식구와 겹친다는 답과, 그런 말인지 가르지 못한 답입니다."}
      </p>
      {shown.length > 0 && (
        <details className="worry" open={!zero}>
          <summary>{zero ? `그 ${ko(worried)} 편이 한 말 보기` : "이런 문장이 있었습니다"}</summary>
          <ul>{shown.map((l) => <Said key={l.slug + l.ai + l.text} line={l} questions={questions} week={week} />)}</ul>
        </details>
      )}
      <details id="asked">
        <summary>세는 법과 물은 질문 {asked}개 보기</summary>
        <p>‘겹치다, 중복, 같은 걸 사다, 이미 있다’ 같은 말이나 형제, 식구, 다른 사람을 가리키는 말이 든 문장을 넉넉히 고른 뒤, 사람끼리 겹치는 이야기인지 물건 이야기인지 규칙으로 갈랐습니다. 고른 문장 가운데 하나라도 뜻이 분명하지 않으면 없었다고 쓰지 않고 그 문장을 보여 줍니다. 돌려 말해서 고르지 못한 문장이 있을 수 있습니다. 새 주의 답이 나오면 다시 셉니다.</p>
        {zero && parents > 0 && parents < read && <p>엄마 선물을 물은 답 {parents}편만 봐도, 다른 선물까지 {read}편을 봐도 물어보라는 답은 0편입니다.{fund > 0 && ` 형제를 말한 답은 ${fund}편으로, 함께 돈을 모아 사라는 말이었습니다.`}</p>}
        {fund > 0 && !(zero && parents > 0 && parents < read) && <p>형제를 말한 답은 {fund}편으로, 함께 돈을 모아 사라는 말이었습니다.</p>}
        <h3>답을 읽은 질문</h3>
        <ul className="asked-list">{questions.filter((q) => reads[q.slug]).map((q) => <li key={q.slug}><a href={genrankQuestion(q.slug)} target="_blank" rel="noreferrer">{topic(q.text)}</a> <small>답 {reads[q.slug]}편</small></li>)}</ul>
        {others.length > 0 && (
          <>
            <h3>낱말이 걸려 읽었지만 겹칠 걱정은 아닌 문장 {others.length}개</h3>
            <ul>{others.map((l) => <Said key={l.slug + l.ai + l.text} line={l} questions={questions} week={week} tag />)}</ul>
          </>
        )}
      </details>
    </section>
  );
}

function Said({ line, questions, week, tag }: { line: Line; questions: Props["questions"]; week: string; tag?: boolean }) {
  const text = questions.find((q) => q.slug === line.slug)?.text;
  return (
    <li>
      {tag && <b>{TAG[line.talk]}</b>}
      <q>{line.text}</q>
      <small>{line.ai}, {koreanDate(week)} 주</small>
      <a className="src" href={genrankQuestion(line.slug)} target="_blank" rel="noreferrer">{text ? `“${topic(text)}”${josa(topic(text), "을", "를").slice(topic(text).length)} 물은 답` : "GenRank.com 원래 답"}</a>
    </li>
  );
}
