// 키 없이 화면을 볼 때 쓰는 가짜 서버. 배포본에서는 부르지 않는다. SLOW=3000 이면 늦게, FAIL=1 이면 늘 실패로 답한다.
import { createServer } from "node:http";
import { bulk, history, past, runs } from "./fixture.mjs";

createServer((req, res) => {
  const { pathname, searchParams } = new URL(req.url, "http://localhost");
  const slug = pathname.match(/questions\/([^/]+)\/history$/)?.[1];
  const old = pathname.match(/questions\/([^/]+)\/results$/)?.[1];
  let body = null;
  try {
    if (pathname.endsWith("/runs")) body = runs;
    else if (pathname.endsWith("/questions/results")) body = bulk((searchParams.get("slugs") ?? "").split(","));
    else if (slug) body = history(slug);
    else if (old) body = past(old, searchParams.get("week") ?? "");
  } catch {
    body = null;
  }
  setTimeout(() => {
    const ok = body && !process.env.FAIL;
    res.writeHead(ok ? 200 : old && !process.env.FAIL ? 404 : 503, { "content-type": "application/json" });
    res.end(JSON.stringify(ok ? body : { error: "답이 없음", code: "UNAVAILABLE" }));
  }, Number(process.env.SLOW ?? 0));
}).listen(4010, () => console.log("가짜 GenRank 서버 http://localhost:4010"));
