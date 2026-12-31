/**
 * JPrestige Cannes — Moteur 360° Hybride du Hero
 *
 * Supporte automatiquement 3 modes par véhicule (configurés dans site.config.js) :
 *   1. "glb"       : Vraie 3D temps réel WebGL (Three.js + GLTFLoader + Draco + OrbitControls + Studio PMREM)
 *                    Actif dès qu'un fichier `model3d` (.glb) est défini et présent dans assets/models/.
 *   2. "sequence"  : Vraie rotation 360° pré-rendue sur <canvas> (méthode Lagune Auto / Apple :
 *                    36 à 72 frames WebP dans assets/turntable/<id>/001.webp...036.webp).
 *   3. "studio"    : Fallback propre et fluide sur les 3 angles studio (Trois-quarts · Profil · Détail)
 *                    sans faux effet 360° cassé.
 */

export class Hero360Engine {
  constructor({ stageEl, rigEl, canvasEl, webglContainerEl, onModeChange, reducedMotion }) {
    this.stageEl = stageEl;
    this.rigEl = rigEl;
    this.canvasEl = canvasEl;
    this.webglContainerEl = webglContainerEl;
    this.onModeChange = onModeChange || (() => {});
    this.reducedMotion = Boolean(reducedMotion);

    this.activeMode = "studio"; // "glb" | "sequence" | "studio"
    this.currentVehicle = null;

    // Sequence canvas state
    this.seqFrames = [];
    this.seqFrameFloat = 0;
    this.seqTargetFloat = 0;
    this.seqDragging = false;
    this.seqStartX = 0;
    this.seqStartFrame = 0;
    this.seqRafId = null;

    // Three.js WebGL lazy state
    this.three = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.controls = null;
    this.modelGroup = null;
    this.glbCache = new Map();
    this.webglRafId = null;
    this.webglActive = false;

    this._bindSequencePointerEvents();
    this._bindResize();
  }

  async setVehicle(vehicle) {
    this.currentVehicle = vehicle;

    // Priority 1: Real-time 3D WebGL .glb if configured and reachable
    if (vehicle.model3d && vehicle.model3d.src) {
      const ok = await this._tryLoadGlbMode(vehicle);
      if (ok) return "glb";
    }

    // Priority 2: Pre-rendered 360° frame sequence on <canvas>
    if (vehicle.turntable && vehicle.turntable.count >= 12 && vehicle.turntable.pattern) {
      const ok = await this._tryLoadSequenceMode(vehicle);
      if (ok) return "sequence";
    }

    // Priority 3: Clean 3-angle studio fallback
    this._activateStudioFallback();
    return "studio";
  }

  // ==========================================================================
  // MODE 1 — REAL-TIME WEBGL 360° (Three.js loaded lazily from CDN ES Modules)
  // ==========================================================================
  async _ensureThreeEngine() {
    if (this.three) return this.three;

    const [THREE, { GLTFLoader }, { DRACOLoader }, { OrbitControls }, { RoomEnvironment }] =
      await Promise.all([
        import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js"),
        import("https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js"),
        import("https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/DRACOLoader.js"),
        import("https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js"),
        import("https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/environments/RoomEnvironment.js"),
      ]);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.webglContainerEl.innerHTML = "";
    this.webglContainerEl.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Soft studio softbox environment reflections (Polestar / Apple clearcoat sheen)
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.85;

    const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 100);
    camera.position.set(-4.3, 1.48, 4.7);

    // Overhead key softbox + cool slate rim light
    const keyLight = new THREE.DirectionalLight(0xf6faff, 2.2);
    keyLight.position.set(4, 8, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x88b4dc, 1.15);
    rimLight.position.set(-6, 3.5, -5);
    scene.add(rimLight);

    const hemi = new THREE.HemisphereLight(0xaac7e2, 0x162433, 0.65);
    scene.add(hemi);

    // Subtle dark reflective studio contact shadow plane
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.ShadowMaterial({ opacity: 0.42 })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.rotateSpeed = 0.72;
    controls.minPolarAngle = Math.PI * 0.30;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.target.set(0, 0.65, 0);
    controls.update();

    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath("https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/");
    const gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(dracoLoader);

    const modelGroup = new THREE.Group();
    scene.add(modelGroup);

    this.three = { THREE, gltfLoader };
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.controls = controls;
    this.modelGroup = modelGroup;

