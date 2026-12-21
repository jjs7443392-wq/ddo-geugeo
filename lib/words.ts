/** 받침에 따라 토씨를 고른다. 한글이 아닌 이름은 둘 다 적는다. */
export function josa(word: string, withFinal: string, without: string): string {
  const code = word.trim().charCodeAt(word.trim().length - 1) - 0xac00;
  if (code < 0 || code > 11171) return `${word}${withFinal}(${without})`;
  return word + (code % 28 ? withFinal : without);
}

export function koreanDate(week: string): string {
  const [, month, day] = week.split("-").map(Number);
  return `${month}월 ${day}일`;
}

export const whose = (who: string) => (who === "나" ? "내" : `${who}의`);

const COUNT = ["", "한", "두", "세", "네", "다섯"];
export const people = (n: number) => `${COUNT[n] ?? n} 사람`;
