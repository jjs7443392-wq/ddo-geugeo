// 휴대폰 화면 재기. 브라우저 개발자 도구의 콘솔에 통째로 붙여 넣으면 지금 보이는 화면을 재서 값을 돌려준다. 설치할 것이 없다.
//   넘침: 화면보다 넓은 만큼(px). 글자: 가장 작은 글자(px)와 그 글. 누를 곳: 가운데에서 위아래와 옆으로 훑어 실제로 눌리는 너비와 높이.
//   대비: 글자색과 바탕색의 비. 그림 위의 글자는 바탕을 알 수 없어 넣지 않고 docs/phone.md에 따로 잰 값을 적었다.
(() => {
  const seen = (e) => {
    const [r, s] = [e.getBoundingClientRect(), getComputedStyle(e)];
    // 접힌 칸 속의 것은 보이지 않으므로 넣지 않는다
    return e.checkVisibility() && r.width > 1 && r.height > 1 && s.visibility !== "hidden" && !e.closest(".sr");
  };
  const say = (e) => (e.innerText || e.getAttribute("aria-label") || e.tagName).trim().replace(/\s+/g, " ").slice(0, 24);
  const light = (c) => {
    const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const back = scrollY;
  // 휴대폰 보기에서는 넘친 만큼 화면이 넓어진 것처럼 innerWidth가 커진다. 기기의 너비와 견줘야 넘친 것이 보인다
  const wide = Math.min(innerWidth, screen.width);

  const targets = [...document.querySelectorAll("a, button, input, select, summary")].filter(seen).map((e) => {
    e.scrollIntoView({ block: "center", behavior: "instant" });
    const box = [...e.getClientRects()].sort((a, b) => b.width - a.width)[0];
    const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
    /** 그쪽으로 몇 px까지 눌리는지. 60px이 넘으면 더 세지 않는다 */
    const reach = (dx, dy) => {
      let n = 0;
      for (let at; n < 60 && (at = document.elementFromPoint(x + dx * (n + 1), y + dy * (n + 1))) && (e === at || e.contains(at)); ) n++;
      return n;
    };
    return { what: say(e), high: reach(0, -1) + reach(0, 1) + 1, wide: reach(-1, 0) + reach(1, 0) + 1 };
  });
  scrollTo({ top: back, behavior: "instant" });

  const texts = [...document.querySelectorAll("body *")].filter((e) => seen(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()));
  const sizes = texts.map((e) => ({ what: say(e), px: parseFloat(getComputedStyle(e).fontSize), art: !!e.closest(".box, .hold, .pot, .mini, .face") }));
  const small = (list) => list.reduce((a, b) => (b.px < a.px ? b : a), { px: 99, what: "" });
  const ratios = texts.filter((e) => !e.closest(".box, .hold, .pot, .mini, .inside, .swap, .face")).map((e) => {
    let b = e;
    while (b && /, 0\)$/.test(getComputedStyle(b).backgroundColor)) b = b.parentElement;
    // 누른 뒤의 글은 벽에 걸치기도, 장판에 놓이기도 한다. 둘 가운데 대비가 낮은 쪽으로 잰다
    const grounds = !b || b.matches("html, .room") ? ["rgb(205, 216, 184)", ...(e.closest(".told, .ask") ? ["rgb(217, 179, 115)"] : [])] : [getComputedStyle(b).backgroundColor];
    // 넓은 화면의 첫 화면은 단추와 곁글이 장판 위에 있다
    if (e.closest(".ground") && (!b || b.matches(".shake"))) grounds.splice(0, 9, "rgb(217, 179, 115)");
    if (e.closest(".kids")) grounds.splice(0, 9, "rgb(138, 90, 38)");
    const [c, ks] = [light(getComputedStyle(e).color), grounds.map(light)];
    return { what: say(e), k: Math.min(...ks.map((g) => (Math.max(c, g) + 0.05) / (Math.min(c, g) + 0.05))) };
  });
  const low = ratios.reduce((a, b) => (b.k < a.k ? b : a), { k: 99, what: "" });
  return {
    너비: wide,
    넘침: Math.max(document.documentElement.scrollWidth, innerWidth) - wide,
    글자: `${small(sizes.filter((s) => !s.art)).px.toFixed(1)}px ${small(sizes.filter((s) => !s.art)).what}`,
    상자글자: sizes.some((s) => s.art) ? `${small(sizes.filter((s) => s.art)).px.toFixed(1)}px` : "",
    누를곳: targets.length,
    "44보다 낮은 곳": targets.filter((t) => t.high < 44 || t.wide < 44).map((t) => `${t.what} ${t.wide}x${t.high}`),
    대비: `${low.k.toFixed(2)} ${low.what}`,
  };
})();
