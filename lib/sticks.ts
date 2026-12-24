/**
 * 상자 안에서 구르는 홍삼 스틱. 막대 하나가 한 포다.
 *
 * 막대마다 두 끝점을 움직이고, 겹치면 서로 밀어낸다(위치로 푸는 물리). 휴대폰을 기울인 쪽이 아래가 되고, 흔들면 상자 벽과 서로 부딪는다.
 * 부딪는 세기를 돌려주어 소리와 진동이 막대의 수를 따라가게 한다: 많이 남았으면 빽빽하게, 적게 남았으면 달그락, 비었으면 조용하다.
 * 화면이나 시계를 쓰지 않아 시험에서 그대로 돌린다.
 */
export type Tray = { w: number; h: number; /** 상자 안쪽 */ x0: number; x1: number; rim: number; floor: number; /** 옆벽의 두께 */ wall: number };
export type Pile = {
  n: number;
  /** 막대 i의 두 끝점은 2i와 2i+1 */
  x: Float32Array;
  y: Float32Array;
  px: Float32Array;
  py: Float32Array;
  /** 0: 남아 있던 것, 1: 새로 온 것 */
  kind: Uint8Array;
  /** 끝점 사이 길이와 반지름 */
  len: number;
  r: number;
  /** 뚜껑. 흔드는 동안에는 닫혀 있고 새로 부을 때 열린다 */
  lid: boolean;
  still: number;
  /** 이번 걸음에 소리가 날 만큼 세게 부딪은 곳의 수 */
  knocks: number;
};
/** 한 번에 굴리는 막대의 최대 수. 넘치면 어차피 밖으로 쏟아진다 */
export const MOST = 260;

/** 처음 드린 포(all)를 다 넣으면 상자가 꽉 차게 막대의 굵기를 정한다. 길이는 굵기의 여섯 배 */
export function sizeFor(tray: Tray, all: number): { len: number; r: number } {
  const room = (tray.x1 - tray.x0) * (tray.floor - tray.rim);
  const r = Math.min(8, Math.max(2.6, Math.sqrt((room * 0.93) / Math.max(1, all) / 23)));
  return { r, len: r * 10 };
}

export function pileOf(tray: Tray, count: number, all: number, random: () => number = Math.random): Pile {
  const { len, r } = sizeFor(tray, all);
  const size = MOST * 2;
  const p: Pile = { n: 0, x: new Float32Array(size), y: new Float32Array(size), px: new Float32Array(size), py: new Float32Array(size), kind: new Uint8Array(MOST), len, r, lid: true, still: 0, knocks: 0 };
  // 바닥부터 한 줄씩 가지런히 눕혀 둔다
  const [wide, tall] = [tray.x1 - tray.x0, r * 2.02];
  const each = Math.max(1, Math.floor(wide / (len + r * 2.1)));
  for (let i = 0; i < Math.min(count, MOST); i++) {
    const [row, col] = [Math.floor(i / each), i % each];
    const cx = tray.x0 + ((col + 0.5) / each) * wide + (random() - 0.5) * (wide / each - len - r * 2) * 0.9;
    add(p, cx, tray.floor - r - row * tall, (random() - 0.5) * 0.02, 0);
  }
  return p;
}
/** 막대 하나를 놓는다. turn: 누운 각도 */
export function add(p: Pile, cx: number, cy: number, turn: number, kind: number) {
  if (p.n >= MOST) return;
  const [a, b] = [p.n * 2, p.n * 2 + 1];
  const [dx, dy] = [(Math.cos(turn) * p.len) / 2, (Math.sin(turn) * p.len) / 2];
  p.x[a] = p.px[a] = cx - dx;
  p.y[a] = p.py[a] = cy - dy;
  p.x[b] = p.px[b] = cx + dx;
  p.y[b] = p.py[b] = cy + dy;
  p.kind[p.n++] = kind;
  p.still = 0;
}
function drop(p: Pile, i: number) {
  const last = --p.n;
  for (const list of [p.x, p.y, p.px, p.py]) {
    list[i * 2] = list[last * 2]!;
    list[i * 2 + 1] = list[last * 2 + 1]!;
  }
  p.kind[i] = p.kind[last]!;
  p.still = 0;
}
/** 맨 위 한 포를 드신다 */
export function eat(p: Pile): boolean {
  let top = -1;
  for (let i = 0; i < p.n; i++) if (top < 0 || p.y[i * 2]! + p.y[i * 2 + 1]! < p.y[top * 2]! + p.y[top * 2 + 1]!) top = i;
  if (top >= 0) drop(p, top);
  return top >= 0;
}

