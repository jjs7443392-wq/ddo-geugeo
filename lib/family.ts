import type { Answer, Member } from "./types";

export const WHO = ["나", "누나", "형", "언니", "오빠", "동생", "배우자"] as const;
export const MAX_MEMBERS = 5;

/** 처음 보여 줄 세 식구: 가장 많이 쓰이는 세 서비스를 하나씩 */
export function firstFamily(answers: Answer[]): Member[] {
  return ["나", "누나", "동생"].map((who, i) => ({ id: i + 1, who, serviceId: (answers[i] ?? answers[0])?.serviceId ?? "" }));
}

/** 주소에 담아 단톡방에서 같은 화면을 열 수 있게 한다. AI는 순서가 아니라 이름으로 적어 다음 주에도 맞는다. */
export function packFamily(members: Member[], answers: Answer[]): string {
  return members.map((m) => `${m.who}.${answers.find((a) => a.serviceId === m.serviceId)?.service ?? ""}`).join(",");
}

export function unpackFamily(text: string | null, answers: Answer[]): Member[] | null {
  if (!text) return null;
  const members = text.split(",").slice(0, MAX_MEMBERS).flatMap((part, i): Member[] => {
    const dot = part.indexOf(".");
    const who = part.slice(0, dot);
    const answer = answers.find((a) => a.service === part.slice(dot + 1));
    return (WHO as readonly string[]).includes(who) && answer ? [{ id: i + 1, who, serviceId: answer.serviceId }] : [];
  });
  return members.length >= 2 ? members : null;
}
