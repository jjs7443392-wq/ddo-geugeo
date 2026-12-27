"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { daysBetween, nextDates, today } from "@/lib/dates";
import { live, pack, used, whenOf, type Plan } from "@/lib/plan";
import { savedLeft, savedPlans } from "@/lib/store";
import { dday, planTitle } from "@/lib/words";

/** 이 휴대폰에 있는 찜 목록. 가까운 날이 먼저 온다 */
export function useMine() {
  const [plans, setPlans] = useState<Plan[]>([]);
  useEffect(() => setPlans(savedPlans().filter(used)), []);
  const now = plans.length ? today() : "";
  return plans
    .map((plan) => {
      const when = whenOf(plan);
      const date = when && nextDates(when, now)[0];
      return { plan, left: date ? daysBetween(now, date) : null, count: live(plan).length };
    })
    .sort((a, b) => (a.left ?? 999) - (b.left ?? 999));
}
const linkOf = (plan: Plan) => `/family#p=${pack(plan)}`;

/** 맨 위 오른쪽. 적어 둔 목록이 있으면 며칠 남았는지부터 보인다 */
export function MyList() {
  const [near] = useMine();
  if (!near) return <Link href="/family">찜 목록</Link>;
  return <Link href={linkOf(near.plan)}>{[planTitle(near.plan), near.left !== null ? dday(near.left) : near.count ? `${near.count}개 찜함` : ""].filter(Boolean).join(" ")}</Link>;
}

/** 장롱 아래 한 줄: 적어 둔 목록이 있으면 이어서 할 것, 처음이면 다음에 또 열 까닭. born: 생신 적는 곳이 다른 데 있어, 처음이면 우리 집 상자를 적게 한다. left: 보기 상자에 오늘 남은 포 */
export function Again({ born, left = 0 }: { born: boolean; left?: number }) {
  const mine = useMine();
  const [own, setOwn] = useState(false);
  useEffect(() => setOwn(!!savedLeft()), []);
  if (born && mine.length === 0 && own) return null;
  return (
    <aside className="again-line">
      {mine.length === 0 && born ? (
        <a href="#ours"><b>우리 집 상자를 적어 두면, 열 때마다 그날 남은 만큼 소리가 납니다</b> <span>{left > 1 ? `오늘 ${left}포면 내일은 ${left - 1}포입니다.` : "하루에 한 포씩 줄어듭니다."} 떨어지는 날을 휴대폰 달력에 넣으면 그날 아침 9시에 알립니다.</span></a>
      ) : mine.length === 0 ? (
        <Link href="/family#when=1"><b>엄마 음력 생신 적어 두기</b> <span>앞으로 5년 동안 2주 전에 휴대폰 달력이 알립니다. 누르면 새로 잰 AI 답과 지난번에 드린 선물이 함께 나옵니다.</span></Link>
      ) : (
        mine.slice(0, 3).map(({ plan, left, count }) => (
          <Link key={plan.id} href={linkOf(plan)}><b>{planTitle(plan)} 이어서 하기</b> <span>{[left !== null && dday(left), count ? `${count}개 찜함` : "아직 찜한 선물 없음"].filter(Boolean).join(", ")}</span></Link>
        ))
      )}
    </aside>
  );
}
