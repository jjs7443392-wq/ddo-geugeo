# 또 그거

엄마 선물을 형제끼리 겹치지 않게 찜하는 웹앱입니다. 셋이 AI가 권한 대로 때마다 정관장을 한 상자씩 사면 1년에 360일 치이고, 한 사람만 사면 120일 치입니다. 그 차이를 달력에서 눌러 보고, 이번엔 누가 살지 정합니다.

써 보기: https://ddo-geugeo.vercel.app

**누가, 언제:** 따로 사는 형제가 명절이나 엄마 생신을 두 주쯤 앞두고 선물을 고르다가 엽니다. 저마다 AI에게 물었다면 같은 이름을 들었을 수 있는데, 서로 말하지 않으면 엄마가 똑같은 상자를 세 개 받은 뒤에야 압니다.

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

시험은 `npm test`(294개), 타입 확인은 `npm run typecheck`입니다.

## GenRank.com API를 쓴 곳

| 경로 | 화면에 보이는 것 |
|---|---|
| `GET /runs` | 측정이 끝난 가장 최근 주. 한 시간마다 새 주가 있는지 봅니다 |
| `GET /questions/results` | AI마다 맨 먼저 권한 이름과 순서, 답 원문에서 읽은 상자 크기, 한 문장 이유, 인용 주소. 360일이라는 결과가 여기서 나옵니다 |
| `GET /questions/{slug}/history` | 8주 동안 같은 이름이었는지, 작년 선물이 요즘도 내내 나오는지 |

키는 서버에서만 읽고 헤더로만 보냅니다. 답은 주마다 한 번 받아 저장해 두고, 새 주가 나오면 다시 읽습니다.

## 화면

![휴대폰 화면 여덟 장: 남매 수 고르기, 셋이 들고 온 세 상자가 90포라는 말, 1년에 360일이 빨갛게 찬 홍삼 달력, 한 사람만 사서 초록 120일로 줄어든 달력, 정관장이 적힌 찜 화면, 찜하고 단톡방에 보낼 글, 겹친 찜 목록, 지금 남은 포](docs/screens.png)

첫 장이 처음 여는 화면입니다. 설명을 읽지 않아도 단추가 셋뿐이고, 하나를 누르면 바로 결과가 나옵니다.

## 항목마다 볼 화면과 코드

| 항목 | 화면에서 | 코드 |
|---|---|---|
| 독창성 | 추천 목록이 아니라 엄마의 1년 달력이 나옵니다. **한 사람만 사면?**을 누르면 빨간 360일이 초록 120일로 빠집니다 | [YearRoom.tsx](components/YearRoom.tsx), [hongsam.ts](lib/hongsam.ts) |
| 데이터의 새 쓰임 | AI 답 원문에서 상자 크기를 읽어 음력 명절과 생신 달력에 겁니다. 며칠 치인지 적은 답이 0편이라는 것도 원문을 읽어 셉니다 | [dose.ts](lib/dose.ts), [silence.ts](lib/silence.ts) |
| 사용자와 문제 | 첫 화면에서 할 일은 남매 수 누르기 하나입니다. 다시 열면 엄마 홍삼이 몇 포 남았는지 맨 위에 있습니다 | [Story.tsx](components/Story.tsx), [Left.tsx](components/Left.tsx) |
| 핵심 기능 | **이번엔 내가 살게요** → 찜 → 단톡방에 보내기 → 식구의 찜이 한 장롱에 모이기까지 한 줄로 이어집니다. 가입은 없습니다 | [FamilyDesk.tsx](components/FamilyDesk.tsx), [plan.ts](lib/plan.ts) |
| 디자인 | 점토 인형과 자개 장롱이 있는 엄마 방입니다. 빨강은 겹친 것, 초록은 안 겹친 것에만 씁니다 | [globals.css](app/globals.css), [휴대폰에서 잰 값](docs/phone.md) |
| 검색 노출 | 질문과 선물마다 주소, 제목, 설명, 공유 그림이 따로 있고 본문이 첫 HTML에 들어 있습니다 | [q/[slug]](app/q/%5Bslug%5D/page.tsx), [g/[slug]](app/g/%5Bslug%5D/page.tsx), [sitemap.ts](app/sitemap.ts) |
| GenRank.com 연결 | 숫자 옆마다 '12월 20일 주'처럼 잰 주를 적고, 그 수가 나온 GenRank.com 질문으로 잇습니다 | [From.tsx](components/From.tsx), [Evidence.tsx](components/Evidence.tsx) |
| 안정성 | 못 받음, 늦음, 찾는 것 없음마다 까닭과 할 일이 다릅니다. 키는 서버에만 있습니다 | [error.tsx](app/error.tsx), [Search.tsx](components/Search.tsx), [genrank.ts](lib/genrank.ts) |

