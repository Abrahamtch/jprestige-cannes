import { SITE_CONFIG } from "./site.config.js";
import { Showroom3DEngine } from "./hero360.js";

// ============================================================================
// ÉTAT PARTAGÉ DE L'APPLICATION
// ============================================================================
const state = {
  heroVehicleId: "porsche-911",
  vehicleId: "porsche-911",
  paintId: "argent-gt",
  days: 3,
  chauffeur: false,
  pickupId: "garage",
  scopeId: "cote-azur",
  itineraryId: "antibes",
  activeInspectionId: "front",
};

const prefersReducedMotion =
  window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let lenis = null;
let garageScrollTrigger = null;
let showroom3D = null;

// ============================================================================
// UTILITAIRES
// ============================================================================
const getVehicle = (id) =>
  SITE_CONFIG.vehicles.find((v) => v.id === id) || SITE_CONFIG.vehicles[0];

const getPickup = (id) =>
  SITE_CONFIG.pickupPoints.find((p) => p.id === id) || SITE_CONFIG.pickupPoints[0];

const getSwatchByHex = (hex) =>
  SITE_CONFIG.paintSwatches.find((s) => s.hex.toLowerCase() === (hex || "").toLowerCase()) ||
  SITE_CONFIG.paintSwatches[0];

const formatEuro = (amount) => `${Math.round(amount).toLocaleString("fr-FR")} €`;

function formatDateFrench(isoStr) {
  if (!isoStr) return "choisir";
  const d = new Date(`${isoStr}T09:00:00`);
  if (Number.isNaN(d.getTime())) return isoStr;
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
}

function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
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
  return { total, perDay: Math.round(total / d) };
}

function scrollToTarget(selector) {
  const el = document.querySelector(selector);
  if (!el) return;
  if (lenis) {
    lenis.scrollTo(el, { offset: -20, duration: 1.15 });
  } else {
    el.scrollIntoView({ behavior: "smooth" });
  }
}

function setSelectedVehicle(vehicleId, options = {}) {
  const { syncHero3D = false } = options;
  const v = getVehicle(vehicleId);
  state.vehicleId = v.id;

  if (syncHero3D && v.collection === "supercar" && window.__selectHeroSupercar) {
    window.__selectHeroSupercar(v.id);
  }
  if (window.__syncConfigurator) window.__syncConfigurator();
  if (window.__updateItineraryFuel) window.__updateItineraryFuel();
  syncBookingFormFromState(false);
}

// ============================================================================
// 1. SCROLL FLUIDE, NAVIGATION & CHORÉGRAPHIE GSAP
// ============================================================================
function initSmoothScroll() {
  if (window.gsap && window.ScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
  }

  if (window.Lenis && !prefersReducedMotion) {
    lenis = new window.Lenis({
      duration: 1.08,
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
    const alignHash = () => {
      window.ScrollTrigger.refresh();
      if (window.location.hash) {
        const target = document.querySelector(window.location.hash);
        if (target) {
          if (lenis) {
            lenis.scrollTo(target, { offset: -20, immediate: true });
          } else {
            const top = target.getBoundingClientRect().top + window.scrollY - 20;
            window.scrollTo(0, Math.max(0, top));
          }
          window.ScrollTrigger.refresh();
        }
      }
    };
    window.addEventListener("load", () => setTimeout(alignHash, 100));
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => setTimeout(alignHash, 150));
    }
  }
}

function initTopbar() {
  const links = Array.from(document.querySelectorAll(".topbar__link"));
  const sections = Array.from(document.querySelectorAll("section[id]"));

  function updateActiveNav() {
    const probeY = 120;
    let activeId = "showroom";
    for (const sec of sections) {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= probeY && rect.bottom >= probeY) {
        activeId = sec.id;
        break;
      }
    }
    const map = {
      showroom: "showroom",
      maison: "showroom",
      garage: "garage",
      simulateur: "simulateur",
      experience: "simulateur",
      conciergerie: "conciergerie",
      questions: "conciergerie",
      demande: "conciergerie",
    };
    const mapped = map[activeId] || "showroom";
    links.forEach((l) => l.classList.toggle("is-active", l.dataset.section === mapped));
  }

  window.addEventListener("scroll", updateActiveNav, { passive: true });
  if (lenis) lenis.on("scroll", updateActiveNav);
  updateActiveNav();
}

