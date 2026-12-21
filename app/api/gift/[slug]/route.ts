import { GenRankError, giftWeek } from "@/lib/genrank";

const SLUG = /^[\p{L}\p{N}-]{2,120}$/u;

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!SLUG.test(slug)) return Response.json({ code: "BAD_SLUG" }, { status: 400 });
  try {
    return Response.json(await giftWeek(slug), { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=604800" } });
  } catch (error) {
    if (!(error instanceof GenRankError)) throw error;
    console.error(error.message);
    return Response.json({ code: error.code }, { status: error.status === 404 ? 404 : 503 });
  }
}
