import type { Clash } from "@/lib/overlap";
import { josa, people } from "@/lib/words";

type Props = { clashes: Clash[]; total: number };

/** 겹치는 만큼 상자가 쌓인 장롱과 엄마의 표정 */
export function Wardrobe({ clashes, total }: Props) {
  const top = clashes[0];
  const everyone = top?.members.length === total;
  const face = !top ? "smile" : everyone ? "blank" : "side";
  const rest = clashes.slice(1, 6);

  return (
    <section className="result" aria-live="polite">
      <div className="scene">
        <div className="wardrobe">
          <div className="inside" key={top ? `${top.name.id}-${top.members.length}` : "empty"}>
            {top?.members.map((m, i) => (
              <div className="box" key={m.id} style={{ "--turn": `${[-2, 1.5, -1, 2, -1.5][i]}deg`, "--wait": `${i * 90}ms` } as React.CSSProperties}>
                <span>{m.who}</span>
              </div>
            ))}
            {!top && <p>겹친 상자가 없습니다</p>}
          </div>
        </div>
        <img className="mom" src={`/mom-${face}.webp`} width={286} height={401} alt={{ smile: "흐뭇하게 웃는 엄마 인형", side: "장롱을 곁눈질하는 엄마 인형", blank: "무표정한 엄마 인형" }[face]} />
      </div>
      <h2>
        {!top ? "이번 주 답에는 겹치는 이름이 없습니다." : everyone ? `${people(total)} 모두 ${josa(top.name.name, "을", "를")} 추천받습니다.` : `${people(top.members.length)}이 ${josa(top.name.name, "을", "를")} 추천받습니다.`}
      </h2>
      {rest.length > 0 && (
        <p className="also">
          이 이름도 겹칩니다: {rest.map((c) => `${c.name.name}(${c.members.length === total ? "모두" : c.members.map((m) => m.who).join(", ")})`).join(", ")}
        </p>
      )}
    </section>
  );
}