function initScrollChoreography() {
  if (!window.gsap || !window.ScrollTrigger || prefersReducedMotion) return;

  // Faisceau lumineux champagne scrubbé au scroll
  const beam = document.getElementById("beam-fill");
  if (beam) {
    window.gsap.fromTo(
      beam,
      { xPercent: -100 },
      {
        xPercent: 320,
        ease: "none",
        scrollTrigger: {
          trigger: "#maison",
          start: "top 90%",
          end: "bottom 15%",
          scrub: true,
        },
      }
    );
  }

  // Révélations éditoriales sobres (jamais masquer si déjà au-dessus du scroll initial ou hash)
  const hasInitialHash = Boolean(window.location.hash);
  if (!hasInitialHash) {
    document.querySelectorAll('[data-reveal="up"]').forEach((el) => {
      window.gsap.from(el, {
        y: 28,
        opacity: 0,
        duration: 0.78,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: el,
          start: "top 92%",
          once: true,
          fastScrollEnd: true,
        },
      });
    });

    const metrics = document.querySelectorAll(".maison-metric");
    if (metrics.length) {
      window.gsap.from(metrics, {
        x: 26,
        opacity: 0,
        duration: 0.68,
        stagger: 0.12,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: "#maison-metrics",
          start: "top 90%",
          once: true,
          fastScrollEnd: true,
        },
      });
    }
  }

  // Parallaxe panoramique Estérel & départ
  ["#corniche-img", "#exit-img"].forEach((selector) => {
    const el = document.querySelector(selector);
    if (!el) return;
    window.gsap.fromTo(
      el,
      { yPercent: -6 },
      {
        yPercent: 6,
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
// 2. CHAPITRE 1 — HERO SHOWROOM 3D TEMPS RÉEL
// ============================================================================
function initHero3D() {
  const stageEl = document.getElementById("hero-webgl-stage");
  const loaderEl = document.getElementById("hero-3d-loader");
  const loaderText = document.getElementById("hero-loader-text");
  const specLine = document.getElementById("hero-spec-line");
  const dragCue = document.getElementById("hero-drag-cue");
  const tabsWrap = document.getElementById("hero-supercar-tabs");
  const swatchesWrap = document.getElementById("paint-swatches");
  const paintNameEl = document.getElementById("paint-active-name");
  const camWrap = document.getElementById("camera-presets");
  const studioBtn = document.getElementById("atmo-studio-btn");
  const nightBtn = document.getElementById("atmo-night-btn");
  const simBtn = document.getElementById("hero-simulate-btn");

  const supercars = SITE_CONFIG.supercarOrder.map(getVehicle);

  // Onglets des 3 supercars 3D
  supercars.forEach((v) => {
    const btn = document.createElement("button");
    btn.type = "button";
    const active = v.id === state.heroVehicleId;
    btn.className = `supercar-tab${active ? " is-active" : ""}`;
    btn.dataset.vehicleId = v.id;
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", String(active));
    btn.innerHTML = `
      <div class="supercar-tab__top">
        <span class="supercar-tab__name">${v.name}</span>
        <span class="supercar-tab__price">${formatEuro(v.dailyRate)} / j</span>
      </div>
      <span class="supercar-tab__meta">${v.category}</span>
    `;
    btn.addEventListener("click", () => {
      selectHeroSupercar(v.id);
      setSelectedVehicle(v.id, { syncHero3D: false });
    });
    tabsWrap.appendChild(btn);
  });

  // 5 pastilles de teinte carrosserie clearcoat
  SITE_CONFIG.paintSwatches.forEach((sw) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "swatch-btn";
    btn.dataset.paintId = sw.id;
    btn.dataset.hex = sw.hex;
    btn.style.background = sw.hex;
    btn.title = sw.label;
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-label", sw.label);
    btn.addEventListener("click", () => applyPaintSwatch(sw.id, true));
    swatchesWrap.appendChild(btn);
  });

  function applyPaintSwatch(paintId, animate = true) {
    const sw =
      SITE_CONFIG.paintSwatches.find((s) => s.id === paintId) ||
      SITE_CONFIG.paintSwatches[0];
    state.paintId = sw.id;
    paintNameEl.textContent = sw.label;
    swatchesWrap.querySelectorAll(".swatch-btn").forEach((b) => {
      const active = b.dataset.paintId === sw.id;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-checked", String(active));
    });
    if (showroom3D) showroom3D.setPaintColor(sw.hex, animate);
  }

  // Initialisation du moteur Three.js WebGL
  let preloadedRest = false;
  try {
    showroom3D = new Showroom3DEngine({
      containerEl: stageEl,
      reducedMotion: prefersReducedMotion,
      onLoadingChange: (loading, v) => {
        loaderText.textContent = `Chargement 3D · ${v.name}…`;
        loaderEl.classList.toggle("is-done", !loading);
      },
      onReady: () => {
        // Ne précharger les 2 autres supercars qu'une fois la première affichée
        if (!preloadedRest && showroom3D) {
          preloadedRest = true;
          showroom3D.preloadVehicles(supercars.filter((v) => v.id !== state.heroVehicleId));
        }
      },
      onUserInteract: () => {
        dragCue.classList.add("is-faded");
      },
      onError: () => {
        loaderEl.classList.add("is-done");
      },
    });
  } catch {
    loaderEl.classList.add("is-done");
  }

  function setActiveCamChip(presetId) {
    camWrap.querySelectorAll(".hud-chip").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.preset === presetId);
    });
  }

  camWrap.querySelectorAll(".hud-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      setActiveCamChip(btn.dataset.preset);
      dragCue.classList.add("is-faded");
      if (showroom3D) showroom3D.setCameraPreset(btn.dataset.preset, true);
    });
  });

  studioBtn.addEventListener("click", () => {
    studioBtn.classList.add("is-active");
    nightBtn.classList.remove("is-active");
    if (showroom3D) showroom3D.setAtmosphere("studio");
  });

  nightBtn.addEventListener("click", () => {
    nightBtn.classList.add("is-active");
    studioBtn.classList.remove("is-active");
    if (showroom3D) showroom3D.setAtmosphere("night");
  });

  function selectHeroSupercar(vehicleId) {
    const v = getVehicle(vehicleId);
    if (v.collection !== "supercar") return;
    state.heroVehicleId = v.id;

    tabsWrap.querySelectorAll(".supercar-tab").forEach((t) => {
      const active = t.dataset.vehicleId === v.id;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", String(active));
    });

    specLine.textContent = v.heroTag;
    simBtn.textContent = `Simuler la ${v.shortName} →`;
    setActiveCamChip("front34");

    const defaultSwatch = getSwatchByHex(v.defaultPaint);
    applyPaintSwatch(defaultSwatch.id, false);

    if (showroom3D) {
      showroom3D.loadVehicle(v, defaultSwatch.hex);
    }
  }

  simBtn.addEventListener("click", () => {
    setSelectedVehicle(state.heroVehicleId, { syncHero3D: false });
    scrollToTarget("#simulateur");
  });

  window.__selectHeroSupercar = selectHeroSupercar;
  selectHeroSupercar(state.heroVehicleId);
}

