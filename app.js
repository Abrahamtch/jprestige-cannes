import { SITE_CONFIG } from "./site.config.js";
import { Hero360Engine } from "./hero360.js";

// ============================================================================
// ÉTAT PARTAGÉ
// ============================================================================
const state = {
  vehicleId: "cayenne",
  days: 3,
  chauffeur: false,
  pickupId: "garage",
  scopeId: "cote-azur",
  scenarioId: "croisette",
  destinationId: "antibes",
  activeInspectionId: "front",
  heroAngleMode: 0,
};

const prefersReducedMotion =
  window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let lenis = null;
let garageScrollTrigger = null;

// ============================================================================
// UTILITAIRES
// ============================================================================
const getVehicle = (id) =>
  SITE_CONFIG.vehicles.find((v) => v.id === id) || SITE_CONFIG.vehicles[0];

const getPickup = (id) =>
  SITE_CONFIG.pickupPoints.find((p) => p.id === id) || SITE_CONFIG.pickupPoints[0];

const formatEuro = (amount) =>
  `${Math.round(amount).toLocaleString("fr-FR")} €`;

function formatDateFrench(isoStr) {
  if (!isoStr) return "choisir";
  const d = new Date(`${isoStr}T09:00:00`);
  if (Number.isNaN(d.getTime())) return isoStr;
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
}

function calculateVehiclePrice(vehicle, days) {
  const d = Math.max(1, Number(days) || 1);
  let total = 0;

  if (d < 7) {
    total = d * vehicle.dailyRate;
  } else if (d >= 30) {
    total = d * (vehicle.monthlyRate / 30);
  } else {
    const fullWeeks = Math.floor(d / 7);
    const remDays = d % 7;
    const weeklyDayRate = vehicle.weeklyRate / 7;
    const monthlyDayRate = vehicle.monthlyRate / 30;
    const blend = d >= 14 ? (d - 14) / 16 : 0;
    const effectiveExtraDay = weeklyDayRate * (1 - blend) + monthlyDayRate * blend;
    total = fullWeeks * vehicle.weeklyRate + remDays * effectiveExtraDay;
    total = Math.min(total, vehicle.monthlyRate);
  }

  total = Math.round(total / 10) * 10;
  const perDay = Math.round(total / d);
  return { total, perDay };
}

function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function scrollToTarget(selector) {
  const el = document.querySelector(selector);
  if (!el) return;
  if (lenis) {
    lenis.scrollTo(el, { offset: -16, duration: 1.15 });
  } else {
    el.scrollIntoView({ behavior: "smooth" });
  }
}

function preloadHeroAssets() {
  const urls = new Set();
  SITE_CONFIG.vehicles.forEach((v) => {
    urls.add(v.images.heroFront);
    urls.add(v.images.heroSide);
    urls.add(v.images.heroDetail);
    urls.add(v.images.heroLed);
  });
  // Defer non-LCP preloads cleanly to idle time
  const run = () => {
    urls.forEach((src) => {
      const img = new Image();
      img.decoding = "async";
      img.src = src;
    });
  };
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(run, { timeout: 1500 });
  } else {
    setTimeout(run, 400);
  }
}

// ============================================================================
// 1. SCROLL FLUIDE & NAVIGATION ADAPTATIVE
// ============================================================================
function initSmoothScroll() {
  if (window.gsap && window.ScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
  }

  if (window.Lenis && !prefersReducedMotion) {
    lenis = new window.Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    if (window.ScrollTrigger) {
      lenis.on("scroll", window.ScrollTrigger.update);
    }

    if (window.gsap) {
      window.gsap.ticker.add((time) => lenis.raf(time * 1000));
      window.gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (time) => {
        lenis.raf(time);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    }
  }

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (e) => {
      const href = anchor.getAttribute("href");
      if (!href || href === "#") return;
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        scrollToTarget(href);
      }
    });
  });

  if (window.ScrollTrigger) {
    window.addEventListener("load", () => window.ScrollTrigger.refresh());
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => window.ScrollTrigger.refresh());
    }
  }
}

function initAdaptiveNavbar() {
  const nav = document.getElementById("site-nav");
  const links = Array.from(document.querySelectorAll(".nav-link"));
  const sections = Array.from(
    document.querySelectorAll("section[data-nav-theme], footer[data-nav-theme]")
  );

  function updateNavAtScroll() {
    const probeY = 52;
    let currentTheme = "light";
    let activeSectionId = "accueil";

    for (const sec of sections) {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= probeY && rect.bottom >= probeY) {
        currentTheme = sec.dataset.navTheme || "light";
        if (sec.id) activeSectionId = sec.id;
        break;
      }
    }

    nav.classList.toggle("is-dark", currentTheme === "dark");

    const navMap = {
      accueil: "accueil",
      manifesto: "accueil",
      flotte: "flotte",
      usage: "flotte",
      details: "flotte",
      trajet: "trajet",
      corniche: "trajet",
      inspection: "trajet",
      tarifs: "tarifs",
      livraison: "tarifs",
      faq: "tarifs",
      reserver: "tarifs",
    };
    const mapped = navMap[activeSectionId] || "accueil";
    links.forEach((l) => l.classList.toggle("is-active", l.dataset.section === mapped));
  }

  window.addEventListener("scroll", updateNavAtScroll, { passive: true });
  if (lenis) lenis.on("scroll", updateNavAtScroll);
  updateNavAtScroll();
}

