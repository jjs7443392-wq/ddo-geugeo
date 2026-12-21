/** 화면이 쓰는 모양. GenRank.com 응답에서 필요한 것만 추린다. */
export type Name = { id: string; name: string };

export type Source = { url: string; title: string; domain: string };

/** AI 서비스 하나가 이번 주에 한 답 */
export type Answer = {
  serviceId: string;
  service: string;
  /** 답에 나온 순서 그대로 */
  names: Name[];
  sources: Source[];
};

/** 이름 하나가 주마다 몇 개 서비스의 답에 나왔는지 */
export type Trail = { id: string; services: number[] };

export type GiftWeek = {
  slug: string;
  question: string;
  week: string;
  answers: Answer[];
  /** 오래된 주부터 */
  weeks: string[];
  trails: Trail[];
};

export type GiftQuestion = { slug: string; text: string };

export type Member = { id: number; who: string; serviceId: string };
