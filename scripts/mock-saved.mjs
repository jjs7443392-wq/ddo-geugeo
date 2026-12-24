// 받아 둔 GenRank.com 답으로 화면을 보는 가짜 서버. 키를 쓰지 않고 진짜 서버도 부르지 않는다. 받아 둔 답은 저장소에 넣지 않는다.
// 쓰기: node scripts/mock-saved.mjs <폴더>   폴더에는 bulk.json(/questions/results 응답)과 history_<질문>.json이 있다.
// 지난 주의 답은 <질문>_<주>.json으로 두면 쓰고, 없으면 재지 않은 주로 답한다.
// SLOW=3000 이면 늦게, FAIL=1 이면 늘 503으로, NEW=2026-12-27 이면 그 주가 끝났다고 알리지만 답은 아직인 것처럼 답한다.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";

const dir = process.argv[2];
if (!dir) throw new Error("받아 둔 답이 있는 폴더를 적어 주세요");
const read = (name) => JSON.parse(readFileSync(join(dir, name), "utf8"));
const bulk = read("bulk.json");
const weeks = [...new Set([process.env.NEW, ...bulk.results.map((r) => r.week_start)].filter(Boolean))];

function answer({ pathname, searchParams }) {
  if (pathname.endsWith("/runs")) return { runs: weeks.map((week_start) => ({ week_start, status: "completed" })) };
  if (pathname.endsWith("/questions/results")) {
    const asked = (searchParams.get("slugs") ?? "").split(",");
    return { results: bulk.results.filter((r) => asked.includes(r.question.slug)), missing: asked.filter((s) => !bulk.results.some((r) => r.question.slug === s)) };
  }
  const old = pathname.match(/questions\/([\w-]+)\/results$/)?.[1];
  if (old) return read(`${old}_${searchParams.get("week")}.json`);
  const slug = pathname.match(/questions\/([\w-]+)\/history$/)?.[1];
  return slug ? read(`history_${slug}.json`) : null;
}

createServer((req, res) => {
  let body = null;
  try {
    body = answer(new URL(req.url, "http://localhost"));
  } catch {
    body = null;
  }
  setTimeout(() => {
    const ok = body && !process.env.FAIL;
    res.writeHead(ok ? 200 : !process.env.FAIL && /\/questions\/[\w-]+\/results/.test(req.url) ? 404 : 503, { "content-type": "application/json" });
    res.end(JSON.stringify(ok ? body : { error: "답이 없음", code: "UNAVAILABLE" }));
  }, Number(process.env.SLOW ?? 0));
}).listen(4010, () => console.log("받아 둔 답으로 답하는 가짜 GenRank 서버 http://localhost:4010"));