// ============================================================================
// 2. HERO STUDIO — 0 % CPU AU REPOS & TRANSITION LED
// ============================================================================
function initHero() {
  const tabsWrap = document.getElementById("hero-fleet-tabs");
  const indicator = document.getElementById("hero-fleet-indicator");
  const reserveBtn = document.getElementById("hero-reserve-btn");
  const blackout = document.getElementById("hero-blackout");
  const ledImg = document.getElementById("hero-led-img");
  const carFront = document.getElementById("hero-car-front");
  const carSide = document.getElementById("hero-car-side");
  const carDetail = document.getElementById("hero-car-detail");
  const stage = document.getElementById("hero-stage");
  const rig = document.getElementById("hero-3d-rig");
  const canvasEl = document.getElementById("hero-turntable-canvas");
  const webglEl = document.getElementById("hero-webgl-stage");
  const cue360 = document.getElementById("hero-360-label");
  const viewsBar = document.getElementById("hero-views-bar");
  const viewBtns = Array.from(document.querySelectorAll(".hero-view-btn"));

  let currentHeroMode = "studio";

  const engine360 = new Hero360Engine({
    stageEl: stage,
    rigEl: rig,
    canvasEl,
    webglContainerEl: webglEl,
    reducedMotion: prefersReducedMotion,
    onModeChange: (mode) => {
      currentHeroMode = mode;
      const isTrue360 = mode === "glb" || mode === "sequence";
      cue360.hidden = !isTrue360;
      viewsBar.hidden = isTrue360;
    },
  });

  SITE_CONFIG.vehicles.forEach((v, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    const isActive = v.id === state.vehicleId;
    btn.className = `fleet-tab${isActive ? " is-active" : ""}`;
    btn.dataset.vehicleId = v.id;
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", String(isActive));
    btn.innerHTML = `
      <div>
        <span class="fleet-tab__name">${v.name}</span>
        <span class="fleet-tab__cat">${v.category}</span>
      </div>
      <div class="fleet-tab__price">
        <span class="fleet-tab__amount">${formatEuro(v.dailyRate)}</span>
        <span class="fleet-tab__unit">par jour</span>
      </div>
    `;
    btn.addEventListener("click", () => selectHeroVehicle(v.id, true));
    tabsWrap.appendChild(btn);
  });

  // On-demand rAF loop: runs ONLY while dragging/settling -> 0% idle CPU/GPU
  let targetShift = 0;
  let currentShift = 0;
  let isDragging = false;
  let rafId = null;
  let startX = 0;
  let dragAccum = 0;

  if (!prefersReducedMotion) {
    rig.style.transform = "translate3d(0px, 0, 0) scale(1.03)";
  }

  function stepHeroRig() {
    currentShift += (targetShift - currentShift) * 0.14;
    if (!prefersReducedMotion) {
      rig.style.transform = `translate3d(${currentShift.toFixed(2)}px, 0, 0) scale(1.03)`;
    }

    if (isDragging || Math.abs(targetShift - currentShift) > 0.05) {
      rafId = requestAnimationFrame(stepHeroRig);
    } else {
      currentShift = targetShift;
      if (!prefersReducedMotion) {
        rig.style.transform = `translate3d(${currentShift.toFixed(1)}px, 0, 0) scale(1.03)`;
      }
      rafId = null;
    }
  }

  function ensureHeroTick() {
    if (rafId === null) {
      rafId = requestAnimationFrame(stepHeroRig);
    }
  }

  function loadVehicleAngles(v) {
    carFront.src = v.images.heroFront;
    carFront.alt = `${v.fullName} — trois-quarts avant`;
    carSide.src = v.images.heroSide;
    carSide.alt = `${v.fullName} — profil`;
    carDetail.src = v.images.heroDetail;
    carDetail.alt = `${v.fullName} — détail`;
  }

  function setAngleMode(mode) {
    const wrapped = ((mode % 3) + 3) % 3;
    state.heroAngleMode = wrapped;
    viewBtns.forEach((b) => {
      const active = Number(b.dataset.angle) === wrapped;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", String(active));
    });
    carFront.classList.toggle("is-visible", wrapped === 0);
    carSide.classList.toggle("is-visible", wrapped === 1);
    carDetail.classList.toggle("is-visible", wrapped === 2);
  }

  stage.addEventListener("pointerdown", (e) => {
    if (currentHeroMode !== "studio") return;
    if (e.target.closest(".hero-orbit-cue")) return;
    isDragging = true;
    startX = e.clientX;
    dragAccum = 0;
    stage.setPointerCapture(e.pointerId);
    ensureHeroTick();
  });

  stage.addEventListener("pointermove", (e) => {
    if (!isDragging || currentHeroMode !== "studio") return;
    const dx = e.clientX - startX;
    dragAccum = dx;
    targetShift = Math.max(-24, Math.min(24, dx * 0.12));
    ensureHeroTick();
  });

  const endDrag = () => {
    if (!isDragging) return;
    isDragging = false;
    // Switch view cleanly ONLY on intentional swipe release (no abrupt mid-drag snap)
    if (Math.abs(dragAccum) > 60) {
      setAngleMode(state.heroAngleMode + (dragAccum < 0 ? 1 : -1));
    }
    dragAccum = 0;
    targetShift = 0;
    ensureHeroTick();
  };
  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);

  stage.addEventListener("keydown", (e) => {
    if (currentHeroMode !== "studio") return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      setAngleMode(state.heroAngleMode + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      setAngleMode(state.heroAngleMode - 1);
    }
  });

  viewBtns.forEach((btn) => {
    btn.addEventListener("click", () => setAngleMode(Number(btn.dataset.angle)));
  });

  let t1 = null;
  let t2 = null;

  function selectHeroVehicle(vehicleId, animateFlash = true) {
    const idx = SITE_CONFIG.vehicles.findIndex((v) => v.id === vehicleId);
    if (idx === -1) return;
    const v = SITE_CONFIG.vehicles[idx];
    state.vehicleId = v.id;

    tabsWrap.querySelectorAll(".fleet-tab").forEach((t, i) => {
      const active = i === idx;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", String(active));
    });
    indicator.style.transform = `translateX(${idx * 100}%)`;
    reserveBtn.textContent = `Je réserve ${v.article} ${v.name}`;

    syncBookingFormFromState();
    if (window.__updateCockpitFuel) window.__updateCockpitFuel();

    clearTimeout(t1);
    clearTimeout(t2);

    if (animateFlash && !prefersReducedMotion) {
      ledImg.src = v.images.heroLed;
      blackout.classList.add("is-flashing");
      t1 = setTimeout(() => {
        loadVehicleAngles(v);
        setAngleMode(0);
        engine360.setVehicle(v);
        t2 = setTimeout(() => blackout.classList.remove("is-flashing"), 180);
      }, 220);
    } else {
      ledImg.src = v.images.heroLed;
      blackout.classList.remove("is-flashing");
      loadVehicleAngles(v);
      setAngleMode(0);
      engine360.setVehicle(v);
    }
  }

  reserveBtn.addEventListener("click", () => {
    syncBookingFormFromState();
    scrollToTarget("#reserver");
  });

  selectHeroVehicle(state.vehicleId, false);
  window.__selectHeroVehicleSilent = (id) => selectHeroVehicle(id, false);
}

