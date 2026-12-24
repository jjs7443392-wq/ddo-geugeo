"use client";

import { useEffect, useRef, useState } from "react";
import { restOf } from "@/lib/door";

/** open: 열려 있음, stuck: 겹친 상자에 걸려 안 닫힘, shut: 닫힘 */
export type DoorAt = "open" | "stuck" | "shut";
/** over: 겹친 상자 수. 많을수록 문이 덜 닫힌다. tries: 닫아 본 횟수로, 바뀔 때마다 다시 튕긴다. wait: 닫히기 전에 상자 이름을 읽을 틈(밀리초). load: 든 상자 수. 늘면 문을 다시 열어 넣는 것을 보여 준다. onPush: 손으로 밀거나 눌러 닫을 때 */
export type Door = { at: DoorAt; over?: number; tries?: number; wait?: number; load?: number; /** 상자에 짧은 이름만 있어 문을 더 닫아도 되는지 */ bare?: boolean; onPush?: () => void };

const OPEN = 101;

/**
 * 엄마 장롱의 문 두 짝. 상자가 겹치면 상자에 걸려 튕기고, 겹치지 않으면 닫힌다.
 * 장롱을 옆으로 밀면 손을 따라 닫히고, 누르기만 해도 된다. 닫힌 문은 누르면 다시 열려 안을 볼 수 있다.
 */
export function Doors({ at, over = 0, tries = 0, wait = 0, load = 0, bare = false, onPush }: Door) {
  const box = useRef<HTMLDivElement>(null);
  const from = useRef<{ x: number; id: number; moved: boolean } | null>(null);
  /** 닫힌 문을 눌러 열어 본 것. null: 아직 누른 적 없음 */
  const [peek, setPeek] = useState<boolean | null>(null);
  useEffect(() => {
    setPeek(null);
    if (at === "open") box.current?.style.removeProperty("--from");
  }, [at, tries, load]);
  // 처음 그릴 때와 상자가 늘 때는 문을 열어 두고 시작한다. 그래야 안에 무엇이 들었는지 보고 닫힌다
  const [up, setUp] = useState(false);
  const had = useRef(load);
  useEffect(() => {
    const more = load > had.current;
    had.current = load;
    if (up && !more) return;
    setUp(false);
    const t = setTimeout(() => setUp(true), more ? 420 : 40);
    return () => clearTimeout(t);
  }, [load]);
  const rest = restOf(over, !bare);
  const now: DoorAt = !up || (at === "shut" && peek) ? "open" : at;

  /** 손을 따라 움직이는 동안의 각도. 상자에 걸리는 자리부터는 거의 밀리지 않는다 */
  function follow(dx: number) {
    const wide = box.current?.offsetWidth || 1;
    const want = OPEN - (Math.abs(dx) / (wide * 0.45)) * OPEN;
    const stop = over > 1 ? rest : 0;
    return want > stop ? want : stop - Math.min(6, (stop - want) * 0.08);
  }
  /** 손을 뗀다. 놓은 자리에서 이어 튕기게 그 각도를 남긴다 */
  function free() {
    const style = box.current?.style;
    const last = style?.getPropertyValue("--hand");
    if (last) style!.setProperty("--from", last);
    style?.removeProperty("--hand");
  }
  const hand = onPush && at === "open";
  /** 방금 문을 닫은 손짓에 뒤따라오는 click. 이것까지 받으면 닫자마자 다시 열린다 */
  const done = useRef(false);

  return (
    <div
      className="doors"
      ref={box}
      data-at={now}
      data-try={tries % 2}
      data-hand={hand || (at === "shut" && !!peek) || undefined}
      style={{ "--rest": `${rest}deg`, "--wait": `${peek === null && at === "shut" ? wait : 0}ms` } as React.CSSProperties}
      onPointerDown={(e) => {
        done.current = false;
        if (!hand || e.button !== 0) return;
        from.current = { x: e.clientX, id: e.pointerId, moved: false };
      }}
      onPointerMove={(e) => {
        const start = from.current;
        if (!start || start.id !== e.pointerId) return;
        const dx = e.clientX - start.x;
        if (!start.moved && Math.abs(dx) < 6) return;
        if (!start.moved) e.currentTarget.setPointerCapture(e.pointerId);
        start.moved = true;
        box.current?.style.setProperty("--hand", `${follow(dx)}deg`);
      }}
      onPointerUp={(e) => {
        const start = from.current;
        from.current = null;
        free();
        if (!start) return;
        done.current = true;
        // 조금만 밀었으면 닫을 생각이 없던 것으로 보고 다시 연다. 그냥 눌렀으면 닫는다
        if (!start.moved || Math.abs(e.clientX - start.x) > (box.current?.offsetWidth ?? 0) * 0.12) onPush?.();
      }}
      onPointerCancel={() => {
        from.current = null;
        free();
      }}
      onClick={() => at === "shut" && !done.current && setPeek((v) => !v)}
    >
      {(["left", "right"] as const).map((side) => (
        <div className="leaf" data-side={side} key={side}>
          <img src={`/clay/door-${side}.webp`} width={420} height={1110} alt="" />
          <img src={`/clay/door-in-${side}.webp`} width={200} height={1000} alt="" />
        </div>
      ))}
    </div>
  );
}
