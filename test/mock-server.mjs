// 키 없이 화면을 볼 때 쓰는 가짜 서버. 배포본에서는 부르지 않는다.
import { createServer } from "node:http";
import { categories, history, questions, results } from "./fixture.mjs";

createServer((req, res) => {
  const { pathname } = new URL(req.url, "http://localhost");
  const slug = pathname.match(/questions\/([^/]+)\/(results|history)$/);
  const all = questions.questions.find((q) => q.slug === slug?.[1]);
  const body = slug
    ? all && (slug[2] === "history" ? history : results(all.slug, all.text))
    : pathname.endsWith("/questions") ? questions : pathname.endsWith("/categories") ? categories : null;
  res.writeHead(body ? 200 : 404, { "content-type": "application/json" });
  res.end(JSON.stringify(body ?? { error: "없는 질문", code: "NOT_FOUND" }));
}).listen(4010, () => console.log("가짜 GenRank 서버 http://localhost:4010"));