// ============================================================================
// 3. MANIFESTE — RÉVÉLATION AU SCROLL
// ============================================================================
function initManifesto() {
  const container = document.getElementById("manifesto-text");
  container.innerHTML = SITE_CONFIG.manifesto.words
    .map((w) => `<span class="manifesto-word">${w}</span>`)
    .join("");

  const words = container.querySelectorAll(".manifesto-word");

  if (window.gsap && window.ScrollTrigger && !prefersReducedMotion) {
    window.gsap.to(words, {
      opacity: 1,
      stagger: 0.08,
      ease: "none",
      scrollTrigger: {
        trigger: "#manifesto",
        start: "top 78%",
        end: "bottom 46%",
        scrub: 0.7,
      },
    });
  } else {
    words.forEach((w) => (w.style.opacity = "1"));
  }
}

// ============================================================================
// 4. LE GARAGE AU SCROLL (DESKTOP ÉPINGLÉ / MOBILE TACTILE FLUIDE)
// ============================================================================
function initGarageScrollytelling() {
  const viewport = document.getElementById("garage-viewport");
  const pillsWrap = document.getElementById("garage-model-pills");
  const pinsOverlay = document.getElementById("garage-pins-overlay");
  const captionEl = document.getElementById("garage-caption");
  const priceEl = document.getElementById("garage-price-val");
  const takeBtn = document.getElementById("garage-take-btn");

  const doorPanel = document.getElementById("garage-door-panel");
  const doorShadow = document.getElementById("garage-door-shadow");
  const facadeRig = document.getElementById("garage-facade-rig");
  const interiorImg = document.getElementById("garage-interior-img");

  const garageVehicles = SITE_CONFIG.garageOrder.map(getVehicle);
  const stopProgressMap = { "classe-e": 0.42, "cle-cab": 0.62, cayenne: 0.80 };
  const mobileCameraTargets = {
    "classe-e": { scale: 2.0, xPercent: 48, yPercent: -6 },
    "cle-cab": { scale: 2.0, xPercent: 0, yPercent: -6 },
    cayenne: { scale: 2.0, xPercent: -48, yPercent: -6 },
    wide: { scale: 1.0, xPercent: 0, yPercent: 0 },
  };

  let isDesktopPinned = false;
  let activeGarageVehicleId = null;
  let lastPhase = "";

  function updateGarageUI(phase) {
    if (phase === lastPhase) return;
    lastPhase = phase;

    viewport.classList.toggle("is-door-closed", phase === "door");
    pinsOverlay.classList.toggle("is-visible", phase === "wide");

    pillsWrap.querySelectorAll(".garage-tab-btn").forEach((b) => {
      const active = b.dataset.stopKey === phase;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", String(active));
    });

    if (phase === "door") {
      activeGarageVehicleId = null;
      captionEl.textContent = isDesktopPinned
        ? "Derrière cette porte, les trois voitures du site. Descendez, elle se lève."
        : "Derrière cette porte, les trois voitures du site. Touchez pour entrer.";
      priceEl.textContent = "";
      takeBtn.classList.add("is-hidden");
    } else if (phase === "wide") {
      activeGarageVehicleId = null;
      captionEl.textContent = "Laquelle rentre avec vous ? Touchez-la.";
      priceEl.textContent = "";
      takeBtn.classList.add("is-hidden");
    } else {
      const v = getVehicle(phase);
      activeGarageVehicleId = v.id;
      captionEl.textContent = v.garageDescription;
      priceEl.textContent = `${formatEuro(v.dailyRate)} par jour`;
      takeBtn.textContent = `Je prends ${v.article} ${v.name}`;
      takeBtn.classList.remove("is-hidden");
    }
  }

  function jumpToGarageStop(stopKey) {
    if (isDesktopPinned && garageScrollTrigger) {
      const frac = stopProgressMap[stopKey] ?? 0.42;
      const targetScroll =
        garageScrollTrigger.start +
        (garageScrollTrigger.end - garageScrollTrigger.start) * frac;
      if (lenis) lenis.scrollTo(targetScroll, { duration: 1.05 });
      else window.scrollTo({ top: targetScroll, behavior: "smooth" });
      return;
    }

    // Tactile mobile / reduced-motion instant camera glide
    const cam = mobileCameraTargets[stopKey] || mobileCameraTargets.wide;
    if (window.gsap) {
      window.gsap.to(doorPanel, { yPercent: -102, duration: 0.45, ease: "power2.out" });
      window.gsap.to(facadeRig, { opacity: 0, duration: 0.35, ease: "power2.out" });
      window.gsap.to(interiorImg, { ...cam, duration: 0.65, ease: "power2.inOut" });
    } else {
      facadeRig.style.opacity = "0";
    }
    updateGarageUI(stopKey);
  }

  garageVehicles.forEach((v) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "garage-tab-btn";
    btn.dataset.stopKey = v.id;
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", "false");
    btn.textContent = v.name;
    btn.addEventListener("click", () => jumpToGarageStop(v.id));
    pillsWrap.appendChild(btn);
  });

  viewport.addEventListener("click", (e) => {
    if (e.target.closest(".garage-pin-tag")) return;
    if (viewport.classList.contains("is-door-closed")) {
      jumpToGarageStop("classe-e");
    }
  });

  garageVehicles.forEach((v) => {
    const pin = document.createElement("button");
    pin.type = "button";
    pin.className = "garage-pin-tag";
    pin.style.left = `${v.garagePinPosition.x}%`;
    pin.style.top = `${v.garagePinPosition.y}%`;
    pin.innerHTML = `
      <span>${v.name}</span>
      <span class="garage-pin-tag__price">${formatEuro(v.dailyRate)}</span>
    `;
    pin.addEventListener("click", () => {
      state.vehicleId = v.id;
      if (window.__selectHeroVehicleSilent) window.__selectHeroVehicleSilent(v.id);
      syncBookingFormFromState();
      scrollToTarget("#reserver");
    });
    pinsOverlay.appendChild(pin);
  });

  takeBtn.addEventListener("click", () => {
    if (activeGarageVehicleId) {
      state.vehicleId = activeGarageVehicleId;
      if (window.__selectHeroVehicleSilent) window.__selectHeroVehicleSilent(activeGarageVehicleId);
      syncBookingFormFromState();
      scrollToTarget("#reserver");
    }
  });

  if (window.gsap && window.ScrollTrigger && !prefersReducedMotion) {
    const mm = window.gsap.matchMedia();

    // Desktop & tablet landscape: full pinned mechanical door lift + 3-car camera pan
    mm.add("(min-width: 721px)", () => {
      isDesktopPinned = true;
      lastPhase = "";
      window.gsap.set(interiorImg, { scale: 1.06, xPercent: 0, yPercent: 0 });
      window.gsap.set(facadeRig, { scale: 1, opacity: 1 });
      window.gsap.set(doorPanel, { yPercent: 0 });
      window.gsap.set(doorShadow, { opacity: 1 });
      updateGarageUI("door");

      const tl = window.gsap.timeline({
        scrollTrigger: {
          trigger: "#flotte",
          start: "top top",
          end: "+=340%",
          pin: "#garage-pin",
          scrub: 0.85,
          anticipatePin: 1,
          onUpdate: (self) => {
            const p = self.progress;
            let phase = "door";
            if (p < 0.28) phase = "door";
            else if (p < 0.51) phase = "classe-e";
            else if (p < 0.71) phase = "cle-cab";
            else if (p < 0.87) phase = "cayenne";
            else phase = "wide";
            updateGarageUI(phase);
          },
        },
      });
      garageScrollTrigger = tl.scrollTrigger;

      tl.to(doorPanel, { yPercent: -102, duration: 0.22, ease: "power1.inOut" }, 0)
        .to(doorShadow, { opacity: 0, duration: 0.18, ease: "none" }, 0.06)
        .to(facadeRig, { scale: 2.75, opacity: 0, duration: 0.16, ease: "power2.in" }, 0.20)
        .to(interiorImg, { scale: 2.20, xPercent: 56, yPercent: -8, duration: 0.18, ease: "power2.inOut" }, 0.22)
        .to(interiorImg, { scale: 2.24, duration: 0.08, ease: "none" }, 0.40)
        .to(interiorImg, { scale: 2.18, xPercent: 0, yPercent: -8, duration: 0.14, ease: "power2.inOut" }, 0.48)
        .to(interiorImg, { scale: 2.23, duration: 0.07, ease: "none" }, 0.62)
        .to(interiorImg, { scale: 2.20, xPercent: -56, yPercent: -7, duration: 0.12, ease: "power2.inOut" }, 0.69)
        .to(interiorImg, { scale: 2.24, duration: 0.06, ease: "none" }, 0.81)
        .to(interiorImg, { scale: 1.0, xPercent: 0, yPercent: 0, duration: 0.13, ease: "power2.out" }, 0.87);

      return () => {
        garageScrollTrigger = null;
        isDesktopPinned = false;
      };
    });

    // Mobile: natural non-blocking scroll, smooth door reveal on entry + instant tap between cars
    mm.add("(max-width: 720px)", () => {
      isDesktopPinned = false;
      lastPhase = "";
      window.gsap.set(interiorImg, { scale: 1, xPercent: 0, yPercent: 0 });
      window.gsap.set(facadeRig, { scale: 1, opacity: 1 });
      window.gsap.set(doorPanel, { yPercent: 0 });
      updateGarageUI("door");

      const st = window.ScrollTrigger.create({
        trigger: "#flotte",
        start: "top 58%",
        once: true,
        onEnter: () => {
          window.gsap.to(doorPanel, { yPercent: -102, duration: 0.7, ease: "power2.inOut" });
          window.gsap.to(facadeRig, { opacity: 0, duration: 0.5, delay: 0.55, ease: "power2.out" });
          setTimeout(() => updateGarageUI("wide"), 750);
        },
      });
      return () => st.kill();
    });
  } else {
    facadeRig.style.display = "none";
    updateGarageUI("wide");
  }
}

