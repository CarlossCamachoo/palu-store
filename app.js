(() => {
  "use strict";

  /* ---------- Configuración ---------- */
  const WA_NUMBER = "573209425836";
  const CATS = {
    todo: "Todo",
    jeans: "Jeans y pantalones",
    vestidos: "Vestidos",
    corsets: "Corsets",
    enterizos: "Enterizos y conjuntos",
    faldas: "Faldas",
    curvy: "Curvy",
  };
  const CAT_SHORT = { todo: "Todo", jeans: "Jeans", vestidos: "Vestidos", corsets: "Corsets", enterizos: "Enterizos", faldas: "Faldas", curvy: "Curvy" };

  const PRODUCTS = window.PALU_PRODUCTS || [];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- WhatsApp ---------- */
  const waLink = (text) => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
  const generalMsg = () => "Hola PALU STORE, vi su catálogo y quiero más información.";
  const SITE_URL = "https://carlosscamachoo.github.io/palu-store/";
  const productMsg = (p) =>
    `Hola PALU STORE, me interesa esta prenda del catálogo:\n*${p.name}* (Ref. ${p.ref})\n${SITE_URL}#${p.ref.toLowerCase()}\n¿Me confirmas precio, tallas y colores disponibles?`;
  const store = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } },
  };
  $$('[data-wa="general"]').forEach((a) => (a.href = waLink(generalMsg())));

  /* ---------- Intro ---------- */
  const intro = $("#intro");
  const seen = store.get("palu-intro");
  if (reduceMotion || seen) {
    intro.classList.add("is-skipped");
    requestAnimationFrame(() => document.documentElement.classList.add("is-ready"));
  } else {
    document.body.classList.add("lock");
    const finish = () => {
      intro.classList.add("is-done");
      document.body.classList.remove("lock");
      document.documentElement.classList.add("is-ready");
      store.set("palu-intro", "1");
    };
    const t = setTimeout(finish, 1500);
    intro.addEventListener("click", () => { clearTimeout(t); finish(); }, { once: true });
  }

  /* ---------- Reveal on scroll ---------- */
  const revealIO = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); revealIO.unobserve(e.target); }
    }),
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
  );
  $$(".reveal").forEach((el) => revealIO.observe(el));

  /* ---------- Nav: ocultar al bajar, mostrar al subir ---------- */
  const nav = $("#nav");
  let lastY = window.scrollY, ticking = false;
  window.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      const menuOpen = $("#burger").getAttribute("aria-expanded") === "true";
      nav.classList.toggle("is-hidden", !menuOpen && y > lastY && y > 400);
      lastY = y;
      ticking = false;
    });
  }, { passive: true });

  /* ---------- Menú móvil ---------- */
  const burger = $("#burger"), menu = $("#menu");
  const setMenu = (open) => {
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    document.body.classList.toggle("lock", open);
    if (open) {
      menu.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add("is-open")));
    } else {
      menu.classList.remove("is-open");
      setTimeout(() => { if (!menu.classList.contains("is-open")) menu.hidden = true; }, reduceMotion ? 0 : 500);
    }
  };
  burger.addEventListener("click", () => setMenu(burger.getAttribute("aria-expanded") !== "true"));
  $$("a", menu).forEach((a) => a.addEventListener("click", () => setMenu(false)));

  /* ---------- Hero parallax ---------- */
  const stack = $("#heroStack");
  if (stack && !reduceMotion && window.matchMedia("(hover: hover) and (min-width: 900px)").matches) {
    const cards = $$(".stack-card", stack);
    let raf = 0;
    window.addEventListener("pointermove", (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const nx = e.clientX / window.innerWidth - 0.5;
        const ny = e.clientY / window.innerHeight - 0.5;
        cards.forEach((c) => {
          const d = +c.dataset.depth;
          c.style.setProperty("--px", `${(-nx * d).toFixed(1)}px`);
          c.style.setProperty("--py", `${(-ny * d).toFixed(1)}px`);
        });
      });
    }, { passive: true });
  }

  /* ---------- Conteos ---------- */
  const counts = PRODUCTS.reduce((acc, p) => ((acc[p.cat] = (acc[p.cat] || 0) + 1), acc), {});
  $$("[data-count-cat]").forEach((el) => {
    const n = counts[el.dataset.countCat] || 0;
    el.textContent = `${n} ${n === 1 ? "prenda" : "prendas"}`;
  });
  const pc = $('[data-count="products"]');
  if (pc) pc.textContent = PRODUCTS.length;

  /* ---------- Filtros ---------- */
  const filtersEl = $("#filters"), indicator = $("#indicator");
  const state = { cat: "todo", q: "" };
  Object.keys(CATS).forEach((key) => {
    const b = document.createElement("button");
    b.className = "filter";
    b.type = "button";
    b.setAttribute("role", "tab");
    b.dataset.cat = key;
    b.setAttribute("aria-selected", String(key === "todo"));
    b.innerHTML = `${CAT_SHORT[key]}<sup>${key === "todo" ? PRODUCTS.length : counts[key] || 0}</sup>`;
    b.addEventListener("click", () => setCat(key));
    filtersEl.appendChild(b);
  });

  const moveIndicator = () => {
    const active = $(`.filter[data-cat="${state.cat}"]`, filtersEl);
    if (!active) return;
    indicator.style.width = `${active.offsetWidth}px`;
    indicator.style.transform = `translateX(${active.offsetLeft}px)`;
    const fl = filtersEl;
    const target = active.offsetLeft - fl.clientWidth / 2 + active.offsetWidth / 2;
    fl.scrollTo({ left: target, behavior: reduceMotion ? "auto" : "smooth" });
  };

  function setCat(key, { scroll = false } = {}) {
    if (state.cat === key && !scroll) return;
    state.cat = key;
    $$(".filter", filtersEl).forEach((b) => b.setAttribute("aria-selected", String(b.dataset.cat === key)));
    moveIndicator();
    transitionRender();
    if (scroll) $("#catalogo").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  }

  $$(".tile").forEach((t) => t.addEventListener("click", () => setCat(t.dataset.cat, { scroll: true })));

  const search = $("#search");
  let qTimer;
  search.addEventListener("input", () => {
    clearTimeout(qTimer);
    qTimer = setTimeout(() => { state.q = search.value.trim(); transitionRender(); }, 180);
  });
  $("#clearSearch").addEventListener("click", () => {
    search.value = ""; state.q = "";
    setCat("todo");
    transitionRender();
  });

  /* Toolbar sticky shadow */
  const toolbar = $("#toolbar");
  const sentinel = document.createElement("div");
  toolbar.before(sentinel);
  new IntersectionObserver(([e]) => toolbar.classList.toggle("is-stuck", !e.isIntersecting && e.boundingClientRect.top < 0), { rootMargin: "-90px 0px 0px 0px" }).observe(sentinel);

  /* ---------- Grid ---------- */
  const grid = $("#grid"), results = $("#results"), empty = $("#empty");
  const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  // En "Todo" mezclamos colecciones para que el catálogo se vea variado
  const MIXED = (() => {
    const groups = Object.keys(CATS).slice(1).map((k) => PRODUCTS.filter((p) => p.cat === k));
    const out = [];
    for (let i = 0; groups.some((g) => i < g.length); i++) groups.forEach((g) => g[i] && out.push(g[i]));
    return out;
  })();
  const visible = () => {
    const q = norm(state.q);
    return (state.cat === "todo" ? MIXED : PRODUCTS).filter((p) =>
      (state.cat === "todo" || p.cat === state.cat) &&
      (!q || norm(`${p.name} ${p.desc} ${p.tags.join(" ")} ${CATS[p.cat]} ${p.ref}`).includes(q))
    );
  };
  const colCount = () => (grid.clientWidth >= 1150 ? 4 : grid.clientWidth >= 820 ? 3 : 2);

  const cardIO = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (e.isIntersecting) {
        const el = e.target;
        setTimeout(() => el.classList.remove("pre"), +el.dataset.delay || 0);
        cardIO.unobserve(el);
      }
    }),
    { rootMargin: "0px 0px -5% 0px" }
  );

  const cardHTML = (p) => {
    const a = p.imgs[0], b = p.imgs[1];
    return `
      <article class="card pre" data-ref="${p.ref}">
        <button class="card__open" type="button" aria-label="Ver ${esc(p.name)}">
          <div class="card__media" style="aspect-ratio:${a.w}/${a.h}">
            <img src="${a.sm}" alt="${esc(p.name)}" loading="lazy" decoding="async" width="${a.w}" height="${a.h}">
            ${b ? `<img class="alt" src="${b.sm}" alt="" loading="lazy" decoding="async">` : ""}
            ${p.imgs.length > 1 ? `<span class="card__badge"><i class="ph-light ph-images" aria-hidden="true"></i>${p.imgs.length} fotos</span>` : ""}
          </div>
        </button>
        <div class="card__body">
          <div class="card__text">
            <span class="card__cat">${esc(CAT_SHORT[p.cat])}</span>
            <h3 class="card__name">${esc(p.name)}</h3>
          </div>
          <a class="card__wa" href="${waLink(productMsg(p))}" target="_blank" rel="noopener" aria-label="Consultar ${esc(p.name)} por WhatsApp">
            <i class="ph-fill ph-whatsapp-logo" aria-hidden="true"></i>
          </a>
        </div>
      </article>`;
  };

  let lastCols = 0;
  function render() {
    const list = visible();
    const n = colCount();
    lastCols = n;
    const cols = Array.from({ length: n }, () => ({ h: 0, html: [] }));
    list.forEach((p) => {
      const a = p.imgs[0];
      const col = cols.reduce((m, c) => (c.h < m.h - 0.05 ? c : m), cols[0]);
      col.html.push(cardHTML(p));
      col.h += a.h / a.w + 0.18;
    });
    grid.innerHTML = cols.map((c) => `<div class="grid__col">${c.html.join("")}</div>`).join("");

    empty.hidden = list.length > 0;
    const label = state.cat === "todo" ? "en todo el catálogo" : `en ${CATS[state.cat]}`;
    results.textContent = list.length
      ? `${list.length} ${list.length === 1 ? "prenda" : "prendas"} ${label}${state.q ? ` para “${state.q}”` : ""}`
      : "";

    // Stagger por posición de fila
    $$(".grid__col", grid).forEach((col, ci) => {
      $$(".card", col).forEach((card, ri) => {
        card.dataset.delay = reduceMotion ? 0 : Math.min(ri * 70 + ci * 60, 420);
        cardIO.observe(card);
      });
    });

    // Imágenes: skeleton hasta cargar
    $$(".card__media img", grid).forEach((img) => {
      const done = () => {
        img.classList.add("is-loaded");
        if (!img.classList.contains("alt")) img.parentElement.classList.add("is-loaded");
      };
      if (img.complete && img.naturalWidth) done();
      else img.addEventListener("load", done, { once: true });
    });
  }

  function transitionRender() {
    if (reduceMotion) return render();
    grid.style.transition = "opacity .25s cubic-bezier(.32,.72,0,1), transform .3s cubic-bezier(.32,.72,0,1)";
    grid.style.opacity = "0";
    grid.style.transform = "translateY(10px)";
    setTimeout(() => {
      render();
      grid.style.opacity = "1";
      grid.style.transform = "none";
    }, 240);
  }

  grid.addEventListener("click", (e) => {
    const open = e.target.closest(".card__open");
    if (!open) return;
    const ref = open.closest(".card").dataset.ref;
    openModal(ref);
  });

  let rT;
  window.addEventListener("resize", () => {
    clearTimeout(rT);
    rT = setTimeout(() => {
      if (colCount() !== lastCols) render();
      moveIndicator();
    }, 150);
  });

  render();
  requestAnimationFrame(moveIndicator);
  document.fonts && document.fonts.ready.then(moveIndicator);

  /* ---------- Modal ---------- */
  const modal = $("#modal"), stage = $("#mStage"), thumbs = $("#mThumbs");
  const m = { list: [], idx: 0, img: 0, product: null };

  function paintImages(p) {
    $$("img", stage).forEach((i) => i.remove());
    const bg = document.createElement("img");
    bg.className = "bg"; bg.alt = ""; bg.src = p.imgs[0].sm;
    stage.prepend(bg);
    p.imgs.forEach((im, i) => {
      const el = document.createElement("img");
      el.src = im.src; el.alt = `${p.name}, foto ${i + 1}`; el.decoding = "async";
      if (i === 0) el.classList.add("is-active");
      stage.appendChild(el);
    });
    stage.classList.toggle("single", p.imgs.length < 2);
    thumbs.innerHTML = p.imgs.map((im, i) =>
      `<button type="button" data-i="${i}" aria-label="Ver foto ${i + 1}" ${i === 0 ? 'aria-current="true"' : ""}><img src="${im.sm}" alt=""></button>`
    ).join("");
  }

  function showImg(i) {
    const p = m.product;
    const n = p.imgs.length;
    m.img = (i + n) % n;
    $$("img:not(.bg)", stage).forEach((el, k) => el.classList.toggle("is-active", k === m.img));
    $(".bg", stage).src = p.imgs[m.img].sm;
    $$("button", thumbs).forEach((b, k) => (k === m.img ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")));
    $("#mCount").textContent = `${m.img + 1} / ${n}`;
  }

  function fill(p) {
    m.product = p;
    $("#mCat").textContent = CATS[p.cat];
    $("#mName").textContent = p.name;
    $("#mRef").textContent = `REF. ${p.ref}`;
    $("#mDesc").textContent = p.desc;
    $("#mTags").innerHTML = p.tags.map((t) => `<li>${esc(t)}</li>`).join("");
    $("#mWa").href = waLink(productMsg(p));
    paintImages(p);
    showImg(0);
    try { history.replaceState(null, "", `#${p.ref.toLowerCase()}`); } catch (e) { /* marco sin historial */ }
  }

  function openModal(ref) {
    m.list = visible();
    if (!m.list.some((p) => p.ref === ref)) m.list = PRODUCTS;
    m.idx = m.list.findIndex((p) => p.ref === ref);
    if (m.idx < 0) return;
    fill(m.list[m.idx]);
    modal.classList.remove("is-closing");
    if (!modal.open) modal.showModal();
    document.body.classList.add("lock");
  }

  function closeModal() {
    if (!modal.open) return;
    const done = () => {
      modal.classList.remove("is-closing");
      modal.close();
      document.body.classList.remove("lock");
      try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* marco sin historial */ }
    };
    if (reduceMotion) return done();
    modal.classList.add("is-closing");
    setTimeout(done, 330);
  }

  const stepProduct = (d) => {
    m.idx = (m.idx + d + m.list.length) % m.list.length;
    const info = $(".modal__info");
    info.animate?.([{ opacity: 0, transform: `translateX(${d * 16}px)` }, { opacity: 1, transform: "none" }], { duration: reduceMotion ? 0 : 450, easing: "cubic-bezier(.32,.72,0,1)" });
    fill(m.list[m.idx]);
  };

  $("#mClose").addEventListener("click", closeModal);
  $("#mPrev").addEventListener("click", () => showImg(m.img - 1));
  $("#mNext").addEventListener("click", () => showImg(m.img + 1));
  $("#mPrevP").addEventListener("click", () => stepProduct(-1));
  $("#mNextP").addEventListener("click", () => stepProduct(1));
  thumbs.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) showImg(+b.dataset.i); });
  modal.addEventListener("cancel", (e) => { e.preventDefault(); closeModal(); });
  modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
  modal.addEventListener("keydown", (e) => {
    if (e.target.matches("input, textarea")) return;
    if (e.key === "ArrowRight") showImg(m.img + 1);
    if (e.key === "ArrowLeft") showImg(m.img - 1);
  });

  // Swipe en la foto
  let sx = null, sy = null;
  stage.addEventListener("pointerdown", (e) => { sx = e.clientX; sy = e.clientY; });
  stage.addEventListener("pointerup", (e) => {
    if (sx === null) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) showImg(m.img + (dx < 0 ? 1 : -1));
    sx = sy = null;
  });

  // Enlace directo a un producto (#ps-007)
  const fromHash = () => {
    const mm = location.hash.match(/^#(ps-\d{3})$/i);
    if (mm) openModal(mm[1].toUpperCase());
  };
  window.addEventListener("hashchange", fromHash);
  fromHash();

  /* ---------- FAB ---------- */
  const fab = $("#fab");
  new IntersectionObserver(([e]) => fab.classList.toggle("is-visible", !e.isIntersecting), { threshold: 0.15 }).observe($(".hero"));

  const yr = $("#year");
  if (yr) yr.textContent = new Date().getFullYear();
})();
