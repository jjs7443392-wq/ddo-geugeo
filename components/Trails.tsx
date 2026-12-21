import type { Clash, Pick } from "@/lib/overlap";
import type { GiftWeek, Name } from "@/lib/types";
import { koreanDate } from "@/lib/words";

type Props = { week: GiftWeek; clashes: Clash[]; picks: Pick[] };

/** 지난 생신 때도 나왔을 이름인지 주마다 본다 */
export function Trails({ week, clashes, picks }: Props) {
  const names = new Map<string, Name>();
  for (const { name } of [...clashes.slice(0, 4), ...picks]) if (name) names.set(name.id, name);
  const rows = [...names.values()].flatMap((name) => {
    const trail = week.trails.find((t) => t.id === name.id);
    return trail ? [{ name, services: trail.services }] : [];
  });
  const [first, last] = [week.weeks[0], week.weeks.at(-1)];
  if (rows.length === 0 || !first || !last) return null;
  const most = Math.max(1, ...rows.flatMap((r) => r.services));

  return (
    <section className="trails">
      <h2>지난번에도 이거였을까요?</h2>
      <p>칸이 진할수록 그 주에 더 많은 AI가 말했습니다. 줄곧 진한 이름은 지난 생신에 이미 받으셨을 수 있습니다.</p>
      <table>
        <thead>
          <tr>
            <th scope="col">이름</th>
            <td colSpan={week.weeks.length}><span>{koreanDate(first)}</span><span>{koreanDate(last)}</span></td>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ name, services }) => (
            <tr key={name.id}>
              <th scope="row">{name.name}</th>
              {services.map((n, i) => (
                <td key={week.weeks[i]}>
                  <i style={{ "--much": n / most } as React.CSSProperties} title={`${koreanDate(week.weeks[i]!)} 주, AI ${n}곳`}>
                    <span className="sr">{n}곳</span>
                  </i>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
