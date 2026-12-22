"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { daysBetween, nextDates, today } from "@/lib/dates";
import { live, pack, used, whenOf, type Plan } from "@/lib/plan";
import { savedPlans } from "@/lib/store";
import { dday, planTitle } from "@/lib/words";

/** 전에 만든 찜 목록이 있으면 첫 화면에서 바로 이어 간다 */
export function Saved() {
  const [plans, setPlans] = useState<Plan[]>([]);
  useEffect(() => setPlans(savedPlans().filter(used)), []);
  if (plans.length === 0) return null;
  const now = today();
  return (
    <section className="saved">
      <h2>이어서 하기</h2>
      <ul>
        {plans.map((p) => {
          const when = whenOf(p);
          const date = when && nextDates(when, now)[0];
          return (
            <li key={p.id}>
              <Link href={`/family#p=${pack(p)}`}>
                <b>{planTitle(p)}</b>
                <span>{[date && dday(daysBetween(now, date)), live(p).length ? `${live(p).length}개 찜함` : "아직 찜한 선물 없음"].filter(Boolean).join(", ")}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
