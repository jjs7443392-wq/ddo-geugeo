import { rattle, type Rattle } from "@/lib/rattle";
import { add, eat, MOST, pileOf, pullOf, step, type Pile, type Tray } from "@/lib/sticks";

/** 한 걸음은 1/120초. G는 휴대폰을 똑바로 세웠을 때 한 걸음에 붙는 빠르기(px) */
const [TICK, G, MOST_PULL] = [1000 / 120, 0.16, 1.3];
/** 손을 멈추고 이만큼(ms) 지나면 막대를 가라앉히기 시작하고, 이만큼 지나면 소리도 그리기도 멈춘다 */
const [COOL, STOP] = [600, 2400];
/** 상자 그림에서 안쪽이 차지하는 자리. 그림을 바꾸면 여기만 고친다 */
const IN = { side: 0.062, top: 0.05, floor: 0.075 };
/** 막대 색: 밝은 곳, 바탕, 어두운 곳, 끈 */
const PAINT = [["#ee6a5c", "#c4231f", "#8f1310", "#f6d48a"], ["#f8d58c", "#e8b04a", "#b27a1e", "#c4231f"]] as const;

/** 아이폰과 아이패드는 기울기의 부호가 거꾸로다. requestPermission은 이제 크롬에도 있어 그것으로는 가르지 못한다. 길게 누를 때의 창을 끄는 이 규칙은 iOS의 사파리 엔진에만 있다 */
const APPLE = () => CSS.supports("-webkit-touch-callout", "none");

type Parts = { canvas: HTMLCanvasElement; /** 상자 그림 */ tray: HTMLElement; /** 손이나 단추로 흔들면 함께 움직이는 것 */ mover: HTMLElement };
export type Hush = "" | "tap" | "late" | "off";
type Job = { kind: "eat" | "add"; many: number; every: number; wait: number; at: number; tell?: (done: number) => void; done?: () => void };

/** 상자를 그리고 굴리는 것. 화면의 글과 단추는 Shake가 맡고, 여기서는 막대와 소리만 다룬다 */
export class Play {
  private pile: Pile | null = null;
  private box: Tray = { w: 0, h: 0, x0: 0, x1: 0, rim: 0, floor: 0, wall: 0 };
  private brush: CanvasRenderingContext2D | null;
  private paint: HTMLCanvasElement[] = [];
  private dots = 1;
  private raf = 0;
  private clock = 0;
  private owed = 0;
  /** 마지막으로 흔들거나 기울이거나 부은 뒤로 지난 시간(ms) */
  private rest = STOP;
  /** 쏠리는 쪽. 기울이지 않으면 아래 */
  private pull = { x: 0, y: G };
  /** 상자가 밀린 자리와 바로 앞 걸음의 자리 */
  private at = { x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0 };
  private aim = { x: 0, y: 0 };
  private auto = 0;
  private jobs: Job[] = [];
  private sound: Rattle | null = null;
  /** 처음 흔들 때 늦지 않게 화면을 열 때 받아 둔다 */
  private lost = false;
  private bytes = this.receive();
  private asked: Promise<boolean> | null = null;
  private buzz = 0;
  private effort = 0;
  /** left: 남아 있던 것, fresh: 새로 온 것, all: 상자에 꽉 차는 수. 그리는 막대는 MOST까지라 실제 수는 여기서 센다 */
  private count = { left: 0, fresh: 0, all: 1 };
  private seen = true;
  private eye: IntersectionObserver;
  private ruler: ResizeObserver;
  /** 휴대폰의 기울기를 받고 있는지 */
  sensing = false;
  /** 손으로 충분히 흔들었을 때 */
  onShaken: (() => void) | null = null;
  /** 휴대폰을 돌려 상자의 크기가 바뀌었을 때 */
  onFit: (() => void) | null = null;

