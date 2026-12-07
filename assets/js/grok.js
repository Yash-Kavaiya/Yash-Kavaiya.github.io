(function () {
  "use strict";

  const data = window.GROK_DATA;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));

  const themeBtn = $("#themeToggle");
  const setThemeIcon = () => {
    const light = document.documentElement.getAttribute("data-theme") === "light";
    themeBtn.innerHTML = light ? '<i class="fa-solid fa-moon"></i>' : '<i class="fa-solid fa-sun"></i>';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", light ? "#f7f8fb" : "#0b0f17");
  };
  setThemeIcon();
  themeBtn.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) {}
    setThemeIcon();
  });

  const menuBtn = $("#menuToggle");
  const navLinks = $("#navLinks");
  const closeMenu = () => {
    navLinks.classList.remove("is-open");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.innerHTML = '<i class="fa-solid fa-bars"></i>';
  };
  menuBtn.addEventListener("click", () => {
    const open = navLinks.classList.toggle("is-open");
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.innerHTML = open ? '<i class="fa-solid fa-xmark"></i>' : '<i class="fa-solid fa-bars"></i>';
  });
  $$("a", navLinks).forEach((a) => a.addEventListener("click", closeMenu));

  const nav = $("#nav");
  const toTop = $("#toTop");
  window.addEventListener("scroll", () => {
    const y = window.scrollY;
    nav.classList.toggle("is-scrolled", y > 8);
    toTop.classList.toggle("is-visible", y > 700);
  }, { passive: true });
  toTop.addEventListener("click", () => window.scrollTo({ top: 0 }));
  $("#year").textContent = new Date().getFullYear();

  if (!data) return;

  const fmtDate = (d) => {
    if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return "";
    return new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  };
  const SERIES = {
    papers: "Solved paper",
    math: "Math methods",
    nuclear: "Nuclear",
    gpsc: "GPSC",
    other: "Lesson"
  };

  function external(href) { return /^https?:/i.test(href); }
  function renderLink(item) {
    const attrs = external(item.href) ? ' target="_blank" rel="noopener"' : "";
    const icon = item.icon ? `<i class="${item.icon}" aria-hidden="true"></i>` : "";
    return `<a href="${esc(item.href)}"${attrs}>${icon}${esc(item.label)}</a>`;
  }
  function iconLink(href, icon, label) {
    return `<a href="${esc(href)}" target="_blank" rel="noopener" aria-label="${esc(label)}" title="${esc(label)}"><i class="${icon}" aria-hidden="true"></i></a>`;
  }
  function imgEl(file, alt, w, h) {
    return `<img src="../assets/img/grok/${esc(file)}" alt="${esc(alt)}" width="${w}" height="${h}" loading="lazy" decoding="async">`;
  }
  function card(item) {
    const ratio = item.ratio === "bot" ? "bot" : "video";
    const media = item.image
      ? `<div class="g-media g-media--${ratio}">${imgEl(item.image, item.title, ratio === "bot" ? 1200 : 1280, ratio === "bot" ? 630 : 720)}</div>`
      : "";
    const bits = [];
    if (item.date) bits.push(fmtDate(item.date));
    if (item.meta) bits.push(item.meta);
    return `<article class="g-card">${media}<div class="g-card__body">
      ${item.badge ? `<span class="badge">${esc(item.badge)}</span>` : ""}
      <h3>${esc(item.title)}</h3>
      ${item.desc ? `<p>${esc(item.desc)}</p>` : ""}
      ${bits.length ? `<p class="g-meta">${bits.map(esc).join(" · ")}</p>` : ""}
      ${(item.links || []).length ? `<div class="project__links">${item.links.map(renderLink).join("")}</div>` : ""}
    </div></article>`;
  }
  function primaryHref(item) {
    return item.url || item.youtube || item.x || "";
  }
  function textRow(item) {
    const href = primaryHref(item);
    const title = href
      ? `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(item.title)}</a>`
      : esc(item.title);
    const bits = [fmtDate(item.date), item.duration, item.series ? SERIES[item.series] : "", item.note].filter(Boolean);
    const extras = [];
    if (item.youtube && item.youtube !== href) extras.push(iconLink(item.youtube, "fa-brands fa-youtube", "YouTube"));
    if (item.x && item.x !== href) extras.push(iconLink(item.x, "fa-brands fa-x-twitter", "Post on X"));
    if (item.instagram) extras.push(iconLink(item.instagram, "fa-brands fa-instagram", "Instagram"));
    if (item.linkedin) extras.push(iconLink(item.linkedin, "fa-brands fa-linkedin-in", "LinkedIn"));
    if (item.facebook) extras.push(iconLink(item.facebook, "fa-brands fa-facebook", "Facebook"));
    if (item.video) extras.push(iconLink(item.video, "fa-brands fa-youtube", "Related lesson"));
    return `<article class="grow"><div class="grow__body"><h3>${title}</h3>${
      bits.length ? `<p class="grow__meta">${bits.map(esc).join(" · ")}</p>` : ""
    }</div>${extras.length ? `<div class="grow__links">${extras.join("")}</div>` : ""}</article>`;
  }
  function newest(items) {
    return items.slice().sort((a, b) => {
      if ((a.date || "") !== (b.date || "")) return a.date < b.date ? 1 : -1;
      return (b.i || 0) - (a.i || 0);
    });
  }
  function mountList(el, items, opts) {
    const filters = opts.filters || [];
    const filterHtml = filters.map((f, n) => {
      const count = f.id === "all" ? items.length : items.filter((item) => opts.match(item, f.id)).length;
      return `<button type="button" class="chip-btn${n === 0 ? " is-active" : ""}" data-filter="${esc(f.id)}">${esc(f.label)} <span class="muted">${count}</span></button>`;
    }).join("");
    el.innerHTML = `<div class="toolbar">${
      filterHtml ? `<div class="filters" role="group" aria-label="${esc(opts.filterLabel || "Filter")}">${filterHtml}</div>` : ""
    }<label class="search"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><input type="search" placeholder="${esc(opts.placeholder)}" aria-label="${esc(opts.placeholder)}"></label></div>
    <div data-preview></div>
    <details class="g-details"><summary>${esc(opts.summary)}</summary><div data-list></div></details>
    <p class="empty" data-empty hidden>No matches.</p>`;

    const preview = $("[data-preview]", el);
    const list = $("[data-list]", el);
    const details = $("details", el);
    const empty = $("[data-empty]", el);
    const summary = $("summary", el);
    const input = $("input", el);
    let active = "all";
    let query = "";

    preview.innerHTML = items.slice(0, opts.preview || 0).map(textRow).join("");
    list.innerHTML = items.map((item) => `<div data-row>${textRow(item)}</div>`).join("");
    const rows = $$("[data-row]", list);

    const filteringNow = () => active !== "all" || query.length > 0;
    const syncPreview = () => {
      preview.hidden = filteringNow() || details.open || !opts.preview;
    };
    const apply = () => {
      const filtering = filteringNow();
      let shown = 0;
      items.forEach((item, i) => {
        const hay = (opts.hay ? opts.hay(item) : item.title).toLowerCase();
        const ok = (active === "all" || opts.match(item, active)) && (!query || hay.includes(query));
        rows[i].hidden = !ok;
        if (ok) shown += 1;
      });
      empty.hidden = shown !== 0;
      summary.textContent = filtering ? `${shown} match${shown === 1 ? "" : "es"}` : opts.summary;
      if (filtering) details.open = true;
      syncPreview();
    };
    details.addEventListener("toggle", syncPreview);
    input.addEventListener("input", () => { query = input.value.trim().toLowerCase(); apply(); });
    const filterBar = $(".filters", el);
    if (filterBar) {
      filterBar.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-filter]");
        if (!btn) return;
        active = btn.dataset.filter;
        $$("[data-filter]", filterBar).forEach((b) => b.classList.toggle("is-active", b === btn));
        apply();
      });
    }
    apply();
  }

  $("#templateGrid").innerHTML = data.templates.map(card).join("");
  $("#botGrid").innerHTML = data.bots.map(card).join("");
  const quietOrder = ["Researchy", "OSINT", "GTM Account Research", "Remote/Abroad Job Finder", "X Free Credits Finder", "azure", "Artie"];
  const quiet = quietOrder.filter((name) => data.quietBots.includes(name))
    .concat(data.quietBots.filter((name) => !quietOrder.includes(name)));
  $("#quietBots").innerHTML = quiet.map((name) => `<span>${esc(name)}</span>`).join("");

  const liveAndCode = data.outputs.filter((item) => item.group !== "udemy");
  const udemy = data.outputs.filter((item) => item.group === "udemy").map((item) => ({
    title: item.title, url: item.links[0].href, note: "6 tests"
  }));
  $("#outputGrid").innerHTML = liveAndCode.map(card).join("");
  $("#udemyList").innerHTML = udemy.map(textRow).join("");

  $("#channelLinks").innerHTML = data.channels.map((item) => (
    `<a class="g-pill" href="${esc(item.href)}" target="_blank" rel="noopener"><i class="${item.icon}" aria-hidden="true"></i>${esc(item.title)}</a>`
  )).join("");
  $("#highlightGrid").innerHTML = data.longVideos.filter((item) => item.image).map((item) => card({
    title: item.title,
    image: item.image,
    ratio: "video",
    date: item.date,
    meta: [item.duration, SERIES[item.series]].filter(Boolean).join(" · "),
    links: [{ href: item.url, label: "Watch", icon: "fa-brands fa-youtube" }]
  })).join("");

  const lessons = newest(data.longVideos);
  mountList($("#longCatalog"), lessons, {
    preview: 0,
    summary: `All ${lessons.length} lessons`,
    placeholder: "Search lessons",
    filterLabel: "Filter lessons",
    filters: [
      { id: "all", label: "All" },
      { id: "papers", label: "Solved papers" },
      { id: "math", label: "Math methods" },
      { id: "nuclear", label: "Nuclear physics" },
      { id: "gpsc", label: "GPSC" },
      { id: "other", label: "Other" }
    ],
    match: (item, id) => item.series === id,
    hay: (item) => `${item.title} ${item.date || ""} ${fmtDate(item.date)} ${SERIES[item.series] || ""}`
  });
  mountList($("#shortsCatalog"), newest(data.shorts), {
    preview: 5,
    summary: `All ${data.shorts.length} Shorts`,
    placeholder: "Search Shorts",
    filterLabel: "Filter Shorts",
    filters: [
      { id: "all", label: "All" },
      { id: "x", label: "On X" },
      { id: "instagram", label: "On Instagram" }
    ],
    match: (item, id) => Boolean(item[id]),
    hay: (item) => `${item.title} ${item.date || ""} ${fmtDate(item.date)}`
  });
  mountList($("#postsCatalog"), data.posts, {
    preview: 5,
    summary: `All ${data.posts.length} posts`,
    placeholder: "Search posts",
    hay: (item) => `${item.title} ${item.date || ""} ${fmtDate(item.date)}`
  });

  $("#courseGrid").innerHTML = data.courses.map(card).join("");
  $("#lessonList").innerHTML = data.lessons.map((lesson) => `<li><a href="${esc(lesson.url)}" target="_blank" rel="noopener">${esc(lesson.title)}</a>${
    lesson.image ? `<div class="lesson__thumb">${imgEl(lesson.image, lesson.title, 1280, 720)}</div>` : ""
  }</li>`).join("");
  $("#sessionGrid").innerHTML = data.sessions.map(card).join("");
  $("#playlistLinks").innerHTML = data.playlists.map((item) => (
    `<a href="${esc(item.href)}" target="_blank" rel="noopener">${esc(item.title)}</a>`
  )).join(' <span aria-hidden="true">·</span> ');

  $("#reelHighlights").innerHTML = data.reels.filter((item) => item.image).map((item) => card({
    title: item.title,
    image: item.image,
    ratio: "video",
    date: item.date,
    meta: item.kind === "news" ? "AI news" : "Explainer",
    links: [{ href: item.youtube, label: "Watch", icon: "fa-brands fa-youtube" }]
  })).join("");
  mountList($("#reelsCatalog"), newest(data.reels), {
    preview: 5,
    summary: `All ${data.reels.length} reels`,
    placeholder: "Search reels",
    filterLabel: "Filter reels",
    filters: [
      { id: "all", label: "All" },
      { id: "news", label: "AI news" },
      { id: "explainer", label: "Explainers" }
    ],
    match: (item, id) => item.kind === id,
    hay: (item) => `${item.title} ${item.date || ""} ${fmtDate(item.date)}`
  });

  $("#appGrid").innerHTML = data.apps.map((app) => {
    const icon = app.icon
      ? `<img class="app__icon" src="../assets/img/grok/${esc(app.icon)}" alt="" width="48" height="48">`
      : `<span class="project__icon" aria-hidden="true"><i class="fa-solid fa-mobile-screen"></i></span>`;
    const shots = (app.shots || []).map((shot) => {
      const w = shot.kind === "phone" ? 1080 : 1024;
      const h = shot.kind === "phone" ? 1920 : 500;
      return `<img class="shot shot--${shot.kind}" src="../assets/img/grok/${esc(shot.file)}" alt="${esc(shot.alt)}" width="${w}" height="${h}" loading="lazy" decoding="async">`;
    }).join("");
    return `<article class="g-card"><div class="g-card__body">
      <div class="app__id">${icon}<div><span class="badge">${esc(app.badge)}</span><h3>${esc(app.title)}</h3></div></div>
      <p>${esc(app.desc)}</p>
      <p class="g-meta">${esc(app.meta)}</p>
      ${shots ? `<div class="app__shots">${shots}</div>` : ""}
      <div class="project__links">${app.links.map(renderLink).join("")}</div>
    </div></article>`;
  }).join("");

  $("#projectGrid").innerHTML = data.projects.map(card).join("");
  $("#bookGrid").innerHTML = data.books.map(card).join("");

  if ("IntersectionObserver" in window) {
    const links = $$(".g-jump a");
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const href = `#${entry.target.id}`;
        links.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === href));
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    $$("main section[id]").forEach((section) => spy.observe(section));
  }
})();