// ============================================================================
// 5. SCÉNARIOS & PROFILS COTÉS
// ============================================================================
function initUsageScenarios() {
  const pillsWrap = document.getElementById("scenario-pills");
  const carImg = document.getElementById("blueprint-car-img");
  const heightLabel = document.getElementById("dim-height-label");
  const lengthLabel = document.getElementById("dim-length-label");
  const pitchEl = document.getElementById("usage-pitch");
  const ctaBtn = document.getElementById("usage-cta-btn");
  const specsList = document.getElementById("usage-specs-list");

  SITE_CONFIG.scenarios.forEach((sc) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "scenario-pill";
    btn.dataset.scenarioId = sc.id;
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", "false");
    btn.textContent = sc.label;
    btn.addEventListener("click", () => selectScenario(sc.id, true));
    pillsWrap.appendChild(btn);
  });

  function selectScenario(scenarioId, animate = true) {
    const sc = SITE_CONFIG.scenarios.find((s) => s.id === scenarioId) || SITE_CONFIG.scenarios[0];
    const v = getVehicle(sc.vehicleId);
    state.scenarioId = sc.id;

    pillsWrap.querySelectorAll(".scenario-pill").forEach((b) => {
      const active = b.dataset.scenarioId === sc.id;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", String(active));
    });

    const swapVisual = () => {
      carImg.src = v.images.profile;
      carImg.alt = `Profil ${v.fullName}`;
      lengthLabel.textContent = v.specs.length;
      heightLabel.textContent = v.specs.height;
      carImg.classList.remove("is-swapping");
    };

    if (animate && !prefersReducedMotion) {
      carImg.classList.add("is-swapping");
      setTimeout(swapVisual, 160);
    } else {
      swapVisual();
    }

    pitchEl.textContent = sc.pitch;
    ctaBtn.textContent = `Je choisis ${v.article} ${v.name} · ${formatEuro(v.dailyRate)} par jour →`;
    ctaBtn.onclick = () => {
      state.vehicleId = v.id;
      if (window.__selectHeroVehicleSilent) window.__selectHeroVehicleSilent(v.id);
      syncBookingFormFromState();
      scrollToTarget("#reserver");
    };

    specsList.innerHTML = `
      <div><dt>Puissance</dt><dd>${v.specs.power}</dd></div>
      <div><dt>Consommation mixte</dt><dd>${v.specs.consumption}</dd></div>
      <div><dt>Un plein</dt><dd>${v.specs.range}</dd></div>
      <div><dt>Boîte</dt><dd>${v.specs.gearbox}</dd></div>
      <div><dt>Coffre</dt><dd>${v.specs.trunk}</dd></div>
    `;
  }

  selectScenario(state.scenarioId, false);
}

