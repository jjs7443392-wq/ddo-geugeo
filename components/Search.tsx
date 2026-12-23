"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import { isLate, search, type Entry, type Hit, type Topic } from "@/lib/find";
import { plain } from "@/lib/shape";
import { topic } from "@/lib/verdict";
import { genrankQuestion, giftPath, josa, koreanDate } from "@/lib/words";
import { Bricks } from "./Bricks";
import { ClaimButton } from "./ClaimButton";

/** late: 이 주의 답을 받지 못한 질문의 갈래 말 */
type Names = { week: string; names: Entry[]; topics: Topic[]; late: string[] };
let kept: { until: number; got: Promise<Names> } | null = null;
/** 이름 목록은 한 시간 동안 돌려쓴다. 오래 열어 둔 창도 새 주의 답으로 바뀌고, 실패하면 다음에 다시 받는다. */
function loadNames(): Promise<Names> {
  if (kept && Date.now() < kept.until) return kept.got;
  const got = fetch("/names", { signal: AbortSignal.timeout(12_000) }).then((r) => (r.ok ? (r.json() as Promise<Names>) : Promise.reject(new Error(String(r.status)))));
  kept = { until: Date.now() + 3_600_000, got };
  got.catch(() => void (kept = null));
  return got;
}

type State = "loading" | "ready" | "failed";

export function useNames() {
  const [{ week, names, topics, late }, setNames] = useState<Names>({ week: "", names: [], topics: [], late: [] });
  const [state, setState] = useState<State>("loading");
  const [again, setAgain] = useState(0);
  useEffect(() => {
    let on = true;
    setState("loading");
    loadNames().then(
      (got) => on && (setNames(got), setState("ready")),
      () => on && setState("failed"),
    );
    return () => void (on = false);
  }, [again]);
  return { week, names, topics, late, state, retry: () => setAgain((n) => n + 1) };
}

const hrefOf = (h: Hit) => (h.kind === "gift" ? giftPath(h.entry.slug, h.entry.q) : `/q/${encodeURIComponent(h.topic.slug)}`);

export function Search({ label = "지금 사려는 선물", examples = [] }: { label?: string; examples?: { name: string; slug: string; q: string }[] }) {
  const id = useId();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [asked, setAsked] = useState("");
  const [going, go] = useTransition();
  const { week, names, topics, late, state, retry } = useNames();
  const found = useMemo(() => search(names, topics, text), [names, topics, text]);
  const typed = text.trim();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!typed) return input.current?.focus();
    setAsked(typed);
    const best = found[0];
    if (best) go(() => router.push(hrefOf(best)));
  }

  return (
    <form className="search" onSubmit={submit} role="search">
      <label htmlFor={id}>{label}</label>
      <div className="field">
        <input ref={input} id={id} value={text} onChange={(e) => setText(e.target.value)} placeholder="설화수, 와인, 안마기" autoComplete="off" enterKeyHint="search" maxLength={40} />
        <button type="submit" disabled={going}>{going ? "여는 중" : "겹치는지 보기"}</button>
      </div>
      {typed && found.length > 0 && (
        <ul className="found">
          {found.map((h) => {
            const it = h.kind === "gift" ? h.entry : h.topic;
            return (
              <li key={h.kind + it.slug}>
                <Link href={hrefOf(h)}>
                  <span>{h.kind === "gift" ? plain(h.entry.name) : <>{topic(h.topic.text)} <small>모아 보기</small></>}</span>
                  <Bricks said={it.said} asked={it.asked} first={it.first} />
                </Link>
                <a className="src" href={genrankQuestion(h.kind === "gift" ? h.entry.q : h.topic.slug)} target="_blank" rel="noreferrer" aria-label={`GenRank.com에서 ${h.kind === "gift" ? plain(h.entry.name) : topic(h.topic.text)} 원래 답 보기`}>원래 답</a>
              </li>
            );
          })}
          <li className="fine">GenRank.com {koreanDate(week)} 주의 답입니다.</li>
        </ul>
      )}
      <Say state={state} typed={typed} found={found.length} asked={asked === typed} week={week} late={late} retry={retry} />
      {!typed && examples.length > 0 && (
        <p className="examples">
          {examples.map((e) => <Link key={e.slug} href={giftPath(e.slug, e.q)}>{e.name}</Link>)}
        </p>
      )}
    </form>
  );
}

type SayProps = { state: State; typed: string; found: number; /** 적은 그대로 '겹치는지 보기'까지 눌렀는지 */ asked: boolean; week: string; late: string[]; retry?: () => void };
/** 찾는 중, 받지 못함, 찾아도 없음을 그 자리에서 알린다. 없다는 말에는 늘 다음에 할 일을 붙인다. */
export function Say({ state, typed, found, asked, week, late, retry }: SayProps) {
  if (!typed) return null;
  if (state === "loading") return <p className="say" role="status">AI 답을 펼치는 중입니다.</p>;
  if (state === "failed")
    return (
      <div className="say" role="alert">
        <p>이름 목록을 받지 못해 겹치는지 아직 모릅니다. <button type="button" className="link" onClick={retry}>다시 받기</button></p>
        <ClaimButton gift={typed} occasion="누구에게나" />
      </div>
    );
  if (found > 0) return null;
  if (!asked) return <p className="say">아직 맞는 이름이 없습니다. 다 적고 ‘겹치는지 보기’를 누르세요.</p>;
  return (
    <div className="say" role="status">
      <p>
        {isLate(late, typed)
          ? `${koreanDate(week)} 주에는 ${josa(typed, "을", "를")} 물은 답을 받지 못해 겹치는지 셀 수 없습니다.`
          : `${koreanDate(week)} 주에 모은 선물 이름에서 ${josa(typed, "은", "는")} 찾지 못했습니다.${late.length ? ` 선물 질문 ${late.length}개는 이 주의 답을 받지 못해 빠져 있습니다.` : ""}`}{" "}
        그래도 식구끼리는 겹칠 수 있으니 찜해서 알려 두세요.
      </p>
      <ClaimButton gift={typed} occasion="누구에게나" />
    </div>
  );
}
