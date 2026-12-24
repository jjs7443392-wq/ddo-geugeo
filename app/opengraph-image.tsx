import { today } from "@/lib/dates";
import { giftBook, sizesOf } from "@/lib/genrank";
import { OG_SIZE, shakeImage } from "@/lib/og";
import { boxOf, sample } from "@/lib/shake";
import { COUNT, MOM } from "@/lib/story";
import { givenName } from "@/lib/hongsam";
import { josa } from "@/lib/words";

export const alt = "홍삼 막대가 구르는 빨간 상자 뒤에서 엄마 점토 인형이 또 그거냐고 묻는 그림";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 3600;

export default async function Image() {
  const book = await giftBook();
  const { week } = book;
  const given = sample(await sizesOf(book, today()), today());
  const { left, all, next } = boxOf(given, null, today());
  const lead = next?.left
    ? `${givenName(given)}에 ${josa(COUNT[given.boxes]!, "이", "가")} ${given.pack}포씩 드렸다면, ${next.name}\u00a0아침에도 ${next.left}포가 남습니다.`
    : "지난번에 드린 게 오늘 몇 포 남았는지 소리로 들어 보세요.";
  return shakeImage({ title: "엄마 댁 홍삼, 사기\u00a0전에 흔들어\u00a0보세요", lead, left, all, week, says: MOM.all });
}