    this._resizeWebGL();
    return this.three;
  }

  async _tryLoadGlbMode(vehicle) {
    try {
      // Quick HEAD check so missing .glb falls back silently without loading Three.js
      const head = await fetch(vehicle.model3d.src, { method: "HEAD" });
      if (!head.ok) return false;

      const { THREE, gltfLoader } = await this._ensureThreeEngine();
      let model = this.glbCache.get(vehicle.id);

      if (!model) {
        const gltf = await gltfLoader.loadAsync(vehicle.model3d.src);
        model = gltf.scene;

        // Normalize model scale (4.85 units length) and place tires cleanly on y = 0
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.x, size.z) || 1;
        const scale = (vehicle.model3d.targetLength || 4.85) / maxDim;
        model.scale.setScalar(scale);

        // Recenter XZ & drop bottom onto y = 0
        const scaledBox = new THREE.Box3().setFromObject(model);
        const scaledCenter = new THREE.Vector3();
        scaledBox.getCenter(scaledCenter);
        model.position.x -= scaledCenter.x;
        model.position.z -= scaledCenter.z;
        model.position.y -= scaledBox.min.y;

        if (vehicle.model3d.rotationY) {
          model.rotation.y = vehicle.model3d.rotationY;
        }

        model.traverse((node) => {
          if (node.isMesh) {
            node.castShadow = true;
            node.receiveShadow = true;
          }
        });

        this.glbCache.set(vehicle.id, model);
      }

      // Swap model cleanly inside scene
      while (this.modelGroup.children.length > 0) {
        this.modelGroup.remove(this.modelGroup.children[0]);
      }
      this.modelGroup.add(model);

      // Reset camera cleanly to front 3/4 view
      this.camera.position.set(-4.3, 1.48, 4.7);
      this.controls.target.set(0, 0.65, 0);
      this.controls.update();

      this._stopSequenceLoop();
      this.canvasEl.hidden = true;
      this.rigEl.classList.add("is-3d-hidden");
      this.webglContainerEl.hidden = false;
      this.activeMode = "glb";
      this._startWebGLLoop();
      this.onModeChange("glb");
      return true;
    } catch {
      return false;
    }
  }

  _startWebGLLoop() {
    if (this.webglActive) return;
    this.webglActive = true;
    const render = () => {
      if (!this.webglActive) return;
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
      this.webglRafId = requestAnimationFrame(render);
    };
    this.webglRafId = requestAnimationFrame(render);
  }

  _stopWebGLLoop() {
    this.webglActive = false;
    if (this.webglRafId) {
      cancelAnimationFrame(this.webglRafId);
      this.webglRafId = null;
    }
  }

  _resizeWebGL() {
    if (!this.renderer || !this.camera) return;
    const rect = this.stageEl.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  // ==========================================================================
  // MODE 2 — PRE-RENDERED 360° IMAGE SEQUENCE ON <canvas> (Apple / Lagune Auto)
  // ==========================================================================
  async _tryLoadSequenceMode(vehicle) {
    const { count, pattern } = vehicle.turntable;
    const frameUrl = (index) =>
      pattern.replace("{index}", String(index + 1).padStart(3, "0"));

    try {
      const check = await fetch(frameUrl(0), { method: "HEAD" });
      if (!check.ok) return false;
    } catch {
      return false;
    }

    this._stopWebGLLoop();
    this.webglContainerEl.hidden = true;
    this.rigEl.classList.add("is-3d-hidden");
    this.canvasEl.hidden = false;
    this.activeMode = "sequence";
    this.seqFrames = new Array(count).fill(null);
    this.seqFrameFloat = 0;
    this.seqTargetFloat = 0;

    // Load frame 0 immediately for instant display, then progressive 2-pass preloading
    const loadFrame = (idx) =>
      new Promise((resolve) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          this.seqFrames[idx] = img;
          if (idx === 0) this._drawSequenceFrame(0);
          resolve();
        };
        img.onerror = () => resolve();
        img.src = frameUrl(idx);
      });

    await loadFrame(0);

    // Pass 1: every 4th frame for immediate drag smoothness
    const pass1 = [];
    for (let i = 4; i < count; i += 4) pass1.push(loadFrame(i));
    Promise.all(pass1).then(() => {
      // Pass 2: fill all remaining intermediate frames silently
      for (let i = 1; i < count; i++) {
        if (i % 4 !== 0) loadFrame(i);
      }
    });

    this.onModeChange("sequence");
    return true;
  }

  _drawSequenceFrame(frameIndex) {
    const count = this.seqFrames.length;
    if (!count) return;
    const wrapped = ((Math.round(frameIndex) % count) + count) % count;

    // Find nearest loaded frame so rapid dragging never blanks out
    let img = this.seqFrames[wrapped];
    if (!img) {
      for (let offset = 1; offset < count; offset++) {
        img = this.seqFrames[(wrapped + offset) % count] || this.seqFrames[(wrapped - offset + count) % count];
        if (img) break;
      }
    }
    if (!img) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.stageEl.getBoundingClientRect();
    const cw = Math.max(1, Math.round(rect.width * dpr));
    const ch = Math.max(1, Math.round(rect.height * dpr));
    if (this.canvasEl.width !== cw || this.canvasEl.height !== ch) {
      this.canvasEl.width = cw;
      this.canvasEl.height = ch;
    }

    const ctx = this.canvasEl.getContext("2d");
    // Cover-fit anchored at 50% / 56% just like CSS object-position: center 56%
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const canvasRatio = cw / ch;
    let drawW, drawH, drawX, drawY;
    if (canvasRatio > imgRatio) {
      drawW = cw;
      drawH = cw / imgRatio;
      drawX = 0;
      drawY = (ch - drawH) * 0.56;
    } else {
      drawH = ch;
      drawW = ch * imgRatio;
      drawX = (cw - drawW) * 0.5;
      drawY = 0;
    }
    ctx.clearRect(0, 0, cw, ch);
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
  }

  _ensureSequenceLoop() {
    if (this.seqRafId !== null) return;
    const tick = () => {
      this.seqFrameFloat += (this.seqTargetFloat - this.seqFrameFloat) * 0.16;
      this._drawSequenceFrame(this.seqFrameFloat);
      if (this.seqDragging || Math.abs(this.seqTargetFloat - this.seqFrameFloat) > 0.02) {
        this.seqRafId = requestAnimationFrame(tick);
      } else {
        this.seqFrameFloat = this.seqTargetFloat;
        this._drawSequenceFrame(this.seqFrameFloat);
        this.seqRafId = null;
      }
    };
    this.seqRafId = requestAnimationFrame(tick);
  }

  _stopSequenceLoop() {
    if (this.seqRafId !== null) {
      cancelAnimationFrame(this.seqRafId);
      this.seqRafId = null;
    }
  }

  _bindSequencePointerEvents() {
    this.canvasEl.addEventListener("pointerdown", (e) => {
      if (this.activeMode !== "sequence") return;
      this.seqDragging = true;
      this.seqStartX = e.clientX;
      this.seqStartFrame = this.seqTargetFloat;
      this.canvasEl.setPointerCapture(e.pointerId);
      this._ensureSequenceLoop();
    });

    this.canvasEl.addEventListener("pointermove", (e) => {
      if (!this.seqDragging || this.activeMode !== "sequence") return;
      const dx = e.clientX - this.seqStartX;
      const pixelsPerFullTurn = Math.max(420, this.stageEl.clientWidth * 0.65);
      this.seqTargetFloat = this.seqStartFrame - (dx / pixelsPerFullTurn) * this.seqFrames.length;
      this._ensureSequenceLoop();
    });

    const stop = () => {
      this.seqDragging = false;
    };
    this.canvasEl.addEventListener("pointerup", stop);
    this.canvasEl.addEventListener("pointercancel", stop);
  }

  // ==========================================================================
  // MODE 3 — CLEAN 3-VIEW STUDIO FALLBACK
  // ==========================================================================
  _activateStudioFallback() {
    this._stopWebGLLoop();
    this._stopSequenceLoop();
    this.canvasEl.hidden = true;
    this.webglContainerEl.hidden = true;
    this.rigEl.classList.remove("is-3d-hidden");
    this.activeMode = "studio";
    this.onModeChange("studio");
  }

  _bindResize() {
    window.addEventListener("resize", () => {
      if (this.activeMode === "glb") this._resizeWebGL();
      if (this.activeMode === "sequence") this._drawSequenceFrame(this.seqFrameFloat);
    });
  }
}
