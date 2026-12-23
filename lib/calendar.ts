import { addDays, nextDates, nextYears, type When } from "./dates";
import { bareOf, pack, type Plan } from "./plan";
import { eventName } from "./words";

const compact = (date: string) => date.replaceAll("-", "");
const safe = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");

/** 달력 파일은 한 줄이 75바이트를 넘으면 접어야 한다. 한글이 가운데서 잘리지 않게 글자 단위로 센다. */
function fold(line: string): string {
  const out: string[] = [];
  let now = "";
  let size = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    if (size + n > 73) {
      out.push(now);
      now = " ";
      size = 1;
    }
    now += ch;
    size += n;
  }
  return [...out, now].join("\r\n");
}

export const AHEAD_DAYS = 14;
export const YEARS = 5;

/** at은 날짜를 고친 때. 고친 파일이 앞의 것보다 새것임을 달력에 알린다. */
type Input = { id: string; to: string; when: When; link: string; from: string; at?: number };
/** 2주 전 아침 알림을 넣을 수 있는지. 바로 오늘이면 아침이 이미 지났을 수 있어 넣지 않는다. */
export const canAhead = (date: string, from: string) => addDays(date, -AHEAD_DAYS) > from;

/**
 * 달력에 적는 주소. 달력은 다른 회사 서버에 저장될 수 있어 찜한 것과 드린 것은 빼고, 일정에 이미 적힌 받는 분과 날짜만 담는다.
 * 휴대폰에 저장된 목록이 있으면 그것과 합쳐 열리고, 지워졌어도 그분 목록과 새로 잰 답은 나온다.
 */
export const planLink = (origin: string, plan: Plan) => `${origin}/family#p=${pack(bareOf(plan))}&cal=1`;

/** 하루짜리 일정 하나. 그날 아침 9시에 알린다 */
type Event = { uid: string; day: string; title: string; note: string; link: string; from: string; seq?: number };
const eventLines = ({ uid, day, title, note, link, from, seq = 0 }: Event) => [
  "BEGIN:VEVENT",
  `UID:${uid}@ddo-geugeo`,
  `DTSTAMP:${compact(from)}T000000Z`,
  `SEQUENCE:${seq}`,
  `DTSTART;VALUE=DATE:${compact(day)}`,
  `DTEND;VALUE=DATE:${compact(addDays(day, 1))}`,
  `SUMMARY:${safe(title)}`,
  `DESCRIPTION:${safe(note)}`,
  `URL:${link}`,
  "TRANSP:TRANSPARENT",
  "BEGIN:VALARM",
  "ACTION:DISPLAY",
  `DESCRIPTION:${safe(title)}`,
  "TRIGGER:PT9H",
  "END:VALARM",
  "END:VEVENT",
];
const fileOf = (events: string[]) => ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ddo-geugeo//KO", "CALSCALE:GREGORIAN", ...events, "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";

/** 홍삼이 떨어지는 날 하루. 누가 언제 몇 상자를 드렸는지는 넣지 않는다. 다시 넣으면 앞의 것을 고친 것으로 알아본다 */
export const outIcs = ({ out, link, from, at }: { out: string; link: string; from: string; at: number }): string =>
  fileOf(eventLines({ uid: "hongsam-out", day: out, title: "엄마 홍삼 떨어지는 날", note: `셈한 날입니다. 새로 사 드리기 전에 식구끼리 맞추기: ${link}`, link, from, seq: Math.floor(at / 1000) }));

/** 그날과 2주 전 알림을 앞으로 5년치 넣는다. 음력 생신은 해마다 양력 날짜가 달라 한 번에 바꿔 둔다. 일정 번호에는 날짜 대신 해를 넣어, 고쳐서 다시 넣으면 같은 일정으로 알아보게 한다. */
export function toIcs({ id, to, when, link, from, at = 0 }: Input): string {
  const name = eventName(to, when);
  const events = nextYears(when, from, YEARS).flatMap(({ year, date }) => {
    const ahead = addDays(date, -AHEAD_DAYS);
    const event = (uid: string, day: string, title: string, note: string) => eventLines({ uid: `${uid}-${id}`, day, title, note, link, from, seq: Math.floor(at / 1000) });
    return [
      ...(canAhead(date, from) ? event(`a${year}`, ahead, `${name} 2주 전, 선물 맞추기`, `새로 잰 AI 답과 찜한 선물 보기: ${link}`) : []),
      ...event(`d${year}`, date, name, `드린 선물 적어 두기: ${link}`),
    ];
  });
  return fileOf(events);
}

/** 구글 달력은 파일 대신 주소 하나로 다음 한 번만 넣는다. 2주 넘게 남았으면 준비할 날을, 아니면 그날을 넣는다. */
export function googleEvent({ to, when, link, from }: Omit<Input, "id">): { url: string; day: string; ahead: boolean } | null {
  const [date] = nextDates(when, from);
  if (!date) return null;
  const day = canAhead(date, from) ? addDays(date, -AHEAD_DAYS) : date;
  const url = new URL("https://calendar.google.com/calendar/render");
  url.search = new URLSearchParams({
    action: "TEMPLATE",
    text: day === date ? eventName(to, when) : `${eventName(to, when)} 2주 전, 선물 맞추기`,
    dates: `${compact(day)}/${compact(addDays(day, 1))}`,
    details: `새로 잰 AI 답과 찜한 선물 보기: ${link}`,
  }).toString();
  return { url: url.toString(), day, ahead: day !== date };
}
