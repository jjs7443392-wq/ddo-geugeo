import type { Metadata } from "next";
import { FamilyDesk } from "@/components/FamilyDesk";
import { Foot, Top } from "@/components/Top";
import "@/app/room.css";
import "@/app/family.css";

export const metadata: Metadata = {
  title: "식구끼리 선물 찜하기",
  description: "누가 무엇을 사는지 단톡방 주소로 모읍니다. 돌아온 주소를 열면 겹친 선물을 알려 주고, 음력 생신도 휴대폰 달력에 넣어 줍니다.",
  alternates: { canonical: "/family" },
};

export default function FamilyPage() {
  return (
    <>
      <FamilyDesk top={<Top here />} />
      <section className="steps">
        <h2>찜 목록은 이렇게 돌립니다</h2>
        <ol>
          <li>내가 살 것을 찜하고 주소를 단톡방에 보냅니다.</li>
          <li>식구는 그 주소를 열어 자기 것을 찜하고, 다시 단톡방에 보냅니다.</li>
          <li>돌아온 주소를 모두 열면 한 장롱에 모입니다. 같은 걸 골랐으면 먼저 찜한 사람을 알려 줍니다.</li>
        </ol>
        <p>저마다 따로 찜했어도 그 주소를 열 때 하나로 합칠지 물어봅니다. 서버에 저장하지 않아서, 열지 않은 주소의 찜은 보이지 않습니다.</p>
        <p>가입은 없습니다. 음력 생신은 앞으로 5년치를 양력으로 바꿔 휴대폰 달력에 넣어 드립니다.</p>
      </section>
      <Foot />
    </>
  );
}
