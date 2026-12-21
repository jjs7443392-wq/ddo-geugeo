# 또 그거

따로 사는 형제 셋이 엄마 생신 선물을 사기 직전에, 저마다 AI에게 물어본 선물이 서로 겹치지 않는지 확인하는 웹앱입니다.

누나는 ChatGPT에, 동생은 네이버에, 나는 Gemini에 "부모님 선물 추천해 줘"라고 묻습니다. 셋 다 같은 이름을 들으면 엄마는 같은 상자를 세 개 받습니다. 이 앱은 식구마다 쓰는 AI를 고르면, GenRank.com이 이번 주에 기록한 그 AI들의 답을 맞대어 겹치는 이름과 안 겹치게 나누는 법을 보여 줍니다.

## 화면에서 하는 일

1. AI에게 물어본 말을 고릅니다. GenRank.com 질문 가운데 '선물'이 들어간 것을 그대로 씁니다.
2. 식구와 저마다 쓰는 AI를 고릅니다(2~5명).
3. 장롱에 겹친 상자가 쌓이고, 저마다 다른 이름을 하나씩 나눠 줍니다.
4. '단톡방에 보내기'를 누르면 나눈 결과와 주소가 갑니다. 그 주소를 열면 같은 화면이 나옵니다.

## GenRank.com 데이터가 없으면 안 되는 이유

| 화면 | 쓰는 데이터 | API |
|---|---|---|
| 누가 같은 이름을 듣는지 | AI별 답의 차이 | `/questions/{slug}/results`의 `responses[].entities` |
| 안 겹치게 나누기 | AI별 답과 말한 순서 | 같은 응답 |
| 지난번에도 이거였을까 | 최근 8주 변화 | `/questions/{slug}/history` |
| AI가 무엇을 보고 말했는지 | 답의 출처 | `responses[].citations` |
| 고를 수 있는 질문 | 질문 찾기 | `/categories?q=선물`, `/categories/{key}/questions` |

측정한 주와 출처를 화면 맨 아래와 공유 글에 적습니다.

## 나누는 방법

식구마다 자기 AI가 말한 이름 가운데 하나씩 가져가되 서로 달라야 합니다. 다른 식구의 AI도 말한 이름은 뒤로 미루고, 그다음은 답에 먼저 나온 이름을 앞세웁니다. 가능한 짝을 모두 따져 가장 나은 하나를 고릅니다(`lib/overlap.ts`).

## 실행하기

Node.js 22 이상이 필요합니다.

```bash
npm install
cp .env.example .env.local   # 키를 넣습니다: https://www.genrank.com/api-key
npm run dev                  # http://localhost:3000
```

키가 없어도 화면을 볼 수 있습니다. `npm run mock`을 켜 두고 `.env.local`에 아래 두 줄을 넣으세요. 나오는 이름은 모두 지어낸 것입니다.

```bash
GENRANK_API_KEY=mock
GENRANK_BASE_URL=http://localhost:4010
```

시험은 `npm test`, 타입 확인은 `npm run typecheck`입니다.

## 한도와 오류

- 키는 서버에서만 읽고 브라우저로 보내지 않습니다.
- 순위는 일주일에 한 번 바뀌므로 응답을 12시간 저장해 씁니다.
- 한도를 넘거나 연결이 끊기면 무엇을 하면 되는지 화면에 적습니다.
- 이번 주에 답이 없던 AI는 고르는 목록에서 뺍니다.

## 알아 둘 점

AI가 답에서 말한 이름을 모은 것이지 품질이나 판매 순위가 아닙니다. 같은 AI라도 묻는 때와 말에 따라 답이 다릅니다.

출처: [GenRank.com](https://www.genrank.com/ko-kr)

만든 도구: Next.js 16, React 19, TypeScript, Vitest. 코드와 문구, 엄마 인형 그림은 생성형 AI(Claude)로 만들었고 인형은 Blender로 그렸습니다. 제목 글꼴은 G마켓 산스, 본문 글꼴은 Pretendard입니다.