// ============================================================================
// 6. GALERIE DÉTAILS (« APPROCHEZ-VOUS. »)
// ============================================================================
function initMacroGallery() {
  const grid = document.getElementById("macro-grid");
  grid.innerHTML = SITE_CONFIG.macros
    .map(
      (item) => `
      <figure class="macro-card">
        <div class="macro-card__media">
          <img src="${item.image}" alt="${item.vehicle}" width="1120" height="700" loading="lazy" decoding="async" />
        </div>
        <figcaption class="macro-card__caption">
          <strong>${item.vehicle}</strong> · ${item.caption}
        </figcaption>
      </figure>
    `
    )
    .join("");
}

// ============================================================================
// 7. VUE CONDUCTEUR & CONSO DYNAMIQUE SELON LA VOITURE CHOISIE
// ============================================================================
function initCockpitDestinations() {
  const pillsWrap = document.getElementById("destination-pills");
  const gpsDestName = document.getElementById("gps-dest-name");
  const gpsDistance = document.getElementById("gps-distance");
  const gpsDuration = document.getElementById("gps-duration");
  const summaryEl = document.getElementById("dest-summary");
  const fuelEl = document.getElementById("dest-fuel-value");

  SITE_CONFIG.destinations.forEach((d) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "dest-pill";
    btn.dataset.destId = d.id;
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", "false");
    btn.textContent = d.name;
    btn.addEventListener("click", () => selectDestination(d.id));
    pillsWrap.appendChild(btn);
  });

  function renderFuelForCurrentVehicle() {
    const d = SITE_CONFIG.destinations.find((item) => item.id === state.destinationId) || SITE_CONFIG.destinations[0];
    const v = getVehicle(state.vehicleId);
    const totalKm = d.isOneWay ? d.distanceKm : d.distanceKm * 2;
    const liters = (totalKm * v.consumptionL100) / 100;
    const formattedLiters = liters.toLocaleString("fr-FR", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
    const tripSuffix = d.isOneWay ? "l'aller" : "aller-retour";
    fuelEl.textContent = `${formattedLiters} L ${tripSuffix} en ${v.name}`;
  }

  function selectDestination(destId) {
    const d = SITE_CONFIG.destinations.find((item) => item.id === destId) || SITE_CONFIG.destinations[0];
    state.destinationId = d.id;

    pillsWrap.querySelectorAll(".dest-pill").forEach((b) => {
      const active = b.dataset.destId === d.id;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", String(active));
    });

    gpsDestName.textContent = d.name;
    gpsDistance.textContent = d.distance;
    gpsDuration.textContent = d.duration;
    summaryEl.textContent = d.summary;
    renderFuelForCurrentVehicle();
  }

  selectDestination(state.destinationId);
  window.__updateCockpitFuel = renderFuelForCurrentVehicle;
}

// ============================================================================
// 8. ÉTAT DES LIEUX
// ============================================================================
function initInspectionDiagram() {
  const stage = document.getElementById("topdown-stage");
  const titleEl = document.getElementById("inspection-point-title");
  const descEl = document.getElementById("inspection-point-desc");

  SITE_CONFIG.inspectionPoints.forEach((pt) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "inspection-pin";
    btn.dataset.pointId = pt.id;
    btn.dataset.side = pt.x > 60 ? "right" : "left";
    btn.style.left = `${pt.x}%`;
    btn.style.top = `${pt.y}%`;
    btn.setAttribute("aria-label", pt.label);
    btn.innerHTML = `<span class="inspection-pin__label">${pt.label}</span>`;
    btn.addEventListener("click", () => selectPoint(pt.id));
    btn.addEventListener("mouseenter", () => selectPoint(pt.id));
    stage.appendChild(btn);
  });

  function selectPoint(id) {
    const pt =
      SITE_CONFIG.inspectionPoints.find((p) => p.id === id) ||
      SITE_CONFIG.inspectionPoints[0];
    state.activeInspectionId = pt.id;
    stage.querySelectorAll(".inspection-pin").forEach((el) => {
      el.classList.toggle("is-active", el.dataset.pointId === pt.id);
    });
    titleEl.textContent = pt.label;
    descEl.textContent = pt.detail;
  }

  selectPoint(state.activeInspectionId);
}