/** 가장 빠른 막대가 부딪는 힘에 대한 비. 이보다 약하게 스친 것은 소리로 치지 않는다 */
export const LOUD = 0.3;
const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
/** 두 선분이 가장 가까운 자리. s와 t는 0에서 1 */
const near = { s: 0, t: 0, dx: 0, dy: 0 };
function closest(p: Pile, i: number, j: number) {
  const { x, y } = p;
  const [a, b, c, d] = [i * 2, i * 2 + 1, j * 2, j * 2 + 1];
  const [ux, uy, vx, vy] = [x[b]! - x[a]!, y[b]! - y[a]!, x[d]! - x[c]!, y[d]! - y[c]!];
  const [wx, wy] = [x[a]! - x[c]!, y[a]! - y[c]!];
  const [uu, vv, uv, uw, vw] = [ux * ux + uy * uy || 1e-6, vx * vx + vy * vy || 1e-6, ux * vx + uy * vy, ux * wx + uy * wy, vx * wx + vy * wy];
  const den = uu * vv - uv * uv;
  let s = den > 1e-6 * uu * vv ? clamp((uv * vw - vv * uw) / den, 0, 1) : 0.5;
  let t = (uv * s + vw) / vv;
  if (t < 0 || t > 1) {
    t = clamp(t, 0, 1);
    s = clamp((uv * t - uw) / uu, 0, 1);
  }
  near.s = s;
  near.t = t;
  near.dx = wx + ux * s - vx * t;
  near.dy = wy + uy * s - vy * t;
}

const pairs = new Int32Array(24000);
/** 풀기 전의 빠르기. 겹침을 푼 힘으로 막대가 튀어 오르지 않게, 풀고 난 빠르기를 이보다 키우지 않는다 */
const speed = new Float32Array(MOST * 2);
/**
 * 한 걸음(1/120초). gx와 gy는 한 걸음에 더해지는 빠르기(px).
 * cool은 0에서 1: 흔들던 손이 멈춘 뒤 막대를 가라앉히는 힘이다. 이것이 없으면 꽉 찬 상자 속의 막대가 서로 밀며 끝없이 떤다.
 * 돌려주는 값은 이번 걸음에 부딪은 것 가운데 가장 센 것(0이면 조용함)이다.
 */
