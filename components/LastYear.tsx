"use client";

import { useState } from "react";
import { TEXT } from "@/lib/plan";
import { josa } from "@/lib/words";

type Props = { gift: string | null; chips: string[]; /** 드린 선물에 적었는지. 누구 목록인지 헷갈리면 적지 않는다 */ kept: boolean; onPick: (gift: string | null) => void };

/** 지난번에 드린 선물을 물어 새로 잰 답과 맞댄다. 고르면 드린 선물로도 적어 둔다 */
export function LastYear({ gift, chips, kept, onPick }: Props) {
  const [own, setOwn] = useState<string | null>(null);
  if (gift)
    return (
      <p className="last" role="status">
        {kept ? `작년 선물로 ${josa(gift, "을", "를")} 적어 두었습니다. 내년에도 맞대 드립니다.` : `작년 선물 ${josa(gift, "과", "와")} 맞대 보았습니다.`} <button type="button" className="link" onClick={() => { setOwn(null); onPick(null); }}>작년 선물 바꾸기</button>
      </p>
    );
  return (
    <div className="last" role="group" aria-labelledby="last-year">
      <p id="last-year">작년에는 뭘 드렸나요?</p>
      {own === null ? (
        <div className="chips">
          {chips.map((c) => <button type="button" key={c} onClick={() => onPick(c)}>{c}</button>)}
          <button type="button" onClick={() => setOwn("")}>직접 쓰기</button>
        </div>
      ) : (
        <form className="own-gift" onSubmit={(e) => { e.preventDefault(); if (own.trim()) onPick(own.trim()); }}>
          <input aria-label="작년에 드린 선물" placeholder="스카프" value={own} onChange={(e) => setOwn(e.target.value)} maxLength={TEXT} autoFocus autoComplete="off" />
          <button type="submit" className="sub">맞대 보기</button>
        </form>
      )}
    </div>
  );
}
