import { OG_SIZE, roomImage } from "@/lib/og";

export const alt = "첫째, 둘째, 막내의 물음표 상자가 담긴 엄마 장롱과 웃는 엄마 점토 인형";
export const size = OG_SIZE;
export const contentType = "image/png";

/** 찜 목록 주소를 붙였을 때의 그림. 식구 이름과 선물은 서버로 오지 않으므로, 지어낸 선물 대신 물음표를 적는다. */
export default function Image() {
  return roomImage({
    title: "엄마\u00a0선물, 내\u00a0것도 찜해\u00a0주세요",
    lead: "같은 걸 고르면 먼저 찜한 사람을 알려 줍니다. 찜하고 이 방에 다시 보내 주세요.",
    boxes: [
      { label: "첫째 ?", color: "teal" },
      { label: "둘째 ?", color: "ochre" },
      { label: "막내 ?", color: "red" },
    ],
    face: "smile",
  });
}
