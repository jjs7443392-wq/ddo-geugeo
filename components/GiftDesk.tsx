"use client";

import { useEffect, useMemo, useState } from "react";
import { firstFamily, packFamily, unpackFamily } from "@/lib/family";
import { clashes, split } from "@/lib/overlap";
import type { GiftQuestion, GiftWeek, Member } from "@/lib/types";
import { koreanDate } from "@/lib/words";
import { FamilyPicker } from "./FamilyPicker";
import { noticeText } from "./Notice";
import { ShareButton } from "./ShareButton";
import { Sources } from "./Sources";
import { SplitList } from "./SplitList";
import { Trails } from "./Trails";
import { Wardrobe } from "./Wardrobe";

type Props = { questions: GiftQuestion[]; first: GiftWeek; family: string | null };

export function GiftDesk({ questions, first, family }: Props) {
  const [week, setWeek] = useState(first);
  const [members, setMembers] = useState<Member[]>(() => unpackFamily(family, first.answers) ?? firstFamily(first.answers));
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const same = useMemo(() => clashes(week, members), [week, members]);
  const picks = useMemo(() => split(week, members), [week, members]);
  const address = `?q=${encodeURIComponent(week.slug)}&f=${encodeURIComponent(packFamily(members, week.answers))}`;

  useEffect(() => window.history.replaceState(null, "", address), [address]);

  async function choose(slug: string) {
    setLoading(true);
    setProblem(null);
    try {
      const res = await fetch(`/api/gift/${encodeURIComponent(slug)}`);
      const body = await res.json();
      if (!res.ok) return setProblem(noticeText(body.code));
      const next = body as GiftWeek;
      if (next.answers.length === 0) return setProblem(noticeText("NO_ANSWER"));
      setWeek(next);
      setMembers((now) => now.map((m, i) => keepService(m, next, i)));
    } catch {
      setProblem(noticeText("UNREACHABLE"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main aria-busy={loading}>
      <header className="top">
        <h1>또 그거</h1>
        <p>식구들이 저마다 AI에게 선물을 물어보면 같은 걸 사 오기 쉽습니다. 사기 전에 맞춰 보세요.</p>
      </header>

      <section className="ask" aria-label="물어본 말과 식구">
        <label className="question">
          <span>AI에게 물어본 말</span>
          <select value={week.slug} disabled={loading} onChange={(e) => choose(e.target.value)}>
            {questions.map((q) => (
              <option key={q.slug} value={q.slug}>{q.text}</option>
            ))}
          </select>
        </label>
        {problem && <p className="problem" role="alert">{problem}</p>}
        <FamilyPicker members={members} answers={week.answers} onChange={setMembers} />
      </section>

      <Wardrobe clashes={same} total={members.length} />
      <SplitList picks={picks} week={week} />
      <ShareButton picks={picks} question={week.question} week={week.week} />
      <Trails week={week} clashes={same} picks={picks} />
      <Sources answers={week.answers} members={members} />

      <footer>
        <p>
          출처: <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noreferrer">GenRank.com</a>, {koreanDate(week.week)}에 시작한 주
        </p>
        <p>AI가 답에서 말한 이름을 모은 것입니다. 품질이나 판매 순위가 아니고, 지금 여러분의 AI가 하는 답과 다를 수 있습니다.</p>
      </footer>
    </main>
  );
}

/** 질문을 바꿔도 쓰던 AI를 그대로 둔다. 그 AI가 이번 질문에 답하지 않았으면 다른 것으로 채운다. */
function keepService(member: Member, week: GiftWeek, i: number): Member {
  const fallback = week.answers[i % Math.max(1, week.answers.length)]?.serviceId ?? "";
  return week.answers.some((a) => a.serviceId === member.serviceId) ? member : { ...member, serviceId: fallback };
}
