/* ==========================================================================
   دل‌نوشته — منطق صفحه
   بدون وابستگی به فریم‌ورک؛ GSAP فقط برای انیمیشن‌های صحنه و اسکرول.
   ========================================================================== */
(function () {
  "use strict";

  const doc = document.documentElement;
  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const storage = {
    get(key) {
      try { return window.localStorage.getItem(key); } catch (error) { return null; }
    },
    set(key, value) {
      try { window.localStorage.setItem(key, value); } catch (error) { /* privacy mode */ }
    }
  };

  const state = {
    opened: false,
    opening: false
  };

  const themeMeta = document.querySelector('meta[name="theme-color"]');
  function setThemeColor(color) {
    if (themeMeta) themeMeta.setAttribute("content", color);
  }

  /* ----------------------------------------------------------------------- */
  /* Small utilities                                                         */
  /* ----------------------------------------------------------------------- */
  let toastTimer = 0;
  const toastEl = $("#toast");
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  /* ----------------------------------------------------------------------- */
  /* Stars                                                                   */
  /* ----------------------------------------------------------------------- */
  function initStars() {
    const wrap = $("#stars");
    if (!wrap) return;
    const count = window.innerWidth < 620 ? 18 : 34;
    const fragment = document.createDocumentFragment();

    for (let i = 0; i < count; i += 1) {
      const star = document.createElement("span");
      const size = Math.random() < 0.82 ? 1 + Math.random() * 1.4 : 2.4 + Math.random() * 1.2;
      star.style.left = `${Math.random() * 100}%`;
      star.style.top = `${Math.random() * 88}%`;
      star.style.width = `${size}px`;
      star.style.height = `${size}px`;
      star.style.setProperty("--tw", `${3.4 + Math.random() * 4}s`);
      star.style.setProperty("--td", `${Math.random() * 4}s`);
      star.style.opacity = String(0.25 + Math.random() * 0.5);
      fragment.appendChild(star);
    }
    wrap.appendChild(fragment);
  }

  /* ----------------------------------------------------------------------- */
  /* Floating dust (hearts + sparkles)                                       */
  /* ----------------------------------------------------------------------- */
  function initDust() {
    const canvas = $("#dust");
    if (!canvas || reducedMotion) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const colors = [
      "rgba(232, 196, 129,",
      "rgba(230, 164, 151,",
      "rgba(255, 244, 222,"
    ];

    let width = 0;
    let height = 0;
    let particles = [];
    let rafId = 0;
    let lastFrame = 0;
    let running = false;

    function spawn(atRandomHeight) {
      const type = Math.random() < 0.4 ? "heart" : "spark";
      return {
        x: Math.random() * width,
        y: atRandomHeight ? Math.random() * height : height + 24,
        size: type === "heart" ? 4 + Math.random() * 7 : 3 + Math.random() * 6,
        speed: 0.09 + Math.random() * 0.26,
        sway: 6 + Math.random() * 20,
        phase: Math.random() * Math.PI * 2,
        drift: 0.0003 + Math.random() * 0.0008,
        rotation: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.0022,
        alpha: 0.14 + Math.random() * 0.34,
        twinkle: 0.6 + Math.random() * 1.8,
        color: colors[Math.floor(Math.random() * colors.length)],
        type
      };
    }

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const target = Math.max(10, Math.min(32, Math.round((width * height) / 42000)));
      while (particles.length < target) particles.push(spawn(true));
      particles.length = target;
    }

    function heartPath(size) {
      const s = size;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.36);
      ctx.bezierCurveTo(0, s * 0.08, -s * 0.48, -s * 0.04, -s * 0.48, -s * 0.38);
      ctx.bezierCurveTo(-s * 0.48, -s * 0.72, -s * 0.08, -s * 0.76, 0, -s * 0.44);
      ctx.bezierCurveTo(s * 0.08, -s * 0.76, s * 0.48, -s * 0.72, s * 0.48, -s * 0.38);
      ctx.bezierCurveTo(s * 0.48, -s * 0.04, 0, s * 0.08, 0, s * 0.36);
      ctx.closePath();
    }

    function sparkPath(radius) {
      ctx.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const angle = (i * Math.PI) / 4 - Math.PI / 2;
        const r = i % 2 === 0 ? radius : radius * 0.3;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
    }

    function frame(time) {
      if (!lastFrame) lastFrame = time;
      const delta = Math.min(48, time - lastFrame) / 16;
      lastFrame = time;

      ctx.clearRect(0, 0, width, height);

      for (const particle of particles) {
        particle.y -= particle.speed * delta;
        particle.x += Math.sin(particle.phase + time * particle.drift) * particle.sway * 0.008;
        particle.rotation += particle.spin * delta;

        if (particle.y < -30) {
          Object.assign(particle, spawn(false));
          particle.y = height + 20;
        }

        const flicker = 0.65 + 0.35 * Math.sin(time * 0.001 * particle.twinkle + particle.phase);
        const alpha = (particle.alpha * flicker).toFixed(3);

        ctx.save();
        ctx.translate(particle.x, particle.y);
        ctx.rotate(particle.rotation);
        ctx.fillStyle = particle.color + alpha + ")";
        if (particle.type === "heart") heartPath(particle.size);
        else sparkPath(particle.size * 0.7);
        ctx.fill();
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(frame);
    }

    function start() {
      if (running || doc.classList.contains("opened")) return;
      running = true;
      lastFrame = 0;
      rafId = window.requestAnimationFrame(frame);
    }

    function stop() {
      running = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = 0;
    }

    resize();
    start();

    let resizeTimer = 0;
    window.addEventListener("resize", () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 180);
    });

    new MutationObserver(() => {
      if (doc.classList.contains("opened")) stop();
      else start();
    }).observe(doc, { attributes: true, attributeFilter: ["class"] });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else start();
    });
  }

  /* ----------------------------------------------------------------------- */
  /* Clock                                                                   */
  /* ----------------------------------------------------------------------- */
  function initClock() {
    const clock = $("#liveClock");
    const date = $("#liveDate");
    if (!clock || !date) return;

    const timeFormatter = new Intl.DateTimeFormat("fa-IR", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    });
    const dateFormatter = new Intl.DateTimeFormat("fa-IR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    });

    function tick() {
      const now = new Date();
      clock.textContent = timeFormatter.format(now);
      clock.setAttribute("datetime", now.toISOString());
      date.textContent = dateFormatter.format(now);
    }

    tick();
    window.setInterval(tick, 1000);
  }

  /* ----------------------------------------------------------------------- */
  /* Background music                                                        */
  /* ----------------------------------------------------------------------- */
  const music = {
    audio: null,
    toggle: null,
    enabled: false,
    fadeFrame: 0
  };

  function syncMusicUI() {
    if (!music.toggle || !music.audio) return;
    const playing = music.enabled && !music.audio.paused;
    music.toggle.classList.toggle("is-playing", playing);
    music.toggle.classList.toggle("is-muted", !music.enabled);
    music.toggle.setAttribute("aria-pressed", music.enabled ? "true" : "false");
    music.toggle.setAttribute("aria-label", music.enabled ? "خاموش کردن موسیقی" : "روشن کردن موسیقی");
    const icon = $("use", music.toggle);
    if (icon) icon.setAttribute("href", music.enabled ? "#i-speaker" : "#i-speaker-off");
  }

  function fadeVolume(target, duration, done) {
    if (!music.audio) return;
    window.cancelAnimationFrame(music.fadeFrame);
    const audio = music.audio;
    const from = audio.volume;
    const started = performance.now();

    if (!duration) {
      audio.volume = Math.max(0, Math.min(1, target));
      if (done) done();
      return;
    }

    function step(now) {
      const progress = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      audio.volume = Math.max(0, Math.min(1, from + (target - from) * eased));
      if (progress < 1) {
        music.fadeFrame = window.requestAnimationFrame(step);
      } else if (done) {
        done();
      }
    }
    music.fadeFrame = window.requestAnimationFrame(step);
  }

  function playMusic() {
    if (!music.audio || !music.enabled) return;
    const audio = music.audio;
    audio.volume = 0;

    const attempt = audio.play();
    if (attempt && typeof attempt.catch === "function") {
      attempt.catch(() => {
        syncMusicUI();
      });
    }
    fadeVolume(0.34, 2600);
    window.setTimeout(syncMusicUI, 60);
  }

  function pauseMusic() {
    if (!music.audio) return;
    fadeVolume(0, 550, () => {
      if (music.audio) music.audio.pause();
      syncMusicUI();
    });
  }

  function initMusic() {
    music.audio = $("#bgMusic");
    music.toggle = $("#musicToggle");
    if (!music.audio || !music.toggle) return;

    music.enabled = storage.get("delnavesteh:music") !== "off";
    syncMusicUI();

    music.toggle.addEventListener("click", () => {
      music.enabled = !music.enabled;
      storage.set("delnavesteh:music", music.enabled ? "on" : "off");

      if (!music.enabled) {
        pauseMusic();
      } else if (state.opened) {
        playMusic();
      }
      syncMusicUI();
    });

    music.audio.addEventListener("play", syncMusicUI);
    music.audio.addEventListener("pause", syncMusicUI);
  }

  /* ----------------------------------------------------------------------- */
  /* Typewriter                                                              */
  /* ----------------------------------------------------------------------- */
  const typing = {
    lines: [],
    active: null,
    rafId: 0,
    skip: false,
    prepared: false,
    index: 0
  };

  const punctuation = /[،؛,.!?؟…:]/;

  function prepareTypingLines() {
    const lines = $$(".type-line");
    typing.lines = lines;

    lines.forEach((line) => {
      if (!line.dataset.full) {
        line.dataset.full = line.textContent.trim();
      }
      const full = line.dataset.full;

      line.innerHTML = "";

      const live = document.createElement("span");
      live.className = "type-live";
      live.setAttribute("aria-hidden", "true");

      const screenReader = document.createElement("span");
      screenReader.className = "sr-only";
      screenReader.textContent = full;

      line.append(live, screenReader);
      line.classList.remove("is-typing", "is-done");
      delete line.dataset.done;
    });

    typing.prepared = true;
  }

  function finishLineImmediately(line) {
    if (!line || line.dataset.done === "1") return;
    line.textContent = line.dataset.full || line.textContent;
    line.classList.remove("is-typing");
    line.classList.add("is-done");
    line.dataset.done = "1";
  }

  function finishActiveLine() {
    if (!typing.active) return;
    window.cancelAnimationFrame(typing.rafId);
    typing.rafId = 0;
    finishLineImmediately(typing.active);
    typing.active = null;
  }

  function typeLine(line) {
    if (!line) return;
    if (line.dataset.done === "1") {
      window.requestAnimationFrame(startNextLine);
      return;
    }

    typing.active = line;
    line.classList.add("is-typing");

    const characters = Array.from(line.dataset.full || "");
    const live = line.querySelector(".type-live");
    let index = 0;
    let nextAt = performance.now();

    function step(now) {
      if (typing.skip) {
        finishLineImmediately(line);
        typing.active = null;
        typing.rafId = 0;
        return;
      }

      if (now < nextAt) {
        typing.rafId = window.requestAnimationFrame(step);
        return;
      }

      index = Math.min(characters.length, index + 3);
      if (live) live.textContent = characters.slice(0, index).join("");

      const lastCharacter = characters[index - 1];
      nextAt = now + 16 + (lastCharacter && punctuation.test(lastCharacter) ? 120 : 0);

      if (index >= characters.length) {
        finishLineImmediately(line);
        typing.active = null;
        typing.rafId = 0;
        window.requestAnimationFrame(startNextLine);
      } else {
        typing.rafId = window.requestAnimationFrame(step);
      }
    }

    typing.rafId = window.requestAnimationFrame(step);
  }

  function startNextLine() {
    if (typing.active || typing.skip) return;
    if (typing.index >= typing.lines.length) return;
    const line = typing.lines[typing.index];
    typing.index += 1;
    typeLine(line);
  }

  function beginTyping() {
    typing.active = null;
    typing.skip = false;
    typing.index = 0;
    prepareTypingLines();

    if (reducedMotion) {
      typing.lines.forEach((line) => finishLineImmediately(line));
      return;
    }

    window.requestAnimationFrame(startNextLine);
  }

  function resetTyping() {
    window.cancelAnimationFrame(typing.rafId);
    typing.rafId = 0;
    typing.active = null;
    typing.index = 0;
    typing.skip = false;
    typing.lines.forEach((line) => {
      delete line.dataset.done;
      line.classList.remove("is-typing", "is-done");
    });
  }

  function completeAllTyping() {
    if (!typing.prepared) prepareTypingLines();
    window.cancelAnimationFrame(typing.rafId);
    typing.rafId = 0;
    typing.skip = true;
    typing.active = null;
    typing.index = typing.lines.length;
    typing.lines.forEach(finishLineImmediately);
  }

  function initTypingSkip() {
    const paper = $("#paper");
    if (!paper) return;
    paper.addEventListener("pointerdown", (event) => {
      if (event.target.closest("button, a")) return;
      if (typing.active || typing.index < typing.lines.length) completeAllTyping();
    });
  }

  /* ----------------------------------------------------------------------- */
  /* Opening sequence                                                        */
  /* ----------------------------------------------------------------------- */
  const opening = {
    section: null,
    envelope: null,
    flap: null,
    peek: null,
    veil: null,
    openButton: null
  };

  function cacheOpeningElements() {
    opening.section = $("#opening");
    opening.envelope = $("#envelope");
    opening.flap = $("#flap");
    opening.peek = $("#paperPeek");
    opening.veil = $("#paperVeil");
    opening.openButton = $("#openBtn");
  }

  function showLetter() {
    if (state.opened) return;
    state.opened = true;
    doc.classList.add("opened");
    setThemeColor("#ece0c9");
    window.scrollTo(0, 0);

    const paper = $("#paper");
    if (paper && !paper.hasAttribute("tabindex")) paper.setAttribute("tabindex", "-1");

    window.requestAnimationFrame(() => {
      animateLetterIn();
      beginTyping();
      initScrollReveals();

      if (paper) {
        try { paper.focus({ preventScroll: true }); } catch (error) { paper.focus(); }
      }
    });
  }

  function animateLetterIn() {
    if (!window.gsap || reducedMotion) return;
    const gsap = window.gsap;
    gsap.fromTo(
      "#paper",
      { y: 26, opacity: 0, rotate: -0.35 },
      { y: 0, opacity: 1, rotate: 0, duration: 1, ease: "power3.out", clearProps: "transform" }
    );
  }

  function openLetter(event) {
    if (event) event.preventDefault();
    if (state.opening || state.opened) return;
    state.opening = true;

    opening.section.classList.add("is-opening");
    playMusic();

    if (!window.gsap || reducedMotion) {
      window.setTimeout(showLetter, reducedMotion ? 0 : 120);
      return;
    }

    const gsap = window.gsap;
    const tl = gsap.timeline({
      defaults: { ease: "power2.inOut" },
      onComplete: () => {
        state.opening = false;
      }
    });

    tl.to(opening.flap, { rotationX: -178, duration: 0.85, ease: "power2.inOut" }, 0)
      .set(opening.flap, { zIndex: 1 }, 0.8)
      .to(opening.peek, { y: "-19%", duration: 0.7, ease: "power2.out" }, 0.28)
      .to(".hero-copy", { y: -14, opacity: 0, duration: 0.5, ease: "power2.in" }, 0.3)
      .to(".open-zone, .date-stamp", { opacity: 0, y: 12, duration: 0.45, ease: "power2.in" }, 0.4)
      .to(opening.envelope, { y: 18, scale: 0.97, duration: 0.85, ease: "power2.in" }, 0.5)
      .to(opening.peek, { y: "-35%", scale: 1.06, duration: 0.6, ease: "power2.inOut" }, 0.82)
      .set(opening.veil, { display: "block" }, 0.95)
      .fromTo(
        opening.veil,
        { opacity: 0, scale: 0.52, borderRadius: "20px" },
        { opacity: 1, scale: 1, borderRadius: "0px", duration: 0.78, ease: "power3.inOut" },
        0.95
      )
      .add(showLetter, 1.58)
      .to(opening.veil, { opacity: 0, duration: 0.46, ease: "power2.out" }, 1.72)
      .set(opening.veil, { display: "none" }, 2.2);
  }

  function resetOpeningVisuals() {
    if (window.gsap) {
      const gsap = window.gsap;
      const elements = [opening.flap, opening.peek, opening.envelope, opening.veil, $(".hero-copy"), $(".open-zone"), $(".date-stamp")];
      gsap.killTweensOf(elements);
      gsap.set(elements, { clearProps: "all" });
      gsap.set(opening.veil, { display: "none", opacity: 0 });
    } else {
      [opening.flap, opening.peek, opening.envelope, opening.veil, $(".hero-copy"), $(".open-zone"), $(".date-stamp")].forEach((element) => {
        if (element) element.removeAttribute("style");
      });
    }
    opening.section.classList.remove("is-opening");
  }

  function replayLetter() {
    if (!state.opened) return;
    state.opened = false;
    state.opening = false;
    doc.classList.remove("opened");
    setThemeColor("#1e130c");
    resetTyping();
    resetOpeningVisuals();
    window.scrollTo(0, 0);

    window.setTimeout(() => {
      if (opening.openButton) {
        try { opening.openButton.focus({ preventScroll: true }); } catch (error) { opening.openButton.focus(); }
      }
    }, 80);
  }

  function initOpening() {
    cacheOpeningElements();
    if (!opening.openButton || !opening.envelope) return;

    opening.openButton.addEventListener("click", openLetter);

    opening.envelope.addEventListener("click", openLetter);
    opening.envelope.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openLetter();
      }
    });

    $$("[data-replay-link]").forEach((link) => {
      link.addEventListener("click", (event) => {
        event.preventDefault();
        if (state.opened) replayLetter();
        else window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
      });
    });

    // The skip link (and any #letter link) should reveal the letter even
    // though it is hidden until the envelope is opened.
    window.addEventListener("hashchange", () => {
      if (window.location.hash === "#letter" && !state.opened) {
        state.opening = false;
        showLetter();
      }
    });

    initTypingSkip();
  }

  /* ----------------------------------------------------------------------- */
  /* Scroll reveals                                                          */
  /* ----------------------------------------------------------------------- */
  let scrollRevealsReady = false;

  function initScrollReveals() {
    if (scrollRevealsReady || reducedMotion || !window.gsap || !window.ScrollTrigger) return;
    scrollRevealsReady = true;

    const gsap = window.gsap;
    gsap.registerPlugin(window.ScrollTrigger);

    $$(".closing, .letter-actions, .site-footer").forEach((element) => {
      gsap.from(element, {
        y: 22,
        opacity: 0,
        duration: 0.85,
        ease: "power3.out",
        scrollTrigger: {
          trigger: element,
          start: "top 94%",
          once: true
        }
      });
    });
  }

  /* ----------------------------------------------------------------------- */
  /* Share                                                                   */
  /* ----------------------------------------------------------------------- */
  function initShare() {
    const button = $("#shareBtn");
    const dialog = $("#shareDialog");
    const close = $("#closeShare");
    const whatsapp = $("#shareWhatsapp");
    const telegram = $("#shareTelegram");
    const copy = $("#copyLink");
    const urlLabel = $("#shareUrl");
    if (!button || !dialog) return;

    const pageUrl = window.location.href.split("#")[0];
    const shareTitle = "دل‌نوشته‌ای برای تو";
    const shareText = "دل‌نوشته‌ای برای تو — از رضا برای آیسو";
    if (urlLabel) urlLabel.textContent = pageUrl;

    if (whatsapp) {
      whatsapp.href = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${pageUrl}`)}`;
    }
    if (telegram) {
      telegram.href = `https://t.me/share/url?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(shareText)}`;
    }

    function openDialog() {
      if (typeof dialog.showModal === "function") {
        if (!dialog.open) dialog.showModal();
      } else {
        showToast("لینک را از نوار آدرس کپی کن.");
      }
    }

    button.addEventListener("click", openDialog);
    if (close) close.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });

    if (copy) {
      copy.addEventListener("click", async () => {
        try {
          if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(pageUrl);
          } else {
            const input = document.createElement("textarea");
            input.value = pageUrl;
            input.setAttribute("readonly", "");
            input.style.position = "fixed";
            input.style.opacity = "0";
            document.body.appendChild(input);
            input.select();
            document.execCommand("copy");
            input.remove();
          }
          showToast("لینک کپی شد ✓");
        } catch (error) {
          showToast("کپی نشد؛ لینک را از نوار آدرس بردار.");
        }
      });
    }
  }

  /* ----------------------------------------------------------------------- */
  /* Print                                                                   */
  /* ----------------------------------------------------------------------- */
  function initPrint() {
    const button = $("#printBtn");
    let printedFromHero = false;

    function printLetter() {
      completeAllTyping();
      window.print();
    }

    if (button) button.addEventListener("click", printLetter);

    window.addEventListener("beforeprint", () => {
      printedFromHero = !state.opened;
      completeAllTyping();
    });

    window.addEventListener("afterprint", () => {
      if (!printedFromHero) return;
      printedFromHero = false;
      typing.skip = false;
      prepareTypingLines();
      typing.lines.forEach((line) => {
        delete line.dataset.done;
      });
    });
  }

  /* ----------------------------------------------------------------------- */
  /* Replay button                                                           */
  /* ----------------------------------------------------------------------- */
  function initReplay() {
    const button = $("#replayBtn");
    if (!button) return;
    button.addEventListener("click", replayLetter);
  }

  /* ----------------------------------------------------------------------- */
  /* Boot                                                                    */
  /* ----------------------------------------------------------------------- */
  function boot() {
    initStars();
    initDust();
    initClock();
    initMusic();
    initOpening();
    initShare();
    initPrint();
    initReplay();

    if (window.location.hash === "#letter") {
      window.requestAnimationFrame(() => {
        state.opening = false;
        showLetter();
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
