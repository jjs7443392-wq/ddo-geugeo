import { Notice } from "@/components/Notice";
import { Search } from "@/components/Search";
import "@/app/room.css";

export const metadata = { title: "지금은 없는 선물", robots: { index: false } };

export default function NotFound() {
  return (
    <Notice title="지금 답에는 없는 선물입니다">
      <p className="lead">AI가 권하는 이름은 일요일마다 새로 잽니다. 전에 있던 선물이 새로 잰 주에는 빠졌거나, 그 질문의 답을 아직 받지 못했을 수 있습니다.</p>
      <Search label="다른 이름으로 찾기" />
    </Notice>
  );
}
