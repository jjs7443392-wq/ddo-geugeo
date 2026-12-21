import type { Answer, GiftWeek, Member, Name } from "./types";

/** 같은 이름을 들은 식구가 둘 이상이면 겹친다. */
export type Clash = { name: Name; members: Member[] };
export type Pick = { member: Member; name: Name | null; alone: boolean };

/** 사람마다 살펴볼 이름 수. 다섯 식구여도 8^5 안에서 끝난다. */
const LOOK = 8;

const answerOf = (week: GiftWeek, member: Member): Answer | undefined =>
  week.answers.find((a) => a.serviceId === member.serviceId);

export function clashes(week: GiftWeek, members: Member[]): Clash[] {
  const heard = new Map<string, Clash & { order: number }>();
  for (const member of members) {
    answerOf(week, member)?.names.forEach((name, i) => {
      const seen = heard.get(name.id) ?? { name, members: [], order: 0 };
      seen.members.push(member);
      seen.order += i;
      heard.set(name.id, seen);
    });
  }
  return [...heard.values()]
    .filter((c) => c.members.length > 1)
    .sort((a, b) => b.members.length - a.members.length || a.order - b.order)
    .map(({ name, members }) => ({ name, members }));
}

/**
 * 저마다 자기 AI가 말한 이름 가운데 하나씩, 서로 다르게 나눈다.
 * 다른 식구의 AI도 말한 이름은 뒤로 미루고, 그다음은 답에 먼저 나온 이름을 앞세운다.
 */
export function split(week: GiftWeek, members: Member[]): Pick[] {
  const listeners = new Map<string, number>();
  for (const m of members) for (const n of answerOf(week, m)?.names ?? []) listeners.set(n.id, (listeners.get(n.id) ?? 0) + 1);

  const options = members.map((m) =>
    (answerOf(week, m)?.names ?? [])
      .map((name, i) => ({ name, cost: ((listeners.get(name.id) ?? 1) - 1) * 100 + i }))
      .sort((a, b) => a.cost - b.cost)
      .slice(0, LOOK),
  );

  const NONE = 10_000;
  let best: { cost: number; names: (Name | null)[] } = { cost: Infinity, names: [] };
  const used = new Set<string>();
  const walk = (i: number, cost: number, names: (Name | null)[]) => {
    if (cost >= best.cost) return;
    const here = options[i];
    if (!here) {
      best = { cost, names: [...names] };
      return;
    }
    for (const { name, cost: c } of here) {
      if (used.has(name.id)) continue;
      used.add(name.id);
      walk(i + 1, cost + c, [...names, name]);
      used.delete(name.id);
    }
    walk(i + 1, cost + NONE, [...names, null]);
  };
  walk(0, 0, []);

  return members.map((member, i) => {
    const name = best.names[i] ?? null;
    return { member, name, alone: name !== null && listeners.get(name.id) === 1 };
  });
}

/** 최근 몇 주 가운데 몇 주나 나온 이름인지. 기록이 없으면 null */
export function weeksSeen(week: GiftWeek, id: string): number | null {
  const trail = week.trails.find((t) => t.id === id);
  return trail ? trail.services.filter((n) => n > 0).length : null;
}