// ============================================================================
// 9. CALCULATEUR DE TARIFS
// ============================================================================
function initPricingCalculator() {
  const slider = document.getElementById("days-slider");
  const bubble = document.getElementById("slider-bubble");
  const minusBtn = document.getElementById("days-minus");
  const plusBtn = document.getElementById("days-plus");
  const rowsWrap = document.getElementById("pricing-rows");
  const chauffeurBtn = document.getElementById("chauffeur-toggle-card");
  const chauffeurTitle = document.getElementById("chauffeur-card-title");
  const chauffeurSub = document.getElementById("chauffeur-card-sub");

  const orderedVehicles = SITE_CONFIG.garageOrder.map(getVehicle);

  rowsWrap.innerHTML = orderedVehicles
    .map(
      (v) => `
      <div class="pricing-row" data-row-vehicle="${v.id}">
        <img src="${v.images.profile}" alt="${v.fullName}" class="pricing-row__thumb" width="1344" height="756" loading="lazy" decoding="async" />
        <div class="pricing-row__name">
          <strong>${v.name}</strong>
          <span>${v.category}</span>
        </div>
        <div class="pricing-row__unit" data-unit></div>
        <div class="pricing-row__total" data-total></div>
        <button type="button" class="pricing-row__btn" data-book-vehicle="${v.id}">Réserver</button>
      </div>
    `
    )
    .join("");

  rowsWrap.querySelectorAll("[data-book-vehicle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.vehicleId = btn.dataset.bookVehicle;
      if (window.__selectHeroVehicleSilent) window.__selectHeroVehicleSilent(state.vehicleId);
      syncBookingFormFromState(true);
      scrollToTarget("#reserver");
    });
  });

  function updateCalculatorUI() {
    const d = state.days;
    const clampedSlider = Math.min(30, Math.max(1, d));
    slider.value = String(clampedSlider);
    bubble.textContent = d === 1 ? "1 jour" : `${d} jours`;

    const pct = (clampedSlider - 1) / 29;
    const thumbOffset = 9 - pct * 18;
    bubble.style.left = `calc(${(pct * 100).toFixed(2)}% + ${thumbOffset.toFixed(1)}px)`;
    slider.style.background = `linear-gradient(90deg, var(--navy) ${(pct * 100).toFixed(1)}%, rgba(17, 24, 39, 0.16) ${(pct * 100).toFixed(1)}%)`;

    const chauffeurExtra = state.chauffeur ? d * SITE_CONFIG.brand.chauffeurDailyRate : 0;

    orderedVehicles.forEach((v) => {
      const row = rowsWrap.querySelector(`[data-row-vehicle="${v.id}"]`);
      const { total, perDay } = calculateVehiclePrice(v, d);
      const grandTotal = total + chauffeurExtra;

      const unitEl = row.querySelector("[data-unit]");
      const totalEl = row.querySelector("[data-total]");

      if (d === 1) {
        unitEl.textContent = state.chauffeur ? "la journée, avec chauffeur" : "la journée";
      } else {
        unitEl.textContent = state.chauffeur
          ? `soit ${formatEuro(perDay + SITE_CONFIG.brand.chauffeurDailyRate)} par jour`
          : `soit ${formatEuro(perDay)} par jour`;
      }

      totalEl.textContent = formatEuro(grandTotal);
    });

    chauffeurBtn.classList.toggle("is-on", state.chauffeur);
    chauffeurBtn.setAttribute("aria-pressed", String(state.chauffeur));
    chauffeurTitle.textContent = state.chauffeur ? "Avec chauffeur" : "Vous prenez le volant";
    chauffeurSub.textContent = state.chauffeur
      ? `+ ${formatEuro(SITE_CONFIG.brand.chauffeurDailyRate)} par jour inclus`
      : "Touchez pour demander un chauffeur";
  }

  slider.addEventListener("input", () => {
    state.days = Number(slider.value);
    updateCalculatorUI();
    syncBookingFormFromState(true);
  });

  minusBtn.addEventListener("click", () => {
    if (state.days > 1) {
      state.days -= 1;
      updateCalculatorUI();
      syncBookingFormFromState(true);
    }
  });

  plusBtn.addEventListener("click", () => {
    if (state.days < 30) {
      state.days += 1;
      updateCalculatorUI();
      syncBookingFormFromState(true);
    }
  });

  chauffeurBtn.addEventListener("click", () => {
    state.chauffeur = !state.chauffeur;
    updateCalculatorUI();
    syncBookingFormFromState(false);
  });

  updateCalculatorUI();
  window.__refreshCalculator = updateCalculatorUI;
}

