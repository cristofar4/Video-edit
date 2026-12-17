/* KINORA · the site is a film. Leader, title fly through, reel, ring, crafts, restore, credits. */
(() => {
  "use strict";

  /* Studio details: fill these in before launch. */
  const CONFIG = {
    email: "hello@kinora.studio",
    whatsapp: "",            /* digits with country code, for example 2348012345678 */
    socials: { instagram: "#", tiktok: "#", youtube: "#", x: "#" }
  };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const root = document.documentElement;
  const body = document.body;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mapr = (v, a, b) => clamp((v - a) / (b - a));
  const E = {
    inOut: (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    out: (t) => 1 - Math.pow(1 - t, 3),
    expoOut: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t))
  };
  const pad = (n, l = 2) => String(Math.floor(n)).padStart(l, "0");
  const tc = (s, fps = 24) => `${pad(s / 3600)}:${pad((s / 60) % 60)}:${pad(s % 60)}:${pad((s % 1) * fps)}`;

  const PROJECTS = window.KINORA_PROJECTS || [];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGSAP = !!(window.gsap && window.ScrollTrigger);
  const STATIC = reduce || !hasGSAP;
  if (STATIC) root.classList.add("static");
  if (!hasGSAP) root.classList.add("no-anim");
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const VID = "assets/video/";
  let vw = innerWidth, vh = innerHeight;

  const playSafe = (v) => { if (!v) return; try { const p = v.play(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* ignore */ } };
  const lazyLoad = (v) => {
    if (!v || v.dataset.loaded) return;
    const s = v.querySelector("source[data-src]");
    if (s) { s.src = s.dataset.src; v.load(); }
    v.dataset.loaded = "1";
  };

  if (hasGSAP) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
  }

  /* ---------------------------------------------------------------
     ODOMETER: mechanical rolling digits
     --------------------------------------------------------------- */
  class Odo {
    constructor(el, { digits = 1, decimals = 0, lead = false } = {}) {
      this.el = el; this.decimals = decimals; this.lead = lead; this.cols = [];
      el.textContent = "";
      const total = digits + decimals;
      for (let i = 0; i < total; i++) {
        if (decimals && i === digits) {
          const s = document.createElement("span"); s.className = "odo__sep"; s.textContent = "."; el.appendChild(s);
        }
        const col = document.createElement("span"); col.className = "odo__col";
        const strip = document.createElement("span"); strip.className = "odo__strip";
        strip.innerHTML = Array.from({ length: 31 }, (_, k) => `<span>${k % 10}</span>`).join("");
        col.appendChild(strip); el.appendChild(col);
        this.cols.push({ col, strip, pos: 0 });
      }
      this.value = 0;
      this.label = el.closest("[aria-hidden]") ? null : el;
    }
    setPos(i, p) { const c = this.cols[i]; c.pos = p; c.strip.style.transform = `translate3d(0,${(-p * 1.1).toFixed(4)}em,0)`; }
    /* continuous value: the lowest digit rolls smoothly, higher digits carry like a real counter */
    setValue(v) {
      this.value = v;
      const n = Math.max(0, v * Math.pow(10, this.decimals));
      const total = this.cols.length;
      for (let i = 0; i < total; i++) {
        const k = total - 1 - i, pk = Math.pow(10, k);
        const q = n / pk;
        const d = Math.floor(q) % 10;
        const frac = k === 0 ? q - Math.floor(q) : clamp((n % pk) - (pk - 1));
        this.setPos(i, d + frac);
        if (this.lead) this.cols[i].col.classList.toggle("is-lead", k > this.decimals && n < pk);
      }
      if (this.label) this.label.setAttribute("aria-label", v.toFixed(this.decimals));
    }
    /* slot machine: every column spins and lands, left to right */
    spinTo(v, { duration = 1.8, delay = 0 } = {}) {
      const n = Math.round(v * Math.pow(10, this.decimals));
      const str = String(n).padStart(this.cols.length, "0");
      if (this.label) this.label.setAttribute("aria-label", v.toFixed(this.decimals));
      if (STATIC) { this.setValue(v); return; }
      this.cols.forEach((c, i) => {
        const target = +str[i];
        const o = { p: c.pos % 10 };
        this.setPos(i, o.p);
        gsap.to(o, {
          p: 10 * (1 + (i % 2)) + target, duration: duration + i * .22, delay: delay + i * .06, ease: "expo.out",
          onUpdate: () => this.setPos(i, o.p),
          onComplete: () => this.setPos(i, target)
        });
        if (this.lead) c.col.classList.toggle("is-lead", i < this.cols.length - 1 - this.decimals && n < Math.pow(10, this.cols.length - 1 - i));
      });
      this.value = v;
    }
  }

  /* ---------------------------------------------------------------
     SMOOTH SCROLL
     --------------------------------------------------------------- */
  let lenis = null;
  if (!STATIC && window.Lenis) {
    try {
      lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
      lenis.stop();
    } catch (e) { lenis = null; }
  }

  /* ---------------------------------------------------------------
     CONTACT DETAILS
     --------------------------------------------------------------- */
  $$("[data-email-link]").forEach((a) => { a.href = `mailto:${CONFIG.email}`; });
  $$("[data-email-text]").forEach((s) => { s.textContent = CONFIG.email; });
  const wa = $("[data-wa-link]");
  if (wa && CONFIG.whatsapp) {
    wa.hidden = false;
    wa.href = `https://wa.me/${CONFIG.whatsapp.replace(/\D/g, "")}`;
    $("[data-wa-text]").textContent = `+${CONFIG.whatsapp.replace(/\D/g, "")}`;
  }
  const SOCIAL_NAMES = { instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", x: "X" };
  $$("[data-socials]").forEach((box) => {
    box.innerHTML = Object.entries(CONFIG.socials).map(([k, url]) =>
      `<a href="${url}"${url !== "#" ? ' target="_blank" rel="noopener"' : ""}>${SOCIAL_NAMES[k] || k}</a>`).join("");
  });
  const yearEl = $("[data-year]");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------------------------------------------------------------
     HUD timecode
     --------------------------------------------------------------- */
  const tcEl = $("[data-tc]");
  const tStart = performance.now();
  const hudScene = $("[data-hud-scene]");

  /* ---------------------------------------------------------------
     HERO: scenes, WebGL film, title fly through the O
     --------------------------------------------------------------- */
  const SCENES = [
    { id: "city", name: "City after dark" },
    { id: "wedding", name: "The wedding" },
    { id: "coast", name: "Salt and sea" },
    { id: "street", name: "Underground" },
    { id: "music", name: "Head space" }
  ];
  const portrait = vw / vh < .9;
  const heroEl = $("#top");
  const stage = $("[data-hero-stage]");
  const vidBox = $("[data-hero-videos]");
  const canvas = $("[data-hero-gl]");
  const sceneSrc = SCENES.map((s, i) => {
    const v = document.createElement("video");
    v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
    v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true");
    v.preload = i === 0 ? "auto" : "none";
    const sfx = portrait ? "_p" : "";
    v.poster = `${VID}hero/poster/${s.id}${sfx}.webp`;
    v.src = `${VID}hero/${s.id}${sfx}.mp4`;
    vidBox.appendChild(v);
    const img = new Image();
    img.src = v.poster;
    return { video: v, img, scene: s };
  });

  let glc = null;
  if (!STATIC && window.KinoraGL) { try { glc = window.KinoraGL(canvas); } catch (e) { glc = null; } }
  if (glc) {
    root.classList.add("has-gl");
    glc.a = sceneSrc[0];
    glc.onLost = () => { root.classList.remove("has-gl"); glc = null; };
  }

  let cur = 0, sceneT = 0, transitioning = false, heroVisible = true;
  const SCENE_LEN = 6.5;
  sceneSrc[0].video.classList.add("is-active");

  const sceneList = $("[data-scene-list]");
  sceneList.innerHTML = SCENES.map((s, i) =>
    `<li><button type="button" data-goto="${i}" aria-label="Play scene ${i + 1}, ${s.name}"><i></i><b>${pad(i + 1)}</b><span>${s.name}</span></button></li>`).join("");
  const sceneItems = $$("li", sceneList);
  const sceneBars = $$("button i", sceneList);
  const sceneRing = $("[data-scene-ring]");
  const sceneOdo = new Odo($("[data-scene-odo]"), { digits: 2 });
  sceneOdo.setValue(1);
  const sceneName = $("[data-scene-name]");
  const nextImg = $("[data-scene-next-img]");
  const nextName = $("[data-scene-next-name]");
  const focus = $("[data-hero-focus]");

  function paintScene() {
    const nx = (cur + 1) % SCENES.length;
    sceneItems.forEach((li, i) => { li.classList.toggle("is-active", i === cur); li.classList.toggle("is-done", i < cur); });
    sceneName.textContent = SCENES[cur].name;
    nextImg.src = sceneSrc[nx].img.src;
    nextName.textContent = SCENES[nx].name;
  }
  paintScene();

  function goScene(n) {
    n = (n + SCENES.length) % SCENES.length;
    if (n === cur || transitioning) return;
    const from = sceneSrc[cur], to = sceneSrc[n];
    to.video.preload = "auto";
    try { to.video.currentTime = 0; } catch (e) { /* ignore */ }
    playSafe(to.video);
    const after = sceneSrc[(n + 1) % SCENES.length].video;
    if (after.preload === "none") { after.preload = "auto"; after.load(); }
    cur = n; sceneT = 0;
    paintScene();
    if (!STATIC) sceneOdo.spinTo(n + 1, { duration: 1.2 });
    else sceneOdo.setValue(n + 1);
    if (hudScene && activeSection === "top") hudScene.textContent = `SC 01 · TK ${pad(n + 1)} · ${SCENES[n].name}`;
    if (hasGSAP && !STATIC) gsap.fromTo(focus, { opacity: 0, scale: 1.5 }, { opacity: 1, scale: 1, duration: .5, ease: "expo.out", onComplete: () => gsap.to(focus, { opacity: 0, duration: .5, delay: .6 }) });
    if (glc) {
      transitioning = true;
      glc.b = to;
      glc.state.seed = Math.random() * 40;
      gsap.to(glc.state, { mix: 1, duration: 1.5, ease: "power2.inOut", onComplete: () => { glc && glc.swap(); from.video.pause(); transitioning = false; } });
      gsap.fromTo(glc.state, { aberr: .0016 }, { aberr: .012, duration: .75, ease: "power2.in", yoyo: true, repeat: 1 });
    } else {
      to.video.classList.add("is-active");
      from.video.classList.remove("is-active");
      setTimeout(() => from.video.pause(), 1400);
    }
  }
  sceneList.addEventListener("click", (e) => { const b = e.target.closest("[data-goto]"); if (b) goScene(+b.dataset.goto); });
  $("[data-scene-next]").addEventListener("click", () => goScene(cur + 1));

  /* hero scroll geometry */
  const card = $("[data-hero-card]");
  const mask = $("[data-hero-mask]");
  const iris = $("[data-hero-iris]");
  const outline = $("[data-hero-outline]");
  const presents = $("[data-hero-presents]");
  const enterBox = $("[data-hero-enterbox]");
  const shade = $("[data-hero-shade]");
  const heroUI = $("[data-hero-ui]");
  const WORD = { x: 79.25, y: -699.77, w: 5301.6, h: 711.77 };
  const WC = { x: WORD.x + WORD.w / 2, y: WORD.y + WORD.h / 2 };
  const OC = { x: 2946.1, y: -343.9 };
  let s0 = 1, zMax = 30;
  const hero = { p: 0, intro: 1 };

  function measureHero() {
    vw = innerWidth; vh = innerHeight;
    const fit = vw < 700 ? .9 : .84;
    s0 = Math.min(fit * vw / WORD.w, .44 * vh / WORD.h);
    card.style.setProperty("--wordh", `${(WORD.h * s0).toFixed(1)}px`);
    zMax = Math.max((vw / s0) / 640, (vh / s0) / 500) * 1.2;
  }
  function setView(z, cx, cy) {
    const s = s0 * z, w = vw / s, h = vh / s;
    mask.setAttribute("viewBox", `${(cx - w / 2).toFixed(3)} ${(cy - h / 2).toFixed(3)} ${w.toFixed(3)} ${h.toFixed(3)}`);
  }
  let uiOn = false, uiTL = null;
  function renderHero() {
    const p = hero.p;
    const a = mapr(p, 0, .14);
    presents.style.opacity = 1 - a;
    presents.style.transform = `translate(-50%, ${(-a * 40).toFixed(1)}px)`;
    enterBox.style.opacity = 1 - a;
    enterBox.style.transform = `translate(-50%, ${(a * 40).toFixed(1)}px)`;
    const door = E.inOut(mapr(p, .03, .3));
    iris.setAttribute("rx", (door * 252).toFixed(2));
    iris.setAttribute("ry", (door * 222).toFixed(2));
    const zq = mapr(p, .1, .86);
    const z = Math.exp(Math.log(zMax) * Math.pow(zq, 1.55)) * hero.intro;
    const c = E.inOut(mapr(zq, 0, .42));
    setView(z, lerp(WC.x, OC.x, c), lerp(WC.y, OC.y, c));
    outline.style.opacity = (.55 * (1 - mapr(z, 1.05, 2.4))).toFixed(3);
    mask.style.opacity = (1 - mapr(p, .8, .9)).toFixed(3);
    card.style.visibility = p > .93 ? "hidden" : "";
    const push = 1.32 - .32 * E.out(mapr(p, 0, .92));
    if (glc) {
      glc.state.zoom = push;
      glc.state.fade = lerp(1.32, 1, mapr(p, .15, .7));
      glc.state.vig = lerp(.12, .55, mapr(p, .15, .8));
    } else vidBox.style.transform = `scale(${push.toFixed(4)})`;
    shade.style.opacity = mapr(p, .78, 1).toFixed(3);
    if (p > .84 && !uiOn) showUI(); else if (p < .76 && uiOn) hideUI();
  }
  function showUI() {
    uiOn = true;
    heroUI.classList.add("is-on");
    if (uiTL) uiTL.timeScale(1).play(); else heroUI.style.opacity = 1;
  }
  function hideUI() {
    uiOn = false;
    if (glc) glc.state.lensTarget = 0;
    if (uiTL) uiTL.timeScale(1.8).reverse(); else heroUI.classList.remove("is-on");
  }
  measureHero();

  /* pointer lens over the hero */
  if (fine) {
    heroEl.addEventListener("pointermove", (e) => {
      if (!glc) return;
      const r = canvas.getBoundingClientRect();
      glc.state.mouseTarget = [e.clientX - r.left, e.clientY - r.top];
      if (glc.state.mouse[0] < -999) glc.state.mouse = glc.state.mouseTarget.slice();
      const overUI = e.target.closest("a,button,.hero__copy");
      glc.state.lensTarget = uiOn && !overUI ? 1 : 0;
    });
    heroEl.addEventListener("pointerleave", () => { if (glc) glc.state.lensTarget = 0; });
  }

  /* hero visibility: run the film only when it can be seen */
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([en]) => {
      heroVisible = en.isIntersecting;
      if (heroVisible) { playSafe(sceneSrc[cur].video); glc && glc.start(); }
      else { sceneSrc.forEach((s) => s.video.pause()); glc && glc.stop(); }
    }, { threshold: 0 }).observe(heroEl);
  }
  playSafe(sceneSrc[0].video);
  if (glc) glc.start();

  /* ---------------------------------------------------------------
     MASTER CLOCK: timecode, scene timer, reel timecode
     --------------------------------------------------------------- */
  const reelVideo = $("[data-reel-video]");
  const reelTc = $("[data-reel-tc]");
  let lastT = performance.now();
  function clock(now) {
    const dt = Math.min(.1, (now - lastT) / 1000);
    lastT = now;
    if (tcEl) tcEl.textContent = tc((now - tStart) / 1000);
    if (heroVisible && !reduce && !transitioning) {
      sceneT += dt;
      if (sceneT >= SCENE_LEN) goScene(cur + 1);
    }
    const prog = clamp(sceneT / SCENE_LEN);
    if (sceneBars[cur]) sceneBars[cur].style.transform = `scaleX(${prog.toFixed(4)})`;
    sceneBars.forEach((b, i) => { if (i !== cur) b.style.transform = i < cur ? "scaleX(1)" : "scaleX(0)"; });
    if (sceneRing) sceneRing.style.strokeDashoffset = (100 - prog * 100).toFixed(2);
    if (reelVideo && !reelVideo.paused && reelTc) reelTc.textContent = tc(reelVideo.currentTime).slice(3);
    requestAnimationFrame(clock);
  }
  requestAnimationFrame(clock);

  /* ---------------------------------------------------------------
     LAZY VIDEO: play when seen, pause when not
     --------------------------------------------------------------- */
  const lazyVids = $$("video").filter((v) => v.querySelector("source[data-src]") && !v.closest("[data-ring]") && v !== reelVideo);
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      const v = en.target;
      if (en.isIntersecting) { lazyLoad(v); if (!reduce) playSafe(v); }
      else v.pause();
    }), { rootMargin: "300px 200px" });
    lazyVids.forEach((v) => io.observe(v));
    if (reelVideo) new IntersectionObserver(([en]) => {
      if (en.isIntersecting) { lazyLoad(reelVideo); if (!reduce) playSafe(reelVideo); } else reelVideo.pause();
    }, { rootMargin: "200px" }).observe($("#reel"));
  } else {
    lazyVids.concat(reelVideo).forEach((v) => { lazyLoad(v); playSafe(v); });
  }

  /* ---------------------------------------------------------------
     WORK RING: a 3D cinema you stand inside
     --------------------------------------------------------------- */
  const ringEl = $("[data-ring]");
  const track = $("[data-ring-track]");
  const N = PROJECTS.length;
  track.innerHTML = PROJECTS.map((p, i) => `
    <article class="ring__card" data-i="${i}" data-cursor="Play" aria-label="${p.title}, ${p.type}">
      <img src="${VID}poster/${p.id}.webp" alt="${p.title}, ${p.caption}" loading="lazy" decoding="async">
      <video muted loop playsinline preload="none" poster="${VID}poster/${p.id}.webp"><source data-src="${VID}loop/${p.id}.mp4" type="video/mp4"></video>
      <span class="ring__no mono">${pad(i + 1)}</span>
      <span class="ring__play"><svg><use href="#i-play"/></svg></span>
      <div class="ring__cap"><b>${p.title}</b><span class="mono">${p.dur}</span></div>
      <div class="ring__dim"></div>
    </article>`).join("");
  const cards = $$(".ring__card", track);
  const cardVids = cards.map((c) => c.querySelector("video"));
  const cardDims = cards.map((c) => c.querySelector(".ring__dim"));
  cardVids.forEach((v) => { v.muted = true; });
  const work = { rot: 0 };
  let R = 1000, step = .4, front = -1;
  const workOdo = new Odo($("[data-work-odo]"), { digits: 2 });
  workOdo.setValue(1);
  const wType = $("[data-work-type]"), wTitle = $("[data-work-title]"), wBlurb = $("[data-work-blurb]");

  function measureRing() {
    const mobile = vw < 900;
    const ch = Math.min(vh * (mobile ? .5 : .56), 620);
    const cw = Math.min(ch * .75, vw * .7);
    const gap = mobile ? 18 : 40;
    R = Math.max(vw * (mobile ? 1.05 : .72), cw * 1.8);
    step = (cw + gap) / R;
    ringEl.style.setProperty("--P", `${R.toFixed(1)}px`);
    track.style.setProperty("--cw", `${cw.toFixed(1)}px`);
    track.style.setProperty("--ch", `${ch.toFixed(1)}px`);
    cards.forEach((c, i) => { c.style.transform = `rotateY(${(-i * step).toFixed(5)}rad) translateZ(${(-R).toFixed(1)}px)`; });
  }
  function renderRing() {
    track.style.transform = `translateZ(${R.toFixed(1)}px) rotateY(${(work.rot * step).toFixed(5)}rad)`;
    cards.forEach((c, i) => {
      const a = Math.abs(work.rot - i) * step;
      const vis = a < 1.25;
      c.style.visibility = vis ? "" : "hidden";
      if (vis) cardDims[i].style.opacity = (clamp(a / step) * .74).toFixed(3);
    });
    workOdo.setValue(work.rot + 1);
    const f = Math.round(work.rot);
    if (f !== front) setFront(f);
  }
  function setFront(f) {
    front = clamp(f, 0, N - 1);
    const p = PROJECTS[front];
    if (!p) return;
    const swap = () => { wType.textContent = `${p.type} · ${p.ratio}`; wTitle.textContent = p.title; wBlurb.textContent = p.blurb; };
    if (hasGSAP && !STATIC) {
      gsap.killTweensOf([wType, wTitle, wBlurb]);
      gsap.to([wType, wTitle, wBlurb], { y: -14, opacity: 0, duration: .18, ease: "power2.in", onComplete: () => {
        swap();
        gsap.fromTo([wType, wTitle, wBlurb], { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: .6, stagger: .05, ease: "expo.out" });
      } });
    } else swap();
    cards.forEach((c, i) => {
      const near = Math.abs(i - front) <= 1;
      c.dataset.cursor = i === front ? "Play" : "Open";
      if (near && workVisible) { lazyLoad(cardVids[i]); if (!reduce) playSafe(cardVids[i]); }
      else cardVids[i].pause();
    });
  }
  let workVisible = false;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([en]) => {
      workVisible = en.isIntersecting;
      cards.forEach((c, i) => {
        if (workVisible && Math.abs(i - front) <= 1) { lazyLoad(cardVids[i]); if (!reduce) playSafe(cardVids[i]); }
        else cardVids[i].pause();
      });
    }, { rootMargin: "100px" }).observe($("#work"));
  }
  measureRing();
  renderRing();

  let workST = null;
  function goWork(i) {
    i = clamp(i, 0, N - 1);
    if (workST && lenis) {
      const y = workST.start + (i / (N - 1)) * (workST.end - workST.start);
      lenis.scrollTo(y, { duration: 1.1 + Math.abs(i - work.rot) * .08 });
    } else if (workST) {
      window.scrollTo(0, workST.start + (i / (N - 1)) * (workST.end - workST.start));
    } else {
      work.rot = i; renderRing();
    }
  }
  $("[data-work-prev]").addEventListener("click", () => goWork(Math.round(work.rot) - 1));
  $("[data-work-next]").addEventListener("click", () => goWork(Math.round(work.rot) + 1));
  $("[data-work-play]").addEventListener("click", () => openPlayer(front));
  track.addEventListener("click", (e) => {
    const c = e.target.closest(".ring__card");
    if (!c) return;
    const i = +c.dataset.i;
    if (i === front) openPlayer(i); else goWork(i);
  });

  /* ---------------------------------------------------------------
     PLAYER
     --------------------------------------------------------------- */
  const player = $("[data-player]");
  const pVideo = $("[data-player-video]");
  let pIndex = 0, lastFocus = null;
  function loadPlayer(i) {
    pIndex = (i + N) % N;
    const p = PROJECTS[pIndex];
    $("[data-player-type]").textContent = `${pad(pIndex + 1)} · ${p.type} · ${p.dur}`;
    $("[data-player-title]").textContent = p.title;
    pVideo.poster = `${VID}poster/${p.id}.webp`;
    pVideo.src = `${VID}${p.id}.mp4`;
    pVideo.muted = false;
    playSafe(pVideo);
  }
  function openPlayer(i) {
    lastFocus = document.activeElement;
    loadPlayer(i);
    player.classList.add("is-open");
    player.setAttribute("aria-hidden", "false");
    lenis && lenis.stop();
    $("[data-player-close]").focus({ preventScroll: true });
  }
  function closePlayer() {
    player.classList.remove("is-open");
    player.setAttribute("aria-hidden", "true");
    pVideo.pause();
    setTimeout(() => { if (!player.classList.contains("is-open")) { pVideo.removeAttribute("src"); pVideo.load(); } }, 500);
    lenis && lenis.start();
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  $("[data-player-close]").addEventListener("click", closePlayer);
  $("[data-player-prev]").addEventListener("click", () => loadPlayer(pIndex - 1));
  $("[data-player-next]").addEventListener("click", () => loadPlayer(pIndex + 1));
  player.addEventListener("click", (e) => { if (e.target === player || e.target.classList.contains("player__stage")) closePlayer(); });
  addEventListener("keydown", (e) => {
    if (player.classList.contains("is-open")) {
      if (e.key === "Escape") closePlayer();
      if (e.key === "ArrowRight") loadPlayer(pIndex + 1);
      if (e.key === "ArrowLeft") loadPlayer(pIndex - 1);
    } else if (e.key === "Escape" && menuOpen) toggleMenu(false);
  });

  /* ---------------------------------------------------------------
     RESTORE readouts
     --------------------------------------------------------------- */
  const scan = $("[data-scan]");
  const scanPct = $("[data-scan-pct]");
  const reads = {
    res: new Odo($('[data-read="res"]'), { digits: 4, lead: true }),
    rate: new Odo($('[data-read="rate"]'), { digits: 1, decimals: 1 }),
    noise: new Odo($('[data-read="noise"]'), { digits: 2 }),
    sharp: new Odo($('[data-read="sharp"]'), { digits: 1, decimals: 1 })
  };
  function setScan(p) {
    scan.style.setProperty("--p", `${(p * 100).toFixed(2)}%`);
    scanPct.textContent = `${pad(Math.round(p * 100), 3)}%`;
    reads.res.setValue(lerp(576, 1080, p));
    reads.rate.setValue(lerp(.7, 6, p));
    reads.noise.setValue(lerp(38, 4, p));
    reads.sharp.setValue(lerp(1, 2.4, p));
  }
  setScan(STATIC ? .5 : 0);
  let dragging = false;
  const scanFromPointer = (e) => { const r = scan.getBoundingClientRect(); setScan(clamp((e.clientX - r.left) / r.width)); };
  scan.addEventListener("pointerdown", (e) => { dragging = true; scanFromPointer(e); });
  addEventListener("pointerup", () => { dragging = false; });
  scan.addEventListener("pointermove", (e) => { if (dragging || (STATIC && fine)) scanFromPointer(e); });

  /* ---------------------------------------------------------------
     STATS
     --------------------------------------------------------------- */
  const stats = $$("[data-stat]").map((el) => {
    const v = +el.dataset.stat;
    const o = new Odo(el, { digits: String(v).length });
    o.setValue(STATIC ? v : 0);
    return { o, v };
  });

  /* ---------------------------------------------------------------
     MENU
     --------------------------------------------------------------- */
  const menu = $("#menu");
  const menuBtn = $("[data-menu-toggle]");
  const menuWord = $("[data-menu-word]");
  const menuVideo = $("[data-menu-video]");
  let menuOpen = false;
  function setPreview(id) {
    const src = `${VID}hero/${id}_p.mp4`;
    if (menuVideo.dataset.id === id) return;
    menuVideo.dataset.id = id;
    menuVideo.poster = `${VID}hero/poster/${id}_p.webp`;
    menuVideo.src = src;
    if (!reduce) playSafe(menuVideo);
  }
  function toggleMenu(force) {
    menuOpen = typeof force === "boolean" ? force : !menuOpen;
    menu.classList.toggle("is-open", menuOpen);
    root.classList.toggle("menu-open", menuOpen);
    menu.setAttribute("aria-hidden", String(!menuOpen));
    menuBtn.setAttribute("aria-expanded", String(menuOpen));
    menuWord.textContent = menuOpen ? "Close" : "Menu";
    $$(".menu__list a").forEach((a) => a.classList.toggle("is-current", a.getAttribute("href") === `#${activeSection}`));
    if (menuOpen) {
      lenis && lenis.stop();
      const curLink = $(`.menu__list a[href="#${activeSection}"]`) || $(".menu__list a");
      setPreview(curLink.dataset.preview);
      if (hasGSAP && !STATIC) gsap.fromTo(".menu__list a", { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .9, stagger: .045, delay: .18, ease: "expo.out" });
    } else {
      lenis && lenis.start();
      menuVideo.pause();
    }
  }
  menuBtn.addEventListener("click", () => toggleMenu());
  $$(".menu__list a").forEach((a) => a.addEventListener("pointerenter", () => setPreview(a.dataset.preview)));

  /* ---------------------------------------------------------------
     NAVIGATION: smooth for short hops, a hard cut for long jumps
     --------------------------------------------------------------- */
  const cutEls = $$(".cut i");
  const targetY = (el) => {
    if (!el || el.id === "top") return 0;
    const box = el.parentElement && el.parentElement.classList.contains("pin-spacer") ? el.parentElement : el;
    return box.getBoundingClientRect().top + (lenis ? lenis.scroll : scrollY);
  };
  function cut(mid) {
    gsap.timeline()
      .to(cutEls[0], { yPercent: 0, duration: .38, ease: "power3.in" }, 0)
      .to(cutEls[1], { yPercent: 0, duration: .38, ease: "power3.in" }, 0)
      .add(mid)
      .to(cutEls[0], { yPercent: -101, duration: .6, ease: "expo.out" }, "+=.08")
      .to(cutEls[1], { yPercent: 101, duration: .6, ease: "expo.out" }, "<");
  }
  function go(hash, { instant = false } = {}) {
    const el = hash === "#top" || hash === "#" ? $("#top") : $(hash);
    if (!el) return;
    if (menuOpen) toggleMenu(false);
    try { history.replaceState(null, "", hash === "#top" ? location.pathname + location.search : hash); } catch (e) { /* sandboxed */ }
    if (!lenis) {
      if (el.id === "top") window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      else el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
      return;
    }
    const y = targetY(el);
    const now = lenis.scroll;
    if (instant) { lenis.scrollTo(y, { immediate: true, force: true }); ScrollTrigger.update(); return; }
    if (Math.abs(y - now) < vh * 1.5) lenis.scrollTo(y, { duration: 1.3, force: true });
    else cut(() => { lenis.scrollTo(y, { immediate: true, force: true }); ScrollTrigger.update(); });
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-link], a.craft__cta");
    if (!a) return;
    const h = a.getAttribute("href");
    if (!h || h.charAt(0) !== "#") return;
    e.preventDefault();
    if (a.dataset.pick) { const r = document.getElementById(a.dataset.pick); if (r) r.checked = true; }
    go(h);
  });
  window.KINORA = { lenis, scrollTo: (h) => go(h) };

  /* enter button: fly through the title */
  let heroST = null;
  $("[data-hero-enter]").addEventListener("click", () => {
    if (heroST && lenis) lenis.scrollTo(heroST.end, { duration: 2.6, easing: E.inOut, force: true });
    else go("#reel");
  });
  $("[data-reel-win]").addEventListener("click", () => go("#work"));
  $("[data-rewind]").addEventListener("click", () => {
    if (!lenis) { window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); return; }
    root.classList.add("rewinding");
    lenis.scrollTo(0, { duration: 2.6, easing: E.inOut, force: true, onComplete: () => root.classList.remove("rewinding") });
    setTimeout(() => root.classList.remove("rewinding"), 3000);
  });

  /* ---------------------------------------------------------------
     SECTION SPY
     --------------------------------------------------------------- */
  let activeSection = "top";
  const sceneLinks = $$("[data-spy]");
  const sections = $$("main [data-section]");
  function setActive(id) {
    activeSection = id;
    sceneLinks.forEach((a) => a.classList.toggle("is-active", a.dataset.spy === id));
    const i = sections.findIndex((s) => s.id === id);
    if (hudScene && i >= 0) hudScene.textContent = id === "top" ? `SC 01 · TK ${pad(cur + 1)} · ${SCENES[cur].name}` : `SC ${pad(i + 1)} · ${sections[i].dataset.section}`;
  }
  setActive("top");

  /* ---------------------------------------------------------------
     FAQ: one open at a time, animated height
     --------------------------------------------------------------- */
  $$("[data-faq] details").forEach((d) => {
    const sum = d.querySelector("summary");
    const ans = d.querySelector(".faq__a");
    sum.addEventListener("click", (e) => {
      if (!hasGSAP || STATIC) return;
      e.preventDefault();
      if (d.open) {
        gsap.to(ans, { height: 0, duration: .45, ease: "power3.inOut", onComplete: () => { d.open = false; ans.style.height = ""; ScrollTrigger.refresh(); } });
      } else {
        $$("[data-faq] details[open]").forEach((o) => {
          if (o === d) return;
          const oa = o.querySelector(".faq__a");
          gsap.to(oa, { height: 0, duration: .45, ease: "power3.inOut", onComplete: () => { o.open = false; oa.style.height = ""; } });
        });
        d.open = true;
        gsap.fromTo(ans, { height: 0 }, { height: "auto", duration: .6, ease: "expo.out", onComplete: () => ScrollTrigger.refresh() });
      }
    });
  });

  /* ---------------------------------------------------------------
     FORM + QUALITY CHECK
     --------------------------------------------------------------- */
  const drop = $("[data-drop]");
  const dropInput = $("[data-drop-input]");
  const fmtSize = (b) => (b > 1e9 ? `${(b / 1e9).toFixed(2)} GB` : `${(b / 1e6).toFixed(1)} MB`);
  const analyse = (file) => {
    if (!file || !String(file.type).startsWith("video")) return;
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
      $("[data-drop-verdict]").textContent = low
        ? "Compressed source detected. Our restoration pass will clean it and upscale it to full HD."
        : "Healthy source. This footage is ready for a cinematic edit.";
      $("[data-drop-result]").hidden = false;
      $(".drop__idle").hidden = true;
      try { v.currentTime = Math.min(1, d / 2); } catch (e) { /* ignore */ }
    };
  };
  dropInput.addEventListener("change", () => analyse(dropInput.files[0]));
  ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("is-over"); }));
  ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove("is-over")));
  drop.addEventListener("drop", (e) => { e.preventDefault(); if (e.dataTransfer && e.dataTransfer.files[0]) analyse(e.dataTransfer.files[0]); });

  const form = $("[data-form]");
  const note = $("[data-form-note]");
  const copyBtn = $("[data-copy-brief]");
  let brief = "";
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    let ok = true;
    ["name", "contact"].forEach((n) => {
      const bad = !String(fd.get(n) || "").trim();
      form.elements[n].closest(".field").classList.toggle("is-bad", bad);
      if (bad) ok = false;
    });
    if (!ok) { note.textContent = "Please add your name and how we can reach you."; return; }
    const clip = $("[data-drop-name]").textContent;
    const lines = [
      `Name: ${fd.get("name")}`, `Contact: ${fd.get("contact")}`, `Project type: ${fd.get("type")}`,
      `Deadline: ${fd.get("deadline") || "Flexible"}`, `Footage length: ${fd.get("length")}`, "", `${fd.get("message") || ""}`,
      clip ? `\nSample clip: ${clip} (${$('[data-m="res"]').textContent}, ${$('[data-m="rate"]').textContent})` : ""
    ];
    const subject = `New project: ${fd.get("type")} for ${fd.get("name")}`;
    brief = `${subject}\n\n${lines.join("\n")}`;
    try { window.location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`; } catch (err) { /* no mail app */ }
    note.textContent = `Your email app should open with the brief. If it does not, copy it and send it to ${CONFIG.email}.`;
    copyBtn.hidden = false;
  });
  copyBtn.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(brief); copyBtn.textContent = "Copied"; }
    catch (err) { copyBtn.textContent = "Copy blocked, select the text in your email instead"; }
    setTimeout(() => { copyBtn.textContent = "Copy brief"; }, 2400);
  });

  /* ---------------------------------------------------------------
     CURSOR + MAGNETIC BUTTONS
     --------------------------------------------------------------- */
  if (fine && !reduce) {
    root.classList.add("has-cursor");
    const cursorEl = $(".cursor"), dot = $(".cursor__dot"), ring = $(".cursor__ring"), label = $("[data-cursor-label]");
    let mx = -100, my = -100, rx = -100, ry = -100;
    addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });
    const loop = () => {
      rx += (mx - rx) * .2; ry += (my - ry) * .2;
      dot.style.transform = `translate3d(${mx}px,${my}px,0)`;
      ring.style.transform = `translate3d(${rx}px,${ry}px,0)`;
      requestAnimationFrame(loop);
    };
    loop();
    document.addEventListener("pointerover", (e) => {
      const t = e.target.closest("[data-cursor], a, button, label, summary, input, select, textarea");
      const lab = t && t.closest("[data-cursor]");
      if (lab) { label.textContent = lab.dataset.cursor; cursorEl.classList.add("is-label"); cursorEl.classList.remove("is-link"); }
      else if (t) { cursorEl.classList.remove("is-label"); cursorEl.classList.add("is-link"); }
      else { cursorEl.classList.remove("is-label", "is-link"); }
    });
    if (hasGSAP) $$("[data-magnetic]").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * .22, y: (e.clientY - r.top - r.height / 2) * .3, duration: .5, ease: "power3.out" });
      });
      el.addEventListener("pointerleave", () => gsap.to(el, { x: 0, y: 0, duration: .8, ease: "elastic.out(1, .4)" }));
    });
  }

  /* ---------------------------------------------------------------
     STATIC MODE ends here
     --------------------------------------------------------------- */
  if (STATIC) {
    body.classList.remove("is-loading");
    const leader = $("#leader");
    if (leader) leader.remove();
    hero.p = 1; heroUI.classList.add("is-on"); heroUI.style.opacity = 1;
    stats.forEach(({ o, v }) => o.setValue(v));
    $$(".step").forEach((s) => s.classList.add("is-lit"));
    $$("[data-steps-fill]").forEach((f) => { f.style.transform = "scaleX(1)"; });
    $$("[data-crafts-bar]").forEach((f) => { f.style.transform = "scaleX(1)"; });
    if ("IntersectionObserver" in window) {
      const spy = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) setActive(en.target.id); }), { rootMargin: "-45% 0px -50% 0px" });
      sections.forEach((s) => spy.observe(s));
    }
    addEventListener("resize", () => { vw = innerWidth; vh = innerHeight; measureRing(); renderRing(); });
    return;
  }

  /* ===============================================================
     ANIMATED MODE
     =============================================================== */

  /* split titles into words */
  $$("[data-split]").forEach((el) => {
    const out = [];
    el.childNodes.forEach((n) => {
      const cls = n.nodeType === 1 ? n.className : "";
      const words = (n.textContent || "").split(/(\s+)/);
      words.forEach((w) => {
        if (!w) return;
        if (/^\s+$/.test(w)) { out.push(" "); return; }
        out.push(`<span class="w"><span${cls ? ` class="${cls}"` : ""}>${w}</span></span>`);
      });
    });
    el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
    el.innerHTML = out.join("");
    $$(".w", el).forEach((w) => w.setAttribute("aria-hidden", "true"));
    gsap.from($$(".w > span", el), {
      yPercent: 115, rotate: 4, duration: 1.2, stagger: .06, ease: "expo.out",
      scrollTrigger: { trigger: el, start: "top 88%", once: true }
    });
  });

  /* hero UI timeline */
  uiTL = gsap.timeline({ paused: true, onReverseComplete: () => heroUI.classList.remove("is-on") })
    .fromTo(".hero__title .ln > span", { yPercent: 112 }, { yPercent: 0, duration: 1.1, stagger: .08, ease: "expo.out" }, 0)
    .fromTo([".hero__kicker", ".hero__sub", ".hero__btns"], { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: .9, stagger: .08, ease: "expo.out" }, .15)
    .fromTo([".hero__index", ".hero__next", ".hero__ring", ".hero__readout"], { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: .9, stagger: .06, ease: "expo.out" }, .25);

  /* hero pinned fly through */
  heroST = ScrollTrigger.create({
    trigger: heroEl, start: "top top", end: () => `+=${Math.round(innerHeight * 1.7)}`,
    pin: true, scrub: 1, invalidateOnRefresh: true,
    animation: gsap.to(hero, { p: 1, ease: "none", onUpdate: renderHero })
  });

  /* reel: the small window opens to full screen */
  const reelWin = $("[data-reel-win]");
  const reelLines = $$("[data-reel-line]");
  const reelVeil = $("[data-reel-veil]");
  const reelFix = $("[data-reel-fix]");
  const reelFixTitle = $(".reel__fixtitle");
  const reelTag = $("[data-reel-tag]");
  const reelTcEl = $("[data-reel-tc]");
  const reel = { p: 0 };
  function renderReel() {
    const p = reel.p;
    const e = E.inOut(mapr(p, .06, .62));
    const w0 = vw < 700 ? vw * .74 : Math.min(vw * .34, 600);
    const h0 = w0 * 9 / 16;
    const t = lerp((vh - h0) / 2, 0, e), l = lerp((vw - w0) / 2, 0, e), rad = lerp(14, 0, e);
    reelWin.style.clipPath = `inset(${t.toFixed(1)}px ${l.toFixed(1)}px ${t.toFixed(1)}px ${l.toFixed(1)}px round ${rad.toFixed(1)}px)`;
    reelWin.style.setProperty("--t", `${t.toFixed(1)}px`);
    reelWin.style.setProperty("--b", `${t.toFixed(1)}px`);
    reelWin.style.setProperty("--l", `${l.toFixed(1)}px`);
    reelWin.style.setProperty("--r", `${l.toFixed(1)}px`);
    reelTag.style.opacity = reelTcEl.style.opacity = (1 - mapr(e, .55, .9)).toFixed(3);
    reelLines.forEach((ln) => {
      const dir = +ln.dataset.reelLine;
      ln.style.transform = `translate3d(${(dir * e * vw * .55).toFixed(1)}px,0,0)`;
      ln.style.opacity = (1 - mapr(p, .32, .6)).toFixed(3);
    });
    const f = mapr(p, .64, .84);
    reelVeil.style.opacity = f.toFixed(3);
    reelFix.style.opacity = f.toFixed(3);
    reelFixTitle.style.transform = `scale(${lerp(1.18, 1, E.out(f)).toFixed(4)})`;
    reelFixTitle.style.letterSpacing = `${lerp(.06, -.03, E.out(f)).toFixed(4)}em`;
  }
  ScrollTrigger.create({
    trigger: "#reel", start: "top top", end: () => `+=${Math.round(innerHeight * 1.9)}`,
    pin: true, scrub: 1, invalidateOnRefresh: true,
    animation: gsap.to(reel, { p: 1, ease: "none", onUpdate: renderReel })
  });
  renderReel();

  /* work ring: scroll spins the reel */
  workST = ScrollTrigger.create({
    trigger: "#work", start: "top top", end: () => `+=${Math.round(innerHeight * .5 * (N - 1))}`,
    pin: true, scrub: .9, invalidateOnRefresh: true,
    snap: { snapTo: 1 / (N - 1), inertia: false, duration: { min: .25, max: .7 }, delay: .1, ease: "power2.inOut" },
    animation: gsap.to(work, { rot: N - 1, ease: "none", onUpdate: renderRing })
  });

  /* crafts: horizontal track on wide screens */
  const mm = gsap.matchMedia();
  mm.add("(min-width: 901px)", () => {
    const tr = $("[data-crafts-track]");
    const bar = $("[data-crafts-bar]");
    const dist = () => tr.scrollWidth - innerWidth;
    const tween = gsap.to(tr, {
      x: () => -dist(), ease: "none",
      scrollTrigger: {
        trigger: "#services", start: "top top", end: () => `+=${dist()}`, pin: true, scrub: 1, invalidateOnRefresh: true,
        onUpdate: (self) => { bar.style.transform = `scaleX(${self.progress.toFixed(4)})`; }
      }
    });
    $$(".craft[data-craft]").forEach((c) => {
      gsap.fromTo(c.querySelector(".craft__no"), { xPercent: 40 }, { xPercent: -20, ease: "none", scrollTrigger: { containerAnimation: tween, trigger: c, start: "left right", end: "right left", scrub: true } });
      gsap.fromTo(c.querySelector(".craft__media"), { clipPath: "inset(12% 18% 12% 18% round 18px)" }, { clipPath: "inset(0% 0% 0% 0% round 18px)", ease: "power2.out", scrollTrigger: { containerAnimation: tween, trigger: c, start: "left 95%", end: "left 35%", scrub: true } });
    });
    return () => { tr.style.transform = ""; };
  });
  mm.add("(max-width: 900px)", () => {
    $$(".craft[data-craft]").forEach((c) => {
      gsap.fromTo(c.querySelector(".craft__media"), { clipPath: "inset(10% 10% 10% 10% round 18px)" }, { clipPath: "inset(0% 0% 0% 0% round 18px)", ease: "none", scrollTrigger: { trigger: c, start: "top 95%", end: "top 45%", scrub: true } });
    });
  });

  /* restore: the scan sweeps with scroll */
  const restore = { p: 0 };
  mm.add("(min-width: 901px)", () => {
    const st = ScrollTrigger.create({
      trigger: "#restore", start: "top top", end: () => `+=${Math.round(innerHeight * 1.4)}`, pin: true, scrub: 1, invalidateOnRefresh: true,
      animation: gsap.fromTo(restore, { p: 0 }, { p: 1, ease: "none", onUpdate: () => { if (!dragging) setScan(E.inOut(mapr(restore.p, .06, .9))); } })
    });
    return () => st.kill();
  });
  mm.add("(max-width: 900px)", () => {
    const st = ScrollTrigger.create({
      trigger: scan, start: "top 80%", end: "bottom 35%", scrub: 1,
      animation: gsap.fromTo(restore, { p: 0 }, { p: 1, ease: "none", onUpdate: () => { if (!dragging) setScan(E.inOut(restore.p)); } })
    });
    return () => st.kill();
  });

  /* process line and steps */
  const steps = $$(".step");
  gsap.to("[data-steps-fill]", {
    scaleX: 1, ease: "none",
    scrollTrigger: {
      trigger: "[data-steps]", start: "top 78%", end: "bottom 50%", scrub: 1,
      onUpdate: (self) => steps.forEach((s, i) => s.classList.toggle("is-lit", self.progress >= i / steps.length + .02))
    }
  });
  ScrollTrigger.create({
    trigger: ".stats", start: "top 82%", once: true,
    onEnter: () => stats.forEach(({ o, v }, i) => o.spinTo(v, { delay: i * .14, duration: 1.9 }))
  });

  /* soft reveals */
  const revealSel = [".step", ".stat", ".faq__list details", ".contact__lead", ".contact__lines", ".form", ".credits__list > div", ".credits__pre", ".credits__big", ".faq__lead", ".craft__lead", ".craft__drag"];
  const revealEls = $$(revealSel.join(","));
  gsap.set(revealEls, { y: 44, opacity: 0 });
  ScrollTrigger.batch(revealEls, {
    start: "top 90%", once: true,
    onEnter: (batch) => gsap.to(batch, { y: 0, opacity: 1, duration: 1.1, stagger: .08, ease: "expo.out", overwrite: true })
  });

  /* credits roll and the end */
  gsap.fromTo("[data-credits-roll]", { y: "10vh" }, { y: "-4vh", ease: "none", scrollTrigger: { trigger: ".credits", start: "top bottom", end: "bottom bottom", scrub: true } });
  const endEl = $("[data-credits-end]");
  gsap.fromTo(endEl, { letterSpacing: ".2em", opacity: 0 }, { letterSpacing: "-.04em", opacity: 1, ease: "power2.out", scrollTrigger: { trigger: endEl, start: "top 95%", end: "top 45%", scrub: true } });

  /* contact background drifts */
  gsap.fromTo(".contact__bg video", { scale: 1.15, yPercent: -6 }, { scale: 1, yPercent: 6, ease: "none", scrollTrigger: { trigger: ".contact", start: "top bottom", end: "bottom top", scrub: true } });

  /* section spy (after pins exist) */
  sections.forEach((s) => {
    const trig = s.parentElement && s.parentElement.classList.contains("pin-spacer") ? s.parentElement : s;
    ScrollTrigger.create({ trigger: trig, start: "top 55%", end: "bottom 55%", onToggle: (self) => { if (self.isActive) setActive(s.id); } });
  });

  /* HUD hides while scrolling down through dense content, returns when scrolling up */
  /* (kept visible: the viewfinder is part of the film) */

  /* resize */
  let rT = 0;
  addEventListener("resize", () => {
    clearTimeout(rT);
    rT = setTimeout(() => { measureHero(); measureRing(); renderHero(); renderRing(); renderReel(); }, 120);
  });
  ScrollTrigger.addEventListener("refreshInit", () => { vw = innerWidth; vh = innerHeight; measureHero(); measureRing(); });
  ScrollTrigger.addEventListener("refresh", () => { renderHero(); renderRing(); renderReel(); });

  /* ---------------------------------------------------------------
     LEADER: the countdown that opens the film
     --------------------------------------------------------------- */
  renderHero();
  const leader = $("#leader");
  const introTL = gsap.timeline({ paused: true })
    .fromTo(hero, { intro: .82 }, { intro: 1, duration: 2.4, ease: "expo.out", onUpdate: renderHero }, 0)
    .fromTo("[data-hero-outline] path", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.8, stagger: .1, ease: "power2.inOut" }, 0)
    .fromTo(stage, { opacity: 0 }, { opacity: 1, duration: 1.6, ease: "power2.out" }, .35)
    .fromTo(".hero__presents span", { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, stagger: .12, ease: "expo.out" }, .6)
    .fromTo(".hero__enter > *", { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, stagger: .12, ease: "expo.out" }, .8)
    .fromTo(".hud", { y: -24, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, ease: "expo.out" }, .5)
    .fromTo(".frame", { opacity: 0, scale: 1.015 }, { opacity: 1, scale: 1, duration: 1.4, ease: "expo.out" }, .5)
    .fromTo(".scenes a", { x: 16, opacity: 0 }, { x: 0, opacity: 1, duration: .9, stagger: .05, ease: "expo.out" }, .9);
  gsap.set([".hud", ".frame", stage], { opacity: 0 });

  function begin() {
    sceneT = 0;
    body.classList.remove("is-loading");
    lenis && lenis.start();
    ScrollTrigger.refresh();
    if (location.hash && location.hash.length > 1 && location.hash !== "#top" && $(location.hash)) {
      gsap.set([".hud", ".frame", ".scenes a", stage], { opacity: 1 });
      introTL.progress(1);
      go(location.hash, { instant: true });
    } else {
      introTL.play();
    }
  }

  if (!leader) { begin(); return; }

  /* tick marks around the dial */
  const ticks = $("[data-leader-ticks]");
  let tk = "";
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2, major = i % 5 === 0;
    const r1 = major ? 182 : 186, r2 = 194;
    tk += `<line class="${major ? "is-major" : ""}" x1="${(200 + Math.cos(a) * r1).toFixed(2)}" y1="${(200 + Math.sin(a) * r1).toFixed(2)}" x2="${(200 + Math.cos(a) * r2).toFixed(2)}" y2="${(200 + Math.sin(a) * r2).toFixed(2)}"/>`;
  }
  ticks.innerHTML = tk;

  const lOdo = new Odo($("[data-leader-num]"), { digits: 3 });
  lOdo.setValue(0);
  const lProg = $("[data-leader-progress]");
  const lFrame = $("[data-leader-frame]");
  const lTc = $("[data-leader-tc]");
  const lLabel = $("[data-leader-label]");
  let seen = false;
  try { seen = sessionStorage.getItem("kinora_seen") === "1"; sessionStorage.setItem("kinora_seen", "1"); } catch (e) { /* storage blocked */ }
  const MIN = seen ? 1100 : 2600;
  const t0 = performance.now();
  let real = 0, shown = 0, done = false;
  const weights = { fonts: .25, video: .45, poster: .15, load: .15 };
  const finish = (k) => { if (weights[k]) { real += weights[k]; weights[k] = 0; } };
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => finish("fonts"));
  const v0 = sceneSrc[0].video;
  if (v0.readyState >= 3) finish("video"); else { v0.addEventListener("canplay", () => finish("video"), { once: true }); v0.addEventListener("error", () => finish("video"), { once: true }); }
  const im0 = sceneSrc[0].img;
  if (im0.complete) finish("poster"); else { im0.onload = im0.onerror = () => finish("poster"); }
  if (document.readyState === "complete") finish("load"); else addEventListener("load", () => finish("load"), { once: true });
  setTimeout(() => { real = 1; }, 6500);
  const labels = [[.3, "Loading footage"], [.55, "Syncing sound"], [.8, "Grading color"], [.999, "Rendering"], [2, "Action"]];

  function leaderTick(now) {
    if (done) return;
    const el = now - t0;
    const target = Math.min(clamp(real), clamp(el / MIN));
    shown += (target - shown) * .085;
    if (target >= 1 && shown > .996) shown = 1;
    lOdo.setValue(shown * 100);
    lProg.style.strokeDashoffset = (100 - shown * 100).toFixed(2);
    lFrame.textContent = pad((el / 1000) * 24, 4);
    lTc.textContent = tc(el / 1000);
    lLabel.textContent = labels.find(([v]) => shown < v)[1];
    if (shown >= 1) { done = true; openLeader(); return; }
    requestAnimationFrame(leaderTick);
  }
  requestAnimationFrame(leaderTick);

  function openLeader() {
    lOdo.setValue(100);
    lLabel.textContent = "Action";
    gsap.timeline({ onComplete: () => leader.remove() })
      .to("[data-leader-flash]", { opacity: .95, duration: .07, ease: "none" })
      .to("[data-leader-flash]", { opacity: 0, duration: .32, ease: "power2.out" })
      .add(() => { leader.classList.add("is-opening"); begin(); }, "-=.2")
      .to(".leader__dial", { scale: 1.35, opacity: 0, duration: 1.1, ease: "expo.in" }, "<")
      .fromTo(leader, { "--iris": "0vmax" }, { "--iris": "150vmax", duration: 1.5, ease: "expo.inOut" }, "<");
  }
})();
