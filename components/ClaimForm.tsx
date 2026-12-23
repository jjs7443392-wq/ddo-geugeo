"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { find } from "@/lib/find";
import { blockOf, live, MAX_CLAIMS, sameGift, TEXT, type Plan } from "@/lib/plan";
import { plain } from "@/lib/shape";
import { saveMyName } from "@/lib/store";
import { topic } from "@/lib/verdict";
import { giftPath, josa } from "@/lib/words";
import { Bricks } from "./Bricks";
import { From } from "./From";
import { useNames } from "./Search";

/** 식구 누가 봐도 같은 사람인 이름만 둔다. "나"나 "누나"는 보는 사람마다 다르다. */
const WHO = ["첫째", "둘째", "셋째", "막내", "며느리", "사위", "손주"];
const OTHER = "직접 쓰기";

export function ClaimForm({ plan, me, want, quiet, onAdd }: { plan: Plan; me: string; want: string; /** 이미 찜했으면 보내기가 먼저라 이 단추는 눌러 둔다 */ quiet?: boolean; onAdd: (who: string, gift: string) => void }) {
  const [who, setWho] = useState<string | null>(null);
  const [custom, setCustom] = useState("");
  const [gift, setGift] = useState(want);
  const [ask, setAsk] = useState(false);
  const whoBox = useRef<HTMLSelectElement>(null);
  const giftBox = useRef<HTMLInputElement>(null);
  const { names, topics, week } = useNames();
  const typed = gift.trim();
  const found = useMemo(() => find(names, typed, 4), [names, typed]);
  const best = found.find((e) => sameGift(e.name, typed));
  const asked = topics.find((t) => t.slug === best?.q);

  const picked = who ?? (me && !WHO.includes(me) ? OTHER : me);
  const name = (picked === OTHER ? custom || (WHO.includes(me) ? "" : me) : picked).trim();
  const block = typed ? blockOf(plan, typed) : null;
  const full = live(plan).length >= MAX_CLAIMS;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (full) return;
    if (!typed) return giftBox.current?.focus();
    if (!name) {
      setAsk(true);
      return whoBox.current?.focus();
    }
    setAsk(false);
    onAdd(name, typed);
    setGift("");
  }

  return (
    <form className="claim" onSubmit={submit}>
      <div className="row">
        <select ref={whoBox} aria-label="누가" aria-invalid={(ask && !name) || undefined} value={picked} onChange={(e) => { setWho(e.target.value); if (e.target.value !== OTHER) saveMyName(e.target.value); }}>
          {!picked && <option value="">누가?</option>}
          {[...WHO, OTHER].map((w) => <option key={w}>{w}</option>)}
        </select>
        <input ref={giftBox} aria-label="찜할 선물" placeholder="찜할 선물" value={gift} onChange={(e) => setGift(e.target.value)} maxLength={TEXT} autoComplete="off" />
        <button type="submit" className={quiet && !typed ? "sub" : "main"} disabled={full}>찜하기</button>
      </div>
      {picked === OTHER && <input aria-label="이름" placeholder="식구들이 부르는 이름 (예: 준이 아빠)" value={custom} onChange={(e) => setCustom(e.target.value)} maxLength={12} />}
      {full && <p className="say">한 목록에는 {MAX_CLAIMS}개까지 넣을 수 있습니다.</p>}
      {ask && !name && <p className="say bad" role="alert">누가 사는지 골라 주세요. 식구들 화면에 그 이름으로 보입니다.</p>}
      {block?.why === "taken" ? (
        <p className="say bad" role="status">
          {josa(block.by.who, "이", "가")} 이미 {josa(block.by.gift, "을", "를")} 찜했습니다.{" "}
          <Link href={found[0] ? `${giftPath(found[0].slug, found[0].q)}#alone` : "/q/products-best-general-2#alone"}>다른 선물 고르기</Link>
        </p>
      ) : block?.why === "before" ? (
        <p className="say bad" role="status">{block.past.year}년에 이미 드린 선물입니다.</p>
      ) : best ? (
        <p className="say" role="status"><Bricks said={best.said} asked={best.asked} first={best.first} /> {asked && `“${topic(asked.text)}” 답에서 `}{best.first > 1 ? `AI ${best.first}곳이 맨 먼저 권한 이름입니다. 다른 식구도 들었을 수 있으니 빨리 알리세요.` : `AI ${best.asked}곳 가운데 ${best.said}곳이 말한 이름입니다.`} <From slug={best.q} week={week} /></p>
      ) : null}
      {typed && found.length > 0 && !best && (
        <p className="examples">{found.map((e) => <button type="button" key={e.slug} onClick={() => setGift(plain(e.name))}>{plain(e.name)}</button>)} <From slug={found[0]!.q} week={week} /></p>
      )}
    </form>
  );
}