export function step(p: Pile, tray: Tray, gx: number, gy: number, cool = 0): number {
  const { x, y, px, py, r, len } = p;
  const [m, top] = [p.n * 2, r * 1.7];
  let moved = 0;
  for (let i = 0; i < m; i++) {
    const vx = clamp((x[i]! - px[i]!) * 0.994 + gx, -top, top);
    const vy = clamp((y[i]! - py[i]!) * 0.994 + gy, -top, top);
    speed[i] = Math.hypot(vx, vy);
    px[i] = x[i]!;
    py[i] = y[i]!;
    x[i] = x[i]! + vx;
    y[i] = y[i]! + vy;
  }
  // 닿을 만한 짝만 미리 고른다
  let k = 0;
  const reach = r * 2 + 1.5;
  for (let i = 0; i < p.n; i++) {
    const [ax, ay, bx, by] = [x[i * 2]!, y[i * 2]!, x[i * 2 + 1]!, y[i * 2 + 1]!];
    const [l, h, t, b] = [Math.min(ax, bx) - reach, Math.max(ax, bx) + reach, Math.min(ay, by) - reach, Math.max(ay, by) + reach];
    for (let j = i + 1; j < p.n && k < pairs.length - 1; j++) {
      const [cx, cy, dx, dy] = [x[j * 2]!, y[j * 2]!, x[j * 2 + 1]!, y[j * 2 + 1]!];
      if ((cx < l && dx < l) || (cx > h && dx > h) || (cy < t && dy < t) || (cy > b && dy > b)) continue;
      pairs[k++] = i;
      pairs[k++] = j;
    }
  }
  let hit = 0;
  p.knocks = 0;
  const met = (force: number) => {
    if (force > top * LOUD) p.knocks++;
    if (force > hit) hit = force;
  };
  for (let turn = 0; turn < 7; turn++) {
    for (let q = 0; q < k; q += 2) met(touch(p, pairs[q]!, pairs[q + 1]!, turn === 0));
    for (let i = 0; i < m; i++) met(wall(p, tray, i, turn === 0));
    if (!p.lid) for (let i = 0; i < p.n; i++) corner(p, tray, i);
    for (let i = 0; i < p.n; i++) {
      const [a, b] = [i * 2, i * 2 + 1];
      const [dx, dy] = [x[b]! - x[a]!, y[b]! - y[a]!];
      const d = Math.hypot(dx, dy) || 1e-3;
      const c = ((d - len) / d) * 0.5;
      x[a] = x[a]! + dx * c;
      y[a] = y[a]! + dy * c;
      x[b] = x[b]! - dx * c;
      y[b] = y[b]! - dy * c;
    }
  }
  for (let i = 0; i < m; i++) {
    const [vx, vy] = [x[i]! - px[i]!, y[i]! - py[i]!];
    const v = Math.hypot(vx, vy);
    // 거의 멈춘 막대는 떨지 않고 멈추게 한다
    const most = speed[i]! * 0.96 + 0.02;
    const keep = (v > most ? most / v : v < 0.35 ? 0.86 : 1) * (1 - 0.5 * cool);
    if (keep < 1) {
      px[i] = x[i]! - vx * keep;
      py[i] = y[i]! - vy * keep;
    }
    moved += v * keep;
  }
  // 상자 밖으로 떨어진 것은 치운다
  for (let i = p.n - 1; i >= 0; i--) if (Math.min(y[i * 2]!, y[i * 2 + 1]!) > tray.h + len) drop(p, i);
  p.still = moved < m * 0.045 ? p.still + 1 : 0;
  return hit;
}

/** 두 막대가 닿으면 반씩 밀어내고, 스치는 힘으로 미끄러짐을 줄인다 */
function touch(p: Pile, i: number, j: number, first: boolean): number {
  closest(p, i, j);
  const { s, t } = near;
  let { dx, dy } = near;
  const { x, y, px, py, r } = p;
  let d = Math.hypot(dx, dy);
  if (d >= r * 2) return 0;
  const [a, b, c, e] = [i * 2, i * 2 + 1, j * 2, j * 2 + 1];
  let deep = r * 2 - d;
  if (d < 1e-3) {
    // 엇갈려 겹쳤으면 가운데끼리 멀어지는 쪽으로 조금씩 푼다
    dx = x[a]! + x[b]! - x[c]! - x[e]! || 1;
    dy = y[a]! + y[b]! - y[c]! - y[e]! || -1;
    d = Math.hypot(dx, dy);
    deep = r * 0.5;
  }
  const [nx, ny, wa, wb, wc, we] = [dx / d, dy / d, 1 - s, s, 1 - t, t];
  const share = deep / (wa * wa + wb * wb + wc * wc + we * we);
  const rx = (x[a]! - px[a]!) * wa + (x[b]! - px[b]!) * wb - (x[c]! - px[c]!) * wc - (x[e]! - px[e]!) * we;
  const ry = (y[a]! - py[a]!) * wa + (y[b]! - py[b]!) * wb - (y[c]! - py[c]!) * wc - (y[e]! - py[e]!) * we;
  const slip = clamp(ry * nx - rx * ny, -deep * 0.4, deep * 0.4) * (share / deep);
  const [mx, my] = [nx * share + ny * slip, ny * share - nx * slip];
  x[a] = x[a]! + mx * wa;
  y[a] = y[a]! + my * wa;
  x[b] = x[b]! + mx * wb;
  y[b] = y[b]! + my * wb;
  x[c] = x[c]! - mx * wc;
  y[c] = y[c]! - my * wc;
  x[e] = x[e]! - mx * we;
  y[e] = y[e]! - my * we;
  return first ? Math.max(0, -(rx * nx + ry * ny)) : 0;
}