// ============================================================================
// 10. CARTE DE REMISE
// ============================================================================
function initRivieraMap() {
  const pinsWrap = document.getElementById("riviera-map-pins");
  const pillsWrap = document.getElementById("pickup-pills");
  const routeLine = document.getElementById("riviera-route-line");
  const addressEl = document.getElementById("pickup-address");
  const feeBadge = document.getElementById("pickup-fee-badge");
  const descEl = document.getElementById("pickup-desc");
  const ctaBtn = document.getElementById("pickup-cta-btn");

  const garagePt = getPickup("garage");

  SITE_CONFIG.pickupPoints.forEach((pt) => {
    const pin = document.createElement("button");
    pin.type = "button";
    pin.className = "map-pin";
    pin.dataset.pickupId = pt.id;
    pin.style.left = `${pt.mapPos.x}%`;
    pin.style.top = `${pt.mapPos.y}%`;
    pin.innerHTML = `
      <span class="map-pin__dot"></span>
      <span class="map-pin__label">${pt.shortLabel}</span>
    `;
    pin.addEventListener("click", () => selectPickup(pt.id));
    pinsWrap.appendChild(pin);

    const pill = document.createElement("button");
    pill.type = "button";
    pill.className = "pickup-pill";
    pill.dataset.pickupId = pt.id;
    pill.setAttribute("role", "tab");
    pill.setAttribute("aria-selected", "false");
    pill.textContent = pt.label;
    pill.addEventListener("click", () => selectPickup(pt.id));
    pillsWrap.appendChild(pill);
  });

  function selectPickup(pickupId) {
    const pt = getPickup(pickupId);
    state.pickupId = pt.id;

    pinsWrap.querySelectorAll(".map-pin").forEach((el) => {
      el.classList.toggle("is-active", el.dataset.pickupId === pt.id);
    });
    pillsWrap.querySelectorAll(".pickup-pill").forEach((el) => {
      const active = el.dataset.pickupId === pt.id;
      el.classList.toggle("is-active", active);
      el.setAttribute("aria-selected", String(active));
    });

    addressEl.textContent = pt.address;
    feeBadge.textContent = pt.feeText;
    descEl.textContent = pt.description;
    ctaBtn.textContent = pt.cta;

    const x1 = (garagePt.mapPos.x / 100) * 800;
    const y1 = (garagePt.mapPos.y / 100) * 500;
    const x2 = (pt.mapPos.x / 100) * 800;
    const y2 = (pt.mapPos.y / 100) * 500;
    const cx = (x1 + x2) / 2;
    const cy = Math.min(y1, y2) - 38;

    if (pt.id === "garage") {
      routeLine.setAttribute("opacity", "0");
    } else {
      routeLine.setAttribute("d", `M${x1},${y1} Q${cx},${cy} ${x2},${y2}`);
      routeLine.setAttribute("opacity", "0.75");
    }

    syncBookingFormFromState(false);
  }

  ctaBtn.addEventListener("click", () => {
    syncBookingFormFromState(false);
    scrollToTarget("#reserver");
  });

  selectPickup(state.pickupId);
  window.__selectPickupFromForm = selectPickup;
}

// ============================================================================
// 11. FAQ
// ============================================================================
function initFaq() {
  const list = document.getElementById("faq-list");
  list.innerHTML = SITE_CONFIG.faq
    .map(
      (item) => `
      <div class="faq-item">
        <button type="button" class="faq-trigger" aria-expanded="false">
          <span>${item.q}</span>
          <span class="faq-icon" aria-hidden="true">+</span>
        </button>
        <div class="faq-panel">
          <div class="faq-panel__inner">
            <p>${item.a}</p>
          </div>
        </div>
      </div>
    `
    )
    .join("");

  list.querySelectorAll(".faq-trigger").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const item = trigger.closest(".faq-item");
      const wasOpen = item.classList.contains("is-open");
      list.querySelectorAll(".faq-item").forEach((el) => {
        el.classList.remove("is-open");
        el.querySelector(".faq-trigger").setAttribute("aria-expanded", "false");
      });
      if (!wasOpen) {
        item.classList.add("is-open");
        trigger.setAttribute("aria-expanded", "true");
      }
      if (window.ScrollTrigger) {
        setTimeout(() => window.ScrollTrigger.refresh(), 380);
      }
    });
  });
}

// ============================================================================
// 12. FORMULAIRE EN PHRASE NATURELLE (DATES ÉDITORIALES EN FRANÇAIS)
// ============================================================================
let formEls = null;

function buildReservationMessage() {
  const v = getVehicle(state.vehicleId);
  const p = getPickup(state.pickupId);
  const scope =
    SITE_CONFIG.routeScopes.find((r) => r.id === state.scopeId)?.label ||
    "rouler sur la Côte d'Azur";
  const { total } = calculateVehiclePrice(v, state.days);
  const chauffeurCost = state.chauffeur ? state.days * SITE_CONFIG.brand.chauffeurDailyRate : 0;
  const grandTotal = total + chauffeurCost + p.fee;
  const guestName = formEls.name.value.trim();

  const fromLabel = formatDateFrench(formEls.startDate.value);
  const toLabel = formatDateFrench(formEls.endDate.value);

  return [
    `Bonjour,`,
    `Je souhaite réserver ${v.article} ${v.fullName} du ${fromLabel} au ${toLabel} (${state.days} ${state.days > 1 ? "jours" : "jour"}), à récupérer ${p.formText}, ${state.chauffeur ? "avec chauffeur" : "sans chauffeur"}, pour ${scope}.`,
    `Estimation affichée : ${formatEuro(grandTotal)}.`,
    guestName ? guestName : "",
  ]
    .filter(Boolean)
    .join("\n");
}

function updateDateDisplays() {
  if (!formEls) return;
  formEls.startDisplay.textContent = formatDateFrench(formEls.startDate.value);
  formEls.endDisplay.textContent = formatDateFrench(formEls.endDate.value);
}

function updateSummaryCard() {
  if (!formEls) return;
  const v = getVehicle(state.vehicleId);
  const p = getPickup(state.pickupId);
  const { total } = calculateVehiclePrice(v, state.days);
  const chauffeurCost = state.chauffeur ? state.days * SITE_CONFIG.brand.chauffeurDailyRate : 0;
  const grandTotal = total + chauffeurCost + p.fee;

  updateDateDisplays();

  document.getElementById("summary-thumb").src = v.images.profile;
  document.getElementById("summary-model").textContent = v.fullName;
  document.getElementById("summary-color").textContent = v.colorName;
  document.getElementById("summary-duration").textContent =
    state.days === 1 ? "1 jour" : `${state.days} jours`;
  document.getElementById("summary-km").textContent = `${(
    state.days * SITE_CONFIG.brand.includedKmPerDay
  ).toLocaleString("fr-FR")} km inclus`;
  document.getElementById("summary-pickup").textContent =
    p.fee > 0 ? `${p.label} (${p.feeText})` : p.label;
  document.getElementById("summary-chauffeur").textContent = state.chauffeur
    ? "Avec chauffeur"
    : "Sans chauffeur";
  document.getElementById("summary-caution").textContent = v.caution;
  document.getElementById("summary-total").textContent = formatEuro(grandTotal);

  const msg = buildReservationMessage();
  const waBtn = document.getElementById("btn-send-whatsapp");
  const mailBtn = document.getElementById("btn-send-email");
  waBtn.href = `https://wa.me/${SITE_CONFIG.brand.whatsappNumber}?text=${encodeURIComponent(msg)}`;
  mailBtn.href = `mailto:${SITE_CONFIG.brand.email}?subject=${encodeURIComponent(`Réservation ${v.fullName}`)}&body=${encodeURIComponent(msg)}`;
}

