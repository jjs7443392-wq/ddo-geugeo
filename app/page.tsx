import { GiftDesk } from "@/components/GiftDesk";
import { Notice } from "@/components/Notice";
import { GenRankError, giftQuestions, giftWeek } from "@/lib/genrank";

export const dynamic = "force-dynamic";

type Search = { searchParams: Promise<{ q?: string | string[]; f?: string | string[] }> };
const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v) ?? null;

export default async function Page({ searchParams }: Search) {
  const { q, f } = await searchParams;
  try {
    const questions = await giftQuestions();
    const chosen = questions.find((x) => x.slug === one(q)) ?? questions[0];
    if (!chosen) return <Notice code="NO_QUESTION" />;
    const week = await giftWeek(chosen.slug);
    if (week.answers.length === 0) return <Notice code="NO_ANSWER" />;
    return <GiftDesk questions={questions} first={week} family={one(f)} />;
  } catch (error) {
    if (!(error instanceof GenRankError)) throw error;
    console.error(error.message);
    return <Notice code={error.code} />;
  }
}