## 데이터에서 찾은 것

GenRank.com의 2026년 12월 20일 주 답입니다.

- **한 상자가 며칠 치인지 적은 답은 없었습니다.** 부모님 선물과 건강 선물을 물은 답 12편 가운데 10편이 정관장이나 홍삼을 말했고, "30일분"처럼 날수로 적은 답은 0편입니다. 상자 크기는 나옵니다. Claude는 30포, ChatGPT는 50포입니다.
- **그래서 앱이 세었더니 1년에 360일입니다.** 셋이 설, 생신, 어버이날, 추석에 30포 한 상자씩, 하루 한 포로 셉니다. 생신이 언제든 적어도 317일입니다. 때마다 한 사람만 사면 120일입니다.
- **"부모님 선물로 인기 있는 브랜드 추천해 줘"라고 물으면 AI 여섯 곳이 모두 정관장부터 권합니다.** 지난 8주 내내 나온 이름입니다.
- **다른 식구도 같은 걸 살 수 있으니 물어보라는 답은 없었습니다.** 선물 질문 20개의 답 120편, 2,942문장을 모두 읽었습니다. 겹칠 수 있으니 확인하라는 답은 5편이고 모두 물건 이야기입니다.
- 안 겹친 것은 안 겹쳤다고 보여 줍니다. 와인은 첫 추천을 아는 다섯 곳이 다 다릅니다.

센 문장과 원래 답 링크는 첫 화면의 '어떻게 셌는지 보기'와 '세는 법과 물은 질문 20개 보기'에 모두 있습니다. 새 주의 답이 오면 숫자도 다시 셉니다. 세는 규칙은 [docs/how-we-count.md](docs/how-we-count.md)에 적었습니다.

## 써 보는 순서

1. 첫 화면을 열면 AI 여섯 곳이 맨 먼저 권한 상자 여섯 개가 엄마 장롱에 쌓여 있습니다. 우리 집 남매 수를 누릅니다. 인형들이 그 주에 AI가 실제로 권한 첫 선물을 들고 와 엄마 장롱에 넣고, 엄마가 "또 그거니?" 합니다.
2. 조금 내리면 엄마 방에 홍삼 달력이 걸려 있습니다. 홍삼을 드시는 날이 빨갛게 차서 1년에 360일이 됩니다.
3. 초록 상자 **한 사람만 사면?**을 누릅니다. 120일로 줄고, 선물 12개 가운데 홍삼은 4개, 나머지 8개는 다른 선물이 됩니다.
4. **이번엔 내가 살게요**를 누르고 몇째인지 고릅니다. 단톡방에 보낼 글이 그대로 보입니다.
5. 식구가 그 주소를 열어 자기 것을 찜하고 다시 보냅니다. 같은 걸 골랐으면 누가 먼저 찜했는지 알려 주고, 저마다 따로 만든 두 목록도 묻고 나서 하나로 합칩니다.
6. **지금 몇 포 남았을까요?**에서 마지막으로 드린 날을 누르면 오늘 남은 포와 떨어지는 날이 나옵니다.
7. 사려는 선물이 따로 있으면 이름을 적습니다. 몇 곳이 권했는지, 바꾼다면 무엇이 덜 겹치는지 보입니다.

## 다시 여는 때

- **홍삼이 떨어질 때.** 드린 날을 적어 두면 첫 화면 맨 위에 "엄마 홍삼, 오늘 31포 남았습니다"가 먼저 보이고, 떨어지는 날을 휴대폰 달력에 넣을 수 있습니다.
- **생신 두 주 전.** 음력 생신을 한 번 적으면 앞으로 5년치 양력 날짜와 2주 전 알림이 휴대폰 달력에 들어갑니다. 알림의 주소를 누르면 새로 잰 답과 지난번 선물이 함께 열립니다.
- **식구가 단톡방에 다시 보냈을 때.** 첫 화면 맨 위에 "엄마 생신 23일 남음"처럼 우리 집 목록이 먼저 보입니다.

