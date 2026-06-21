/* =========================================================
   CHUM「コラボTシャツ 100の出会い」
   Data-driven static grid. No build step.
   ========================================================= */
(() => {
  "use strict";

  const TOTAL = 100;
  const SEED = 20250621;          // 固定シード：並び・無地配置・揺れを毎回同じにする
  const DATA_URL = "data/collaborators.json";

  const BLANKS = {
    cream: "images/grid/blank-cream.png",
    gold:  "images/grid/blank-gold.png",
    red:   "images/grid/blank-red.png",
  };

  // 頭文字フィルターの行（あ行〜わ行）。kana と alpha は同じ行を指す。
  const ROWS = [
    { kana: "あ", alpha: "A" },
    { kana: "か", alpha: "K" },
    { kana: "さ", alpha: "S" },
    { kana: "た", alpha: "T" },
    { kana: "な", alpha: "N" },
    { kana: "は", alpha: "H" },
    { kana: "ま", alpha: "M" },
    { kana: "や", alpha: "Y" },
    { kana: "ら", alpha: "R" },
    { kana: "わ", alpha: "W" },
  ];

  /* ---------- seedable PRNG (mulberry32) ---------- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // 単一セル用の決定論的乱数（セル番号だけで決まる＝企業追加で他セルがブレない）
  function cellRand(cell, salt) {
    return mulberry32((SEED ^ (cell * 2654435761)) + salt * 40503)();
  }

  /* ---------- 固定シードの Fisher–Yates で 0..99 をシャッフル ---------- */
  function buildSlotOrder() {
    const order = Array.from({ length: TOTAL }, (_, i) => i);
    const rng = mulberry32(SEED);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return order;
  }

  /* ---------- 未コラボセルの種類を決定論的に決める ----------
     各セルは「空 / クリーム / 金茶 / 深紅」のいずれか。
     目安：空 約20% ／ クリーム多め・金茶中くらい・深紅少なめ。
     セル番号のみで決まるので、企業追加でも既存の無地配置は動かない。 */
  function blankKindFor(cell) {
    const r = cellRand(cell, 1);
    if (r < 0.20) return "empty";
    const c = cellRand(cell, 2);          // 残り80%の内訳
    if (c < 0.52) return "cream";         // クリーム多め
    if (c < 0.83) return "gold";          // 金茶 中くらい
    return "red";                         // 深紅 少なめ
  }

  /* ---------- 揺れのパラメータ（セル位置から決定論的に散らす） ---------- */
  function swayStyle(cell) {
    const dur = 3 + cellRand(cell, 3) * 2;      // 3〜5s
    const delay = -cellRand(cell, 4) * 5;       // 位相をずらす（負値で初期からバラつく）
    return `animation-duration:${dur.toFixed(2)}s;animation-delay:${delay.toFixed(2)}s;`;
  }

  /* ---------- state ---------- */
  let collaborators = [];
  let byId = {};
  let activeRow = null;   // フィルター中の行 index（null = すべて）

  /* ---------- グリッド構築 ---------- */
  function renderGrid() {
    const grid = document.getElementById("grid");
    const slotOrder = buildSlotOrder();

    // cell -> collaborator
    const slotToCollab = {};
    collaborators.forEach((c, i) => {
      if (i < TOTAL) slotToCollab[slotOrder[i]] = c;
    });

    const frag = document.createDocumentFragment();

    for (let cell = 0; cell < TOTAL; cell++) {
      const el = document.createElement("div");
      el.className = "cell";
      el.dataset.cell = String(cell);

      const collab = slotToCollab[cell];

      if (collab) {
        // --- コラボ済 ---
        el.classList.add("cell--shirt", "cell--collab");
        el.dataset.id = collab.id;
        el.dataset.alpha = collab.initial.alpha;

        const img = document.createElement("img");
        img.className = "cell__shirt";
        img.src = collab.grid_image;
        img.alt = `${collab.name} コラボTシャツ`;
        img.loading = "lazy";
        img.setAttribute("style", swayStyle(cell));
        el.appendChild(img);

        // hover ミニカード
        const card = document.createElement("div");
        card.className = "cell__card";
        const brandLine = collab.brand ? `（${collab.brand}）` : "";
        card.innerHTML =
          `<strong>${escapeHtml(collab.name)}</strong>` +
          `<span>${escapeHtml(brandLine || (collab.intro || "").slice(0, 28) + "…")}</span>` +
          `<span class="go">詳細ページへ →</span>`;
        el.appendChild(card);

        el.addEventListener("click", () => { location.hash = `collab/${collab.id}`; });
      } else {
        // --- 未コラボ or 空 ---
        const kind = blankKindFor(cell);
        if (kind === "empty") {
          el.classList.add("cell--empty");
        } else {
          el.classList.add("cell--shirt");
          const img = document.createElement("img");
          img.className = "cell__shirt";
          img.src = BLANKS[kind];
          img.alt = "無地のTシャツ（コラボ募集中）";
          img.loading = "lazy";
          img.setAttribute("style", swayStyle(cell));
          el.appendChild(img);
        }
      }

      frag.appendChild(el);
    }

    grid.innerHTML = "";
    grid.appendChild(frag);
  }

  /* ---------- カウンター ---------- */
  function renderCounter() {
    const n = Math.min(collaborators.length, TOTAL);
    document.getElementById("counter").textContent = `COLLECTED ${n} / 100`;
  }

  /* ---------- フィルターバー構築 ---------- */
  function renderFilterBar() {
    const wrap = document.getElementById("filterRows");
    wrap.innerHTML = "";
    const mode = document.querySelector(".mode-btn.is-active").dataset.mode;
    ROWS.forEach((row, idx) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "letter-btn";
      b.dataset.row = String(idx);
      b.textContent = mode === "kana" ? row.kana : row.alpha;
      if (activeRow === idx) b.classList.add("is-active");
      b.addEventListener("click", () => applyFilter(idx));
      wrap.appendChild(b);
    });
  }

  /* ---------- フィルター適用（方式1） ---------- */
  function applyFilter(rowIdx) {
    activeRow = rowIdx;
    const grid = document.getElementById("grid");
    const targetAlpha = ROWS[rowIdx].alpha;

    grid.classList.add("is-filtering");
    grid.querySelectorAll(".cell").forEach((cell) => {
      const match = cell.classList.contains("cell--collab") && cell.dataset.alpha === targetAlpha;
      cell.classList.toggle("is-match", match);
    });

    syncFilterButtons();
  }

  function clearFilter() {
    activeRow = null;
    const grid = document.getElementById("grid");
    grid.classList.remove("is-filtering");
    grid.querySelectorAll(".cell.is-match").forEach((c) => c.classList.remove("is-match"));
    syncFilterButtons();
  }

  function syncFilterButtons() {
    document.querySelectorAll(".letter-btn").forEach((b) => {
      b.classList.toggle("is-active", Number(b.dataset.row) === activeRow);
    });
    document.getElementById("filterAll").classList.toggle("is-active", activeRow === null);
  }

  /* ---------- 詳細（ハッシュルーティング） ---------- */
  function openDetail(id) {
    const c = byId[id];
    const detail = document.getElementById("detail");
    const body = document.getElementById("detailBody");
    if (!c) { closeDetail(); return; }

    const imgs = c.detail_images || [];
    const hero = imgs[0]
      ? `<img class="detail__hero" src="${imgs[0]}" alt="${escapeHtml(c.name)} デザイン" loading="lazy">`
      : "";
    const gallery = imgs.length > 1
      ? `<div class="detail__gallery">` +
        imgs.slice(1).map((src) =>
          `<img src="${src}" alt="${escapeHtml(c.name)} 着用写真" loading="lazy">`).join("") +
        `</div>`
      : "";

    const brand = c.brand ? `<p class="detail__brand">${escapeHtml(c.brand)}</p>` : "";
    const links = [];
    if (c.instagram) links.push(`<a href="${c.instagram}" target="_blank" rel="noopener">Instagram ↗</a>`);
    if (c.website)   links.push(`<a href="${c.website}" target="_blank" rel="noopener">公式サイト ↗</a>`);
    const linksHtml = links.length ? `<div class="detail__links">${links.join("")}</div>` : "";

    body.innerHTML =
      hero + gallery +
      `<h2 class="detail__name" id="detailName">${escapeHtml(c.name)}</h2>` +
      brand +
      (c.intro ? `<h3 class="detail__h">紹介</h3><p class="detail__text">${escapeHtml(c.intro)}</p>` : "") +
      (c.story ? `<h3 class="detail__h">コラボの経緯</h3><p class="detail__text">${escapeHtml(c.story)}</p>` : "") +
      linksHtml;

    detail.hidden = false;
    document.body.style.overflow = "hidden";
    detail.querySelector(".detail__panel").scrollTop = 0;
  }

  function closeDetail() {
    document.getElementById("detail").hidden = true;
    document.body.style.overflow = "";
  }

  function handleRoute() {
    const m = location.hash.match(/^#collab\/(.+)$/);
    if (m) openDetail(decodeURIComponent(m[1]));
    else closeDetail();
  }

  /* ---------- helpers ---------- */
  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  /* ---------- events ---------- */
  function wireEvents() {
    document.getElementById("filterAll").addEventListener("click", clearFilter);

    document.querySelectorAll(".mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".mode-btn").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        renderFilterBar();
      });
    });

    document.querySelectorAll("[data-close]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        if (location.hash) location.hash = "";   // back-friendly
        else closeDetail();
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !document.getElementById("detail").hidden) {
        if (location.hash) location.hash = ""; else closeDetail();
      }
    });

    window.addEventListener("hashchange", handleRoute);
  }

  /* ---------- init ---------- */
  async function init() {
    wireEvents();
    renderFilterBar();
    try {
      const res = await fetch(DATA_URL, { cache: "no-cache" });
      const json = await res.json();
      collaborators = Array.isArray(json.collaborators) ? json.collaborators : [];
    } catch (err) {
      console.error("collaborators.json の読み込みに失敗しました:", err);
      collaborators = [];
    }
    byId = {};
    collaborators.forEach((c) => { byId[c.id] = c; });

    renderGrid();
    renderCounter();
    handleRoute();   // deep-link 対応
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
