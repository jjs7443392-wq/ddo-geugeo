import { GiftView } from "@/components/GiftView";
import { giftMeta } from "@/lib/gift";
import "@/app/room.css";
import "@/app/gift.css";

export const revalidate = 3600;
export const generateStaticParams = () => [];

type Props = { params: Promise<{ slug: string }> };
const read = async ({ params }: Props) => decodeURIComponent((await params).slug);

export const generateMetadata = async (props: Props) => giftMeta(await read(props));

export default async function GiftPage(props: Props) {
  return <GiftView slug={await read(props)} />;
}
