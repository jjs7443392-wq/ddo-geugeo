import { Stage } from "./Stage";
import { Top } from "./Top";

/** 자료를 못 받았거나 찾는 것이 없을 때. 무엇을 하면 되는지 적는다. */
export function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="room full">
      <Top />
      <div className="hero" role="alert">
        <h1>{title}</h1>
        {children}
      </div>
      <Stage boxes={[]} mood="wow" later empty="비어 있습니다" alt="빈 장롱 앞에서 놀란 엄마 인형" />
    </div>
  );
}
