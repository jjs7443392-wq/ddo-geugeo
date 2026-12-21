"use client";

import { useState } from "react";
import type { Pick } from "@/lib/overlap";
import { koreanDate } from "@/lib/words";

type Props = { picks: Pick[]; question: string; week: string };

export function ShareButton({ picks, question, week }: Props) {
  const [done, setDone] = useState("");

  async function share() {
    const lines = picks.filter((p) => p.name).map((p) => `${p.member.who}: ${p.name?.name}`);
    const text = [`선물 이렇게 나누면 안 겹쳐요`, ...lines, `("${question}"에 AI들이 한 답, ${koreanDate(week)} 주, 출처: GenRank.com)`].join("\n");
    if (navigator.share) {
      try {
        return await navigator.share({ text, url: window.location.href });
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${window.location.href}`);
      setDone("복사했습니다. 단톡방에 붙여 넣으세요.");
    } catch {
      setDone("복사하지 못했습니다. 주소창의 주소를 그대로 보내도 같은 화면이 열립니다.");
    }
  }

  return (
    <div className="share">
      <button type="button" onClick={share}>단톡방에 보내기</button>
      <p role="status">{done}</p>
    </div>
  );
}
