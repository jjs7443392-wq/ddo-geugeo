import type { Answer, Member } from "@/lib/types";

const SHOWN = 3;

export function Sources({ answers, members }: { answers: Answer[]; members: Member[] }) {
  const used = answers.filter((a) => members.some((m) => m.serviceId === a.serviceId));
  return (
    <section className="sources">
      <h2>AI는 무엇을 보고 말했을까요?</h2>
      {used.map((a) => (
        <details key={a.serviceId}>
          <summary>
            <b>{a.service}</b> {a.sources.length ? `글 ${a.sources.length}개를 근거로 들었습니다` : "근거로 든 글이 없습니다"}
          </summary>
          <p>말한 순서: {a.names.slice(0, 8).map((n) => n.name).join(", ")}{a.names.length > 8 && ` 외 ${a.names.length - 8}개`}</p>
          <ul>
            {a.sources.slice(0, SHOWN).map((s) => (
              <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer nofollow">{s.title}</a> <small>{s.domain}</small></li>
            ))}
          </ul>
        </details>
      ))}
    </section>
  );
}
