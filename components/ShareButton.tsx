"use client";

import { useState } from "react";
import { live, pack, type Plan } from "@/lib/plan";
import { markSent } from "@/lib/store";
import { josa, koreanDate, names, planTitle } from "@/lib/words";

export function ShareButton({ plan, next, week, kept }: { plan: Plan; next: string[]; week: string; kept: boolean }) {
  const [said, setSaid] = useState("");

  async function share() {
    const what = planTitle(plan);
    const claims = live(plan);
    const text = [
      claims.length ? `${what}, 지금까지 찜한 것` : `${what}, 겹치지 않게 여기서 찜해요`,
      ...claims.map((c) => `${c.who}: ${c.gift}`),
      ...(next.length ? [`다음에 겹치기 쉬운 건 ${josa(names(next), "이래요", "래요")} (GenRank.com ${koreanDate(week)} 주).`] : []),
      claims.length ? "내 것도 찜하고 이 방에 다시 보내 주세요." : "하나씩 찜하고 이 방에 다시 보내 주세요.",
    ].join("\n");
    // 주소창의 것은 목록이 빠져 있을 수 있어 지금 목록으로 새로 만든다
    const url = `${window.location.origin}/family#p=${pack(plan)}`;
    if (navigator.share) {
      try {
        await navigator.share({ text, url });
        markSent(plan.id);
        return setSaid("보냈습니다. 식구가 찜하고 다시 보낸 주소를 열면 여기에 합쳐집니다.");
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      markSent(plan.id);
      setSaid("복사했습니다. 단톡방에 붙여 넣으세요.");
    } catch {
      setSaid("복사하지 못했습니다. 주소창의 주소를 길게 눌러 보내 주세요.");
    }
  }

  return (
    <div className="share">
      <button type="button" className="main" onClick={share}>단톡방에 보내기</button>
      <p role="status">{said}</p>
      {!kept && <p role="alert">이 브라우저는 창을 닫으면 목록을 잊습니다. 닫기 전에 단톡방에 보내거나 주소를 따로 적어 두세요.</p>}
    </div>
  );
}
