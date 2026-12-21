import { weeksSeen, type Pick } from "@/lib/overlap";
import type { GiftWeek } from "@/lib/types";
import { whose } from "@/lib/words";

type Props = { picks: Pick[]; week: GiftWeek };

export function SplitList({ picks, week }: Props) {
  return (
    <section className="split">
      <h2>이렇게 나누면 안 겹칩니다</h2>
      <ul>
        {picks.map(({ member, name, alone }) => {
          const seen = name && weeksSeen(week, name.id);
          return (
            <li key={member.id}>
              <span className="who">{member.who}</span>
              <div>
                <strong>{name?.name ?? "나눌 이름이 모자랍니다"}</strong>
                <p>
                  {!name
                    ? "다른 AI를 고르면 이름이 더 나옵니다."
                    : `${alone ? `${whose(member.who)} AI만 말한 이름입니다.` : "다른 식구의 AI도 말했으니 먼저 말해 두세요."}${seen ? ` 최근 ${week.weeks.length}주 가운데 ${seen}주 나왔습니다.` : ""}`}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
