"use client";

import { useRouter } from "next/navigation";
import { blockOf, live, newId, pack, placeFor, sameGift } from "@/lib/plan";
import { plain } from "@/lib/shape";
import { currentPlan, isMine, markMine, myName, savedPlans } from "@/lib/store";
import type { Occasion } from "@/lib/types";

/**
 * 그 선물에 맞는 찜 목록에 내 이름으로 넣고 그 화면으로 간다.
 * 누구 목록인지 헷갈리거나 먼저 알릴 것이 있으면 넣지 않고 찜 화면에서 묻는다. 목록과 선물은 주소의 # 뒤에 담는다.
 */
export function ClaimButton({ gift, occasion, quiet, label = quiet ? "찜" : "내가 이걸로 찜하기" }: { gift: string; occasion: Occasion; quiet?: boolean; label?: string }) {
  const router = useRouter();
  function claim() {
    const { plan, sure } = placeFor(occasion, currentPlan(), savedPlans());
    const [who, name] = [myName(), plain(gift)];
    const mine = live(plan).some((c) => isMine(c.id) && sameGift(c.gift, name));
    const ask = !who || !sure || (!mine && blockOf(plan, name) !== null);
    if (ask) router.push(`/family#p=${pack(plan)}&want=${encodeURIComponent(name)}`);
    else if (mine) router.push(`/family#p=${pack(plan)}`);
    else {
      const id = newId();
      markMine(id);
      router.push(`/family#p=${pack({ ...plan, claims: [...plan.claims, { id, who, gift: name, at: Date.now() }] })}&put=1`);
    }
  }
  return (
    <button type="button" className={quiet ? "pick" : "main"} onClick={claim} aria-label={`${plain(gift)} 찜하기`}>
      {label}
    </button>
  );
}
