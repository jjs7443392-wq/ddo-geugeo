import Link from "next/link";
import { MyList } from "./MyList";

/** here: 찜 목록 화면. 자기 자신으로 가는 길을 두면 누를 때 주소에서 목록이 빠진다 */
export function Top({ here = false }: { here?: boolean }) {
  return (
    <header className="top">
      <Link href="/" className="logo">또 그거</Link>
      {here ? <b aria-current="page">찜 목록</b> : <MyList />}
    </header>
  );
}

export function Foot({ week }: { week?: string }) {
  return (
    <footer className="foot">
      <p>
        출처: <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noreferrer">GenRank.com</a>
        {week && `, ${Number(week.slice(5, 7))}월 ${Number(week.slice(8))}일에 시작한 주의 답`}
      </p>
      <p>겹치는 경우와 다음에 겹칠 이름은 그 답을 가지고 이 앱이 센 것입니다. 품질이나 판매 순위가 아니고, 지금 여러분의 AI가 하는 답과 다를 수 있습니다.</p>
      <p>찜 목록은 이 기기와 식구끼리 주고받는 주소에만 있습니다. 서버에 저장하지 않고, 달력에도 찜한 내용은 넣지 않습니다.</p>
    </footer>
  );
}
