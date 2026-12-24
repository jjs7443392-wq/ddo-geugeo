import { GiftView } from "@/components/GiftView";
import { giftMeta } from "@/lib/gift";
import "@/app/room.css";
import "@/app/gift.css";

export const revalidate = 3600;
export const generateStaticParams = () => [];

type Props = { params: Promise<{ slug: string; gift: string }> };
const read = async ({ params }: Props) => {
  const { slug, gift } = await params;
  return { slug: decodeURIComponent(gift), from: decodeURIComponent(slug) };
};

export async function generateMetadata(props: Props) {
  const { slug, from } = await read(props);
  return giftMeta(slug, from);
}

/** 질문을 보다가 고른 선물. 여러 질문에 나온 선물도 고른 질문의 답으로 보여 준다. */
export default async function PickedGiftPage(props: Props) {
  return <GiftView {...await read(props)} />;
}
