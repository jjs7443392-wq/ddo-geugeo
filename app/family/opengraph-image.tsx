import { OG_SIZE, roomImage } from "@/lib/og";

export const alt = "식구마다 다른 선물이 담긴 엄마 장롱과 웃는 엄마 점토 인형";
export const size = OG_SIZE;
export const contentType = "image/png";

/** 찜 목록 주소를 붙였을 때의 그림. 식구 이름과 선물은 서버로 오지 않으므로 보기로 채운다. */
export default function Image() {
  return roomImage({
    title: "식구끼리 선물 찜하기",
    lead: "같은 걸 고르면 먼저 찜한 사람을 알려 줍니다. 찜하고 이 방에 다시 보내 주세요.",
    boxes: [
      { label: "첫째 스카프", color: "teal" },
      { label: "둘째 홍삼", color: "ochre" },
      { label: "막내 꽃", color: "red" },
    ],
    face: "smile",
  });
}
