import type { Dose } from "./dose";
import type { Left } from "./left";
import type { Reading } from "./silence";

/** 화면이 쓰는 모양. GenRank.com 응답에서 필요한 것만 추린다. */
export type Source = { url: string; title: string; domain: string };

/** 이번 주 이 질문에 답한 AI 서비스 하나 */
export type Ai = { id: string; label: string; sources: Source[] };

/** 그 이름을 말한 AI, 말한 순서, AI가 댄 이유(답에서 그대로 옮긴 한 문장) */
export type Said = { ai: string; rank: number; why: string | null };

/** kinds: 이름만 보고는 모르는 갈래(풀리오는 안마기)를 AI 답에서 읽은 것 */
export type Gift = { id: string; slug: string; name: string; said: Said[]; kinds?: string[] };

export type Question = {
  slug: string;
  text: string;
  occasion: Occasion;
  ais: Ai[];
  /** 답은 했지만 GenRank.com 기록에 이름이 하나도 없는 AI. 세지 않는 대신 화면에 밝힌다. */
  silent: string[];
  /** 말한 AI가 많은 순서, 같으면 먼저 말한 순서 */
  gifts: Gift[];
};

/**
 * gaps: 물었지만 이 주의 답을 받지 못한 질문. 여기 나올 이름을 없다고 하지 않으려고 적어 둔다.
 * talk: 답 원문을 모두 읽고 고른, 겹침이나 형제를 말한 문장. dose: 부모님 선물과 건강 선물을 물은 답에서 찾은 홍삼 상자의 크기와, 며칠 치인지 말한 문장. left: 엄마 선물을 물은 답이 홍삼을 말하면서 남은 양도 말했는지. waiting: 가장 새 답을 받지 못해 앞 주의 답을 쓰는 중
 */
export type Book = { week: string; questions: Question[]; gaps?: string[]; talk?: Reading; dose?: Dose; left?: Left; waiting?: boolean };

/** 이름 하나가 어느 주에 AI 몇 개 가운데 몇 개의 답에 나왔는지 */
export type WeekCount = { week: string; said: number; asked: number };
export type Trails = Record<string, WeekCount[]>;

export const OCCASIONS = ["부모님", "개업", "집들이", "명절", "아이", "누구에게나"] as const;
export type Occasion = (typeof OCCASIONS)[number];