## 화면 규칙

| 정한 것 | 값 |
|---|---|
| 첫 화면 순서 | 제목, AI 여섯 곳이 같은 것을 권한다는 한 문장, 그 상자가 쌓인 엄마 장롱, 남매 수 단추. 폭 375에서는 물론 320×640에서도 단추가 밀지 않고 보입니다 |
| 색 | 벽 #cdd8b8, 장판 #d9b373, 글은 장롱의 옻칠 #34180f. 빨강 #c4231f는 겹친 것과 먼저 누를 단추, 초록 #19574f는 안 겹친 것 |
| 글꼴 | 제목과 단추, 상자에 적은 이름은 G마켓 산스. 읽는 글은 Pretendard 17px, 곁들이는 글 15px |
| 누르는 곳 | 어느 폭에서나 44px 이상. 단추는 점토처럼 눌려 들어갑니다 |
| 폭 | 352px부터 한 줄로 쌓고 달력은 석 달씩, 928px부터 두 칸에 넉 달씩. 320~351px에서는 달력 글자를 줄입니다 |
| 움직임 | 상자는 처음 열 때 한 번 쌓이고 그 뒤로는 누를 때만 움직입니다. 달력은 보일 때 한 번 찹니다. 동작 줄이기를 켜면 결과가 바로 보입니다 |

위 규칙은 [globals.css](app/globals.css)에 이렇게 들어 있습니다.

```css
:root { --gap: clamp(3.25rem, 9vw, 6rem); --side: max(1.25rem, calc((100vw - 66rem) / 2)); }  /* 좁으면 양옆 20px, 넓으면 가운데 1056px */
button, select, input { min-height: 3.25rem; }                                              /* 누르는 곳 52px */
.link, .top a, .links a { min-height: 2.75rem; }                                            /* 글 사이 링크도 44px */
@media (max-width: 21.99rem) { .days b { font-size: .8125rem; } }                           /* 320~351px */
@media (min-width: 58rem) { .months { grid-template-columns: repeat(4, minmax(0, 1fr)); } } /* 928px부터 넉 달씩 */
@media (prefers-reduced-motion: reduce) { *, *::before { animation: none !important; transition: none !important; } }
```

폭 320, 360, 375, 390, 412, 430px에서 화면 스물여섯 가지를 쟀습니다. 156번 모두 옆으로 넘친 곳 0, 44px보다 작은 누를 곳 0, 가장 낮은 글자 대비 4.55입니다. 잰 표와 고친 것은 [docs/phone.md](docs/phone.md)에 있습니다.

## 주소마다 다른 제목, 설명, 공유 그림

사이트맵에 올린 주소 130개를 모두 열어 봤습니다(2026년 12월 24일). 제목도, 설명도, 공유 그림도 130가지이고 서로 같은 것이 없습니다. 그 주 답으로 만들기 때문에 새 주가 오면 함께 바뀝니다.

| 주소 | 제목 | 설명 첫 문장 |
|---|---|---|
| `/` | 또 그거: 엄마 선물, 형제끼리 안 겹치게 찜하기 | 형제가 저마다 AI에게 엄마 선물을 물으면 같은 걸 살 수 있습니다. |
| `/q/products-best-general-2` | 부모님 선물로 인기 있는 브랜드: 다들 정관장부터 말합니다 | AI 6곳이 모두 정관장을 맨 먼저 권했습니다. |
| `/q/beauty-best-general-4` | 부모님 선물용 화장품 브랜드: 설화수부터 겹칩니다 | AI 6곳 가운데 5곳이 설화수부터 말했습니다. |
| `/g/설화수` | 설화수, 겹치기 쉽습니다 | 설화수: 부모님 선물용 화장품 브랜드를 물었을 때, AI 6곳 가운데 5곳이 맨 먼저 권했습니다. |

```tsx
// app/q/[slug]/page.tsx
export async function generateMetadata(props: Props): Promise<Metadata> {
  const { q } = await load(props);
  if (!q) return {};
  const v = questionVerdict(q);
  return { title: `${topic(q.text)}: ${v.title}`, description: `${v.lead} AI 한 곳만 말한 선물 ${aloneIn(q).length}가지도 함께 봅니다.`, alternates: { canonical: `/q/${encodeURIComponent(q.slug)}` } };
}
```

