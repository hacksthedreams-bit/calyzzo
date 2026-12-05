/* ============================================================
   Calyzzo — main.js
   Archetype 02 · Editorial Dark Warm · Gold Palette
   v=20261030
   ============================================================ */
(function () {
  "use strict";

  var BRAND = window.__BRAND__ || {};

  /* ---------- safe() wrapper ---------- */
  function safe(name, fn) {
    try { fn(); }
    catch (e) { console.warn("[Calyzzo] " + name + " failed:", e); }
  }

  /* ---------- helpers ---------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.from((ctx || document).querySelectorAll(sel)); }
  function raf(fn) { requestAnimationFrame(fn); }

  // Visitors who asked the OS for less motion get none of the JS-driven effects.
  var REDUCE = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  function scrollBehavior() { return REDUCE ? "auto" : "smooth"; }
  function focusTarget(el) {
    if (!el) return;
    if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
    try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
  }

  var MONTHS_ES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  var DAYS_ES = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
  function longDate(iso) {
    var p = iso.split("-");
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return DAYS_ES[d.getDay()] + " " + d.getDate() + " de " + MONTHS_ES[d.getMonth()] + " de " + d.getFullYear();
  }

  /* ============================================================
     1. SPLASH LOADER — double safety net
     ============================================================ */
  safe("splash", function () {
    var splash = $("[data-splash]");
    var root = document.documentElement;
    if (!splash) { root.classList.add("is-ready"); return; }

    var seen = false;
    try { seen = sessionStorage.getItem("calyzzo-splash") === "1"; } catch (e) {}
    if (seen || REDUCE) {
      splash.style.display = "none";
      root.classList.add("is-ready");
      document.body.classList.add("loaded");
      return;
    }

    var bar = $("[data-splash-bar]", splash);
    var count = $("[data-splash-count]", splash);
    var started = performance.now();
    // Phones (same test as the hero video choice) get a shorter brand moment: less waiting on a small screen.
    var smallScreen = Math.min(window.innerWidth, window.innerHeight) <= 560 || window.innerWidth <= 720;
    var MIN_MS = smallScreen ? 1200 : 2300;
    var loaded = false;
    var done = false;
    var shown = 0;

    function paint(v) {
      if (bar) bar.style.transform = "scaleX(" + (v / 100) + ")";
      if (count) count.textContent = Math.round(v);
    }

    function leave() {
      if (done) return;
      done = true;
      try { sessionStorage.setItem("calyzzo-splash", "1"); } catch (e) {}
      paint(100);
      splash.classList.add("is-out");
      // Curtains start opening; hero entrance starts with them.
      setTimeout(function () { root.classList.add("is-ready"); }, 350);
      setTimeout(function () {
        splash.style.display = "none";
        document.body.classList.add("loaded");
      }, 1700);
    }

    // Fake-but-honest progress: eases toward 92% by MIN_MS, jumps to 100% on load.
    function tick(now) {
      if (done) return;
      var t = Math.min((now - started) / MIN_MS, 1);
      var target = loaded ? 100 : 92 * (1 - Math.pow(1 - t, 3));
      shown += (target - shown) * 0.18;
      paint(shown);
      if (loaded && t >= 1 && shown > 99) { leave(); return; }
      raf(tick);
    }
    raf(tick);

    // "Ready" means more than the load event: window loaded, fonts settled, hero photo decoded.
    var winLoad = new Promise(function (res) {
      if (document.readyState === "complete") res(); else window.addEventListener("load", function () { res(); });
    });
    var fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready.catch(function () {}) : Promise.resolve();
    var heroImg = $(".hero-bg");
    var heroReady = (heroImg && heroImg.decode) ? heroImg.decode().catch(function () {}) : Promise.resolve();
    Promise.all([winLoad, fontsReady, heroReady]).then(function () { loaded = true; });

    // Safety nets: never trap the visitor behind the curtain.
    setTimeout(leave, 5200);
  });

  /* ============================================================
     2. NAV — sticky + mobile toggle
     ============================================================ */
  safe("nav", function () {
    var nav = $(".nav");
    var toggle = $(".nav-toggle");
    var mobile = $(".nav-mobile");
    if (!nav) return;

    // Sticky shrink on scroll
    var lastY = 0;
    function onScroll() {
      var y = window.scrollY;
      if (y > 60) nav.classList.add("is-scrolled");
      else nav.classList.remove("is-scrolled");

      // Hide on a deliberate scroll down, return on any scroll up.
      var menuOpen = toggle && toggle.getAttribute("aria-expanded") === "true";
      if (!menuOpen && y > 500 && y > lastY + 6) nav.classList.add("is-hidden");
      else if (y < lastY - 4 || y <= 500 || menuOpen) nav.classList.remove("is-hidden");
      lastY = y;
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // Mobile menu — one setOpen() drives button, panel, inert and scroll lock
    // together so they can never drift apart (gotcha A.16).
    if (toggle && mobile) {
      var setOpen = function (open) {
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        toggle.classList.toggle("is-open", open);
        mobile.classList.toggle("is-open", open);
        mobile.setAttribute("aria-hidden", open ? "false" : "true");
        mobile.inert = !open;
        document.body.style.overflow = open ? "hidden" : "";
        if (open) {
          var firstLink = $("a", mobile);
          if (firstLink) setTimeout(function () { firstLink.focus(); }, 120);
        }
      };

      toggle.addEventListener("click", function () {
        setOpen(toggle.getAttribute("aria-expanded") !== "true");
      });
      $$("a", mobile).forEach(function (a) {
        a.addEventListener("click", function () { setOpen(false); });
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
          setOpen(false);
          toggle.focus();
        }
      });
    }

    // Smooth scroll for anchor links
    $$('a[href^="#"]').forEach(function (a) {
      a.addEventListener("click", function (e) {
        var id = a.getAttribute("href");
        if (id.length <= 1) return;
        var target = $(id);
        if (target) {
          e.preventDefault();
          var top = target.getBoundingClientRect().top + window.scrollY - 80;
          window.scrollTo({ top: top, behavior: scrollBehavior() });
          focusTarget(target);
        }
      });
    });
  });

  /* ============================================================
     3. REVEAL — IntersectionObserver with safety net
     ============================================================ */
  safe("reveal", function () {
    var reveals = $$(".reveal");
    if (!reveals.length) return;

    if ("IntersectionObserver" in window) {
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.01, rootMargin: "0px 0px -24px 0px" });

      reveals.forEach(function (el) { obs.observe(el); });

      // 6-second safety net
      setTimeout(function () {
        reveals.forEach(function (el) {
          if (!el.classList.contains("is-visible")) {
            el.classList.add("is-visible");
          }
        });
      }, 6000);
    } else {
      // No IO support — show all
      reveals.forEach(function (el) { el.classList.add("is-visible"); });
    }
  });

  /* ============================================================
     3b. TEXT SPLITTING + CLIP REVEALS
     Structure-preserving: walks child nodes so <em> and <br> survive
     (a flat innerText split would destroy them — gotcha A.4).
     Hidden states are CSS (html.js + .is-split); release is an
     IntersectionObserver class, not a GSAP tween, so a stalled
     ticker can never leave a title invisible.
     ============================================================ */
  safe("text-split", function () {
    function wrapWords(node, state, masked) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            var inner = document.createElement("span");
            inner.textContent = part;
            if (masked) {
              inner.className = "wi";
              inner.style.setProperty("--i", state.i++);
              var outer = document.createElement("span");
              outer.className = "w";
              outer.appendChild(inner);
              frag.appendChild(outer);
            } else {
              inner.className = "sw";
              frag.appendChild(inner);
            }
          });
          child.parentNode.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.tagName !== "BR") {
          wrapWords(child, state, masked);
        }
      });
    }

    var titles = $$("[data-split-title]");
    titles.forEach(function (t) { wrapWords(t, { i: 0 }, true); t.classList.add("is-split"); });

    $$("[data-scrub-words]").forEach(function (p) { wrapWords(p, { i: 0 }, false); p.classList.add("is-scrub"); });

    // Footer wordmark: per-letter, same restore-safe pattern.
    var mark = $("[data-wordmark]");
    if (mark) {
      var letters = mark.textContent.trim().split("");
      mark.textContent = "";
      letters.forEach(function (ch, i) {
        var s = document.createElement("span");
        s.className = "ch"; s.textContent = ch; s.style.setProperty("--i", i);
        mark.appendChild(s);
      });
      mark.classList.add("is-split");
    }

    var targets = titles.concat($$("[data-clip]"), mark ? [mark] : []);
    if (!targets.length) return;

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
        });
      }, { threshold: 0.01, rootMargin: "0px 0px 4% 0px" });
      targets.forEach(function (el) { io.observe(el); });
    } else {
      targets.forEach(function (el) { el.classList.add("is-in"); });
    }

    // Safety net: anything the visitor has already scrolled to (or past) but
    // the observer somehow missed gets released. Elements still below the fold
    // keep their entrance for when they actually arrive.
    function sweep() {
      targets.forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("is-in");
      });
    }
    setTimeout(sweep, 6000);
    window.addEventListener("scroll", function () { clearTimeout(sweep.t); sweep.t = setTimeout(sweep, 1200); }, { passive: true });
  });

  /* ============================================================
     4. Scroll effects.
     GSAP + ScrollTrigger (~110 KB) only drive the desktop pinned showcase and
     the gallery parallax, so they are fetched on wide screens only (see
     "gsap-load" below). Everything phones need (swipe strip, word scrub) is
     plain JS and works without them.
     ============================================================ */

  /* --- 4a. Showcase parts shared by the swipe (no GSAP) and pinned (GSAP) modes --- */
  var showcaseParts;
  function showcase() {
    if (showcaseParts !== undefined) return showcaseParts;
    var section = $("#servicios");
    var wrapper = $("[data-showcase]");
    var track = $("[data-showcase-track]");
    if (!section || !wrapper || !track) { showcaseParts = null; return null; }
    var bar = $("[data-showcase-progress]");
    var idx = $("[data-showcase-index]");
    var cards = $$(".showcase-card", track);
    function pad2(n) { return n < 10 ? "0" + n : "" + n; }
    function setProgress(p) {
      if (bar) bar.style.transform = "scaleX(" + Math.max(0, Math.min(1, p)) + ")";
      if (idx && cards.length) idx.textContent = pad2(Math.min(cards.length, Math.round(p * (cards.length - 1)) + 1));
    }
    setProgress(0);
    showcaseParts = { section: section, wrapper: wrapper, track: track, setProgress: setProgress };
    return showcaseParts;
  }

  // Phones / tablets (and reduced motion): native swipe, progress follows scrollLeft.
  // Re-evaluated on every breakpoint change so rotating a tablet or resizing a
  // window never leaves the section in the wrong mode.
  safe("showcase-swipe", function () {
    var s = showcase();
    if (!s || !window.matchMedia) return;
    var wrapper = s.wrapper;
    var mq = window.matchMedia("(max-width: 959px), (prefers-reduced-motion: reduce)");
    var on = false;
    function onScroll() {
      var max = wrapper.scrollWidth - wrapper.clientWidth;
      s.setProgress(max > 0 ? wrapper.scrollLeft / max : 0);
    }
    function apply() {
      if (mq.matches && !on) {
        wrapper.addEventListener("scroll", onScroll, { passive: true });
        // a swipeable strip must also be reachable (and scrollable) with the keyboard
        wrapper.setAttribute("tabindex", "0");
        wrapper.setAttribute("role", "region");
        wrapper.setAttribute("aria-label", "Servicios: desliza para ver más");
        on = true;
        onScroll();
      } else if (!mq.matches && on) {
        wrapper.removeEventListener("scroll", onScroll);
        wrapper.removeAttribute("tabindex"); wrapper.removeAttribute("role"); wrapper.removeAttribute("aria-label");
        on = false;
      }
    }
    apply();
    if (mq.addEventListener) mq.addEventListener("change", apply); else if (mq.addListener) mq.addListener(apply);
  });

  /* --- 4b. Paragraph words light up as you read (plain JS, all screens) ---
     Same maths the old ScrollTrigger scrub used: the window runs from "top at
     82% of the viewport" to "bottom at 48%", words fade .6 → 1 staggered by .12
     over a .5 tween. */
  safe("scrub-words", function () {
    if (REDUCE) return;
    var items = $$("[data-scrub-words]").map(function (p) {
      return { p: p, words: $$(".sw", p), last: -1 };
    }).filter(function (it) { return it.words.length; });
    if (!items.length) return;

    var DUR = 0.5, STEP = 0.12, queued = false;
    function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function update() {
      queued = false;
      var vh = window.innerHeight;
      items.forEach(function (it) {
        var r = it.p.getBoundingClientRect();
        var total = r.height + vh * 0.34;                 // scroll distance of the window
        var prog = clamp01((vh * 0.82 - r.top) / total);
        if (prog === it.last) return;
        it.last = prog;
        var t = prog * (DUR + STEP * (it.words.length - 1));
        it.words.forEach(function (w, i) {
          w.style.opacity = (0.6 + 0.4 * clamp01((t - STEP * i) / DUR)).toFixed(3);
        });
      });
    }
    function queue() { if (!queued) { queued = true; requestAnimationFrame(update); } }
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", function () { items.forEach(function (it) { it.last = -1; }); queue(); });
    window.addEventListener("load", queue);
    update();
  });

  /* --- 4c. GSAP part: pinned showcase + gallery parallax (wide screens only) --- */
  function initGsap() {
  safe("gsap-init", function () {
    if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") return;
    gsap.registerPlugin(ScrollTrigger);

    // Pinned horizontal scroll. Hero entrance is pure CSS (html.is-ready), so no GSAP ticker dependency.
    safe("showcase-scroll", function () {
      var s = showcase();
      if (!s) return;
      var section = s.section, wrapper = s.wrapper, track = s.track, setProgress = s.setProgress;

      var mm = gsap.matchMedia();

      // Desktop: pinned horizontal journey with inner-image parallax.
      mm.add("(min-width: 960px) and (prefers-reduced-motion: no-preference)", function () {
        function distance() { return Math.max(0, track.scrollWidth - wrapper.offsetWidth); }

        var hTween = gsap.to(track, {
          x: function () { return -distance(); },
          ease: "none",
          scrollTrigger: {
            trigger: section,
            pin: true,
            scrub: 1,
            anticipatePin: 1,
            end: function () { return "+=" + distance(); },
            invalidateOnRefresh: true,
            onUpdate: function (self) { setProgress(self.progress); }
          }
        });

        return function () { setProgress(0); };
      });
    });

    /* --- 4b. Scroll-scrubbed image parallax (drives --py on [data-parallax]) --- */
    // Only on big screens with a pointer: phones and tablets skip 12 scrubbed triggers (smoother scrolling, less battery).
    safe("parallax", function () {
      if (REDUCE) return;
      gsap.matchMedia().add("(min-width: 960px) and (hover: hover)", function () {
        $$("[data-parallax]").forEach(function (img) {
          var wrap = img.closest("[data-parallax-wrap]") || img.parentElement;
          gsap.fromTo(img, { "--py": "-7%" }, {
            "--py": "7%", ease: "none",
            scrollTrigger: { trigger: wrap, start: "top bottom", end: "bottom top", scrub: true }
          });
        });
      });
    });

    // Late-loading images change layout; re-measure every trigger once all is in.
    // (GSAP arrives after the page's own load event on slow connections, so also refresh now.)
    if (document.readyState === "complete") ScrollTrigger.refresh();
    else window.addEventListener("load", function () { ScrollTrigger.refresh(); });
  });
  }

  safe("gsap-load", function () {
    if (REDUCE || !window.matchMedia) return;   // reduced motion: no pin, no parallax, nothing to load
    var wide = window.matchMedia("(min-width: 960px)");
    var started = false;
    function load() {
      if (started) return;
      started = true;
      // async=false keeps execution order: gsap first, then ScrollTrigger (whose onload starts everything)
      ["gsap", "ScrollTrigger"].forEach(function (name) {
        var s = document.createElement("script");
        s.src = "lib/" + name + ".min.js?v=3.13.0";
        s.async = false;
        if (name === "ScrollTrigger") s.onload = initGsap;
        document.head.appendChild(s);
      });
    }
    if (wide.matches) load();
    else if (wide.addEventListener) wide.addEventListener("change", function () { if (wide.matches) load(); });
  });

  /* ============================================================
     5. TILT 3D EFFECT — 7° max with radial halo
     ============================================================ */
  safe("tilt", function () {
    var cards = $$("[data-tilt]");
    if (!cards.length) return;

    // Skip on touch devices and for reduced motion
    if ("ontouchstart" in window || REDUCE) return;

    var MAX_DEG = 7;

    cards.forEach(function (card) {
      card.addEventListener("mousemove", function (e) {
        var rect = card.getBoundingClientRect();
        var x = (e.clientX - rect.left) / rect.width;
        var y = (e.clientY - rect.top) / rect.height;
        var rotY = (x - 0.5) * MAX_DEG * 2;
        var rotX = (0.5 - y) * MAX_DEG * 2;

        card.style.transform = "perspective(800px) rotateX(" + rotX + "deg) rotateY(" + rotY + "deg) scale(1.02)";

        // Radial glow following cursor
        var glow = $(".tilt-glow", card);
        if (glow) {
          glow.style.opacity = "1";
          glow.style.background = "radial-gradient(circle at " + (x * 100) + "% " + (y * 100) + "%, var(--gold-glow), transparent 60%)";
        }
      });

      card.addEventListener("mouseleave", function () {
        card.style.transform = "";
        var glow = $(".tilt-glow", card);
        if (glow) glow.style.opacity = "0";
      });
    });
  });

  /* ============================================================
     6. CALENDAR — availability with occupied dates
     ============================================================ */
  safe("calendar", function () {
    var calEl = $("[data-calendar]");
    var daysEl = $("[data-calendar-days]");
    var monthEl = $("[data-calendar-month]");
    var prevBtn = $("[data-calendar-prev]");
    var nextBtn = $("[data-calendar-next]");
    var dateInput = $("[data-calendar-input]");
    if (!calEl || !daysEl || !monthEl) return;

    var occupied = (BRAND.fechasOcupadas || []).reduce(function (acc, d) {
      acc[d] = true;
      return acc;
    }, {});

    // No real bookings loaded yet: hide the "Ocupado" legend so it doesn't imply any.
    if (!Object.keys(occupied).length) {
      var occLegend = $("[data-legend-occupied]");
      if (occLegend) occLegend.remove();
    }

    var months = [
      "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
      "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
    ];

    var today = new Date();
    var todayIndex = today.getFullYear() * 12 + today.getMonth();
    var MAX_AHEAD = 18; // how many months ahead people can browse
    var currentMonth = today.getMonth();
    var currentYear = today.getFullYear();
    var selectedDate = null;

    monthEl.setAttribute("aria-live", "polite");

    function pad(n) { return n < 10 ? "0" + n : "" + n; }
    function monthIndex() { return currentYear * 12 + currentMonth; }
    function updateNav() {
      if (prevBtn) prevBtn.disabled = monthIndex() <= todayIndex;
      if (nextBtn) nextBtn.disabled = monthIndex() >= todayIndex + MAX_AHEAD;
    }

    function render(animate, focusDate) {
      monthEl.textContent = months[currentMonth] + " " + currentYear;
      monthEl.classList.remove("swap"); void monthEl.offsetWidth; monthEl.classList.add("swap");
      daysEl.innerHTML = "";

      var first = new Date(currentYear, currentMonth, 1);
      var startDay = first.getDay() || 7; // Monday = 1
      var daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

      // Empty cells for days before the 1st
      for (var e = 1; e < startDay; e++) {
        var empty = document.createElement("span");
        empty.className = "calendar-day is-empty";
        daysEl.appendChild(empty);
      }

      var todayStr = today.getFullYear() + "-" + pad(today.getMonth() + 1) + "-" + pad(today.getDate());

      for (var d = 1; d <= daysInMonth; d++) {
        var dateStr = currentYear + "-" + pad(currentMonth + 1) + "-" + pad(d);
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "calendar-day";
        btn.textContent = d;
        var fullLabel = d + " de " + months[currentMonth].toLowerCase() + " de " + currentYear;

        var isOccupied = occupied[dateStr];
        var isPast = new Date(currentYear, currentMonth, d) < new Date(today.getFullYear(), today.getMonth(), today.getDate());
        var isSelected = selectedDate === dateStr;
        var isToday = dateStr === todayStr;

        if (animate) {
          btn.classList.add("anim-in");
          btn.style.setProperty("--i", d);
        }

        if (isOccupied) {
          btn.classList.add("is-occupied");
          btn.disabled = true;
          btn.setAttribute("aria-label", fullLabel + " — Ocupado");
        } else if (isPast) {
          btn.classList.add("is-past");
          btn.disabled = true;
          btn.setAttribute("aria-label", fullLabel + " — Fecha pasada");
        } else {
          btn.classList.add("available");
          btn.setAttribute("aria-label", fullLabel + " — Disponible");
          btn.setAttribute("aria-pressed", isSelected ? "true" : "false");
          btn.dataset.date = dateStr;
        }

        if (isSelected) {
          btn.classList.add("is-selected");
        }
        if (isToday) {
          btn.classList.add("is-today");
        }

        daysEl.appendChild(btn);
      }

      updateNav();
      if (focusDate) {
        var again = daysEl.querySelector('[data-date="' + focusDate + '"]');
        if (again) again.focus({ preventScroll: true });
      }
    }

    // Day selection (the grid is rebuilt, so focus is handed back to the chosen day)
    daysEl.addEventListener("click", function (e) {
      var btn = e.target.closest(".calendar-day.available");
      if (!btn || btn.disabled) return;

      selectedDate = btn.dataset.date;
      render(false, selectedDate);

      if (dateInput) {
        dateInput.value = longDate(selectedDate);
        dateInput.dataset.iso = selectedDate;
      }
      var chosen = $("[data-calendar-selected]", calEl);
      var chosenText = $("[data-calendar-selected-text]", calEl);
      if (chosen && chosenText) { chosenText.textContent = longDate(selectedDate); chosen.hidden = false; }
    });

    // Navigation (bounded: current month up to MAX_AHEAD months ahead)
    if (prevBtn) {
      prevBtn.addEventListener("click", function () {
        if (monthIndex() <= todayIndex) return;
        currentMonth--;
        if (currentMonth < 0) { currentMonth = 11; currentYear--; }
        render(true);
        if (prevBtn.disabled && nextBtn) nextBtn.focus();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        if (monthIndex() >= todayIndex + MAX_AHEAD) return;
        currentMonth++;
        if (currentMonth > 11) { currentMonth = 0; currentYear++; }
        render(true);
        if (nextBtn.disabled && prevBtn) prevBtn.focus();
      });
    }

    render(true);
  });

  /* ============================================================
     7. FORM — inline validation, then hand-off to WhatsApp
     The WhatsApp window is opened inside the submit gesture (popup
     blockers reject window.open from a later timeout) and the success
     state also carries an explicit button as a guaranteed fallback.
     ============================================================ */
  safe("form", function () {
    var form = $("[data-form]");
    var success = $("[data-form-success]");
    if (!form) return;

    var waNumber = ((BRAND.contact && BRAND.contact.whatsapp) || "56921944986").replace(/\D/g, "");
    var waLink = success ? $("[data-wa-link]", success) : null;
    var editBtn = success ? $("[data-form-edit]", success) : null;

    var rules = {
      "nombre": function (v) { return v.trim().length >= 2 ? "" : "Escribe tu nombre."; },
      "telefono": function (v) {
        var d = v.replace(/\D/g, "");
        if (d.length < 8 || d.length > 13 || /^(\d)\1+$/.test(d)) return "Ingresa un teléfono válido (ej: +56 9 1234 5678).";
        return "";
      },
      "email": function (v) {
        return !v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? "" : "Revisa el formato del email.";
      },
      "tipo-evento": function (v) { return v ? "" : "Elige el tipo de evento."; },
      "jornada": function (v) { return v ? "" : "Elige una jornada."; },
      "invitados": function (v) {
        if (!v) return "";
        var n = Number(v);
        if (!isFinite(n) || n < 1 || Math.floor(n) !== n) return "Ingresa un número entero de invitados (mínimo 1).";
        return n <= 100 ? "" : "La capacidad máxima es de 100 invitados.";
      }
    };

    var fields = {};
    Object.keys(rules).forEach(function (id) {
      var el = form.querySelector("#" + id);
      if (!el) return;
      if (el.tagName === "FIELDSET") {
        // a group of radio cards behaves like a single field (value, focus, errors)
        Object.defineProperty(el, "value", { get: function () { var c = el.querySelector("input:checked"); return c ? c.value : ""; } });
        el.focus = function () { var t = el.querySelector("input:checked") || el.querySelector("input"); if (t) t.focus(); };
      }
      var group = el.closest(".form-group");
      var err = document.createElement("p");
      err.className = "form-error";
      err.id = "err-" + id;
      group.appendChild(err);
      el.setAttribute("aria-describedby", err.id);
      fields[id] = { el: el, group: group, err: err };

      el.addEventListener("blur", function () { check(id); });
      el.addEventListener(el.tagName === "SELECT" ? "change" : "input", function () {
        if (group.classList.contains("has-error")) check(id);
      });
    });

    function check(id) {
      var f = fields[id];
      var msg = rules[id](f.el.value);
      f.group.classList.toggle("has-error", !!msg);
      f.err.textContent = msg;
      f.el.setAttribute("aria-invalid", msg ? "true" : "false");
      return !msg;
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();

      var firstBad = null;
      Object.keys(fields).forEach(function (id) {
        if (!check(id) && !firstBad) firstBad = fields[id].el;
      });
      if (firstBad) { firstBad.focus(); return; }

      var val = function (id) { return fields[id].el.value.trim(); };
      var tipo = fields["tipo-evento"].el;
      var jornada = fields["jornada"].el;
      var fecha = form.querySelector("#fecha");
      var mensaje = form.querySelector("#mensaje");

      var lines = [
        "Hola, me interesa cotizar un evento en Calyzzo.",
        "",
        "Nombre: " + val("nombre"),
        "Teléfono: " + val("telefono"),
        "Tipo de evento: " + tipo.options[tipo.selectedIndex].text,
        "Jornada: " + (function () { var c = jornada.querySelector("input:checked"); return c ? c.getAttribute("data-label") : ""; })()
      ];
      if (val("email")) lines.push("Email: " + val("email"));
      if (fecha && fecha.value) lines.push("Fecha: " + fecha.value);
      if (val("invitados")) lines.push("Invitados: " + val("invitados"));
      if (mensaje && mensaje.value.trim()) lines.push("Mensaje: " + mensaje.value.trim().slice(0, 600));

      var waUrl = "https://wa.me/" + waNumber + "?text=" + encodeURIComponent(lines.join("\n"));
      if (waLink) waLink.href = waUrl;

      var w = window.open(waUrl, "_blank");
      if (w) w.opener = null;

      if (success) {
        form.style.display = "none";
        success.classList.add("is-visible");
        var path = success.querySelector("path");
        if (path) path.style.animation = "drawCheck .5s var(--ease-out) .4s forwards";
        focusTarget(success);
        success.scrollIntoView({ block: "nearest", behavior: scrollBehavior() });
      }
    });

    if (editBtn) {
      editBtn.addEventListener("click", function () {
        success.classList.remove("is-visible");
        form.style.display = "";
        var n = fields["nombre"];
        if (n) n.el.focus();
      });
    }
  });

  /* ============================================================
     8. WHATSAPP FLOAT — show after scroll
     ============================================================ */
  safe("wa-float", function () {
    var btn = $("[data-whatsapp-float]");
    if (!btn) return;

    var peeked = false;
    function peek() {
      // Desktop only: unfold the label once per session so people notice it
      var canHover = window.matchMedia && window.matchMedia("(hover: hover) and (min-width: 720px)").matches;
      if (peeked || !canHover) return;
      peeked = true;
      try { if (sessionStorage.getItem("wa-peek")) return; sessionStorage.setItem("wa-peek", "1"); } catch (e) {}
      setTimeout(function () { btn.classList.add("is-peek"); }, 900);
      setTimeout(function () { btn.classList.remove("is-peek"); }, 6500);
    }

    function check() {
      if (window.scrollY > 400) {
        btn.classList.add("is-shown");
        peek();
        window.removeEventListener("scroll", check);
      }
    }
    window.addEventListener("scroll", check, { passive: true });
    check();

    // On phones the button would sit on top of the quote form, the footer and other contact buttons
    if ("IntersectionObserver" in window) {
      var away = [];
      var zones = $$("#reservas, .cta-band, .footer, .ubicacion-actions, .restaurante-strip-cta, .faq-foot");
      var io2 = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          var i = away.indexOf(e.target);
          if (e.isIntersecting && i < 0) away.push(e.target);
          else if (!e.isIntersecting && i > -1) away.splice(i, 1);
        });
        btn.classList.toggle("is-away", away.length > 0);
      }, { rootMargin: "0px 0px -10% 0px" });
      zones.forEach(function (z) { io2.observe(z); });
    }
  });

  /* ============================================================
     10. ACTIVE NAV HIGHLIGHTING
     ============================================================ */
  safe("active-nav", function () {
    var sections = $$("section[id]");
    var navLinks = $$(".nav-link");
    if (!sections.length || !navLinks.length || !("IntersectionObserver" in window)) return;

    // Geometry-based (offsetTop) breaks once GSAP wraps a pinned section in a
    // .pin-spacer; an observer on the viewport's middle band is immune to that.
    function setActive(id) {
      navLinks.forEach(function (link) {
        link.classList.toggle("active", link.getAttribute("href") === "#" + id);
      });
    }
    // When two sections touch the band at once, the one with more of itself inside wins
    var io = new IntersectionObserver(function (entries) {
      var best = null;
      entries.forEach(function (entry) {
        if (entry.isIntersecting && (!best || entry.intersectionRatio > best.intersectionRatio)) best = entry;
      });
      if (best) setActive(best.target.id);
    }, { rootMargin: "-40% 0px -45% 0px", threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] });
    sections.forEach(function (sec) { io.observe(sec); });
  });

  /* ============================================================
     11. IMAGE LAZY LOAD ENHANCEMENT
     ============================================================ */
  safe("img-load", function () {
    $$("img[loading='lazy']").forEach(function (img) {
      img.addEventListener("load", function () {
        img.classList.add("loaded");
      });
      // Already cached
      if (img.complete) img.classList.add("loaded");
    });
  });

  /* ============================================================
     12. EVENTO PANEL HOVER EFFECT
     ============================================================ */
  safe("panel-tilt", function () {
    if (REDUCE || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    var MAX = 5;

    $$("[data-tilt-soft]").forEach(function (panel) {
      panel.addEventListener("mousemove", function (e) {
        var r = panel.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width;
        var y = (e.clientY - r.top) / r.height;
        panel.style.setProperty("--ry", ((x - 0.5) * MAX * 2).toFixed(2) + "deg");
        panel.style.setProperty("--rx", ((0.5 - y) * MAX * 2).toFixed(2) + "deg");
        panel.style.setProperty("--gx", (x * 100).toFixed(1) + "%");
        panel.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
      });
      panel.addEventListener("mouseleave", function () {
        panel.style.setProperty("--rx", "0deg");
        panel.style.setProperty("--ry", "0deg");
      });
    });
  });

  /* ============================================================
     12b. SPOTLIGHT — cursor-following glow on cards
     ============================================================ */
  safe("spotlight", function () {
    if (REDUCE || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    $$("[data-spot]").forEach(function (el) {
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty("--mx", (e.clientX - r.left) + "px");
        el.style.setProperty("--my", (e.clientY - r.top) + "px");
      });
    });
  });

  /* ============================================================
     12c. MARQUEE — speed and direction react to scroll velocity
     ============================================================ */
  safe("marquee", function () {
    var track = $("[data-marquee] .marquee-track");
    if (!track || !track.getAnimations || REDUCE) return;
    var anim = track.getAnimations()[0];
    if (!anim) return;

    var lastY = window.scrollY, rate = 1, target = 1, ticking = false;
    window.addEventListener("scroll", function () {
      var dy = window.scrollY - lastY;
      lastY = window.scrollY;
      // Any scroll pushes the ticker faster; it eases back to cruising speed.
      // (Never negative: a reversed infinite CSS animation stops at t=0.)
      target = 1 + Math.min(Math.abs(dy) * 0.22, 7);
      if (!ticking) { ticking = true; raf(settle); }
    }, { passive: true });

    function settle() {
      rate += (target - rate) * 0.12;
      target += (1 - target) * 0.06;
      try { anim.updatePlaybackRate(rate); } catch (e) { anim.playbackRate = rate; }
      if (Math.abs(rate - 1) > 0.02 || Math.abs(target - 1) > 0.02) raf(settle);
      else { anim.updatePlaybackRate(1); ticking = false; }
    }
  });

  /* ============================================================
     14a. HERO PARALLAX
     ============================================================ */
  safe("hero-parallax", function () {
    if ("ontouchstart" in window || REDUCE) return;
    var bg = $(".hero-bg");
    var vid = $(".hero-video");
    var hero = $(".hero");
    var content = $(".hero-content");
    if (!bg || !hero) return;

    // Scale lives in CSS (Ken Burns drift); JS only owns vertical travel.
    var h = hero.offsetHeight, queued = false;
    function measure() { h = hero.offsetHeight; }
    function paint() {
      queued = false;
      var y = window.scrollY;
      if (y > h) return;
      bg.style.transform = "translateY(" + (y * 0.25) + "px)";
      if (vid) vid.style.transform = bg.style.transform;
      if (content) {
        content.style.transform = "translateY(" + (y * -0.12) + "px)";
        content.style.opacity = Math.max(0, 1 - (y / h) * 1.15).toFixed(3);
      }
    }
    function onScroll() { if (!queued) { queued = true; raf(paint); } }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", function () { measure(); onScroll(); });
    paint();
  });

  /* ============================================================
     14b. HERO VIDEO — venue loop. Loaded only after the page is ready,
     skipped for reduced motion / data saver, paused off-screen, user can stop it.
     ============================================================ */
  safe("hero-video", function () {
    var video = $("[data-hero-video]");
    if (!video) return;
    var toggle = $("[data-hero-video-toggle]");
    var hero = $(".hero");

    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var conn = navigator.connection || {};
    if (reduce || conn.saveData || /(^|-)(2g|3g)$/.test(conn.effectiveType || "")) return;

    var tall = window.matchMedia("(max-aspect-ratio: 1/1)");
    var userPaused = false;
    var inView = true;

    function play() {
      if (userPaused || !inView || !video.getAttribute("src")) return;
      var p = video.play();
      if (p && p.catch) p.catch(function () {});
    }
    function load() {
      // the tour is a vertical film: phones get the light 540x960 file, everything bigger the 720x1280 one
      var small = Math.min(window.innerWidth, window.innerHeight) <= 560 || window.innerWidth <= 720;
      var src = video.getAttribute(small ? "data-src-s" : "data-src-m") || video.getAttribute("data-src-m");
      if (!src || video.getAttribute("src") === src) return;
      video.classList.remove("is-playing");
      if (hero) hero.classList.remove("video-on");
      video.setAttribute("src", src);
      video.load();
      play();
    }
    function setToggle(paused) {
      if (!toggle) return;
      toggle.setAttribute("aria-pressed", paused ? "true" : "false");
      toggle.setAttribute("aria-label", paused ? "Reproducir video de fondo" : "Pausar video de fondo");
    }

    video.addEventListener("playing", function () {
      video.classList.add("is-playing");
      if (toggle) toggle.hidden = false;
      // after the fade-in, hide the still photo and stop its slow zoom
      setTimeout(function () { if (hero && video.classList.contains("is-playing")) hero.classList.add("video-on"); }, 1800);
    });
    video.addEventListener("error", function () {
      video.classList.remove("is-playing");
      if (hero) hero.classList.remove("video-on");
      if (toggle) toggle.hidden = true;
    });

    if (toggle) {
      toggle.addEventListener("click", function () {
        userPaused = !video.paused;
        if (userPaused) video.pause(); else play();
        setToggle(userPaused);
      });
    }

    if ("IntersectionObserver" in window && hero) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        if (inView) play(); else video.pause();
      }, { threshold: 0.05 }).observe(hero);
    }

    if (tall.addEventListener) tall.addEventListener("change", load);
    document.addEventListener("visibilitychange", function () { if (document.hidden) video.pause(); else play(); });

    function start() { if (window.requestIdleCallback) window.requestIdleCallback(load, { timeout: 1800 }); else setTimeout(load, 600); }
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start);
  });

  /* ============================================================
     14. SCROLL PROGRESS BAR
     ============================================================ */
  safe("scroll-progress", function () {
    var bar = $("[data-scroll-progress-bar]");
    if (!bar) return;

    var doc = document.documentElement;
    var max = 1, queued = false;
    function measure() { max = Math.max(1, doc.scrollHeight - doc.clientHeight); }
    function paint() { queued = false; bar.style.transform = "scaleX(" + Math.min(1, window.scrollY / max).toFixed(4) + ")"; }
    function update() { if (!queued) { queued = true; raf(paint); } }
    function remeasure() { measure(); update(); }
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", remeasure);
    window.addEventListener("load", remeasure);
    if ("ResizeObserver" in window) { try { new ResizeObserver(remeasure).observe(document.body); } catch (e) {} }
    remeasure();
  });

  /* ============================================================
     15. SECTION NAV — abre/cierra categorías al navegar
     ============================================================ */
  safe("section-nav", function () {
    var nav = $("[data-section-nav]");
    if (!nav) return;

    var links = $$("[data-section-nav-link]", nav);
    if (!links.length) return;

    var map = {};
    links.forEach(function (a) {
      var id = a.getAttribute("data-section-nav-link");
      var section = document.getElementById(id);
      if (section) map[id] = { link: a, li: a.closest("li") };
    });

    function setActive(id) {
      links.forEach(function (a) {
        var entry = map[a.getAttribute("data-section-nav-link")];
        if (!entry) return;
        entry.li.classList.toggle("is-active", a.getAttribute("data-section-nav-link") === id);
      });
    }

    if ("IntersectionObserver" in window) {
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      }, { rootMargin: "-45% 0px -45% 0px", threshold: 0 });

      Object.keys(map).forEach(function (id) {
        obs.observe(document.getElementById(id));
      });
    }
  });

  /* ============================================================
     16. STAT COUNTERS — count-up on scroll into view
     ============================================================ */
  safe("stat-counters", function () {
    var nums = $$("[data-count-to]");
    if (!nums.length) return;
    if (REDUCE) return; // the final numbers are already in the HTML
    nums.forEach(function (el) {
      el.textContent = (0).toFixed(parseInt(el.getAttribute("data-count-decimals") || "0", 10)) + (el.getAttribute("data-count-suffix") || "");
    });

    function animate(el) {
      var to = parseFloat(el.getAttribute("data-count-to"));
      var decimals = parseInt(el.getAttribute("data-count-decimals") || "0", 10);
      var suffix = el.getAttribute("data-count-suffix") || "";
      var start = null;
      var duration = 1400;

      function step(ts) {
        if (!start) start = ts;
        var progress = Math.min((ts - start) / duration, 1);
        var eased = 1 - Math.pow(1 - progress, 3);
        var current = to * eased;
        el.textContent = current.toFixed(decimals) + suffix;
        if (progress < 1) raf(step);
      }
      raf(step);
    }

    if ("IntersectionObserver" in window) {
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animate(entry.target);
            obs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.5 });
      nums.forEach(function (el) { obs.observe(el); });
    } else {
      nums.forEach(animate);
    }
  });

  /* ============================================================
     17. MAGNETIC BUTTONS — subtle cursor-follow on primary CTAs
     ============================================================ */
  safe("magnetic-buttons", function () {
    if ("ontouchstart" in window || REDUCE) return;
    var MAX_PULL = 8;

    $$("[data-magnetic]").forEach(function (btn) {
      btn.addEventListener("mousemove", function (e) {
        var rect = btn.getBoundingClientRect();
        var x = (e.clientX - rect.left) / rect.width - 0.5;
        var y = (e.clientY - rect.top) / rect.height - 0.5;
        btn.style.transform = "translate(" + (x * MAX_PULL) + "px, " + (y * MAX_PULL) + "px)";
      });
      btn.addEventListener("mouseleave", function () {
        btn.style.transform = "";
      });
    });
  });

  /* ============================================================
     19b. MAP — Google Maps loads only after the visitor asks for it
     (no third-party request or cookies until then)
     ============================================================ */
  safe("map-embed", function () {
    var card = $("[data-map]");
    var btn = card && $("[data-map-load]", card);
    if (!card || !btn) return;
    btn.addEventListener("click", function () {
      if (card.classList.contains("is-loading")) return;
      card.classList.add("is-loading");
      btn.textContent = "Cargando mapa…";
      var frame = document.createElement("iframe");
      frame.src = card.getAttribute("data-map-src");
      frame.title = "Mapa de Calyzzo en Batuco";
      frame.loading = "lazy";
      frame.referrerPolicy = "no-referrer-when-downgrade";
      frame.setAttribute("allowfullscreen", "");
      frame.addEventListener("load", function () {
        // Let the tiles paint before the placeholder steps aside
        setTimeout(function () { card.classList.add("is-loaded"); }, 2800);
      });
      card.appendChild(frame);
      // If the load event never arrives, show whatever the frame has anyway
      setTimeout(function () { card.classList.add("is-loaded"); }, 8000);
    });
  });

  /* ============================================================
     20. EDITORIAL KICKER NUMBERS — "01 ——— Nosotros"
     ============================================================ */
  safe("kicker-numbers", function () {
    var order = ["concepto", "servicios", "eventos", "amenidades", "quincho", "horarios", "proceso", "reservas", "galeria", "ubicacion", "faq"];
    order.forEach(function (id, i) {
      var section = document.getElementById(id);
      var kicker = section && $(".kicker", section);
      if (!kicker) return;
      var n = document.createElement("span");
      n.className = "kicker-num";
      n.setAttribute("aria-hidden", "true");
      n.textContent = (i + 1 < 10 ? "0" : "") + (i + 1);
      kicker.insertBefore(n, kicker.firstChild);
    });
  });

  /* ============================================================
     21. BACK TO TOP — with scroll-progress ring
     ============================================================ */
  safe("to-top", function () {
    var btn = $("[data-to-top]");
    var bar = $("[data-to-top-bar]");
    if (!btn) return;
    var C = 138.23;
    var ticking = false;

    function update() {
      ticking = false;
      var doc = document.documentElement;
      var max = doc.scrollHeight - doc.clientHeight;
      var p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      if (bar) bar.style.strokeDashoffset = (C * (1 - p)).toFixed(2);
      btn.classList.toggle("is-visible", window.scrollY > 900);
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; raf(update); }
    }, { passive: true });
    update();

    btn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: scrollBehavior() });
    });
  });

  /* ============================================================
     13. GALERIA LIGHTBOX — prev/next, counter, keyboard, crossfade
     ============================================================ */
  safe("lightbox", function () {
    var tiles = $$("[data-lb-group]");
    if (!tiles.length) return;
    var group = [];   // the tiles of the set that is currently open

    var lightbox = document.createElement("div");
    lightbox.className = "lightbox";
    lightbox.setAttribute("role", "dialog");
    lightbox.setAttribute("aria-modal", "true");
    lightbox.setAttribute("aria-label", "Galería de imágenes");
    lightbox.setAttribute("aria-hidden", "true");
    lightbox.inert = true;
    lightbox.innerHTML =
      '<div class="lightbox-backdrop"></div>' +
      '<button type="button" class="lightbox-nav lightbox-prev" aria-label="Imagen anterior">&#8249;</button>' +
      '<button type="button" class="lightbox-nav lightbox-next" aria-label="Imagen siguiente">&#8250;</button>' +
      '<div class="lightbox-content"><img class="lightbox-img" alt=""><button type="button" class="lightbox-close" aria-label="Cerrar">&times;</button>' +
      '<div class="lightbox-card" hidden><p class="lightbox-eyebrow"></p><h3 class="lightbox-title"></h3><p class="lightbox-copy"></p>' +
      '<a class="btn btn-primary lightbox-cta" href="#reservas"><span></span><svg class="ico" aria-hidden="true"><use href="#i-arrow-right"/></svg></a></div></div>' +
      '<p class="lightbox-count" aria-live="polite"></p>';
    document.body.appendChild(lightbox);

    var lbImg = $(".lightbox-img", lightbox);
    var lbClose = $(".lightbox-close", lightbox);
    var lbBackdrop = $(".lightbox-backdrop", lightbox);
    var lbPrev = $(".lightbox-prev", lightbox);
    var lbNext = $(".lightbox-next", lightbox);
    var lbCount = $(".lightbox-count", lightbox);
    var lbCard = $(".lightbox-card", lightbox);
    var lbEyebrow = $(".lightbox-eyebrow", lightbox);
    var lbTitle = $(".lightbox-title", lightbox);
    var lbCopy = $(".lightbox-copy", lightbox);
    var lbCta = $(".lightbox-cta", lightbox);
    var lbCtaText = $("span", lbCta);
    var current = 0;
    var opener = null;

    // Everything behind the dialog is switched off while it is open.
    var behind = [$("main"), $(".nav"), $(".footer"), $("[data-to-top]"), $("aside"), $("[data-section-nav]")];
    function setBehindInert(on) { behind.forEach(function (el) { if (el) el.inert = on; }); }

    function pad2(n) { return n < 10 ? "0" + n : "" + n; }
    function imgOf(tile) { return $("img", tile); }

    function show(i, instant) {
      current = (i + group.length) % group.length;
      var tile = group[current];
      var img = imgOf(tile);
      var src = img.src;
      var cap = tile.getAttribute("data-caption");
      lbCount.textContent = pad2(current + 1) + " / " + pad2(group.length);
      var title = tile.getAttribute("data-title");
      var fillCard = function () {
        if (!title) { lbCard.hidden = true; return; }
        lbEyebrow.textContent = cap || "";
        lbTitle.textContent = title;
        lbCopy.textContent = tile.getAttribute("data-copy") || "";
        lbCtaText.textContent = tile.getAttribute("data-cta") || "Cotiza ya";
        lbCard.hidden = false;
      };
      // warm the neighbours so next/prev feel instant
      [current + 1, current - 1].forEach(function (k) {
        var n = imgOf(group[(k + group.length) % group.length]); if (n) { var p = new Image(); p.src = n.src; }
      });
      if (instant) { lbImg.src = src; lbImg.alt = img.alt || ""; fillCard(); return; }
      lbImg.classList.add("is-swapping");
      lbCard.classList.add("is-swapping");
      setTimeout(function () {
        lbImg.src = src;
        lbImg.alt = img.alt || "";
        fillCard();
        lbImg.classList.remove("is-swapping");
        lbCard.classList.remove("is-swapping");
      }, 260);
    }

    function open(tile) {
      var name = tile.getAttribute("data-lb-group");
      group = tiles.filter(function (t) { return t.getAttribute("data-lb-group") === name && !t.hidden; });
      opener = tile;
      show(Math.max(0, group.indexOf(tile)), true);
      setBehindInert(true);
      lightbox.inert = false;
      lightbox.classList.add("is-open");
      lightbox.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      lbClose.focus({ preventScroll: true });
    }

    function close() {
      lightbox.classList.remove("is-open");
      lightbox.setAttribute("aria-hidden", "true");
      lightbox.inert = true;
      setBehindInert(false);
      document.body.style.overflow = "";
      if (opener && opener.focus) opener.focus({ preventScroll: true });
    }

    // Each tile is a real, keyboard-operable button
    tiles.forEach(function (tile) {
      var img = imgOf(tile);
      tile.setAttribute("role", "button");
      tile.setAttribute("tabindex", "0");
      tile.setAttribute("aria-label", "Ampliar foto: " + ((img && img.alt) || "galería"));
      tile.addEventListener("click", function () { open(tile); });
      tile.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(tile); }
      });
    });

    lbClose.addEventListener("click", close);
    lbBackdrop.addEventListener("click", close);
    // The call to action closes the gallery and glides to the quote form
    lbCta.addEventListener("click", function (e) {
      e.preventDefault();
      var target = $("#reservas");
      opener = null;
      close();
      if (!target) return;
      setTimeout(function () {
        window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - 80, behavior: scrollBehavior() });
        focusTarget(target);
      }, 120);
    });
    lbPrev.addEventListener("click", function () { show(current - 1); });
    lbNext.addEventListener("click", function () { show(current + 1); });
    document.addEventListener("keydown", function (e) {
      if (!lightbox.classList.contains("is-open")) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") show(current - 1);
      else if (e.key === "ArrowRight") show(current + 1);
    });

    // Focus stays inside the dialog (prev -> next -> close -> prev ...)
    lightbox.addEventListener("keydown", function (e) {
      if (e.key !== "Tab") return;
      var last = lbCard.hidden ? lbClose : lbCta;
      if (e.shiftKey && document.activeElement === lbPrev) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); lbPrev.focus(); }
    });

    // Swipe on touch screens
    var sx = null;
    lightbox.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lightbox.addEventListener("touchend", function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
      sx = null;
    }, { passive: true });
  });

  /* ============================================================
     13a. PRIVACY POLICY — collapsed, opens from any link that points to it
     ============================================================ */
  safe("privacy-open", function () {
    var box = $("[data-privacy]");
    if (!box) return;
    function open() { box.open = true; }
    $$('a[href="#privacidad"]').forEach(function (a) { a.addEventListener("click", open); });
    if (location.hash === "#privacidad") open();
  });

  /* ============================================================
     13b. QUINCHO — category filter for the photo grid
     ============================================================ */
  safe("quincho-filter", function () {
    var box = $("[data-quincho]");
    if (!box) return;
    var chips = $$("[data-filter]", box);
    var items = $$(".quincho-item", box);
    var status = $("[data-quincho-status]", box);

    function apply(cat) {
      var shown = 0;
      items.forEach(function (it) {
        var on = cat === "todo" || it.getAttribute("data-cat") === cat;
        it.hidden = !on;
        if (!on) return;
        it.style.setProperty("--k", shown);
        it.classList.add("is-visible");
        it.classList.remove("is-shuffle");
        void it.offsetWidth;                       // restart the entrance animation
        it.classList.add("is-shuffle");
        shown++;
      });
      chips.forEach(function (c) { c.setAttribute("aria-pressed", c.getAttribute("data-filter") === cat ? "true" : "false"); });
      if (status) status.textContent = shown + (shown === 1 ? " foto" : " fotos") + " en esta categoría";
    }

    chips.forEach(function (c) {
      c.addEventListener("click", function () { apply(c.getAttribute("data-filter")); });
    });
  });

  /* ============================================================
     18. CUSTOM CURSOR — dot + trailing ring (fine pointers only)
     Invisible until the first real mousemove, so it can never
     sit at (0,0) on load (gotcha A.3).
     ============================================================ */
  safe("cursor", function () {
    if (REDUCE || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    var el = document.createElement("div");
    el.className = "cursor";
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = '<div class="cursor-dot"></div><div class="cursor-ring"><span class="cursor-label"></span></div>';
    document.body.appendChild(el);

    var dot = $(".cursor-dot", el);
    var ring = $(".cursor-ring", el);
    var label = $(".cursor-label", el);
    var mx = 0, my = 0, rx = 0, ry = 0, seen = false, running = false;

    function loop() {
      rx += (mx - rx) * 0.2;
      ry += (my - ry) * 0.2;
      ring.style.transform = "translate3d(" + rx.toFixed(1) + "px," + ry.toFixed(1) + "px,0)";
      if (Math.abs(mx - rx) > 0.1 || Math.abs(my - ry) > 0.1) raf(loop);
      else running = false;
    }

    document.addEventListener("mousemove", function (e) {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = "translate3d(" + mx + "px," + my + "px,0)";
      if (!seen) {
        seen = true; rx = mx; ry = my;
        el.classList.add("is-active");
        document.documentElement.classList.add("has-cursor");
      }
      if (!running) { running = true; raf(loop); }
    }, { passive: true });

    document.addEventListener("mouseover", function (e) {
      var t = e.target.closest ? e.target.closest("a, button, [data-cursor], .btn, label, .calendar-day") : null;
      var field = e.target.closest ? e.target.closest("input, textarea, select") : null;
      el.classList.toggle("is-hidden-over", !!field);
      var txt = t && t.getAttribute("data-cursor");
      label.textContent = txt || "";
      el.classList.toggle("is-label", !!txt);
      el.classList.toggle("is-hover", !!t && !txt);
    });

    document.addEventListener("mousedown", function () { el.classList.add("is-down"); });
    document.addEventListener("mouseup", function () { el.classList.remove("is-down"); });
    document.documentElement.addEventListener("mouseleave", function () { el.classList.remove("is-active"); });
    document.documentElement.addEventListener("mouseenter", function () { if (seen) el.classList.add("is-active"); });
  });

})();
