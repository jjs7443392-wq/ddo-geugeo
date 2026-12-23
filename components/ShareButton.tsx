"use client";

import { useState } from "react";
import type { Plan } from "@/lib/plan";
import { copy, noteOf, send, SENT_SAY, type Sent } from "@/lib/send";
import type { Next } from "@/lib/words";
import { Note } from "./Note";

/** 누르면 보내기 창을 띄우거나 복사하고, 무엇이 갔는지 그대로 보여 준다 */
export function ShareButton({ plan, next, week, kept, quiet }: { plan: Plan; next: Next | null; week: string; kept: boolean; quiet?: boolean }) {
  const [done, setDone] = useState<{ sent: Sent; text: string } | null>(null);
  const tell = async (how: typeof send) => setDone({ sent: await how(plan, next, week), text: noteOf(plan, next, week) });
  return (
    <div className="share">
      <button type="button" className={quiet ? "sub" : "main"} onClick={() => tell(send)}>단톡방에 보내기</button>
      <p role="status">{done && SENT_SAY[done.sent]}</p>
      {done && done.sent !== "sent" && (
        <>
          <Note text={done.text} />
          <button type="button" className="link" onClick={() => tell(copy)}>{done.sent === "copied" ? "다시 복사" : "글 복사하기"}</button>
        </>
      )}
      {!kept && <p role="alert">이 브라우저는 창을 닫으면 목록을 잊습니다. 닫기 전에 단톡방에 보내거나 주소를 따로 적어 두세요.</p>}
    </div>
  );
}
