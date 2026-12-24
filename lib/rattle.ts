/**
 * 부딪는 소리. 연필 상자와 나무 막대를 실제로 흔들어 녹음한 공개 소리(CC0)에서 부딪는 순간만 잘라 두었다. 만들어 낸 소리는 없다.
 * public/sound/sticks.wav: 0.2초 칸 열 개. 0~6은 막대끼리 스치는 작은 소리, 7~9는 상자 벽을 치는 큰 소리.
 */
const [SLOT, SMALL, ALL] = [0.2, 7, 10];
export type Rattle = { hit: (force: number) => void; /** 멈춰 있으면 깨운다 */ wake: () => void; on: () => boolean; stop: () => void };

/** 누른 손짓 안에서 부르거나 깨워야 휴대폰이 소리를 허락한다. 소리를 못 내는 브라우저에서는 조용히 넘어간다 */
export function rattle(bytes: Promise<ArrayBuffer>): Rattle {
  const Ctx = typeof window === "undefined" ? undefined : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext);
  if (!Ctx) return { hit() {}, wake() {}, on: () => true, stop() {} };
  // 아이폰은 무음 모드면 웹의 소리를 끈다. 이 소리는 단추를 눌러 들으려는 것이라 영상처럼 틀게 한다. 없는 브라우저에서는 넘어간다
  const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
  if (session) session.type = "playback";
  const ctx = new Ctx();
  let sound: AudioBuffer | null = null;
  // 받아 둔 것은 다시 켤 때도 쓰므로 베껴서 푼다
  bytes.then((b) => ctx.decodeAudioData(b.slice(0))).then((b) => void (sound = b), () => {});
  const out = ctx.createDynamicsCompressor();
  out.connect(ctx.destination);
  /** 막대가 많아도 소리가 뭉개지지 않게 잇달아 낼 수 있는 수를 묶는다 */
  let [last, busy] = [0, 0];
  return {
    hit(force) {
      const now = ctx.currentTime;
      if (!sound || force <= 0 || now - last < 0.011 || busy > 14) return;
      last = now;
      busy++;
      const big = force > 0.55;
      const at = big ? SMALL + Math.floor(Math.random() * (ALL - SMALL)) : Math.floor(Math.random() * SMALL);
      const [one, loud] = [ctx.createBufferSource(), ctx.createGain()];
      one.buffer = sound;
      one.playbackRate.value = 0.86 + Math.random() * 0.3;
      loud.gain.value = Math.min(1, 0.1 + force ** 1.4);
      one.connect(loud).connect(out);
      one.onended = () => void busy--;
      one.start(now, at * SLOT, SLOT * 0.95);
    },
    wake: () => void (ctx.state === "running" || ctx.resume().catch(() => {})),
    on: () => ctx.state === "running",
    stop: () => void ctx.close().catch(() => {}),
  };
}
