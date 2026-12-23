/**
 * GenRank.com 한국어 질문 1,006개를 모두 훑어 고른 선물 질문(2026년 12월 22일).
 * 질문 목록을 다 읽는 데 30초가 넘게 걸려 화면에서는 찾지 않는다. 다시 찾으려면 `npm run find`.
 */
export const GIFT_SLUGS = [
  "products-best-general-2",
  "beauty-best-general-4",
  "health-best-general-4",
  "food-wine-best-wine-gift",
  "electronics-phones-best-general-4",
  "plants-best-general-2",
  "home-bedding-transactional-towel",
  "home-decor-transactional-objet-vase",
  "food-makgeolli-best-general-4",
  "baby-clothing-best-baby-gift",
  "baby-toys-best-general-2",
  "baby-dolls-transactional-character-figure",
  "fashion-accessories-best-scarf-2",
  "food-spirits-best-gift",
  "chocolates-gifting-ko",
  "food-tea-best-gift-set",
  "beauty-bath-best-hand-cream",
  "jewelry-pieces-make-gifts-ko",
  "pens-writing-instruments-make-gifts-ko",
  "electronics-best-general",
] as const;

/** 부모님 선물로 인기 있는 브랜드를 물은 질문. 첫 화면을 연다. */
export const PARENTS = "products-best-general-2";
/** 부모님 건강 선물로 인기 많은 제품을 물은 질문 */
export const HEALTH = "health-best-general-4";

/** 부모님 선물을 물은 질문을 부르는 짧은 이름: "이번엔 화장품을 물어보기". 엄마 선물부터 */
export const ASK: Record<string, string> = {
  [PARENTS]: "엄마 선물",
  "beauty-best-general-4": "화장품",
  "electronics-phones-best-general-4": "효도폰",
  "food-wine-best-wine-gift": "와인",
  [HEALTH]: "건강 선물",
};

/** 찾기 칸에 갈래를 적었을 때 그 질문으로 이어 줄 말 */
export const TOPIC_WORDS: Record<string, string> = {
  "products-best-general-2": "부모님 엄마 아빠 어머니 아버지 브랜드",
  "beauty-best-general-4": "화장품 스킨케어 크림 에센스 세럼",
  "health-best-general-4": "건강 건강식품 건강기능식품 영양제 비타민 유산균 오메가3",
  "food-wine-best-wine-gift": "와인 술",
  "electronics-phones-best-general-4": "효도폰 휴대폰 핸드폰 스마트폰 전화기",
  "plants-best-general-2": "식물 화분 꽃 난 난초 개업",
  "home-bedding-transactional-towel": "수건 타월 타올 집들이",
  "home-decor-transactional-objet-vase": "소품 인테리어 화병 조명 디퓨저 향초 캔들",
  "food-makgeolli-best-general-4": "전통주 막걸리 소주 청주 술 명절",
  "baby-clothing-best-baby-gift": "옷 아기옷 내복 돌선물 출산선물 아기",
  "baby-toys-best-general-2": "장난감 어린이날 어린이 블록",
  "baby-dolls-transactional-character-figure": "피규어 캐릭터 인형",
  "fashion-accessories-best-scarf-2": "스카프 실크 머플러",
  "food-spirits-best-gift": "위스키 양주 술",
  "chocolates-gifting-ko": "초콜릿 초콜렛 과자",
  "food-tea-best-gift-set": "차 티 홍차 녹차 찻잔",
  "beauty-bath-best-hand-cream": "핸드크림 로션",
  "jewelry-pieces-make-gifts-ko": "주얼리 목걸이 반지 귀걸이 팔찌",
  "pens-writing-instruments-make-gifts-ko": "펜 볼펜 만년필 필기구 샤프",
  "electronics-best-general": "전자기기 가전 이어폰 스피커 헤드폰 시계 스마트워치",
};