/** 상자의 벽과 바닥. 뚜껑이 열려 있으면 테두리 위로 나온 끝은 자유롭다 */
function wall(p: Pile, tray: Tray, i: number, first: boolean): number {
  const { x, y, px, py, r } = p;
  const mid = tray.wall / 2;
  let hit = 0;
  const inside = p.lid || (x[i]! > tray.x0 - mid && x[i]! < tray.x1 + mid);
  const side = (at: number) => {
    if (first) hit = Math.max(hit, Math.abs(x[i]! - px[i]!));
    x[i] = at;
    py[i] = py[i]! + (y[i]! - py[i]!) * 0.12;
  };
  const flat = (at: number) => {
    if (first) hit = Math.max(hit, Math.abs(y[i]! - py[i]!));
    y[i] = at;
    px[i] = px[i]! + (x[i]! - px[i]!) * 0.22;
  };
  if (p.lid || y[i]! > tray.rim) {
    if (inside) {
      if (x[i]! < tray.x0 + r) side(tray.x0 + r);
      else if (x[i]! > tray.x1 - r) side(tray.x1 - r);
      if (y[i]! > tray.floor - r) flat(tray.floor - r);
      if (p.lid && y[i]! < tray.rim + r) flat(tray.rim + r);
    } else if (x[i]! < tray.x0) x[i] = Math.min(x[i]!, tray.x0 - tray.wall - r);
    else x[i] = Math.max(x[i]!, tray.x1 + tray.wall + r);
  }
  return hit;
}
/** 테두리 모서리에 걸친 막대를 밀어 올린다. 이것이 없으면 막대가 벽을 뚫고 지난다 */
function corner(p: Pile, tray: Tray, i: number) {
  const { x, y } = p;
  const [a, b] = [i * 2, i * 2 + 1];
  const mid = tray.wall / 2;
  for (const cx of [tray.x0 - mid, tray.x1 + mid]) {
    const [ux, uy] = [x[b]! - x[a]!, y[b]! - y[a]!];
    const s = clamp(((cx - x[a]!) * ux + (tray.rim + mid - y[a]!) * uy) / (ux * ux + uy * uy || 1e-6), 0, 1);
    const [dx, dy] = [x[a]! + ux * s - cx, y[a]! + uy * s - tray.rim - mid];
    const d = Math.hypot(dx, dy) || 1e-3;
    if (d >= mid + p.r) continue;
    const share = (mid + p.r - d) / ((1 - s) ** 2 + s ** 2) / d;
    x[a] = x[a]! + dx * share * (1 - s);
    y[a] = y[a]! + dy * share * (1 - s);
    x[b] = x[b]! + dx * share * s;
    y[b] = y[b]! + dy * share * s;
  }
}

/** 휴대폰이 잰 값(m/s²)을 상자 안에서 막대가 쏠리는 쪽으로 바꾼다. 아이폰은 부호가 반대이다. turn: 화면을 돌린 각도(0, 90, 180, 270). 상 위에 눕혀 두면 보이는 화면의 아래쪽으로 조금 쏠리게 한다 */
export function pullOf(ax: number, ay: number, apple: boolean, turn = 0): { gx: number; gy: number } {
  const s = apple ? -1 : 1;
  const [x, y] = [-ax * s, ay * s];
  const [gx, gy] = turn === 90 ? [y, -x] : turn === 180 ? [-x, -y] : turn === 270 ? [-y, x] : [x, y];
  return Math.hypot(gx, gy) < 2.5 ? { gx, gy: gy + 3 } : { gx, gy };
}