function syncBookingFormFromState(syncDatesFromDays = false) {
  if (!formEls) return;
  formEls.vehicle.value = state.vehicleId;
  formEls.pickup.value = state.pickupId;
  formEls.chauffeur.value = state.chauffeur ? "yes" : "no";
  formEls.scope.value = state.scopeId;

  if (syncDatesFromDays && formEls.startDate.value) {
    const start = new Date(`${formEls.startDate.value}T09:00:00`);
    const end = new Date(start.getTime() + state.days * 86400000);
    formEls.endDate.min = toISODate(new Date(start.getTime() + 86400000));
    formEls.endDate.value = toISODate(end);
  }

  updateSummaryCard();
}

function initBookingForm() {
  formEls = {
    vehicle: document.getElementById("form-vehicle"),
    startDate: document.getElementById("form-start-date"),
    endDate: document.getElementById("form-end-date"),
    startDisplay: document.getElementById("form-start-display"),
    endDisplay: document.getElementById("form-end-display"),
    pickup: document.getElementById("form-pickup"),
    chauffeur: document.getElementById("form-chauffeur"),
    scope: document.getElementById("form-scope"),
    name: document.getElementById("form-name"),
  };

  formEls.vehicle.innerHTML = SITE_CONFIG.vehicles
    .map((v) => `<option value="${v.id}">${v.name}</option>`)
    .join("");

  formEls.pickup.innerHTML = SITE_CONFIG.pickupPoints
    .map((p) => `<option value="${p.id}">${p.formText}</option>`)
    .join("");

  formEls.scope.innerHTML = SITE_CONFIG.routeScopes
    .map((r) => `<option value="${r.id}">${r.label}</option>`)
    .join("");

  const tomorrow = new Date(Date.now() + 86400000);
  const endDefault = new Date(tomorrow.getTime() + state.days * 86400000);
  formEls.startDate.min = toISODate(new Date());
  formEls.startDate.value = toISODate(tomorrow);
  formEls.endDate.min = toISODate(new Date(tomorrow.getTime() + 86400000));
  formEls.endDate.value = toISODate(endDefault);

  // Open native date picker cleanly on click anywhere on the formatted French label
  [
    [document.getElementById("start-date-field"), formEls.startDate],
    [document.getElementById("end-date-field"), formEls.endDate],
  ].forEach(([wrap, input]) => {
    wrap.addEventListener("click", () => {
      if (typeof input.showPicker === "function") {
        try { input.showPicker(); } catch { input.focus(); }
      }
    });
  });

  formEls.vehicle.addEventListener("change", () => {
    state.vehicleId = formEls.vehicle.value;
    if (window.__selectHeroVehicleSilent) window.__selectHeroVehicleSilent(state.vehicleId);
    if (window.__updateCockpitFuel) window.__updateCockpitFuel();
    updateSummaryCard();
  });

  formEls.pickup.addEventListener("change", () => {
    state.pickupId = formEls.pickup.value;
    if (window.__selectPickupFromForm) window.__selectPickupFromForm(state.pickupId);
    updateSummaryCard();
  });

  formEls.chauffeur.addEventListener("change", () => {
    state.chauffeur = formEls.chauffeur.value === "yes";
    if (window.__refreshCalculator) window.__refreshCalculator();
    updateSummaryCard();
  });

  formEls.scope.addEventListener("change", updateSummaryCard);
  formEls.name.addEventListener("input", updateSummaryCard);

  const handleDateChange = () => {
    if (!formEls.startDate.value || !formEls.endDate.value) return;
    const s = new Date(`${formEls.startDate.value}T09:00:00`);
    const e = new Date(`${formEls.endDate.value}T09:00:00`);
    formEls.endDate.min = toISODate(new Date(s.getTime() + 86400000));
    let diff = Math.round((e - s) / 86400000);
    if (diff < 1) {
      diff = 1;
      formEls.endDate.value = toISODate(new Date(s.getTime() + 86400000));
    }
    state.days = diff;
    if (window.__refreshCalculator) window.__refreshCalculator();
    updateSummaryCard();
  };

  formEls.startDate.addEventListener("change", handleDateChange);
  formEls.endDate.addEventListener("change", handleDateChange);

  syncBookingFormFromState(false);
}

// ============================================================================
// 13. PARALLAXE SOBRE
// ============================================================================
function initParallax() {
  if (!window.gsap || !window.ScrollTrigger || prefersReducedMotion) return;

  ["#corniche-img", "#exit-img"].forEach((selector) => {
    const el = document.querySelector(selector);
    if (!el) return;
    window.gsap.fromTo(
      el,
      { yPercent: -5 },
      {
        yPercent: 5,
        ease: "none",
        scrollTrigger: {
          trigger: el.parentElement,
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      }
    );
  });
}

// ============================================================================
// INITIALISATION
// ============================================================================
document.addEventListener("DOMContentLoaded", () => {
  preloadHeroAssets();
  initSmoothScroll();
  initBookingForm();
  initHero();
  initManifesto();
  initGarageScrollytelling();
  initUsageScenarios();
  initMacroGallery();
  initCockpitDestinations();
  initInspectionDiagram();
  initPricingCalculator();
  initRivieraMap();
  initFaq();
  initParallax();
  initAdaptiveNavbar();
});
