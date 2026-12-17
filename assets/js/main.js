/* KINORA · interactions */
(() => {
  "use strict";

  /* ---------- config: edit these ---------- */
  const CONFIG = {
    email: "hello@kinora.studio",
    whatsapp: "",              // digits only with country code, e.g. "2348012345678". Empty hides WhatsApp.
    socials: { instagram: "#", tiktok: "#", youtube: "#", x: "#" },
    words: ["cinematic", "timeless", "soulful", "viral", "flawless"]
  };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const PROJECTS = window.KINORA_PROJECTS || [];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const isDesktop = () => window.matchMedia("(min-width: 1061px)").matches;
  const hasGSAP = typeof window.gsap !== "undefined";
  const V = (id, kind) => kind === "loop" ? `assets/video/loop/${id}.mp4` : kind === "poster" ? `assets/video/poster/${id}.webp` : `assets/video/${id}.mp4`;
  if (reduced) document.documentElement.classList.add("reduced");
  if (!hasGSAP) document.documentElement.classList.add("no-anim"); // animation library missing: show everything at rest
  if (!hasGSAP || reduced) $$("[data-count-to]").forEach((el) => { el.textContent = el.dataset.countTo; });

  const pad = (n, l = 2) => String(Math.floor(n)).padStart(l, "0");
  const tc = (sec, fps = 24) => {
    sec = Math.max(0, sec);
    const f = Math.floor((sec % 1) * fps);
    return `${pad(sec / 3600)}:${pad((sec / 60) % 60)}:${pad(sec % 60)}:${pad(f)}`;
  };

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (hasGSAP) gsap.registerPlugin(ScrollTrigger);
  if (!reduced && typeof window.Lenis !== "undefined") {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 1 });
    if (hasGSAP) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
    lenis.stop();
  }
  let autoScrollUntil = 0; // keeps the nav visible while a jump the visitor asked for is running
  const scrollTo = (target, opts = {}) => {
    autoScrollUntil = performance.now() + 1600;
    if (lenis) lenis.scrollTo(target, { duration: 1.35, easing: (t) => 1 - Math.pow(1 - t, 4), ...opts });
    else {
      const y = typeof target === "number" ? target : target.getBoundingClientRect().top + window.scrollY + (opts.offset || 0);
      window.scrollTo({ top: y, behavior: reduced ? "auto" : "smooth" });
    }
  };
  const lockScroll = (on) => { if (lenis) on ? lenis.stop() : lenis.start(); document.body.style.overflow = on ? "hidden" : ""; };

  /* ---------- lazy video sources ---------- */
  const loadVideo = (v) => {
    if (!v || v.dataset.loaded) return;
    $$("source[data-src]", v).forEach((s) => { s.src = s.dataset.src; });
    if (v.dataset.src) v.src = v.dataset.src;
    v.dataset.loaded = "1";
    v.load();
  };
  const playSafe = (v) => { if (!v) return; loadVideo(v); const p = v.play(); if (p && p.catch) p.catch(() => {}); };

  /* ---------- hero reel ---------- */
  const heroProjects = PROJECTS.filter((p) => p.hero);
  const track = $("[data-reel-track]");
  heroProjects.forEach((p) => {
    const card = document.createElement("button");
    card.className = "rcard";
    card.type = "button";
    card.dataset.cursor = "Watch";
    card.setAttribute("aria-label", `Watch ${p.title}`);
    card.innerHTML = `
      <video muted loop playsinline preload="none" poster="${V(p.id, "poster")}" data-src="${V(p.id, "loop")}"></video>
      <span class="rcard__play"><svg><use href="#i-play"/></svg></span>
      <span class="rcard__cap"><b>${p.caption}</b><span>${p.type} · ${p.dur}</span></span>`;
    card.addEventListener("click", (e) => { if (reel.dragged) { e.preventDefault(); return; } openLightbox(PROJECTS.indexOf(p)); });
    track.appendChild(card);
  });
  const reel = { i: 0, dragged: false, timer: null };
  const reelCards = $$(".rcard", track);
  const reelBar = $("[data-reel-bar]");
  const reelCount = $("[data-reel-count]");
  const step = () => (reelCards[0] ? reelCards[0].getBoundingClientRect().width + 14 : 250);
  const maxI = () => Math.max(0, reelCards.length - 1);
  const setReel = (i, instant) => {
    reel.i = (i + reelCards.length) % reelCards.length;
    const x = -reel.i * step();
    if (hasGSAP && !instant) gsap.to(track, { x, duration: 0.9, ease: "expo.out" });
    else track.style.transform = `translateX(${x}px)`;
    const n = reelCards.length;
    reelBar.style.width = `${100 / n}%`;
    reelBar.style.transform = `translateX(${reel.i * 100}%)`;
    reelCount.textContent = `${pad(reel.i + 1)} / ${pad(n)}`;
    reelCards.forEach((c, k) => { c.classList.toggle("is-current", k === reel.i); c.classList.toggle("is-past", k < reel.i); });
  };
  const reelAuto = () => { clearInterval(reel.timer); if (!reduced) reel.timer = setInterval(() => setReel(reel.i >= maxI() ? 0 : reel.i + 1), 4200); };
  $("[data-reel-next]").addEventListener("click", () => { setReel(reel.i >= maxI() ? 0 : reel.i + 1); reelAuto(); });
  $("[data-reel-prev]").addEventListener("click", () => { setReel(reel.i <= 0 ? maxI() : reel.i - 1); reelAuto(); });
  (() => {
    const area = $("[data-reel]");
    let sx = 0, base = 0, down = false;
    area.addEventListener("pointerdown", (e) => {
      down = true; reel.dragged = false; sx = e.clientX;
      base = hasGSAP ? gsap.getProperty(track, "x") : -reel.i * step();
      clearInterval(reel.timer);
    });
    window.addEventListener("pointermove", (e) => {
      if (!down) return;
      const dx = e.clientX - sx;
      if (Math.abs(dx) > 6) { reel.dragged = true; area.classList.add("is-drag"); }
      if (reel.dragged) { if (hasGSAP) gsap.set(track, { x: base + dx }); else track.style.transform = `translateX(${base + dx}px)`; }
    });
    window.addEventListener("pointerup", (e) => {
      if (!down) return;
      down = false; area.classList.remove("is-drag");
      if (reel.dragged) {
        const dx = e.clientX - sx;
        const moved = Math.round(-dx / step());
        setReel(Math.min(maxI(), Math.max(0, reel.i + (moved || (dx < -30 ? 1 : dx > 30 ? -1 : 0)))));
        setTimeout(() => { reel.dragged = false; }, 50);
      }
      reelAuto();
    });
  })();
  setReel(0, true);
  window.addEventListener("resize", () => setReel(reel.i, true));

  /* ---------- typing braces + background swap ---------- */
  const typer = $("[data-typer]");
  const heroImgs = $$("[data-hero-img]");
  let wi = 0, bi = 0;
  const swapBg = () => {
    heroImgs[bi].classList.remove("is-on");
    bi = (bi + 1) % heroImgs.length;
    heroImgs[bi].classList.add("is-on");
  };
  const typeLoop = async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    while (!reduced) {
      await sleep(2600);
      const w = typer.textContent;
      for (let k = w.length; k >= 0; k--) { typer.textContent = w.slice(0, k); await sleep(38); }
      wi = (wi + 1) % CONFIG.words.length;
      swapBg();
      const nw = CONFIG.words[wi];
      for (let k = 1; k <= nw.length; k++) { typer.textContent = nw.slice(0, k); await sleep(70); }
    }
  };

  /* ---------- live timecode ---------- */
  const liveTc = $("[data-live-tc]");
  const t0 = performance.now();
  const tickTc = () => { liveTc.textContent = tc((performance.now() - t0) / 1000); requestAnimationFrame(tickTc); };

  /* ---------- nav ---------- */
  const nav = $("#nav");
  const links = $$("[data-link]");
  const flashRow = (el) => { el.classList.add("is-flash"); setTimeout(() => el.classList.remove("is-flash"), 1800); };
  links.forEach((a) => a.addEventListener("click", (e) => {
    const href = a.getAttribute("href");
    if (!href || !href.startsWith("#")) return;
    const target = href === "#top" ? 0 : $(href);
    if (target === null) return;
    e.preventDefault();
    document.documentElement.classList.remove("menu-open");
    $("#mmenu").setAttribute("aria-hidden", "true");
    $(".nav__burger").setAttribute("aria-expanded", "false");
    $(".nav__drop") && $(".nav__drop").classList.remove("is-open");
    if (lightbox.classList.contains("is-open")) closeLightbox();
    lockScroll(false);
    const isRow = typeof target !== "number" && target.classList.contains("svc__row");
    scrollTo(target, { offset: isRow ? -window.innerHeight * 0.3 : 0 });
    if (isRow) setTimeout(() => flashRow(target), 900);
    if (a.dataset.plan) { const sel = $("[data-plan-select]"); sel.value = a.dataset.plan; }
    try { history.replaceState(null, "", href === "#top" ? location.pathname : href); } catch (err) { /* sandboxed frame */ }
  }));
  // dropdown on touch
  const dropToggle = $(".nav__droptoggle");
  dropToggle.addEventListener("click", (e) => {
    if (!finePointer) { e.preventDefault(); e.stopImmediatePropagation(); $(".nav__drop").classList.toggle("is-open"); }
  }, true);
  document.addEventListener("click", (e) => { if (!e.target.closest(".nav__drop")) $(".nav__drop").classList.remove("is-open"); });
  // burger
  $(".nav__burger").addEventListener("click", () => {
    const open = !document.documentElement.classList.contains("menu-open");
    document.documentElement.classList.toggle("menu-open", open);
    $("#mmenu").setAttribute("aria-hidden", String(!open));
    $(".nav__burger").setAttribute("aria-expanded", String(open));
    lockScroll(open);
  });
  // active pill (scrollspy)
  const pill = $(".nav__pill");
  const spyLinks = $$("[data-spy]");
  const setActive = (id) => {
    spyLinks.forEach((l) => l.classList.toggle("is-active", l.dataset.spy === id));
    const a = spyLinks.find((l) => l.dataset.spy === id);
    if (!a) { pill.style.opacity = "0"; return; }
    const box = a.getBoundingClientRect();
    const parent = $(".nav__links").getBoundingClientRect();
    pill.style.opacity = "1";
    pill.style.width = `${box.width}px`;
    pill.style.transform = `translateX(${box.left - parent.left}px)`;
  };
  let lastY = 0;
  const onScroll = (y) => {
    nav.classList.toggle("is-scrolled", y > 40);
    if (performance.now() < autoScrollUntil) nav.classList.remove("is-hidden");
    else if (!document.documentElement.classList.contains("menu-open")) {
      if (y > lastY + 6 && y > 400) nav.classList.add("is-hidden");
      else if (y < lastY - 6) nav.classList.remove("is-hidden");
    }
    lastY = y;
    updateScenes(y);
  };
  if (lenis) lenis.on("scroll", (l) => onScroll(l.scroll)); else window.addEventListener("scroll", () => onScroll(window.scrollY), { passive: true });

  /* ---------- work grid ---------- */
  const grid = $("[data-grid]");
  let visible = PROJECTS.slice();
  PROJECTS.forEach((p, idx) => {
    const el = document.createElement("article");
    el.className = `wcard wcard--${p.shape}`;
    el.dataset.cat = p.cat;
    el.dataset.cursor = "Play";
    el.tabIndex = 0;
    el.setAttribute("role", "button");
    el.setAttribute("aria-label", `Play ${p.title}, ${p.type}`);
    el.innerHTML = `
      <img src="${V(p.id, "poster")}" alt="${p.title}, ${p.type}" loading="lazy">
      <video muted loop playsinline preload="none" data-src="${V(p.id, "loop")}"></video>
      <span class="wcard__badge"><svg><use href="#i-play"/></svg>${p.ratio.split(" ")[0]}</span>
      <span class="wcard__tc mono">00:00:00:00</span>
      <div class="wcard__info">
        <div><h3>${p.title}</h3><p>${p.type}</p></div>
        <div class="wcard__meta">${p.dur}<span>${p.ratio}</span></div>
      </div>
      <div class="wcard__scrub"><i></i></div>`;
    const v = $("video", el), img = $("img", el), bar = $(".wcard__scrub i", el), tcEl = $(".wcard__tc", el);
    let idle = null;
    v.addEventListener("playing", () => { img.style.opacity = "0"; });
    v.addEventListener("timeupdate", () => {
      if (!v.duration) return;
      bar.style.transform = `scaleX(${v.currentTime / v.duration})`;
      tcEl.textContent = tc(v.currentTime);
    });
    if (finePointer) {
      el.addEventListener("mouseenter", () => playSafe(v));
      el.addEventListener("mouseleave", () => { v.pause(); clearTimeout(idle); });
      el.addEventListener("mousemove", (e) => {
        if (!v.duration) return;
        const r = el.getBoundingClientRect();
        const p2 = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
        v.pause();
        v.currentTime = p2 * v.duration;
        bar.style.transform = `scaleX(${p2})`;
        tcEl.textContent = tc(v.currentTime);
        clearTimeout(idle);
        idle = setTimeout(() => playSafe(v), 650);
      });
    }
    el.addEventListener("click", () => openLightbox(idx));
    el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLightbox(idx); } });
    p._el = el; p._v = v;
    grid.appendChild(el);
  });
  // autoplay in view on touch devices
  if (!finePointer && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      const p = PROJECTS.find((x) => x._el === en.target);
      if (!p) return;
      if (en.isIntersecting && !reduced) playSafe(p._v); else p._v.pause();
    }), { threshold: 0.55 });
    PROJECTS.forEach((p) => io.observe(p._el));
  }
  // filters
  const counts = { all: PROJECTS.length };
  PROJECTS.forEach((p) => { counts[p.cat] = (counts[p.cat] || 0) + 1; });
  $$("[data-count]").forEach((s) => { s.textContent = pad(counts[s.dataset.count] || 0); });
  $$("[data-filter]").forEach((b) => b.addEventListener("click", () => {
    const f = b.dataset.filter;
    $$("[data-filter]").forEach((x) => { x.classList.toggle("is-on", x === b); x.setAttribute("aria-selected", String(x === b)); });
    const show = PROJECTS.filter((p) => f === "all" || p.cat === f);
    visible = show;
    if (hasGSAP && !reduced) {
      gsap.to(grid, { opacity: 0, y: 12, duration: 0.25, ease: "power2.in", onComplete: () => {
        PROJECTS.forEach((p) => p._el.classList.toggle("is-hidden", !show.includes(p)));
        ScrollTrigger.refresh();
        gsap.to(grid, { opacity: 1, y: 0, duration: 0.5, ease: "expo.out" });
      } });
    } else PROJECTS.forEach((p) => p._el.classList.toggle("is-hidden", !show.includes(p)));
  }));

  /* ---------- lightbox ---------- */
  const lightbox = $("[data-lb]");
  const lbVideo = $("[data-lb-video]");
  let lbIndex = 0;
  const fillLb = (i) => {
    const list = visible.length ? visible : PROJECTS;
    const p = PROJECTS[i];
    lbIndex = i;
    $("[data-lb-type]").textContent = `${p.type} · ${p.cat === "edit" ? "Edit" : p.cat.charAt(0).toUpperCase() + p.cat.slice(1)}`;
    $("[data-lb-title]").textContent = p.title;
    $("[data-lb-blurb]").textContent = p.blurb;
    $("[data-lb-ratio]").textContent = p.ratio;
    $("[data-lb-dur]").textContent = p.dur;
    $("[data-lb-role]").textContent = p.role;
    lbVideo.poster = V(p.id, "poster");
    lbVideo.src = V(p.id);
    lbVideo.muted = false;
    const pr = lbVideo.play(); if (pr && pr.catch) pr.catch(() => {});
    lightbox.dataset.list = list.map((x) => PROJECTS.indexOf(x)).join(",");
  };
  const openLightbox = (i) => {
    fillLb(i);
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    lockScroll(true);
    $(".scenes").classList.remove("is-on");
    setTimeout(() => $(".lb__close").focus({ preventScroll: true }), 50);
  };
  const closeLightbox = () => {
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    lbVideo.pause();
    setTimeout(() => { if (!lightbox.classList.contains("is-open")) { lbVideo.removeAttribute("src"); lbVideo.load(); } }, 500);
    lockScroll(false);
    updateScenes(lenis ? lenis.scroll : window.scrollY);
  };
  const lbStep = (d) => {
    const list = lightbox.dataset.list.split(",").map(Number);
    const k = list.indexOf(lbIndex);
    fillLb(list[(k + d + list.length) % list.length]);
  };
  $$("[data-lb-close]").forEach((b) => b.addEventListener("click", closeLightbox));
  $("[data-lb-prev]").addEventListener("click", () => lbStep(-1));
  $("[data-lb-next]").addEventListener("click", () => lbStep(1));
  document.addEventListener("keydown", (e) => {
    if (!lightbox.classList.contains("is-open")) {
      if (e.key === "Escape" && document.documentElement.classList.contains("menu-open")) $(".nav__burger").click();
      return;
    }
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowRight") lbStep(1);
    if (e.key === "ArrowLeft") lbStep(-1);
  });

  /* ---------- services hover image ---------- */
  const float = $(".svc__float");
  const floatImg = $("img", float);
  const rows = $$(".svc__row");
  if (hasGSAP && finePointer) {
    const fx = gsap.quickTo(float, "x", { duration: 0.6, ease: "power3" });
    const fy = gsap.quickTo(float, "y", { duration: 0.6, ease: "power3" });
    let rot = 0;
    rows.forEach((r) => {
      r.addEventListener("mouseenter", () => {
        floatImg.src = r.dataset.img;
        rot = (Math.random() * 8 - 4);
        gsap.to(float, { opacity: 1, scale: 1, rotate: rot, duration: 0.5, ease: "expo.out" });
      });
      r.addEventListener("mouseleave", () => gsap.to(float, { opacity: 0, scale: 0.6, duration: 0.4, ease: "power3.out" }));
    });
    window.addEventListener("mousemove", (e) => { fx(e.clientX + 30); fy(e.clientY - 180); });
  }
  rows.forEach((r) => r.addEventListener("click", () => {
    const type = r.dataset.type;
    const radio = $$('input[name="type"]').find((x) => x.value.toLowerCase() === type.toLowerCase());
    if (radio) radio.checked = true;
    scrollTo($("#contact"));
  }));

  /* ---------- before / after ---------- */
  const ba = $("[data-ba]");
  const baVids = $$("video", ba);
  const setP = (p) => ba.style.setProperty("--p", `${Math.min(97, Math.max(3, p))}%`);
  let baDown = false;
  const baMove = (e) => { const r = ba.getBoundingClientRect(); setP(((e.clientX - r.left) / r.width) * 100); };
  ba.addEventListener("pointerdown", (e) => { baDown = true; ba.setPointerCapture(e.pointerId); baMove(e); if (hasGSAP) gsap.killTweensOf(baState); });
  ba.addEventListener("pointermove", (e) => { if (baDown || finePointer) baMove(e); });
  ba.addEventListener("pointerup", () => { baDown = false; });
  ba.addEventListener("pointerleave", () => { baDown = false; });
  ba.addEventListener("pointerenter", () => { if (finePointer && hasGSAP) gsap.killTweensOf(baState); });
  const baState = { p: 50 };
  if ("IntersectionObserver" in window) {
    let hinted = false;
    new IntersectionObserver((ents) => ents.forEach((en) => {
      if (en.isIntersecting) {
        baVids.forEach(playSafe);
        if (!hinted && hasGSAP && !reduced) {
          hinted = true;
          gsap.timeline({ delay: 0.4 })
            .to(baState, { p: 22, duration: 1.1, ease: "power2.inOut", onUpdate: () => setP(baState.p) })
            .to(baState, { p: 74, duration: 1.4, ease: "power2.inOut", onUpdate: () => setP(baState.p) })
            .to(baState, { p: 50, duration: 1, ease: "power2.inOut", onUpdate: () => setP(baState.p) });
        }
      } else baVids.forEach((v) => v.pause());
    }), { threshold: 0.25 }).observe(ba);
  }
  setInterval(() => {
    const [a, b] = baVids;
    if (!a.paused && !b.paused && Math.abs(a.currentTime - b.currentTime) > 0.08) b.currentTime = a.currentTime;
  }, 700);

  /* ---------- FAQ smooth accordion ---------- */
  $$(".qa").forEach((d) => {
    const sum = $("summary", d), body = $(".qa__a", d);
    sum.addEventListener("click", (e) => {
      if (!hasGSAP || reduced) return;
      e.preventDefault();
      if (d.open) {
        gsap.to(body, { height: 0, duration: 0.45, ease: "power3.inOut", onComplete: () => { d.open = false; body.style.height = ""; ScrollTrigger.refresh(); } });
      } else {
        d.open = true;
        gsap.fromTo(body, { height: 0 }, { height: "auto", duration: 0.55, ease: "expo.out", onComplete: () => ScrollTrigger.refresh() });
      }
    });
  });

  /* ---------- contact ---------- */
  const emailLink = $("[data-email]");
  $("[data-email-text]").textContent = CONFIG.email;
  emailLink.href = `mailto:${CONFIG.email}`;
  const wa = $("[data-whatsapp]");
  if (CONFIG.whatsapp) wa.href = `https://wa.me/${CONFIG.whatsapp}`; else wa.remove();
  $$("[data-social]").forEach((a) => { a.href = CONFIG.socials[a.dataset.social] || "#"; a.target = "_blank"; a.rel = "noopener"; });

  const drop = $("[data-drop]");
  const dropInput = $("[data-drop-input]");
  const fmtSize = (b) => b > 1e9 ? `${(b / 1e9).toFixed(2)} GB` : `${(b / 1e6).toFixed(1)} MB`;
  const analyse = (file) => {
    if (!file || !file.type.startsWith("video")) return;
    const url = URL.createObjectURL(file);
    const v = $("[data-drop-video]");
    v.src = url;
    v.onloadedmetadata = () => {
      const w = v.videoWidth, h = v.videoHeight, d = v.duration || 0;
      const mbps = d ? (file.size * 8) / d / 1e6 : 0;
      $("[data-drop-name]").textContent = file.name;
      $('[data-m="res"]').textContent = w && h ? `${w} × ${h}` : "Unknown";
      $('[data-m="dur"]').textContent = d ? tc(d).slice(3, 8) : "Unknown";
      $('[data-m="size"]').textContent = fmtSize(file.size);
      $('[data-m="rate"]').textContent = mbps ? `${mbps.toFixed(1)} Mbps` : "Unknown";
      const low = Math.min(w, h) < 720 || (mbps && mbps < 3);
      const verdict = $("[data-drop-verdict]");
      verdict.classList.toggle("is-low", low);
      verdict.textContent = low
        ? "Compressed source detected. Our restoration pass will clean it and upscale it to full HD."
        : "Healthy source. This footage is ready for a cinematic edit.";
      $("[data-drop-result]").hidden = false;
      $(".drop__idle").hidden = true;
      try { v.currentTime = Math.min(1, d / 2); } catch (e) { /* ignore */ }
      const sel = $('input[name="type"][value="Restoration"]');
      if (low && sel && !$('textarea[name="message"]').value) $('textarea[name="message"]').placeholder = "Tell us about this clip and what it should become.";
    };
  };
  dropInput.addEventListener("change", () => analyse(dropInput.files[0]));
  ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("is-over"); }));
  ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove("is-over")));
  drop.addEventListener("drop", (e) => { e.preventDefault(); analyse(e.dataTransfer.files[0]); });

  const form = $("[data-form]");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    let ok = true;
    ["name", "contact"].forEach((n) => {
      const inp = form.elements[n];
      const bad = !String(fd.get(n) || "").trim();
      inp.closest(".field").classList.toggle("is-error", bad);
      if (bad) ok = false;
    });
    const note = $("[data-form-note]");
    if (!ok) { note.textContent = "Please add your name and how we can reach you."; note.classList.remove("is-ok"); return; }
    const clip = $("[data-drop-name]").textContent;
    const lines = [
      `Name: ${fd.get("name")}`, `Contact: ${fd.get("contact")}`, `Project type: ${fd.get("type")}`,
      `Plan: ${fd.get("plan")}`, `Deadline: ${fd.get("deadline") || "Flexible"}`, "", `${fd.get("message") || ""}`,
      clip ? `\nSample clip: ${clip} (${$('[data-m="res"]').textContent}, ${$('[data-m="rate"]').textContent})` : ""
    ];
    const subject = `New project: ${fd.get("type")} for ${fd.get("name")}`;
    brief = `${subject}\n\n${lines.join("\n")}`;
    try { window.location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`; } catch (err) { /* no mail handler */ }
    note.textContent = `Your email app should open with the brief. If it does not, copy it and send it to ${CONFIG.email}.`;
    note.classList.add("is-ok");
    copyBtn.hidden = false;
  });
  let brief = "";
  const copyBtn = $("[data-copy-brief]");
  copyBtn.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(brief); copyBtn.textContent = "Copied"; }
    catch (err) { copyBtn.textContent = "Copy blocked, select the text in your email instead"; }
    setTimeout(() => { copyBtn.textContent = "Copy brief"; }, 2400);
  });

  /* ---------- footer ---------- */
  $("[data-year]").textContent = new Date().getFullYear();
  $("[data-totop]").addEventListener("click", () => scrollTo(0));
  const footVid = $(".footer__word video");
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting && !reduced) playSafe(footVid); else footVid.pause(); }), { rootMargin: "200px" }).observe(footVid);
  }

  /* ---------- scene navigator (page as a timeline) ---------- */
  const scenesEl = $("[data-scenes]");
  const scenesTrack = $("[data-scenes-track]");
  const scenesTc = $("[data-scenes-tc]");
  const sections = $$("[data-section]");
  const colors = ["#47d6cf", "#ff5a36", "#8f6bff", "#5a7cff", "#ffb35c", "#47d6cf", "#ff8a4c", "#c0a6ff", "#ff5a36"];
  const head = document.createElement("span");
  head.className = "scenes__head";
  const clips = sections.map((s, k) => {
    const b = document.createElement("button");
    b.className = "scenes__clip";
    b.style.setProperty("--c", colors[k % colors.length]);
    b.textContent = s.dataset.section;
    b.setAttribute("aria-label", `Jump to ${s.dataset.section}`);
    b.addEventListener("click", () => scrollTo(k === 0 ? 0 : s));
    scenesTrack.appendChild(b);
    return b;
  });
  scenesTrack.appendChild(head);
  const secTop = (s) => s.getBoundingClientRect().top + (window.scrollY || 0);
  function updateScenes(y) {
    if (!sections.length) return;
    const vh = window.innerHeight;
    const heroH = sections[0].offsetHeight;
    const lbOpen = lightbox.classList.contains("is-open");
    scenesEl.classList.toggle("is-on", y > heroH * 0.6 && !lbOpen);
    const docH = document.documentElement.scrollHeight - vh;
    scenesTc.textContent = tc((y / Math.max(1, docH)) * 180);
    const mid = y + vh * 0.4;
    let k = 0;
    sections.forEach((s, i) => { if (secTop(s) - (window.scrollY - y) <= mid) k = i; });
    const s = sections[k];
    const top = secTop(s) - (window.scrollY - y);
    const local = Math.min(1, Math.max(0, (mid - top) / Math.max(1, s.offsetHeight)));
    clips.forEach((c, i) => c.classList.toggle("is-on", i === k));
    const c = clips[k];
    head.style.left = `${c.offsetLeft + local * c.offsetWidth}px`;
  }

  /* ---------- cursor ---------- */
  if (finePointer && hasGSAP && !reduced) {
    document.documentElement.classList.add("has-cursor");
    const cur = $(".cursor"), label = $(".cursor__label");
    const cx = gsap.quickTo(cur, "x", { duration: 0.18, ease: "power3" });
    const cy = gsap.quickTo(cur, "y", { duration: 0.18, ease: "power3" });
    let shown = false;
    window.addEventListener("mousemove", (e) => { cx(e.clientX); cy(e.clientY); if (!shown) { shown = true; gsap.to(cur, { opacity: 1, duration: 0.3 }); } });
    document.addEventListener("mouseover", (e) => {
      const lab = e.target.closest("[data-cursor]");
      const hov = e.target.closest("a, button, summary, label, input, select, textarea");
      if (lab) { label.textContent = lab.dataset.cursor; cur.classList.add("is-label"); cur.classList.remove("is-hover"); }
      else { cur.classList.remove("is-label"); cur.classList.toggle("is-hover", !!hov); }
    });
    document.addEventListener("mouseleave", () => gsap.to(cur, { opacity: 0, duration: 0.2 }));
    document.addEventListener("mouseenter", () => gsap.to(cur, { opacity: 1, duration: 0.2 }));
    // magnetic buttons
    $$("[data-magnetic]").forEach((b) => {
      const mx = gsap.quickTo(b, "x", { duration: 0.5, ease: "power3" });
      const my = gsap.quickTo(b, "y", { duration: 0.5, ease: "power3" });
      b.addEventListener("mousemove", (e) => { const r = b.getBoundingClientRect(); mx((e.clientX - r.left - r.width / 2) * 0.25); my((e.clientY - r.top - r.height / 2) * 0.35); });
      b.addEventListener("mouseleave", () => { mx(0); my(0); });
    });
    // tilt plans
    $$("[data-tilt]").forEach((c) => {
      c.addEventListener("mousemove", (e) => {
        const r = c.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        gsap.to(c, { rotateY: px * 7, rotateX: -py * 7, duration: 0.5, ease: "power2.out" });
      });
      c.addEventListener("mouseleave", () => gsap.to(c, { rotateY: 0, rotateX: 0, duration: 0.8, ease: "elastic.out(1, 0.6)" }));
    });
  }

  /* ---------- scroll animations ---------- */
  const splitTitles = () => {
    $$("[data-split]").forEach((el) => {
      const frag = document.createDocumentFragment();
      let last = null; // inner span of the previous word, so punctuation stays glued to it
      Array.from(el.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); last = null; return; }
            if (last) { last.appendChild(document.createTextNode(part)); return; }
            const w = document.createElement("span"); w.className = "w";
            const i = document.createElement("span"); i.textContent = part;
            w.appendChild(i); frag.appendChild(w); last = i;
          });
        } else if (n.nodeName === "BR") {
          frag.appendChild(n.cloneNode()); last = null;
        } else {
          const w = document.createElement("span"); w.className = "w";
          const i = document.createElement("span"); i.appendChild(n.cloneNode(true));
          w.appendChild(i); frag.appendChild(w); last = i;
        }
      });
      el.textContent = "";
      el.appendChild(frag);
    });
  };

  const initScroll = () => {
    if (!hasGSAP || reduced) return;
    splitTitles();
    $$("[data-split]").forEach((el) => {
      gsap.from($$(".w > span", el), {
        yPercent: 112, rotate: 4, duration: 1.1, ease: "expo.out", stagger: 0.06,
        scrollTrigger: { trigger: el, start: "top 86%" }
      });
    });
    $$("[data-reveal]").forEach((el) => {
      if (el.closest(".hero")) return;
      gsap.to(el, { opacity: 1, y: 0, duration: 1, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 90%" } });
    });
    // work cards rise
    ScrollTrigger.batch(".wcard", {
      start: "top 92%",
      onEnter: (b) => gsap.fromTo(b, { y: 60, opacity: 0, clipPath: "inset(12% 6% 0% 6% round 18px)" }, { y: 0, opacity: 1, clipPath: "inset(0% 0% 0% 0% round 18px)", duration: 1.2, ease: "expo.out", stagger: 0.08, overwrite: true })
    });
    // svc rows
    $$(".svc__row").forEach((r) => gsap.from(r, { opacity: 0, y: 40, duration: 1, ease: "expo.out", scrollTrigger: { trigger: r, start: "top 92%" } }));
    // marquee
    const row = $("[data-marquee]");
    row.innerHTML += row.innerHTML;
    const mq = gsap.to(row, { xPercent: -50, duration: 38, ease: "none", repeat: -1 });
    ScrollTrigger.create({
      trigger: ".marquee", start: "top bottom", end: "bottom top",
      onUpdate: (self) => { const v = Math.min(4, 1 + Math.abs(self.getVelocity()) / 600); gsap.to(mq, { timeScale: self.direction < 0 ? -v : v, duration: 0.3, overwrite: true }); }
    });
    // studio parallax
    $$("[data-parallax]").forEach((el) => {
      gsap.to(el, { yPercent: Number(el.dataset.parallax), ease: "none", scrollTrigger: { trigger: ".studio", start: "top bottom", end: "bottom top", scrub: true } });
      gsap.to($("img", el), { scale: 1, ease: "none", scrollTrigger: { trigger: ".studio", start: "top bottom", end: "bottom top", scrub: true } });
    });
    gsap.to(".contact__bg img", { yPercent: 10, scale: 1.02, ease: "none", scrollTrigger: { trigger: ".contact", start: "top bottom", end: "bottom top", scrub: true } });
    // counters
    $$("[data-count-to]").forEach((el) => {
      const to = Number(el.dataset.countTo), o = { v: 0 };
      gsap.to(o, { v: to, duration: to > 100 ? 2 : 1.4, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 90%" }, onUpdate: () => { el.textContent = Math.round(o.v); } });
    });
    // plans stagger
    gsap.fromTo(".plan", { y: 70, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, ease: "expo.out", stagger: 0.12, scrollTrigger: { trigger: ".cards", start: "top 88%" } });
    // process timeline
    const tlClips = $$("[data-tl]"), headEl = $("[data-tl-head]"), tlTc = $("[data-tl-tc]"), stepsEl = $$("[data-step]");
    const tlBox = $(".tl");
    const procUpdate = (p) => {
      const w = tlBox.clientWidth - 46 - 16;
      headEl.style.left = `${46 + p * w}px`;
      tlTc.textContent = tc(p * 60);
      tlClips.forEach((c) => c.classList.toggle("on", Number(c.dataset.tl) <= p * 4 - 0.15));
      const cur = Math.min(3, Math.floor(p * 4));
      stepsEl.forEach((st, i) => {
        const f = Math.min(1, Math.max(0, p * 4 - i));
        st.style.setProperty("--fill", f.toFixed(3));
        st.classList.toggle("is-on", i === cur && p > 0.01);
      });
    };
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1061px)", () => {
      ScrollTrigger.create({ trigger: "[data-process]", start: "top top", end: "+=140%", pin: true, scrub: true, onUpdate: (st) => procUpdate(st.progress) });
    });
    mm.add("(max-width: 1060px)", () => {
      ScrollTrigger.create({ trigger: "[data-process]", start: "top 70%", end: "bottom 60%", scrub: true, onUpdate: (st) => procUpdate(st.progress) });
    });
    procUpdate(0);
    ScrollTrigger.refresh();
  };

  /* ---------- loader + intro ---------- */
  const loaderEl = $("#loader");
  const intro = () => {
    heroImgs[0].classList.add("is-on");
    reelCards.forEach((c) => { const v = $("video", c); playSafe(v); });
    reelAuto();
    typeLoop();
    requestAnimationFrame(tickTc);
    if (lenis) lenis.start();
    document.body.classList.remove("is-loading");
    initScroll();
    onScroll(0);
    if (!hasGSAP || reduced) { loaderEl.remove(); return; }
    const tl = gsap.timeline();
    tl.from(".hero__title .line > span", { yPercent: 115, duration: 1.3, ease: "expo.out", stagger: 0.09 }, 0.15)
      .to(".hero [data-reveal]", { opacity: 1, y: 0, duration: 1.1, ease: "expo.out", stagger: 0.08 }, 0.35)
      .from(".nav__bar", { y: -30, opacity: 0, duration: 1, ease: "expo.out" }, 0.3)
      .from(".rcard", { x: 120, opacity: 0, duration: 1.3, ease: "expo.out", stagger: 0.07, clearProps: "opacity,transform" }, 0.45)
      .from(".reel__controls, .hero__hud, .hero__frame i", { opacity: 0, duration: 1, stagger: 0.05 }, 0.8);
  };

  const runLoader = () => {
    if (!hasGSAP || reduced) { intro(); return; }
    let fast = false;
    try { fast = !!sessionStorage.getItem("kinora_seen"); sessionStorage.setItem("kinora_seen", "1"); } catch (err) { /* storage blocked */ }
    const word = $("[data-loader-word]");
    word.innerHTML = word.textContent.split("").map((c) => `<span>${c}</span>`).join("");
    const tcEl = $("[data-loader-tc]"), bar = $("[data-loader-bar]"), frames = $$(".loader__frames i");
    const o = { p: 0 };
    const dur = fast ? 0.7 : 2.1;
    const tl = gsap.timeline();
    tl.to(".loader__word span", { y: 0, duration: 0.9, ease: "expo.out", stagger: 0.05 }, 0)
      .from(".loader__mark", { scale: 0, rotate: -90, duration: 0.9, ease: "back.out(1.7)" }, 0)
      .to(o, {
        p: 1, duration: dur, ease: "power2.inOut",
        onUpdate: () => {
          tcEl.textContent = tc(o.p * 4);
          bar.style.transform = `scaleX(${o.p})`;
          const n = Math.round(o.p * frames.length);
          frames.forEach((f, k) => f.classList.toggle("on", k < n));
        }
      }, 0.15);
    const ready = Promise.all([
      document.fonts ? document.fonts.ready : Promise.resolve(),
      new Promise((r) => { const im = heroImgs[0]; if (im.complete) r(); else { im.onload = r; im.onerror = r; } })
    ]);
    Promise.all([ready, new Promise((r) => tl.eventCallback("onComplete", r))]).then(() => {
      intro();
      gsap.timeline({ onComplete: () => loaderEl.remove() })
        .to(".loader__inner", { y: -30, opacity: 0, duration: 0.5, ease: "power2.in" }, 0)
        .to(".loader__top", { yPercent: -100, duration: 1.1, ease: "expo.inOut" }, 0.25)
        .to(".loader__bottom", { yPercent: 100, duration: 1.1, ease: "expo.inOut" }, 0.25);
    });
  };

  window.KINORA = { lenis, scrollTo };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", runLoader); else runLoader();
  window.addEventListener("load", () => hasGSAP && ScrollTrigger.refresh());
})();
