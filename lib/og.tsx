import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { bare } from "./same";
import { pileOf, step, type Tray } from "./sticks";
import { koreanDate } from "./words";

export const OG_SIZE = { width: 1200, height: 630 };

const asset = (name: string) => readFile(join(process.cwd(), "assets", name));
const picture = async (name: string) => `data:image/png;base64,${(await asset(`${name}.png`)).toString("base64")}`;

type Box = { label: string; color?: string };
type Props = { title: string; lead: string; boxes: Box[]; scene?: "cabinet" | "pots"; face?: "blank" | "side" | "smile"; week?: string; /** 엄마 말풍선 */ says?: string; /** 겹친 상자에 걸려 문이 안 닫힌 장롱. 이름을 문 사이로 옮겨 적는다 */ stuck?: boolean };

/** 제목 글꼴에 없는 글자(è 같은)는 기본 글자로 바꾼다. 줄 붙임 공백은 내장 글꼴에 없어 일반 공백으로 그린다 */
const fit = (text: string) => bare(text).replaceAll("\u00a0", " ");

/** 단톡방에 주소를 붙였을 때 보이는 그림. 화면과 같은 장롱에 같은 상자를 쌓는다. */
export async function roomImage({ title, lead, boxes, scene = "cabinet", face = "blank", week, says, stuck }: Props) {
  const pots = scene === "pots";
  const [font, cabinet, red, ochre, teal, pot, person, doors] = await Promise.all([asset("gmarket-sans-bold.ttf"), picture(stuck ? "closet" : "cabinet"), picture("box-red"), picture("box-ochre"), picture("box-teal"), picture("pot"), picture(pots ? "son-blank" : `mom-${face}`), stuck ? picture("doors-stuck") : null]);
  const boxOf: Record<string, string> = { ochre, teal };
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#cdd8b8", color: "#34180f", fontFamily: "Gmarket" }}>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 130, background: "#d9b373", borderTop: "14px solid #b98d4c", display: "flex" }} />
      <div style={{ position: "absolute", left: 64, top: 56, width: 540, display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 40, color: "#c4231f", letterSpacing: -2 }}>또 그거</div>
        <div style={{ fontSize: title.length > 16 ? 58 : 68, lineHeight: 1.22, marginTop: 34, letterSpacing: -2, wordBreak: "keep-all" }}>{fit(title)}</div>
        <div style={{ width: 500, fontSize: 28, lineHeight: 1.45, marginTop: 24, wordBreak: "keep-all" }}>{fit(lead)}</div>
      </div>
      {pots
        ? boxes.slice(0, 6).map((b, i) => (
            <div key={i} style={{ position: "absolute", left: 560 + (i % 3) * 138, top: i < 3 ? 100 : 316, display: "flex", width: 190, height: 209 }}>
              <img src={pot} width={190} height={209} />
              <div style={{ position: "absolute", left: 0, right: 0, top: 162, display: "flex", justifyContent: "center", color: "#fff", fontSize: 13 }}>{fit(b.label)}</div>
            </div>
          ))
        : (
            <div style={{ position: "absolute", left: 600, top: 36, display: "flex", width: 430, height: 545 }}>
              <img src={cabinet} width={430} height={545} />
              {boxes.slice(0, 6).map((b, i) => (
                <div key={i} style={{ position: "absolute", left: 91, bottom: 76 + i * 68.5, display: "flex", width: 248, height: 79 }}>
                  <img src={boxOf[b.color ?? ""] ?? red} width={248} height={79} />
                  <div style={{ position: "absolute", left: stuck ? 56 : 16, top: 30, color: "#fff", fontSize: 24, width: stuck ? 156 : 176, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis", display: "block" }}>{fit(b.label)}</div>
                </div>
              ))}
              {doors && <img src={doors} width={516} height={545} style={{ position: "absolute", left: -43, top: 0 }} />}
            </div>
          )}
      {week && <div style={{ position: "absolute", left: 64, bottom: 40, display: "flex", fontSize: 24 }}>{`출처: GenRank.com, ${week.slice(0, 4)}년 ${koreanDate(week)} 주`}</div>}
      <img src={person} width={pots ? 210 : 260} height={pots ? 365 : 366} style={{ position: "absolute", right: pots ? -8 : 8, bottom: 22 }} />
      {says && (
        <div style={{ position: "absolute", right: 30, top: 118, display: "flex", padding: "20px 30px 16px", borderRadius: 34, background: "#fffdf3", fontSize: 46, letterSpacing: -2, boxShadow: "0 6px 6px rgba(60, 30, 10, .22)" }}>
          {fit(says)}
          <div style={{ position: "absolute", right: 92, bottom: -14, width: 30, height: 30, background: "#fffdf3", transform: "rotate(45deg)", display: "flex" }} />
        </div>
      )}
    </div>,
    { ...OG_SIZE, fonts: [{ name: "Gmarket", data: font, weight: 700, style: "normal" }] },
  );
}

/**
 * 단톡방에 보낸 홍삼 달력의 그림. 생신은 서버로 오지 않아 며칠인지는 적지 않고, 생신이 언제든 맞는 포 수만 적는다.
 * 종이에 한 줄이 한 상자, 한 칸이 한 포다. one: 한 사람만 사는 달력이면 초록 칸 앞에서 엄마가 웃는다.
 */
export async function calendarImage({ title, lead, boxes, pack, says, one }: { title: string; lead: string; boxes: number; pack: number; says: string; one?: boolean }) {
  const [font, rail, person] = await Promise.all([asset("gmarket-sans-bold.ttf"), picture("rail"), picture(one ? "mom-smile" : "mom-blank")]);
  const [w, h] = [400, 352];
  const [x, y] = [w / pack, h / boxes];
  const sticks = Array.from({ length: boxes }, (_, r) => Array.from({ length: pack }, (_, c) => `M${(c * x + x * 0.09).toFixed(2)} ${(r * y + 1.5).toFixed(2)}h${(x * 0.82).toFixed(2)}v${(y - 5).toFixed(2)}h-${(x * 0.82).toFixed(2)}z`).join("")).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><path d="${sticks}" fill="${one ? "#19574f" : "#c4231f"}"/></svg>`;
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#cdd8b8", color: "#34180f", fontFamily: "Gmarket" }}>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 110, background: "#d9b373", borderTop: "14px solid #b98d4c", display: "flex" }} />
      <div style={{ position: "absolute", left: 64, top: 56, width: 500, display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 40, color: "#c4231f", letterSpacing: -2 }}>또 그거</div>
        <div style={{ fontSize: 76, lineHeight: 1.2, marginTop: 34, letterSpacing: -3, wordBreak: "keep-all" }}>{fit(title)}</div>
        <div style={{ width: 470, fontSize: 28, lineHeight: 1.45, marginTop: 24, wordBreak: "keep-all" }}>{fit(lead)}</div>
      </div>
      <div style={{ position: "absolute", left: 580, top: 72, width: 450, height: 440, display: "flex", background: "#fffdf3", borderRadius: 8, boxShadow: "0 12px 14px rgba(60, 30, 10, .24)" }} />
      <img src={rail} width={470} height={64} style={{ position: "absolute", left: 570, top: 36 }} />
      <img src={`data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`} width={w} height={h} style={{ position: "absolute", left: 605, top: 128 }} />
      <img src={person} width={244} height={343} style={{ position: "absolute", right: 14, bottom: 18 }} />
      <div style={{ position: "absolute", right: 34, top: 138, display: "flex", padding: "18px 28px 14px", borderRadius: 32, background: "#fffdf3", fontSize: 44, letterSpacing: -2, boxShadow: "0 6px 10px rgba(60, 30, 10, .34)" }}>
        {fit(says)}
        <div style={{ position: "absolute", right: 80, bottom: -13, width: 28, height: 28, background: "#fffdf3", transform: "rotate(45deg)", display: "flex" }} />
      </div>
    </div>,
    { ...OG_SIZE, fonts: [{ name: "Gmarket", data: font, weight: 700, style: "normal" }] },
  );
}

