import { notFound } from "next/navigation";
import { today } from "@/lib/dates";
import { giftLine, giftsOf, momOnYear, setupOf, yearOf } from "@/lib/hongsam";
import { calendarImage, OG_SIZE } from "@/lib/og";
import { COUNT, MOM } from "@/lib/story";
import { josa, ko } from "@/lib/words";

export const alt = "엄마 방 벽에 걸린 종이에 홍삼 한 포가 칸 하나씩 줄지어 있고, 그 앞에 엄마 점토 인형이 앉은 그림";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 3600;

export default async function Image({ params }: { params: Promise<{ set: string }> }) {
  const setup = setupOf(decodeURIComponent((await params).set));
  const year = setup && yearOf(setup, today());
  if (!setup || !year) notFound();
  const boxes = giftsOf(setup, year.times).red;
  if (setup.one) return calendarImage({ title: `한 사람만 사면 홍삼 ${year.pouches}포`, lead: `${giftLine(setup, year.times)}입니다. 이번엔 누가 살까요?`, boxes, pack: setup.pack, says: momOnYear(year, true).says.replace("이번엔 ", ""), one: true });
  return calendarImage({
    title: `${josa(COUNT[setup.kids]!, "이", "가")} ${ko(year.times)}\u00a0번이면 홍삼 ${year.pouches}포`,
    lead: `한 줄이 한 상자, 한 칸이 한\u00a0포입니다. 이번엔 누가 살까요?`,
    boxes,
    pack: setup.pack,
    says: MOM.all,
  });
}
