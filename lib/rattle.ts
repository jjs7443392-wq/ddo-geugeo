/**
 * 부딪는 소리. 연필 상자와 나무 막대를 실제로 흔들어 녹음한 공개 소리(CC0)에서 부딪는 순간만 잘라 두었다. 만들어 낸 소리는 없다.
 * public/sound/sticks.wav: 0.2초 칸 열 개. 0~6은 막대끼리 스치는 작은 소리, 7~9는 상자 벽을 치는 큰 소리.
 */
const [SLOT, SMALL, ALL] = [0.2, 7, 10];
export type Rattle = { unavailable?: boolean; /** force: 세기, many: 한꺼번에 부딪은 수, full: 상자에 찬 정도(0에서 1) */ hit: (force: number, many?: number, full?: number) => void; /** 멈춰 있으면 깨우고, 녹음을 못 받았으면 다시 받는다 */ wake: () => void; on: () => boolean; /** 녹음을 받지 못했거나 아직 받는 중인지 */ late: () => boolean; stop: () => void };

/** 누른 손짓 안에서 부르거나 깨워야 휴대폰이 소리를 허락한다. 소리를 못 내는 브라우저에서는 조용히 넘어간다 */
export function rattle(load: () => Promise<ArrayBuffer>): Rattle {
  const Ctx = typeof window === "undefined" ? undefined : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext);
  const silent: Rattle = { unavailable: true, hit() {}, wake() {}, on: () => false, late: () => false, stop() {} };
  if (!Ctx) return silent;
  let ctx: AudioContext;
  try {
    ctx = new Ctx();
  } catch {
    return silent;
  }
  // 아이폰은 무음 모드면 웹의 소리를 끈다. 이 소리는 단추를 눌러 들으려는 것이라 영상처럼 틀게 한다. 없는 브라우저에서는 넘어간다
  const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
  try {
    if (session) session.type = "playback";
  } catch {
    // 재생 모드를 바꿀 수 없어도 기본 모드에서 녹음을 틀 수 있다.
  }
  let sound: AudioBuffer | null = null;
  let asking = false;
  const get = () => {
    if (sound || asking) return;
    asking = true;
    // 받아 둔 것은 다시 켤 때도 쓰므로 베껴서 푼다
    load().then((b) => ctx.decodeAudioData(b.slice(0))).then((b) => void (sound = b), () => {}).then(() => void (asking = false));
  };
  const out = ctx.createDynamicsCompressor();
  out.connect(ctx.destination);
  /** 막대가 많아도 소리가 뭉개지지 않게 잇달아 낼 수 있는 수를 묶는다 */
  let [last, busy] = [0, 0];
  return {
    hit(force, many = 1, full = 0) {
      const now = ctx.currentTime;
      if (!sound || force <= 0 || now - last < 0.011) return;
      last = now;
      // 하나가 부딪으면 한 번, 열여섯이 넘게 부딪으면 세 번을 조금씩 어긋나게 낸다
      const times = many < 4 ? 1 : many < 16 ? 2 : 3;
      for (let i = 0; i < times && busy < 26; i++) {
        busy++;
        const big = i === 0 && force > 0.55;
        const at = big ? SMALL + Math.floor(Math.random() * (ALL - SMALL)) : Math.floor(Math.random() * SMALL);
        const [one, loud] = [ctx.createBufferSource(), ctx.createGain()];
        one.buffer = sound;
        // 많이 찬 상자는 조금 낮고 묵직하게
        one.playbackRate.value = 0.92 - full * 0.16 + Math.random() * 0.26;
        loud.gain.value = Math.min(1, 0.1 + force ** 1.4) * (i ? 0.6 : 1) * (0.7 + full * 0.3);
        one.connect(loud).connect(out);
        one.onended = () => void busy--;
        one.start(now + i * (0.003 + Math.random() * 0.006), at * SLOT, SLOT * 0.95);
      }
    },
    wake() {
      get();
      if (ctx.state !== "running") ctx.resume().catch(() => {});
    },
    on: () => ctx.state === "running",
    late: () => !sound,
    stop: () => void ctx.close().catch(() => {}),
  };
}