/** 첫 화면의 공유 그림: 흔들고 나서 뚜껑을 연 상자. 막대는 화면과 같은 물리로 굴려 놓고, 수도 오늘 남은 포 그대로다. */
export async function shakeImage({ title, lead, left, all, week, says }: { title: string; lead: string; left: number; all: number; week: string; says: string }) {
  const [font, person, box] = await Promise.all([asset("gmarket-sans-bold.ttf"), picture("mom-side"), picture("tray")]);
  const [w, h] = [560, 368];
  const tray: Tray = { w, h, x0: w * 0.062, x1: w * 0.938, rim: 0, floor: h * 0.925, wall: w * 0.062 };
  // 같은 주에는 늘 같은 모양이 나오게 정해진 차례의 수로 흔든다
  let seed = 7;
  const pile = pileOf(tray, left, all, () => (seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 900; i++) step(pile, tray, i < 420 ? Math.sin(i / 13) * 0.16 : 0, i < 420 ? 0.03 + Math.cos(i / 9) * 0.08 : 0.09);
  const sticks = Array.from({ length: pile.n }, (_, i) => {
    const [ax, ay, bx, by] = [pile.x[i * 2]!, pile.y[i * 2]!, pile.x[i * 2 + 1]!, pile.y[i * 2 + 1]!].map((v) => v.toFixed(1));
    const tie = 0.16;
    const [tx, ty] = [Number(ax) + (Number(bx) - Number(ax)) * tie, Number(ay) + (Number(by) - Number(ay)) * tie];
    const turn = Math.atan2(Number(by) - Number(ay), Number(bx) - Number(ax));
    const [nx, ny] = [-Math.sin(turn) * pile.r * 0.9, Math.cos(turn) * pile.r * 0.9];
    return `<path d="M${ax} ${ay}L${bx} ${by}" stroke="#8d1512" stroke-width="${(pile.r * 2).toFixed(1)}" stroke-linecap="round"/><path d="M${ax} ${(Number(ay) - pile.r * 0.22).toFixed(1)}L${bx} ${(Number(by) - pile.r * 0.22).toFixed(1)}" stroke="#d8372f" stroke-width="${(pile.r * 1.35).toFixed(1)}" stroke-linecap="round"/><path d="M${(tx - nx).toFixed(1)} ${(ty - ny).toFixed(1)}L${(tx + nx).toFixed(1)} ${(ty + ny).toFixed(1)}" stroke="#e8b04a" stroke-width="3"/>`;
  }).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${sticks}</svg>`;
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#cdd8b8", color: "#34180f", fontFamily: "Gmarket" }}>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 130, background: "#d9b373", borderTop: "14px solid #b98d4c", display: "flex" }} />
      <div style={{ position: "absolute", left: 64, top: 56, width: 510, display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 40, color: "#c4231f", letterSpacing: -2 }}>또 그거</div>
        <div style={{ fontSize: 66, lineHeight: 1.22, marginTop: 34, letterSpacing: -3, wordBreak: "keep-all" }}>{fit(title)}</div>
        <div style={{ width: 480, fontSize: 28, lineHeight: 1.45, marginTop: 24, wordBreak: "keep-all" }}>{fit(lead)}</div>
      </div>
      <img src={person} width={250} height={352} style={{ position: "absolute", left: 850, top: 24 }} />
      {/* 점토 상자 그림은 앞면보다 모서리만큼 크다(app/shake.css와 같은 비) */}
      <img src={box} width={574} height={388} style={{ position: "absolute", left: 589, top: 199 }} />
      <img src={`data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`} width={w} height={h} style={{ position: "absolute", left: 596, top: 212 }} />
      <div style={{ position: "absolute", left: 640, top: 70, display: "flex", padding: "20px 30px 16px", borderRadius: 34, background: "#fffdf3", fontSize: 46, letterSpacing: -2, boxShadow: "0 6px 6px rgba(60, 30, 10, .22)" }}>{fit(says)}</div>
      <div style={{ position: "absolute", left: 64, bottom: 40, display: "flex", fontSize: 24 }}>{`출처: GenRank.com, ${week.slice(0, 4)}년 ${koreanDate(week)} 주`}</div>
    </div>,
    { ...OG_SIZE, fonts: [{ name: "Gmarket", data: font, weight: 700, style: "normal" }] },
  );
}