선물 주소는 [lib/gift.ts](lib/gift.ts), 공유 그림은 같은 폴더의 `opengraph-image.tsx`가 만듭니다.

## 비었거나, 늦거나, 못 받았을 때

![찾는 이름이 없을 때, 목록이 늦을 때, 목록을 못 받았을 때, 화면이 늦을 때, 새 주의 답이 아직일 때, 답을 못 받았을 때](docs/states.png)

답을 늦추거나 끊어서 찍은 실제 화면입니다. 같은 화면을 다시 보려면 받아 둔 답을 넣고 `node scripts/mock-saved.mjs <폴더>`로 그 답을 돌려주는 서버를 켤 수 있습니다. 앞에 `SLOW=5000`을 붙이면 늦게, `FAIL=1`을 붙이면 실패로 답합니다.

찾기 칸은 상태를 셋으로 나눠 다르게 말합니다([Search.tsx](components/Search.tsx)에서 줄임).

```tsx
if (state === "loading") return <p className="say" role="status">AI 답을 펼치는 중입니다.</p>;
if (state === "failed")
  return (
    <div className="say" role="alert">
      <p>이름 목록을 받지 못해 겹치는지 아직 모릅니다. <button type="button" className="link" onClick={retry}>다시 받기</button></p>
      <ClaimButton gift={typed} occasion="누구에게나" />
    </div>
  );
```

| 때 | 화면에 나오는 것 | 코드 |
|---|---|---|
| 찾는 이름이 없음 | 그 주에 모은 이름에 없다고 알리고, 그래도 찜할 수 있게 단추를 둡니다 | [Search.tsx](components/Search.tsx) |
| 이름 목록이 늦음, 못 받음 | 펼치는 중이라고 알리고, 못 받으면 '다시 받기'와 찜하기를 둡니다 | [Search.tsx](components/Search.tsx) |
| 누른 화면이 늦음 | 누른 줄에 '여는 중'이 뜹니다 | [Going.tsx](components/Going.tsx) |
| 새 주의 답이 아직임 | 저장해 둔 앞 주의 답으로 보여 주고 어느 주인지 적습니다 | [page.tsx](app/page.tsx) |
| 엄마 선물 답만 비었음 | 달력을 걸지 않고, 찜하기는 지금도 된다고 알립니다 | [House.tsx](components/House.tsx) |
| 답이 하나도 없음 | 까닭과 '다시 열기', 찜 목록으로 가는 길을 둡니다. 찜 목록과 받은 달력은 답이 없어도 열립니다 | [error.tsx](app/error.tsx), [Notice.tsx](components/Notice.tsx) |
| 없는 주소 | 왜 없는지와 갈 곳을 알립니다 | [not-found.tsx](app/not-found.tsx) |
| 단톡방에 못 보냄 | 찜은 해 두었다고 알리고, 다시 보내거나 글을 복사하는 길을 둡니다 | [Story.tsx](components/Story.tsx) |
| 한도를 넘거나 서버가 멈춤 | 정해진 시간만큼 다시 부르지 않고 저장해 둔 답을 씁니다 | [genrank.ts](lib/genrank.ts) |

## 알아 둘 점

- AI가 답에서 말한 이름과 문장을 센 것이지 품질이나 판매 순위가 아닙니다. 실제로 같은 걸 살 확률도 아닙니다.
- 다른 식구와 겹친다는 답이 없었다는 것은 이 주에 GenRank.com이 물은 선물 질문 20개의 답에서 센 것입니다. 다르게 물으면 AI가 겹침을 말할 수도 있습니다.
- 홍삼 달력은 셈한 날수입니다. 형제가 정말 그렇게 사는지, 엄마가 정말 그렇게 드시는지는 모릅니다.
- 첫 화면의 남매와 엄마의 말은 지어낸 이야기이고, 들고 오는 선물은 실제 답입니다.
- 음력 생신은 평달로 계산합니다.

출처: [GenRank.com](https://www.genrank.com/ko-kr)

쓴 도구: Next.js 16, React 19, TypeScript, Vitest. 코드와 문구, 점토 인형과 장롱 그림은 생성형 AI(Claude)로 만들었고 그림은 Blender로 그렸습니다. 셋째와 막내 인형은 첫째와 둘째 인형의 옷과 머리 색을 바꾼 것입니다. 제목 글꼴은 G마켓 산스, 본문 글꼴은 Pretendard입니다.