// ============================================================================
// 3. CHAPITRE 2 — LA MAISON JPRESTIGE
// ============================================================================
function initMaison() {
  const wrap = document.getElementById("maison-metrics");
  wrap.innerHTML = SITE_CONFIG.commitments
    .map(
      (c) => `
      <div class="maison-metric">
        <span class="maison-metric__num">${c.figure}</span>
        <div class="maison-metric__text">
          <strong>${c.title}</strong>
          <p>${c.label}</p>
        </div>
      </div>
    `
    )
    .join("");
}

// ============================================================================
// 4. CHAPITRE 3 — GARAGE CHEMIN DES ARBOUSIERS AU SCROLL
// ============================================================================
function initGarage() {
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
  const mobileCameras = {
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
        ? "Nos trois grand tourisme préparées chaque matin avant les premiers départs. Faites défiler pour ouvrir."
        : "Nos trois grand tourisme préparées chaque matin. Touchez la porte pour entrer.";
      priceEl.textContent = "";
      takeBtn.classList.add("is-hidden");
    } else if (phase === "wide") {
      activeGarageVehicleId = null;
      captionEl.textContent = "Sélectionnez directement un véhicule pour ajuster votre séjour.";
      priceEl.textContent = "";
      takeBtn.classList.add("is-hidden");
    } else {
      const v = getVehicle(phase);
      activeGarageVehicleId = v.id;
      captionEl.textContent = v.garageNote;
      priceEl.textContent = `${formatEuro(v.dailyRate)} / jour`;
      takeBtn.textContent = `Configurer la ${v.shortName}`;
      takeBtn.classList.remove("is-hidden");
    }
  }

  function jumpToStop(stopKey) {
    if (isDesktopPinned && garageScrollTrigger) {
      const frac = stopProgressMap[stopKey] ?? 0.42;
      const targetScroll =
        garageScrollTrigger.start +
        (garageScrollTrigger.end - garageScrollTrigger.start) * frac;
      if (lenis) lenis.scrollTo(targetScroll, { duration: 1.05 });
      else window.scrollTo({ top: targetScroll, behavior: "smooth" });
      return;
    }

    const cam = mobileCameras[stopKey] || mobileCameras.wide;
    if (window.gsap) {
      window.gsap.to(doorPanel, { yPercent: -102, duration: 0.45, ease: "power2.out" });
      window.gsap.to(facadeRig, { opacity: 0, duration: 0.35, ease: "power2.out" });
      window.gsap.to(interiorImg, { ...cam, duration: 0.6, ease: "power2.inOut" });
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
    btn.textContent = v.shortName;
    btn.addEventListener("click", () => jumpToStop(v.id));
    pillsWrap.appendChild(btn);
  });

  viewport.addEventListener("click", (e) => {
    if (e.target.closest(".garage-pin-tag")) return;
    if (viewport.classList.contains("is-door-closed")) jumpToStop("classe-e");
  });

  garageVehicles.forEach((v) => {
    const pin = document.createElement("button");
    pin.type = "button";
    pin.className = "garage-pin-tag";
    pin.style.left = `${v.garagePinPosition.x}%`;
    pin.style.top = `${v.garagePinPosition.y}%`;
    pin.innerHTML = `
      <span>${v.shortName}</span>
      <span class="garage-pin-tag__price">${formatEuro(v.dailyRate)}</span>
    `;
    pin.addEventListener("click", () => {
      setSelectedVehicle(v.id);
      scrollToTarget("#simulateur");
    });
    pinsOverlay.appendChild(pin);
  });

  takeBtn.addEventListener("click", () => {
    if (activeGarageVehicleId) {
      setSelectedVehicle(activeGarageVehicleId);
      scrollToTarget("#simulateur");
    }
  });

  if (window.gsap && window.ScrollTrigger && !prefersReducedMotion) {
    const mm = window.gsap.matchMedia();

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
          trigger: "#garage",
          start: "top top",
          end: "+=320%",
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
        .to(interiorImg, { scale: 2.2, xPercent: 56, yPercent: -8, duration: 0.18, ease: "power2.inOut" }, 0.22)
        .to(interiorImg, { scale: 2.24, duration: 0.08, ease: "none" }, 0.40)
        .to(interiorImg, { scale: 2.18, xPercent: 0, yPercent: -8, duration: 0.14, ease: "power2.inOut" }, 0.48)
        .to(interiorImg, { scale: 2.23, duration: 0.07, ease: "none" }, 0.62)
        .to(interiorImg, { scale: 2.2, xPercent: -56, yPercent: -7, duration: 0.12, ease: "power2.inOut" }, 0.69)
        .to(interiorImg, { scale: 2.24, duration: 0.06, ease: "none" }, 0.81)
        .to(interiorImg, { scale: 1.0, xPercent: 0, yPercent: 0, duration: 0.13, ease: "power2.out" }, 0.87);

      return () => {
        garageScrollTrigger = null;
        isDesktopPinned = false;
      };
    });

    mm.add("(max-width: 720px)", () => {
      isDesktopPinned = false;
      lastPhase = "";
      window.gsap.set(interiorImg, { scale: 1, xPercent: 0, yPercent: 0 });
      window.gsap.set(facadeRig, { scale: 1, opacity: 1 });
      window.gsap.set(doorPanel, { yPercent: 0 });
      updateGarageUI("door");

      const st = window.ScrollTrigger.create({
        trigger: "#garage",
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
// 5. CHAPITRE 4 — CONFIGURATEUR DE SÉJOUR SOMBRE & TÉLÉMÉTRIE
// ============================================================================
function initConfigurator() {
  const modelTabsWrap = document.getElementById("config-model-tabs");
  const presetsWrap = document.getElementById("duration-presets");
  const selfBtn = document.getElementById("mode-self-btn");
  const chauffeurBtn = document.getElementById("mode-chauffeur-btn");
  const slider = document.getElementById("days-slider");
  const daysLabel = document.getElementById("slider-days-label");
  const minusBtn = document.getElementById("days-minus");
  const plusBtn = document.getElementById("days-plus");

  const catEl = document.getElementById("config-cat");
  const titleEl = document.getElementById("config-title");
  const inspect3DBtn = document.getElementById("config-inspect-3d-btn");
  const supercarKpis = document.getElementById("config-supercar-kpis");
  const kpiPower = document.getElementById("kpi-power");
  const kpiAccel = document.getElementById("kpi-accel");
  const kpiVmax = document.getElementById("kpi-vmax");
  const gtFrame = document.getElementById("config-gt-frame");
  const gtImg = document.getElementById("config-gt-img");
  const lengthLabel = document.getElementById("dim-length-label");
  const heightLabel = document.getElementById("dim-height-label");
  const barsWrap = document.getElementById("telemetry-bars");
  const pitchEl = document.getElementById("config-pitch");

  const quoteName = document.getElementById("quote-model-name");
  const quoteSub = document.getElementById("quote-unit-rate");
  const quoteTotal = document.getElementById("quote-total");
  const specsList = document.getElementById("config-specs");
  const cautionNote = document.getElementById("quote-caution-note");
  const bookBtn = document.getElementById("config-book-btn");
  const compareWrap = document.getElementById("fleet-compare");

  SITE_CONFIG.vehicles.forEach((v) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pill-btn";
    btn.dataset.vehicleId = v.id;
    btn.setAttribute("role", "tab");
    btn.textContent = v.shortName;
    btn.addEventListener("click", () =>
      setSelectedVehicle(v.id, { syncHero3D: v.collection === "supercar" })
    );
    modelTabsWrap.appendChild(btn);
  });

  SITE_CONFIG.durationPresets.forEach((preset) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pill-btn";
    btn.dataset.days = String(preset.days);
    btn.textContent = preset.label;
    btn.addEventListener("click", () => {
      state.days = preset.days;
      renderConfigurator();
      syncBookingFormFromState(true);
    });
    presetsWrap.appendChild(btn);
  });

  function renderConfigurator() {
    const v = getVehicle(state.vehicleId);
    const d = state.days;
    const clampedSlider = Math.min(30, Math.max(1, d));

    slider.value = String(clampedSlider);
    const pct = ((clampedSlider - 1) / 29) * 100;
    slider.style.background = `linear-gradient(90deg, var(--gold) ${pct.toFixed(1)}%, rgba(255, 255, 255, 0.14) ${pct.toFixed(1)}%)`;
    daysLabel.textContent = d === 1 ? "1 jour" : `${d} jours`;

    modelTabsWrap.querySelectorAll(".pill-btn").forEach((b) => {
      const active = b.dataset.vehicleId === v.id;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", String(active));
    });

    presetsWrap.querySelectorAll(".pill-btn").forEach((b) => {
      b.classList.toggle("is-active", Number(b.dataset.days) === d);
    });

    selfBtn.classList.toggle("is-active", !state.chauffeur);
    selfBtn.setAttribute("aria-pressed", String(!state.chauffeur));
    chauffeurBtn.classList.toggle("is-active", state.chauffeur);
    chauffeurBtn.setAttribute("aria-pressed", String(state.chauffeur));

    catEl.textContent = v.category;
    titleEl.textContent = v.name;
    pitchEl.textContent = v.configuratorPitch;

    const isSupercar = v.collection === "supercar";
    inspect3DBtn.hidden = !isSupercar;
    supercarKpis.hidden = !isSupercar;
    gtFrame.hidden = isSupercar;

    if (isSupercar) {
      kpiPower.textContent = v.specs.power.split("·")[0].trim();
      kpiAccel.textContent = v.specs.accel.split(" ")[0] + " s";
      kpiVmax.textContent = v.specs.vmax;
    } else {
      gtImg.src = v.images.studio;
      gtImg.alt = v.name;
      lengthLabel.textContent = v.specs.length;
      heightLabel.textContent = v.specs.height;
    }

    const t = v.telemetry;
    barsWrap.innerHTML = [
      { label: "Puissance", val: t.power, text: v.specs.power.split("·")[0].trim() },
      { label: "Accélération", val: t.accel, text: v.specs.accel.split(" ")[0] + " s" },
      { label: "Allonge", val: t.vmax, text: v.specs.vmax },
      { label: "Confort GT", val: t.comfort, text: `${t.comfort} / 100` },
    ]
      .map(
        (b) => `
        <div class="t-bar">
          <div class="t-bar__head">
            <span>${b.label}</span>
            <strong>${b.text}</strong>
          </div>
          <div class="t-bar__track">
            <div class="t-bar__fill" style="width:${b.val}%"></div>
          </div>
        </div>
      `
      )
      .join("");

    const { total, perDay } = calculateVehiclePrice(v, d);
    const chauffeurCost = state.chauffeur ? d * SITE_CONFIG.brand.chauffeurDailyRate : 0;
    const grandTotal = total + chauffeurCost;
    const unitEffective = perDay + (state.chauffeur ? SITE_CONFIG.brand.chauffeurDailyRate : 0);
    const includedKm = (d * SITE_CONFIG.brand.includedKmPerDay).toLocaleString("fr-FR");

    quoteName.textContent = v.name;
    quoteSub.textContent = `${formatEuro(unitEffective)} / jour · ${includedKm} km inclus`;
    quoteTotal.textContent = formatEuro(grandTotal);
    cautionNote.textContent = `Pré-autorisation de caution : ${v.caution} · Âge minimum : ${v.minAge}`;

    specsList.innerHTML = `
      <div><dt>Motorisation</dt><dd>${v.specs.power}</dd></div>
      <div><dt>0 à 100 km/h</dt><dd>${v.specs.accel}</dd></div>
      <div><dt>Transmission</dt><dd>${v.specs.transmission}</dd></div>
      <div><dt>Habitacle &amp; coffre</dt><dd>${v.specs.trunk}</dd></div>
      <div><dt>Autonomie mixte</dt><dd>${v.specs.range}</dd></div>
    `;

    compareWrap.innerHTML = SITE_CONFIG.vehicles
      .map((item) => {
        const calc = calculateVehiclePrice(item, d);
        const itemTotal = calc.total + chauffeurCost;
        const active = item.id === v.id;
        return `
          <button type="button" class="compare-card${active ? " is-active" : ""}" data-compare-id="${item.id}">
            <div class="compare-card__row">
              <span class="compare-card__name">${item.name}</span>
              <span class="compare-card__price">${formatEuro(itemTotal)}</span>
            </div>
            <span class="compare-card__sub">${item.category} · ${formatEuro(calc.perDay + (state.chauffeur ? SITE_CONFIG.brand.chauffeurDailyRate : 0))} / j</span>
          </button>
        `;
      })
      .join("");

    compareWrap.querySelectorAll("[data-compare-id]").forEach((card) => {
      card.addEventListener("click", () => {
        const target = getVehicle(card.dataset.compareId);
        setSelectedVehicle(target.id, { syncHero3D: target.collection === "supercar" });
      });
    });
  }

  inspect3DBtn.addEventListener("click", () => {
    const v = getVehicle(state.vehicleId);
    if (v.collection === "supercar" && window.__selectHeroSupercar) {
      window.__selectHeroSupercar(v.id);
      scrollToTarget("#showroom");
    }
  });

  selfBtn.addEventListener("click", () => {
    state.chauffeur = false;
    renderConfigurator();
    syncBookingFormFromState(false);
  });

  chauffeurBtn.addEventListener("click", () => {
    state.chauffeur = true;
    renderConfigurator();
    syncBookingFormFromState(false);
  });

  slider.addEventListener("input", () => {
    state.days = Number(slider.value);
    renderConfigurator();
    syncBookingFormFromState(true);
  });

  minusBtn.addEventListener("click", () => {
    if (state.days > 1) {
      state.days -= 1;
      renderConfigurator();
      syncBookingFormFromState(true);
    }
  });

  plusBtn.addEventListener("click", () => {
    if (state.days < 30) {
      state.days += 1;
      renderConfigurator();
      syncBookingFormFromState(true);
    }
  });

  bookBtn.addEventListener("click", () => {
    syncBookingFormFromState(true);
    scrollToTarget("#demande");
  });

  window.__syncConfigurator = renderConfigurator;
  renderConfigurator();
}

// ============================================================================
// 6. CHAPITRE 5 — CARNET DE ROUTES & GALERIE ATELIER
// ============================================================================
function initExperience() {
  // Routes Côte d'Azur
  const pillsWrap = document.getElementById("destination-pills");
  const gpsDestName = document.getElementById("gps-dest-name");
  const gpsDistance = document.getElementById("gps-distance");
  const gpsDuration = document.getElementById("gps-duration");
  const summaryEl = document.getElementById("dest-summary");
  const fuelEl = document.getElementById("dest-fuel-value");

  SITE_CONFIG.itineraries.forEach((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pill-btn";
    btn.dataset.destId = item.id;
    btn.setAttribute("role", "tab");
    btn.textContent = item.name;
    btn.addEventListener("click", () => selectItinerary(item.id));
    pillsWrap.appendChild(btn);
  });

  function updateFuel() {
    const d =
      SITE_CONFIG.itineraries.find((i) => i.id === state.itineraryId) ||
      SITE_CONFIG.itineraries[0];
    const v = getVehicle(state.vehicleId);
    const km = d.isOneWay ? d.distanceKm : d.distanceKm * 2;
    const liters = ((km * v.consumptionL100) / 100).toLocaleString("fr-FR", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
    fuelEl.textContent = `~${liters} L ${d.isOneWay ? "l'aller" : "A/R"} · ${v.shortName}`;
  }

  function selectItinerary(id) {
    const d =
      SITE_CONFIG.itineraries.find((i) => i.id === id) || SITE_CONFIG.itineraries[0];
    state.itineraryId = d.id;

    pillsWrap.querySelectorAll(".pill-btn").forEach((b) => {
      const active = b.dataset.destId === d.id;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", String(active));
    });

    gpsDestName.textContent = d.name;
    gpsDistance.textContent = d.distance;
    gpsDuration.textContent = d.duration;
    summaryEl.textContent = d.note;
    updateFuel();
  }

  window.__updateItineraryFuel = updateFuel;
  selectItinerary(state.itineraryId);

  // Galerie Atelier
  const mosaicWrap = document.getElementById("editorial-mosaic");
  const featured =
    SITE_CONFIG.galleryDetails.find((g) => g.featured) || SITE_CONFIG.galleryDetails[0];
  const others = SITE_CONFIG.galleryDetails.filter((g) => g !== featured);

  mosaicWrap.innerHTML = `
    <figure class="mosaic-main">
      <div class="mosaic-media">
        <img src="${featured.image}" alt="${featured.title}" width="1120" height="700" loading="lazy" decoding="async" />
      </div>
      <figcaption class="mosaic-caption">
        <strong>${featured.title}</strong>
        <span>${featured.caption}</span>
      </figcaption>
    </figure>
    <div class="mosaic-side">
      ${others
        .map(
          (item) => `
          <figure class="mosaic-card">
            <div class="mosaic-media">
              <img src="${item.image}" alt="${item.title}" width="1120" height="700" loading="lazy" decoding="async" />
            </div>
            <figcaption class="mosaic-caption">
              <strong>${item.title}</strong> — ${item.caption}
            </figcaption>
          </figure>
        `
        )
        .join("")}
    </div>
  `;
}

// ============================================================================
// 7. CHAPITRE 6 — CONCIERGERIE : CARTE TÉLÉMÉTRIE & PROTOCOLE
// ============================================================================
function initConcierge() {
  const pinsWrap = document.getElementById("riviera-map-pins");
  const pillsWrap = document.getElementById("pickup-pills");
  const routeLine = document.getElementById("riviera-route-line");
  const coordsEl = document.getElementById("pickup-coords");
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
    pill.className = "pill-btn";
    pill.dataset.pickupId = pt.id;
    pill.setAttribute("role", "tab");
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
    pillsWrap.querySelectorAll(".pill-btn").forEach((el) => {
      const active = el.dataset.pickupId === pt.id;
      el.classList.toggle("is-active", active);
      el.setAttribute("aria-selected", String(active));
    });

    coordsEl.textContent = pt.coords;
    addressEl.textContent = pt.address;
    feeBadge.textContent = pt.feeText;
    descEl.textContent = pt.description;

    const x1 = (garagePt.mapPos.x / 100) * 800;
    const y1 = (garagePt.mapPos.y / 100) * 500;
    const x2 = (pt.mapPos.x / 100) * 800;
    const y2 = (pt.mapPos.y / 100) * 500;
    const cx = (x1 + x2) / 2;
    const cy = Math.min(y1, y2) - 42;

    if (pt.id === "garage") {
      routeLine.setAttribute("opacity", "0");
    } else {
      routeLine.setAttribute("d", `M${x1},${y1} Q${cx},${cy} ${x2},${y2}`);
      routeLine.setAttribute("opacity", "0.9");
    }

    syncBookingFormFromState(false);
  }

  ctaBtn.addEventListener("click", () => {
    syncBookingFormFromState(false);
    scrollToTarget("#demande");
  });

  selectPickup(state.pickupId);
  window.__selectPickupFromForm = selectPickup;

  // Plan zénithal d'état des lieux
  const stage = document.getElementById("topdown-stage");
  const titleEl = document.getElementById("inspection-point-title");
  const descNoteEl = document.getElementById("inspection-point-desc");

  SITE_CONFIG.inspectionZones.forEach((pt) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "inspection-pin";
    btn.dataset.pointId = pt.id;
    btn.dataset.side = pt.x > 60 ? "right" : "left";
    btn.style.left = `${pt.x}%`;
    btn.style.top = `${pt.y}%`;
    btn.setAttribute("aria-label", pt.label);
    btn.innerHTML = `<span class="inspection-pin__label">${pt.label}</span>`;
    btn.addEventListener("click", () => selectZone(pt.id));
    btn.addEventListener("mouseenter", () => selectZone(pt.id));
    stage.appendChild(btn);
  });

  function selectZone(id) {
    const pt =
      SITE_CONFIG.inspectionZones.find((p) => p.id === id) ||
      SITE_CONFIG.inspectionZones[0];
    state.activeInspectionId = pt.id;
    stage.querySelectorAll(".inspection-pin").forEach((el) => {
      el.classList.toggle("is-active", el.dataset.pointId === pt.id);
    });
    titleEl.textContent = pt.label;
    descNoteEl.textContent = pt.detail;
  }

  selectZone(state.activeInspectionId);
}

// ============================================================================
// 8. CHAPITRE 7 — FAQ & FORMULAIRE CONCIERGERIE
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
      if (window.ScrollTrigger) setTimeout(() => window.ScrollTrigger.refresh(), 380);
    });
  });
}

