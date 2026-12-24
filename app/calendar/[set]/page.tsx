import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarView } from "@/components/CalendarView";
import { Foot, Top } from "@/components/Top";
import { today } from "@/lib/dates";
import { giftBook } from "@/lib/genrank";
import { giftsOf, redOf, setupOf, yearOf } from "@/lib/hongsam";
import { COUNT } from "@/lib/story";
import { josa, ko } from "@/lib/words";
import "@/app/room.css";
import "@/app/year.css";

export const revalidate = 3600;
export const generateStaticParams = () => [];

type Props = { params: Promise<{ set: string }> };

const read = async ({ params }: Props) => setupOf(decodeURIComponent((await params).set));

export async function generateMetadata(props: Props): Promise<Metadata> {
  const setup = await read(props);
  const year = setup && yearOf(setup, today());
  if (!setup || !year) return {};
  return {
    title: `엄마의 홍삼 달력: ${setup.one ? `한 사람만 사면 ${year.pouches}포, 나머지 ${giftsOf(setup, year.times).other}개는 다른 선물` : `${josa(COUNT[setup.kids]!, "이", "가")} ${ko(year.times)} 번이면 ${year.pouches}포`}`,
    description: "형제가 저마다 정관장을 한 상자씩 사 드리면 1년에 며칠을 드시는지, 하루 한 칸으로 셉니다. 한 사람만 사면 어떻게 달라지는지 보고, 이번엔 누가 살지 정하고 겹치지 않게 찜하세요.",
    alternates: { canonical: `/calendar/${setup && (await props.params).set}` },
  };
}

/** 단톡방에서 받은 달력. 보낸 사람이 고른 그대로 열린다. AI 답을 받지 못해도 달력은 셀 수 있어 그대로 보여 준다. */
export default async function CalendarPage(props: Props) {
  const setup = await read(props);
  if (!setup) notFound();
  const book = await giftBook().catch(() => null);
  return (
    <>
      <CalendarView first={setup} now={today()} red={book && redOf(book)} week={book?.week} top={<Top />} />
      <Foot week={book?.week} />
    </>
  );
}
