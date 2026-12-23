import { packOf } from "@/lib/dose";
import { giftBook } from "@/lib/genrank";
import { ORDER, redOf, START } from "@/lib/hongsam";
import { OG_SIZE, roomImage } from "@/lib/og";
import { boxesOf } from "@/components/Stage";
import { head } from "@/lib/shape";
import { COUNT, deal, MOM, roundsOf } from "@/lib/story";
import { homeTitle, leadOf } from "@/lib/verdict";

export const alt = "선물 상자가 쌓인 엄마 장롱 앞에서 무표정한 엄마 점토 인형이 또 그거냐고 묻는 그림";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 3600;
const lead = "사기 전에 찜하고 단톡방에 알리세요.";

export default async function Image() {
  const book = await giftBook();
  const [round] = roundsOf(book);
  // 모든 AI의 첫 추천이 같은 주에만 "셋 다"라고 쓴다. 누가 어디에 묻든 같은 결과라 지어낸 말이 아니다.
  if (round && round.heard.length > 2 && new Set(round.heard.map((h) => h.slug)).size === 1) {
    const hands = deal(round, START.kids, () => 0);
    // 홍삼이면 화면과 같은 셈을 적는다. 드리는 날 네 번에 한 상자씩이다
    const each = ORDER.length * packOf(book.dose);
    const say = redOf(book) ? `${COUNT[START.kids]}이 저마다 사면 1년에 ${START.kids * each}일 치이지만, 한 사람만 사면 ${each}일 치입니다.` : lead;
    return roomImage({ title: `AI에게 엄마\u00a0선물을 물으면 ${COUNT[START.kids]}\u00a0다\u00a0${hands[0]!.gift}`, lead: say, boxes: hands.map((h) => ({ label: `${h.who} ${h.gift}` })), week: book.week, says: MOM.all });
  }
  const q = leadOf(book.questions);
  const top = q && head(q);
  if (!top || q.occasion !== "부모님") return roomImage({ title: "엄마 선물, 또 그거?", lead, boxes: [], says: MOM.all });
  return roomImage({ title: homeTitle(q), lead, boxes: boxesOf(top, q), week: book.week, says: MOM.all });
}