let formEls = null;

function buildConciergeMessage() {
  const v = getVehicle(state.vehicleId);
  const p = getPickup(state.pickupId);
  const scope =
    SITE_CONFIG.routeScopes.find((r) => r.id === state.scopeId)?.label || "Côte d'Azur";
  const { total } = calculateVehiclePrice(v, state.days);
  const chauffeurCost = state.chauffeur
    ? state.days * SITE_CONFIG.brand.chauffeurDailyRate
    : 0;
  const grandTotal = total + chauffeurCost + p.fee;
  const guestName = formEls.name.value.trim();
  const flightOrHotel = formEls.flight.value.trim();
  const from = formatDateFrench(formEls.startDate.value);
  const to = formatDateFrench(formEls.endDate.value);

  return [
    `Bonjour l'équipe JPrestige Cannes,`,
    `Demande de disponibilité — ${v.name}`,
    `Dates : du ${from} au ${to} (${state.days} ${state.days > 1 ? "jours" : "jour"})`,
    `Formule : ${state.chauffeur ? "Avec chauffeur privé" : "Conduite libre"}`,
    `Remise souhaitée : ${p.label} (${p.feeText})`,
    `Zone : ${scope}`,
    flightOrHotel ? `Vol / Yacht / Hôtel : ${flightOrHotel}` : "",
    `Estimation affichée : ${formatEuro(grandTotal)}`,
    guestName ? `Nom : ${guestName}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

function updateSummaryCard() {
  if (!formEls) return;
  const v = getVehicle(state.vehicleId);
  const p = getPickup(state.pickupId);
  const { total } = calculateVehiclePrice(v, state.days);
  const chauffeurCost = state.chauffeur
    ? state.days * SITE_CONFIG.brand.chauffeurDailyRate
    : 0;
  const grandTotal = total + chauffeurCost + p.fee;
  const from = formatDateFrench(formEls.startDate.value);
  const to = formatDateFrench(formEls.endDate.value);

  formEls.startDisplay.textContent = from;
  formEls.endDisplay.textContent = to;

  document.getElementById("summary-category").textContent =
    v.collection === "supercar" ? "Collection Supercars 3D" : "Collection Grand Tourisme";
  document.getElementById("summary-model").textContent = v.name;
  document.getElementById("summary-color").textContent = v.colorName;
  document.getElementById("summary-dates").textContent = `${from} → ${to}`;
  document.getElementById("summary-duration").textContent = `${state.days} ${state.days > 1 ? "jours" : "jour"} · ${(state.days * SITE_CONFIG.brand.includedKmPerDay).toLocaleString("fr-FR")} km`;
  document.getElementById("summary-pickup").textContent =
    p.fee > 0 ? `${p.label} (${p.feeText})` : p.label;
  document.getElementById("summary-chauffeur").textContent = state.chauffeur
    ? "Chauffeur privé"
    : "Conduite libre";
  document.getElementById("summary-caution").textContent = v.caution;
  document.getElementById("summary-total").textContent = formatEuro(grandTotal);

  const msg = buildConciergeMessage();
  document.getElementById("btn-send-whatsapp").href =
    `https://wa.me/${SITE_CONFIG.brand.whatsappNumber}?text=${encodeURIComponent(msg)}`;
  document.getElementById("btn-send-email").href =
    `mailto:${SITE_CONFIG.brand.email}?subject=${encodeURIComponent(`Disponibilité — ${v.name}`)}&body=${encodeURIComponent(msg)}`;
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
    flight: document.getElementById("form-flight"),
  };

  formEls.vehicle.innerHTML = SITE_CONFIG.vehicles
    .map((v) => `<option value="${v.id}">${v.name} — ${formatEuro(v.dailyRate)} / j</option>`)
    .join("");

  formEls.pickup.innerHTML = SITE_CONFIG.pickupPoints
    .map((p) => `<option value="${p.id}">${p.label} (${p.feeText})</option>`)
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

  [
    [document.getElementById("start-date-field"), formEls.startDate],
    [document.getElementById("end-date-field"), formEls.endDate],
  ].forEach(([wrap, input]) => {
    wrap.addEventListener("click", () => {
      if (typeof input.showPicker === "function") {
        try {
          input.showPicker();
        } catch {
          input.focus();
        }
      }
    });
  });

  formEls.vehicle.addEventListener("change", () => {
    const v = getVehicle(formEls.vehicle.value);
    setSelectedVehicle(v.id, { syncHero3D: v.collection === "supercar" });
  });

  formEls.pickup.addEventListener("change", () => {
    state.pickupId = formEls.pickup.value;
    if (window.__selectPickupFromForm) window.__selectPickupFromForm(state.pickupId);
    updateSummaryCard();
  });

  formEls.chauffeur.addEventListener("change", () => {
    state.chauffeur = formEls.chauffeur.value === "yes";
    if (window.__syncConfigurator) window.__syncConfigurator();
    updateSummaryCard();
  });

  formEls.scope.addEventListener("change", () => {
    state.scopeId = formEls.scope.value;
    updateSummaryCard();
  });

  formEls.name.addEventListener("input", updateSummaryCard);
  formEls.flight.addEventListener("input", updateSummaryCard);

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
    if (window.__syncConfigurator) window.__syncConfigurator();
    updateSummaryCard();
  };

  formEls.startDate.addEventListener("change", handleDateChange);
  formEls.endDate.addEventListener("change", handleDateChange);

  syncBookingFormFromState(false);
}

// ============================================================================
// INITIALISATION
// ============================================================================
document.addEventListener("DOMContentLoaded", () => {
  initSmoothScroll();
  initBookingForm();
  initHero3D();
  initMaison();
  initGarage();
  initConfigurator();
  initExperience();
  initConcierge();
  initFaq();
  initScrollChoreography();
  initTopbar();
});
