const TEXT: Record<string, string> = {
  QUOTA_EXCEEDED: "오늘 GenRank.com에서 읽을 수 있는 횟수를 다 썼습니다. 자정이 지나면 다시 열립니다.",
  RATE_LIMITED: "잠깐 사람이 몰렸습니다. 1분 뒤에 새로 고쳐 주세요.",
  NO_ANSWER: "이번 주에는 이 질문에 답한 AI가 없습니다. 다른 질문을 고르거나 일요일에 다시 열어 주세요.",
  NO_QUESTION: "이번 주에는 선물 질문이 없습니다. 일요일에 새 순위가 나오면 다시 열어 주세요.",
};

export function noticeText(code: string): string {
  return TEXT[code] ?? "GenRank.com에서 이번 주 답을 받지 못했습니다. 잠시 뒤에 새로 고쳐 주세요.";
}

export function Notice({ code }: { code: string }) {
  return (
    <main className="notice">
      <h1>또 그거</h1>
      <p role="alert">{noticeText(code)}</p>
      <a href="/">새로 고치기</a>
    </main>
  );
}
