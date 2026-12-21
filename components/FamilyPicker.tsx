import { MAX_MEMBERS, WHO } from "@/lib/family";
import type { Answer, Member } from "@/lib/types";
import { whose } from "@/lib/words";

type Props = { members: Member[]; answers: Answer[]; onChange: (members: Member[]) => void };

export function FamilyPicker({ members, answers, onChange }: Props) {
  const edit = (id: number, change: Partial<Member>) => onChange(members.map((m) => (m.id === id ? { ...m, ...change } : m)));

  function add() {
    const id = Math.max(...members.map((m) => m.id)) + 1;
    const who = WHO.find((w) => !members.some((m) => m.who === w)) ?? "동생";
    onChange([...members, { id, who, serviceId: answers[members.length % answers.length]?.serviceId ?? "" }]);
  }

  return (
    <fieldset className="family">
      <legend>누가 어떤 AI에 물어보나요?</legend>
      {members.map((m) => (
        <div className="member" key={m.id}>
          <select aria-label="식구" value={m.who} onChange={(e) => edit(m.id, { who: e.target.value })}>
            {WHO.map((w) => <option key={w}>{w}</option>)}
          </select>
          <select aria-label={`${whose(m.who)} AI`} value={m.serviceId} onChange={(e) => edit(m.id, { serviceId: e.target.value })}>
            {answers.map((a) => <option key={a.serviceId} value={a.serviceId}>{a.service}</option>)}
          </select>
          <button type="button" aria-label={`${m.who} 빼기`} disabled={members.length <= 2} onClick={() => onChange(members.filter((x) => x.id !== m.id))}>
            빼기
          </button>
        </div>
      ))}
      {members.length < MAX_MEMBERS && <button type="button" className="add" onClick={add}>식구 더하기</button>}
    </fieldset>
  );
}
