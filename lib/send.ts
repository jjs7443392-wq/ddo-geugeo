import { live, pack, type Plan } from "./plan";
import { markSent } from "./store";
import { aheadOf, josa, koreanDate, planTitle, type Next } from "./words";

/** 단톡방에 붙는 글: 지금까지 찜한 것, 그걸 빼면 AI가 맨 앞에 둔 이름, 할 일. 여럿이 한꺼번에 답장하면 주소가 갈라지므로 그것도 열어 달라고 적는다. */
export function noteOf(plan: Plan, next: Next | null, week: string): string {
  const [what, claims] = [planTitle(plan), live(plan)];
  return [
    claims.length ? `${what}, 지금까지 찜한 것` : `${what}, 겹치지 않게 여기서 찜해요`,
    ...claims.map((c) => `${c.who}: ${c.gift}`),
    ...(next && claims.length ? [`${claims.length > 1 ? "찜한 것을" : josa(claims[0]!.gift, "을", "를")} 빼면 ${aheadOf(next)} 맨 앞에 뒀대요 (GenRank.com ${koreanDate(week)} 주).`] : []),
    claims.length ? "내 것도 찜하고 이 방에 다시 보내 주세요." : "하나씩 찜하고 이 방에 다시 보내 주세요.",
    "그사이 다른 주소가 올라왔으면 그것도 한 번 열어 주세요.",
  ].join("\n");
}

/** 주소창의 것은 목록이 빠져 있을 수 있어 지금 목록으로 새로 만든다 */
const urlOf = (plan: Plan) => `${window.location.origin}/family#p=${pack(plan)}`;

export type Sent = "sent" | "copied" | "stopped" | "failed";
export const SENT_SAY: Record<Sent, string> = {
  sent: "보냈습니다. 식구가 다시 보낸 주소를 열면 여기에 합쳐집니다.",
  copied: "복사했습니다. 단톡방에 붙여 넣으세요.",
  stopped: "",
  failed: "복사하지 못했습니다. 주소창의 주소를 길게 눌러 보내 주세요.",
};

/** 휴대폰의 보내기 창을 띄우고, 없으면 복사한다. 누른 그 자리에서 불러야 창이 뜬다. */
export async function sendText(text: string, url: string): Promise<Sent> {
  if (navigator.share) {
    try {
      await navigator.share({ text, url });
      return "sent";
    } catch (error) {
      if ((error as Error).name === "AbortError") return "stopped";
    }
  }
  return copyText(text, url);
}
/** 보내기 창 없이 글과 주소를 복사만 한다 */
export async function copyText(text: string, url: string): Promise<Sent> {
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`);
    return "copied";
  } catch {
    return "failed";
  }
}

/** 찜 목록을 보낸다. 닿았으면 보낸 목록으로 적어 둔다 */
const tell = (how: typeof sendText) => async (plan: Plan, next: Next | null, week: string): Promise<Sent> => {
  const sent = await how(noteOf(plan, next, week), urlOf(plan));
  if (sent === "sent" || sent === "copied") markSent(plan.id);
  return sent;
};
export const send = tell(sendText);
export const copy = tell(copyText);
