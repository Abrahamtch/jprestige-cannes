/**
 * JPrestige Cannes — Showroom 3D WebGL Temps Réel (Three.js + Draco local)
 *
 * Scène studio photographique sur cyclorama obsidienne infini :
 *   - Environnement PMREM custom (softboxes LED plafond + rim champagne + fill froid)
 *   - Sol obsidienne légèrement réfléchissant + ombre de contact douce + anneau laiton
 *   - Rotation 360° fluide 60 FPS (OrbitControls amortis, sans jamais bloquer le scroll page)
 *   - Changement de teinte carrosserie clearcoat en temps réel sur chaque modèle
 *   - Presets caméra cinématiques animés par GSAP + bascule ambiance Studio / Nuit Croisette
 *   - Préchargement silencieux en arrière-plan & pause GPU automatique hors écran
 */

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const CAMERA_PRESETS = {
  front34: { pos: [-4.55, 1.32, 4.85], target: [0, 0.42, 0] },
  side: { pos: [-5.95, 1.08, 0.12], target: [0, 0.44, 0] },
  rear34: { pos: [4.65, 1.36, -4.55], target: [0, 0.45, 0] },
  top: { pos: [-3.1, 3.65, 3.4], target: [0, 0.25, 0] },
};

export class Showroom3DEngine {
  constructor({
    containerEl,
    onLoadingChange,
    onUserInteract,
    onReady,
    onError,
    reducedMotion = false,
  }) {
    this.containerEl = containerEl;
    this.onLoadingChange = onLoadingChange || (() => {});
    this.onUserInteract = onUserInteract || (() => {});
    this.onReady = onReady || (() => {});
    this.onError = onError || (() => {});
    this.reducedMotion = Boolean(reducedMotion);

    this.modelCache = new Map();
    this.paintMaterials = new Map();
    this.currentVehicle = null;
    this.currentPaintHex = null;
    this.atmosphere = "studio";

    this.isInView = true;
    this.isDestroyed = false;
    this.rafId = null;
    this.resumeAutoRotateTimer = null;
    this.clock = new THREE.Clock();

    this._initRenderer();
    this._initScene();
    this._initStudioEnvironment();
    this._initFloor();
    this._initControls();
    this._initLoader();
    this._bindLifecycle();
    this.renderer.render(this.scene, this.camera);
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.24;
    this.containerEl.innerHTML = "";
    this.containerEl.appendChild(this.renderer.domElement);
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050608);
    // Exponential fog blends the reflective obsidian studio floor seamlessly into infinite void
    this.scene.fog = new THREE.FogExp2(0x050608, 0.056);

    const rect = this.containerEl.getBoundingClientRect();
    const aspect = (rect.width || window.innerWidth) / (rect.height || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(34, aspect, 0.1, 80);
    this.camera.position.set(...CAMERA_PRESETS.front34.pos);

    this.keyLight = new THREE.DirectionalLight(0xfff8ee, 2.2);
    this.keyLight.position.set(4.5, 8.5, 5.2);
    this.scene.add(this.keyLight);

    this.rimGoldLight = new THREE.DirectionalLight(0xdcb884, 1.55);
    this.rimGoldLight.position.set(-6.5, 3.0, -4.5);
    this.scene.add(this.rimGoldLight);

    this.coolFillLight = new THREE.DirectionalLight(0x7ca2d1, 0.85);
    this.coolFillLight.position.set(6.0, 2.2, -3.5);
    this.scene.add(this.coolFillLight);

    this.hemiLight = new THREE.HemisphereLight(0xd4dff2, 0x090b10, 0.85);
    this.scene.add(this.hemiLight);

    this.modelGroup = new THREE.Group();
    this.scene.add(this.modelGroup);
  }

  _initStudioEnvironment() {
    // Custom photographic studio softbox rig baked into PMREM reflections
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x040508);

