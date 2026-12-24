import { useEffect, useState } from "react";
import { today } from "@/lib/dates";
import type { Setup } from "@/lib/hongsam";
import { saveYear } from "@/lib/store";

/** 달력에서 고른 것. 처음에는 셋, 네 번, 이번 주 답에 나온 가장 작은 상자로 두고, 이 휴대폰에 적어 둔 것이 있으면 그것으로 */
export function useSetup(first: Setup, now: string) {
  const [setup, set] = useState(first);
  const [day, setDay] = useState(now);
  useEffect(() => setDay(today()), []);
  const change = (next: Partial<Setup>) =>
    set((s) => {
      const to = { ...s, ...next };
      if (to.days.length) saveYear(to);
      return to;
    });
  return { setup, set, change, now: day };
}