  /** calm: 움직임을 줄여 달라고 해 둔 휴대폰. 상자는 가만히 있고 소리만 난다 */
  constructor(private parts: Parts, readonly calm: boolean) {
    this.brush = parts.canvas.getContext("2d");
    this.ruler = new ResizeObserver(() => this.measure());
    this.ruler.observe(parts.canvas);
    this.eye = new IntersectionObserver(([e]) => {
      this.seen = !!e?.isIntersecting;
      if (this.seen) this.wake(COOL);
    });
    this.eye.observe(parts.canvas);
    window.addEventListener("devicemotion", this.tilt);
  }
  /** 못 받았으면 다음에 누를 때 다시 받는다. 소리를 못 받아도 상자는 구른다 */
  private receive(): Promise<ArrayBuffer> {
    const got = fetch("/sound/sticks.wav").then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))));
    got.catch(() => (this.lost = true));
    return got;
  }
  private load = () => {
    if (this.lost) [this.lost, this.bytes] = [false, this.receive()];
    return this.bytes;
  };
  destroy() {
    cancelAnimationFrame(this.raf);
    this.ruler.disconnect();
    this.eye.disconnect();
    this.sound?.stop();
    window.removeEventListener("devicemotion", this.tilt);
  }

  private measure() {
    const { canvas, tray } = this.parts;
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (!w || !h || (w === this.box.w && h === this.box.h)) return;
    this.dots = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * this.dots);
    canvas.height = Math.round(h * this.dots);
    const [x, y, tw, th] = [tray.offsetLeft - canvas.offsetLeft, tray.offsetTop - canvas.offsetTop, tray.offsetWidth, tray.offsetHeight];
    const was = this.box;
    this.box = { w, h, x0: x + tw * IN.side, x1: x + tw * (1 - IN.side), rim: y + th * IN.top, floor: y + th * (1 - IN.floor), wall: tw * IN.side };
    if (!this.pile) return this.fill(this.count.left, this.count.all);
    // 휴대폰을 돌리거나 창을 줄이면 쌓인 모양 그대로 새 상자에 맞춘다
    const [p, now] = [this.pile, this.box];
    const k = (now.x1 - now.x0) / (was.x1 - was.x0);
    for (let i = 0; i < p.n * 2; i++) {
      p.x[i] = p.px[i] = now.x0 + (p.x[i]! - was.x0) * k;
      p.y[i] = p.py[i] = now.floor + (p.y[i]! - was.floor) * k;
    }
    p.len *= k;
    p.r *= k;
    this.dye();
    this.wake(COOL);
    this.onFit?.();
  }

  /** 남은 포를 상자에 눕혀 둔다. all: 상자에 꽉 차는 수 */
  fill(left: number, all: number) {
    this.count = { left, fresh: 0, all };
    this.jobs = [];
    if (!this.box.w) return;
    this.pile = pileOf(this.box, left, all);
    for (let i = 0; i < 240; i++) step(this.pile, this.box, 0, G, i / 240);
    this.dye();
    this.wake(COOL);
  }
  /** 막대 그림을 크기에 맞게 미리 그려 둔다 */
  private dye() {
    const { len, r } = this.pile!;
    const s = this.dots;
    this.paint = PAINT.map(([light, base, dark, tie]) => {
      const c = document.createElement("canvas");
      [c.width, c.height] = [Math.ceil((len + r * 2) * s), Math.ceil(r * 2 * s)];
      const b = c.getContext("2d")!;
      b.scale(s, s);
      const [w, h] = [len + r * 2, r * 2];
      const shade = b.createLinearGradient(0, 0, 0, h);
      for (const [at, color] of [[0, base], [0.22, light], [0.5, base], [1, dark]] as const) shade.addColorStop(at, color);
      b.fillStyle = shade;
      b.beginPath();
      // 옛 브라우저에는 둥근 네모가 없다
      if (b.roundRect) b.roundRect(0.4, 0.4, w - 0.8, h - 0.8, h * 0.34);
      else b.rect(0.4, 0.4, w - 0.8, h - 0.8);
      b.fill();
      b.fillStyle = tie;
      b.fillRect(w * 0.13, 0.4, Math.max(1, w * 0.035), h - 0.8);
      b.fillStyle = dark;
      b.globalAlpha = 0.55;
      b.fillRect(w * 0.94, h * 0.2, Math.max(0.8, w * 0.018), h * 0.6);
      return c;
    });
    if (this.calm) this.draw();
  }

  /**
   * 소리와 기울기를 켠다. 휴대폰은 화면을 누른 뒤에만 둘을 허락하므로 누를 때마다 부르고, 이미 켜졌으면 아무 일도 하지 않는다.
   * 아이폰이 띄운 허락 창을 닫은 뒤에 끝난다. 움직임을 쓰지 말라고 했으면 false
   */
  allow(): Promise<boolean> {
    (this.sound ??= rattle(this.load)).wake();
    const Motion = window.DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
    if (!Motion) return Promise.resolve(false);
    if (!Motion.requestPermission) return Promise.resolve(true);
    if (this.asked) return this.asked;
    // 아이폰이 아직 누른 것으로 치지 않아 되돌려 보냈으면 다음에 누를 때 다시 묻는다. 거절한 답은 다시 묻지 않는다
    const refused = () => ((this.asked = null), false);
    try {
      return (this.asked = Motion.requestPermission().then((said) => said === "granted", refused));
    } catch {
      return Promise.resolve(false);
    }
  }
  /** 소리가 안 나는 까닭. tap: 누르지 않고 흔들기부터 해서, late: 녹음을 아직 못 받아서. 나면 빈 글 */
  get hush(): Hush {
    if (this.sound?.unavailable) return "off";
    return !this.sound?.on() ? "tap" : this.sound.late() ? "late" : "";
  }
  /** 단추로 흔든다 */
  shake(ms = 950) {
    this.auto = ms;
    this.wake();
  }
  /** 손가락이나 마우스로 상자를 민다. null이면 놓음 */
  drag(by: { x: number; y: number } | null) {
    const far = (v: number, most: number) => Math.max(-most, Math.min(most, v));
    this.aim = by ? { x: far(by.x, 34), y: far(by.y, 18) } : { x: 0, y: 0 };
    this.wake();
  }
  private tilt = (e: DeviceMotionEvent) => {
    const a = e.accelerationIncludingGravity;
    if (a?.x == null || a.y == null) return;
    this.sensing = true;
    const force = Math.abs(Math.hypot(a.x, a.y, a.z ?? 0) - 9.8);
    if (force > 5) this.tire(force);
    // 움직임을 줄여 달라고 한 휴대폰: 흔들면 소리는 내되 막대를 기울이지는 않는다
    if (this.calm) return force > 5 ? this.shake(250) : undefined;
    // iOS 16.4 전에는 screen.orientation이 없다
    const turn = window.screen.orientation?.angle ?? (window as unknown as { orientation?: number }).orientation ?? 0;
    const { gx, gy } = pullOf(a.x, a.y, APPLE(), (turn + 360) % 360);
    const far = (v: number) => Math.max(-MOST_PULL, Math.min(MOST_PULL, (v / 9.8) * G * 1.6));
    const next = { x: far(gx), y: far(gy) };
    // 가만히 들고 있을 때의 잔떨림으로는 깨우지 않고, 천천히 기울일 때는 구르되 곧 가라앉게 한다
    const turned = Math.hypot(next.x - this.pull.x, next.y - this.pull.y);
    if (turned > G * 0.09) {
      this.pull = next;
      this.wake(turned > G * 0.5 || force > 2 ? 0 : COOL);
    }
  };
  private tire(force: number) {
    this.effort += force;
    if (this.effort < 90) return;
    this.effort = 0;
    this.onShaken?.();
  }

  /** 하루 한 포씩 드신다. tell에 지금까지 드신 수를 알린다 */
  eat(many: number, tell: (done: number) => void, done: () => void) {
    this.queue({ kind: "eat", many, every: Math.max(28, Math.min(110, 2600 / Math.max(1, many))), wait: 0, at: 0, tell, done });
  }
  /** 새로 온 것을 위에서 붓는다. full: 다 부은 순간, done: 쌓인 것이 가라앉아 뚜껑을 얹을 때 */
  pour(many: number, full: () => void, done: () => void) {
    if (this.pile) this.pile.lid = false;
    this.count.fresh = many;
    this.queue({ kind: "add", many, every: Math.max(11, Math.min(40, 2200 / Math.max(1, many))), wait: 0, at: 0, tell: (n) => n === many && full(), done });
  }
  private queue(job: Job) {
    if (!this.pile || this.calm) {
      job.tell?.(job.many);
      this.settle(job);
      return job.done?.();
    }
    this.jobs = [job];
    this.wake();
  }
  /** 움직이지 않게 해 둔 휴대폰에서는 결과만 놓는다 */
  private settle(job: Job) {
    const [p, b] = [this.pile, this.box];
    if (!p) return;
    for (let i = 0; i < job.many; i++) this.one(job.kind, p, i);
    for (let i = 0; i < 900; i++) step(p, b, 0, G, i / 900);
    this.draw();
  }
  /** 상자에 막대가 다 못 들어가 덜 그렸으면, 실제로 남은 수가 그린 수보다 적어질 때부터 뺀다 */
  private one(kind: Job["kind"], p: Pile, i: number) {
    if (kind === "add") return this.toss(i);
    if (--this.count.left < p.n) eat(p);
  }
  private toss(i: number) {
    const [p, b] = [this.pile!, this.box];
    if (p.n >= MOST) return;
    const wide = b.x1 - b.x0;
    add(p, b.x0 + wide * (0.5 + 0.3 * Math.sin(i * 2.399)), -p.len * (0.4 + (i % 3) * 0.35), Math.sin(i * 1.7) * 0.9, 1);
  }
  /** 새로 온 것 가운데 이만큼만 남기고 치운다. 모자라면 채운다. over: 그래도 넘치면 뚜껑을 닫지 않는다 */
  keep(fresh: number, over: boolean) {
    this.count.fresh = fresh;
    this.jobs = [];
    if (!this.pile) return;
    this.pile = pileOf(this.box, this.count.left + fresh, this.count.all);
    this.pile.lid = !over;
    for (let i = 0; i < Math.min(fresh, this.pile.n); i++) this.pile.kind[this.pile.n - 1 - i] = 1;
    for (let i = 0; i < 240; i++) step(this.pile, this.box, 0, G, i / 240);
    if (this.calm) this.draw();
    this.wake(COOL);
  }
  /** 뚜껑이 얹힐 높이(상자 테두리에서 위로 px). 막대가 테두리보다 낮으면 0 */
  peak(): number {
    const [p, b] = [this.pile, this.box];
    if (!p) return 0;
    let top = b.rim;
    for (let i = 0; i < p.n * 2; i++) if (p.x[i]! > b.x0 && p.x[i]! < b.x1 && p.y[i]! < top && p.y[i]! > b.rim - 160) top = p.y[i]!;
    // 뚜껑이 위의 글을 가리지 않는 데까지만
    return Math.min(b.rim - top, b.rim + this.parts.canvas.offsetTop - 34);
  }
  knock() {
    this.sound?.hit(0.9);
    navigator.vibrate?.(14);
  }

  /** rest: 0이면 방금 흔든 것으로, COOL이면 곧 가라앉을 것으로 친다 */
  private wake(rest = 0) {
    if (this.pile) this.pile.still = 0;
    this.rest = Math.min(this.rest, rest);
    if (!this.raf && this.seen) {
      this.clock = 0;
      this.raf = requestAnimationFrame(this.run);
    }
  }
  private run = (now: number) => {
    this.raf = 0;
    const p = this.pile;
    if (!p) return;
    this.owed += this.clock ? Math.min(50, now - this.clock) : TICK * 2;
    this.clock = now;
    let [loud, many] = [0, 0];
    for (; this.owed >= TICK; this.owed -= TICK) {
      loud = Math.max(loud, this.move(p));
      many += p.knocks;
    }
    loud *= 1 - this.cool;
    if (many && loud > 0.1) {
      this.sound?.hit(loud, many, Math.min(1, p.n / this.count.all));
      if (loud > 0.6 && now - this.buzz > 90) {
        this.buzz = now;
        if (this.sound) navigator.vibrate?.(Math.round(6 + loud * 8));
      }
    }
    const busy = this.jobs.length > 0 || this.auto > 0 || (p.still < 24 && this.rest < STOP) || Math.abs(this.at.x - this.aim.x) + Math.abs(this.at.y - this.aim.y) > 0.3;
    if (!this.calm || !busy) this.draw();
    if (busy && this.seen) this.raf = requestAnimationFrame(this.run);
  };
  private get cool() {
    return Math.max(0, Math.min(1, (this.rest - COOL) / 900));
  }
  private move(p: Pile): number {
    const { at, aim } = this;
    this.rest += TICK;
    if (this.auto > 0) {
      this.auto -= TICK;
      const t = this.auto / 1000;
      const soft = Math.min(1, t * 5);
      aim.x = Math.sin(t * 29) * 30 * soft;
      aim.y = Math.cos(t * 21) * 11 * soft;
      if (this.auto <= 0) aim.x = aim.y = 0;
      this.rest = 0;
    }
    // 상자는 용수철로 매단 듯 따라오고, 막대는 상자가 밀린 만큼 반대로 쏠린다
    const [ax, ay] = [(aim.x - at.x) * 0.09 - at.vx * 0.3, (aim.y - at.y) * 0.09 - at.vy * 0.3];
    at.vx += ax;
    at.vy += ay;
    at.x += at.vx;
    at.y += at.vy;
    if (!this.calm) this.parts.mover.style.transform = Math.abs(at.x) + Math.abs(at.y) < 0.05 ? "" : `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) rotate(${(at.x * 0.07).toFixed(2)}deg)`;
    const far = (v: number) => Math.max(-MOST_PULL, Math.min(MOST_PULL, v));
    if (Math.abs(ax) + Math.abs(ay) > 0.25) this.rest = 0;
    if (this.auto <= 0 && Math.abs(ax) > 0.35) this.tire(Math.abs(ax) * 3);
    const [job] = this.jobs;
    if (job && (job.wait -= TICK) <= 0) {
      job.wait += job.every;
      if (job.at < job.many) {
        this.one(job.kind, p, job.at);
        this.rest = 0;
        job.at++;
        job.tell?.(job.at);
      } else if (job.kind === "eat" || p.still > 6 || (job.at += 0.25) > job.many + 40) {
        this.jobs = [];
        job.done?.();
      }
    }
    return Math.min(1, step(p, this.box, far(this.pull.x - ax), far(this.pull.y - ay), this.cool) / (p.r * 1.7));
  }
  private draw() {
    const [b, p, s] = [this.brush, this.pile, this.dots];
    if (!b || !p) return;
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.clearRect(0, 0, b.canvas.width, b.canvas.height);
    const [w, h] = [p.len + p.r * 2, p.r * 2];
    for (let i = 0; i < p.n; i++) {
      const [ax, ay, bx, by] = [p.x[i * 2]!, p.y[i * 2]!, p.x[i * 2 + 1]!, p.y[i * 2 + 1]!];
      const [c, d] = [((bx - ax) / p.len) * s, ((by - ay) / p.len) * s];
      b.setTransform(c, d, -d, c, ((ax + bx) / 2) * s, ((ay + by) / 2) * s);
      b.drawImage(this.paint[p.kind[i]!]!, -w / 2, -h / 2, w, h);
    }
  }
}