    const addPanel = (w, h, hex, intensity, pos, rot) => {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(hex).multiplyScalar(intensity),
          side: THREE.DoubleSide,
        })
      );
      mesh.position.set(...pos);
      mesh.rotation.set(...rot);
      envScene.add(mesh);
    };

    // Main overhead architectural LED light strip (liquid specular ribbon across hood & roof)
    addPanel(16, 2.6, 0xffffff, 4.2, [0, 6.2, 0], [Math.PI / 2, 0, 0]);
    // Front & rear angled studio cyclorama softboxes
    addPanel(14, 1.7, 0xffebd1, 3.0, [0, 5.0, 4.9], [Math.PI / 2.6, 0, 0]);
    addPanel(14, 1.7, 0xd4e5ff, 2.5, [0, 5.0, -4.9], [-Math.PI / 2.6, 0, 0]);
    // Champagne gold left flank edge highlight
    addPanel(12, 2.0, 0xe8c796, 2.1, [-7.5, 2.2, 0], [0, Math.PI / 2, 0]);
    // Cool silver-blue right flank sculptural contrast
    addPanel(12, 2.0, 0x8fb2da, 1.7, [7.5, 2.2, 0], [0, -Math.PI / 2, 0]);
    // Low horizon accent strip
    addPanel(16, 0.7, 0xd6b485, 1.2, [0, 0.9, -7.8], [0, 0, 0]);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(envScene, 0.03);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 1.25;
    pmrem.dispose();
  }

  _createContactShadowTexture() {
    const size = 512;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");

    ctx.clearRect(0, 0, size, size);
    // Broad ambient underbody shadow
    const g1 = ctx.createRadialGradient(256, 256, 30, 256, 256, 240);
    g1.addColorStop(0, "rgba(0, 0, 0, 0.92)");
    g1.addColorStop(0.48, "rgba(0, 0, 0, 0.65)");
    g1.addColorStop(0.78, "rgba(0, 0, 0, 0.2)");
    g1.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  _initFloor() {
    // Deep satin obsidian studio floor melting seamlessly into FogExp2
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x06080c,
      roughness: 0.46,
      metalness: 0.32,
      envMapIntensity: 0.42,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(36, 72), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    this.scene.add(floor);

    // Soft grounded elliptical contact shadow directly underneath chassis & tires
    const shadowTex = this._createContactShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.35, 5.75),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.94,
        depthWrite: false,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.003;
    this.scene.add(shadowPlane);

    // Subtle double hairline turntable plinth ring (Riviera Champagne Gold)
    this.ringPrimary = new THREE.Mesh(
      new THREE.RingGeometry(3.04, 3.065, 112),
      new THREE.MeshBasicMaterial({
        color: 0xd6b485,
        transparent: true,
        opacity: 0.36,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.ringPrimary.rotation.x = -Math.PI / 2;
    this.ringPrimary.position.y = 0.005;
    this.scene.add(this.ringPrimary);

    this.ringOuter = new THREE.Mesh(
      new THREE.RingGeometry(3.36, 3.372, 112),
      new THREE.MeshBasicMaterial({
        color: 0xf6f4ef,
        transparent: true,
        opacity: 0.12,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.ringOuter.rotation.x = -Math.PI / 2;
    this.ringOuter.position.y = 0.005;
    this.scene.add(this.ringOuter);
  }

  _initControls() {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.enableZoom = false; // Never hijack page wheel scroll
    this.controls.enablePan = false;
    this.controls.rotateSpeed = 0.72;
    this.controls.minPolarAngle = Math.PI * 0.14;
    this.controls.maxPolarAngle = Math.PI * 0.482;
    this.controls.target.set(...CAMERA_PRESETS.front34.target);
    this.controls.autoRotate = !this.reducedMotion;
    this.controls.autoRotateSpeed = 0.55;
    this.controls.update();

    this.controls.addEventListener("start", () => {
      this.controls.autoRotate = false;
      clearTimeout(this.resumeAutoRotateTimer);
      this.onUserInteract();
    });

    this.controls.addEventListener("end", () => {
      if (this.reducedMotion) return;
      clearTimeout(this.resumeAutoRotateTimer);
      this.resumeAutoRotateTimer = setTimeout(() => {
        if (this.controls) this.controls.autoRotate = true;
      }, 4500);
    });
  }

  _initLoader() {
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath("assets/draco/");
    this.gltfLoader = new GLTFLoader();
    this.gltfLoader.setDRACOLoader(dracoLoader);
  }

  _prepareModel(vehicle, gltfScene) {
    const root = gltfScene;
    const paintMats = [];
    const targetMatName = vehicle.model3d.paintMaterial;

    root.traverse((obj) => {
      // Remove opaque headlight beam cone artifacts present on some game exports
      if (/glow/i.test(obj.name)) {
        obj.visible = false;
        return;
      }
      if (!obj.isMesh || !obj.material) return;

      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((mat) => {
        if (mat.name === "Glass_Gray" || mat.name === "Projector_Glass") {
          mat.color.set(0x101622);
          mat.transparent = true;
          mat.opacity = 0.34;
          mat.roughness = 0.05;
          mat.metalness = 0.18;
          mat.envMapIntensity = 1.4;
          mat.needsUpdate = true;
        } else if (mat.name === targetMatName) {
          // Elevate bodywork finish to liquid showroom clearcoat
          if ("clearcoat" in mat) {
            mat.clearcoat = vehicle.model3d.clearcoat ?? 1.0;
            mat.clearcoatRoughness = 0.06;
          }
          if ("metalness" in mat && vehicle.model3d.metalness !== undefined) {
            mat.metalness = vehicle.model3d.metalness;
          }
          if ("roughness" in mat && vehicle.model3d.roughness !== undefined) {
            mat.roughness = vehicle.model3d.roughness;
          }
          mat.envMapIntensity = 1.4;
          mat.needsUpdate = true;
          if (!paintMats.includes(mat)) paintMats.push(mat);
        }
      });
    });

    root.updateMatrixWorld(true);
    const box = new THREE.Box3();
    root.traverse((o) => {
      if (o.isMesh && o.visible) box.expandByObject(o);
    });

    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.z) || 1;
    const scale = (vehicle.model3d.targetLength || 4.6) / maxDim;
    root.scale.setScalar(scale);

    if (vehicle.model3d.rotationY) {
      root.rotation.y = vehicle.model3d.rotationY;
    }

    root.updateMatrixWorld(true);
    const scaledBox = new THREE.Box3();
    root.traverse((o) => {
      if (o.isMesh && o.visible) scaledBox.expandByObject(o);
    });
    const center = new THREE.Vector3();
    scaledBox.getCenter(center);

    root.position.set(-center.x, -scaledBox.min.y + 0.002, -center.z);

    this.paintMaterials.set(vehicle.id, paintMats);
    return root;
  }

  async _fetchAndCache(vehicle) {
    if (this.modelCache.has(vehicle.id)) {
      return this.modelCache.get(vehicle.id);
    }
    const gltf = await this.gltfLoader.loadAsync(vehicle.model3d.src);
    const prepared = this._prepareModel(vehicle, gltf.scene);
    this.modelCache.set(vehicle.id, prepared);
    return prepared;
  }

  preloadVehicles(vehicles) {
    // Load remaining GLBs sequentially one-by-one during idle so GPU/CPU never stutters
    const queue = vehicles.filter((v) => v.model3d && !this.modelCache.has(v.id));
    const next = async () => {
      if (this.isDestroyed || queue.length === 0) return;
      const v = queue.shift();
      try {
        await this._fetchAndCache(v);
      } catch {
        // ignore background preload errors
      }
      if (queue.length > 0) setTimeout(next, 600);
    };
    setTimeout(next, 900);
  }

  async loadVehicle(vehicle, paintHex = null) {
    if (!vehicle || !vehicle.model3d) return false;
    this.currentVehicle = vehicle;
    const isCached = this.modelCache.has(vehicle.id);
    if (!isCached) this.onLoadingChange(true, vehicle);

    try {
      const model = await this._fetchAndCache(vehicle);
      // Guard against stale async switch
      if (this.currentVehicle.id !== vehicle.id) return false;

      while (this.modelGroup.children.length > 0) {
        this.modelGroup.remove(this.modelGroup.children[0]);
      }
      this.modelGroup.add(model);

      // Apply requested or default showroom paint
      const targetHex = paintHex || vehicle.defaultPaint;
      if (targetHex) this.setPaintColor(targetHex, false);

      // Subtle studio lift entrance
      if (window.gsap && !this.reducedMotion) {
        window.gsap.fromTo(
          this.modelGroup.position,
          { y: -0.05 },
          { y: 0, duration: 0.65, ease: "power3.out" }
        );
      }

      this.setCameraPreset("front34", !isCached ? false : true);
      this.renderer.render(this.scene, this.camera);
      this._startLoop();
      this.onLoadingChange(false, vehicle);
      this.onReady(vehicle);
      return true;
    } catch (err) {
      this.onLoadingChange(false, vehicle);
      this.onError(err);
      return false;
    }
  }

  setPaintColor(hex, animate = true) {
    if (!this.currentVehicle || !hex) return;
    this.currentPaintHex = hex;
    const mats = this.paintMaterials.get(this.currentVehicle.id) || [];
    const targetColor = new THREE.Color(hex);

    mats.forEach((mat) => {
      if (animate && window.gsap && !this.reducedMotion) {
        window.gsap.to(mat.color, {
          r: targetColor.r,
          g: targetColor.g,
          b: targetColor.b,
          duration: 0.55,
          ease: "power2.out",
        });
      } else {
        mat.color.copy(targetColor);
      }
    });
  }

  setAtmosphere(mode) {
    this.atmosphere = mode === "night" ? "night" : "studio";
    const isNight = this.atmosphere === "night";

    const targetEnv = isNight ? 0.62 : 1.25;
    const targetKey = isNight ? 0.72 : 2.2;
    const targetRim = isNight ? 2.65 : 1.55;
    const targetHemi = isNight ? 0.35 : 0.85;
    const targetRing = isNight ? 0.62 : 0.36;

    if (window.gsap && !this.reducedMotion) {
      window.gsap.to(this.scene, { environmentIntensity: targetEnv, duration: 0.7, ease: "power2.out" });
      window.gsap.to(this.keyLight, { intensity: targetKey, duration: 0.7, ease: "power2.out" });
      window.gsap.to(this.rimGoldLight, { intensity: targetRim, duration: 0.7, ease: "power2.out" });
      window.gsap.to(this.hemiLight, { intensity: targetHemi, duration: 0.7, ease: "power2.out" });
      window.gsap.to(this.ringPrimary.material, { opacity: targetRing, duration: 0.7, ease: "power2.out" });
    } else {
      this.scene.environmentIntensity = targetEnv;
      this.keyLight.intensity = targetKey;
      this.rimGoldLight.intensity = targetRim;
      this.hemiLight.intensity = targetHemi;
      this.ringPrimary.material.opacity = targetRing;
    }
  }

  _getResponsivePreset(presetId) {
    const base = CAMERA_PRESETS[presetId] || CAMERA_PRESETS.front34;
    const rect = this.containerEl.getBoundingClientRect();
    const aspect = (rect.width || window.innerWidth) / (rect.height || window.innerHeight);
    if (aspect >= 0.95) return base;
    // Pull camera back on portrait mobile so full car fits cleanly nose-to-tail below top HUD
    const distScale = Math.min(2.2, Math.max(1.4, 1.32 / Math.sqrt(Math.max(0.35, aspect))));
    return {
      pos: [base.pos[0] * distScale, base.pos[1] * (distScale * 0.88), base.pos[2] * distScale],
      target: [base.target[0], base.target[1] + 0.34, base.target[2]],
    };
  }

  setCameraPreset(presetId, animate = true) {
    this.activePresetId = presetId || "front34";
    const preset = this._getResponsivePreset(this.activePresetId);
    if (animate && window.gsap && !this.reducedMotion) {
      this.controls.autoRotate = false;
      window.gsap.killTweensOf(this.camera.position);
      window.gsap.killTweensOf(this.controls.target);
      window.gsap.to(this.camera.position, {
        x: preset.pos[0],
        y: preset.pos[1],
        z: preset.pos[2],
        duration: 1.05,
        ease: "power3.inOut",
      });
      window.gsap.to(this.controls.target, {
        x: preset.target[0],
        y: preset.target[1],
        z: preset.target[2],
        duration: 1.05,
        ease: "power3.inOut",
        onComplete: () => {
          clearTimeout(this.resumeAutoRotateTimer);
          this.resumeAutoRotateTimer = setTimeout(() => {
            if (this.controls && !this.reducedMotion) this.controls.autoRotate = true;
          }, 3500);
        },
      });
    } else {
      this.camera.position.set(...preset.pos);
      this.controls.target.set(...preset.target);
      this.controls.update();
    }
  }

  resize() {
    if (!this.renderer || !this.camera) return;
    const rect = this.containerEl.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.activePresetId) {
      const preset = this._getResponsivePreset(this.activePresetId);
      this.camera.position.set(...preset.pos);
      this.controls.target.set(...preset.target);
      this.controls.update();
    }
  }

  _bindLifecycle() {
    this.resize();
    window.addEventListener("resize", () => this.resize());

    if ("IntersectionObserver" in window) {
      this.observer = new IntersectionObserver(
        (entries) => {
          const visible = entries[0]?.isIntersecting ?? true;
          this.isInView = visible;
          if (visible && !this.rafId) this._startLoop();
        },
        { threshold: 0.05 }
      );
      this.observer.observe(this.containerEl);
    }
  }

  _startLoop() {
    if (this.rafId || this.isDestroyed) return;
    const tick = () => {
      if (!this.isInView || this.isDestroyed) {
        this.rafId = null;
        return;
      }
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }
}
