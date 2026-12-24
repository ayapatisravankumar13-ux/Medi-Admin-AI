import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Play,
  Pause,
  RotateCcw,
  Layers,
  Orbit,
  Maximize2,
  Minimize2,
  Cpu,
} from 'lucide-react';
import { createHealthcareTextures } from './healthcareTextures';
import {
  buildHealthcareModelScene,
  BuiltHealthcareScene,
  HEALTHCARE_MODELS,
  HealthcareModelId,
} from './healthcareModels';

interface IntelligentHealthcare3DSceneProps {
  initialModel?: HealthcareModelId;
  heightClass?: string;
  compact?: boolean;
  onModelChange?: (modelId: HealthcareModelId) => void;
}

const CAMERA_PRESETS: Record<
  HealthcareModelId,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  scanner: { pos: [3.9, 2.55, 4.35], target: [0, 1.35, 0.05] },
  helix: { pos: [3.2, 2.35, 3.6], target: [0, 1.85, 0] },
  robotics: { pos: [3.6, 2.45, 3.85], target: [0, 1.45, 0.35] },
};

export const IntelligentHealthcare3DScene: React.FC<IntelligentHealthcare3DSceneProps> = ({
  initialModel = 'scanner',
  heightClass = 'h-[420px] sm:h-[480px]',
  compact = false,
  onModelChange,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const [activeModel, setActiveModel] = useState<HealthcareModelId>(initialModel);
  const [isPlaying, setIsPlaying] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return true;
  });
  const [exploded, setExploded] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [speedMultiplier, setSpeedMultiplier] = useState<0.5 | 1 | 1.8>(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  // Refs synced to animation loop without tearing down WebGL context
  const activeModelRef = useRef<HealthcareModelId>(activeModel);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const explodedRef = useRef<boolean>(exploded);
  const autoRotateRef = useRef<boolean>(autoRotate);
  const speedRef = useRef<number>(speedMultiplier);

  const resetCameraFnRef = useRef<(() => void) | null>(null);
  const switchModelFnRef = useRef<((id: HealthcareModelId) => void) | null>(null);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    explodedRef.current = exploded;
  }, [exploded]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    speedRef.current = speedMultiplier;
  }, [speedMultiplier]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Software GL probe before creating final renderer parameters
    let isSoftwareGl = false;
    try {
      const probeCanvas = document.createElement('canvas');
      const probeGl =
        probeCanvas.getContext('webgl2') ||
        probeCanvas.getContext('webgl') ||
        (probeCanvas.getContext('experimental-webgl') as WebGLRenderingContext | null);
      if (!probeGl) {
        setWebglUnavailable(true);
        return;
      }
      const dbg = probeGl.getExtension('WEBGL_debug_renderer_info');
      const unmasked = dbg ? String(probeGl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(unmasked);
    } catch {
      setWebglUnavailable(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // 2. Scene, Fog & Environment
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x08172c);
    scene.fog = new THREE.FogExp2(0x08172c, 0.045);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    // 3. Camera & OrbitControls
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    const initialPreset = CAMERA_PRESETS[activeModelRef.current];
    camera.position.set(...initialPreset.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.4;
    controls.maxDistance = 9.5;
    controls.minPolarAngle = 0.18;
    controls.maxPolarAngle = Math.PI / 2 - 0.06;
    controls.target.set(...initialPreset.target);
    controls.autoRotate = autoRotateRef.current;
    controls.autoRotateSpeed = 1.1;
    controls.update();

    // 4. Calibrated Three-Point Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.2);
    keyLight.position.set(5.5, 8.0, 5.0);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 22;
      keyLight.shadow.camera.left = -4.5;
      keyLight.shadow.camera.right = 4.5;
      keyLight.shadow.camera.top = 4.5;
      keyLight.shadow.camera.bottom = -4.5;
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.35);
    rimLight.position.set(-5.0, 4.0, -5.5);
    scene.add(rimLight);

    // 5. Procedural Textures & Grounded Clinical Telemetry Floor
    const textures = createHealthcareTextures(renderer.capabilities.getMaxAnisotropy());
    const floorGeo = new THREE.CircleGeometry(9, 48);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      map: textures.floorGrid,
      roughness: 0.75,
      metalness: 0.2,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.receiveShadow = !isSoftwareGl;
    scene.add(floorMesh);

    const floorRingGeo = new THREE.RingGeometry(2.6, 2.65, 64);
    floorRingGeo.rotateX(-Math.PI / 2);
    const floorRingMat = new THREE.MeshBasicMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    });
    const floorRing = new THREE.Mesh(floorRingGeo, floorRingMat);
    floorRing.position.y = 0.01;
    scene.add(floorRing);

    // 6. Active Composite Healthcare Model
    let currentBuilt: BuiltHealthcareScene = buildHealthcareModelScene(
      activeModelRef.current,
      textures,
      isSoftwareGl
    );
    scene.add(currentBuilt.root);

    // Pre-allocated smooth camera transition vectors
    const desiredCamPos = new THREE.Vector3(...initialPreset.pos);
    const desiredTarget = new THREE.Vector3(...initialPreset.target);
    let camTransitionActive = false;

    const triggerCameraReset = (modelId: HealthcareModelId) => {
      const preset = CAMERA_PRESETS[modelId];
      desiredCamPos.set(...preset.pos);
      desiredTarget.set(...preset.target);
      camTransitionActive = true;
    };

    resetCameraFnRef.current = () => {
      triggerCameraReset(activeModelRef.current);
    };

    switchModelFnRef.current = (id: HealthcareModelId) => {
      if (id === activeModelRef.current) return;
      activeModelRef.current = id;
      scene.remove(currentBuilt.root);
      currentBuilt.dispose();
      currentBuilt = buildHealthcareModelScene(id, textures, isSoftwareGl);
      scene.add(currentBuilt.root);
      triggerCameraReset(id);
    };

    // Cancel camera auto-transition if user drags manually
    const onControlStart = () => {
      camTransitionActive = false;
    };
    controls.addEventListener('start', onControlStart);

    // 7. ResizeObserver for crisp container-bound rendering
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 200);
        const h = Math.max(entry.contentRect.height, 200);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    // 8. Animation Loop with Software-GL GPU fence pacing
    let disposed = false;
    let rafId = 0;
    let fenceTimeoutId: ReturnType<typeof setTimeout> | null = null;
    let lastTime = performance.now();
    let simElapsed = 0;
    let explodedMix = 0;

    const rawGl = renderer.getContext();
    const isWebGL2 =
      typeof WebGL2RenderingContext !== 'undefined' && rawGl instanceof WebGL2RenderingContext;

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      if (!isSoftwareGl || !isWebGL2) {
        rafId = requestAnimationFrame(cb);
        return;
      }
      const gl2 = rawGl as WebGL2RenderingContext;
      const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        rafId = requestAnimationFrame(cb);
        return;
      }
      gl2.flush();
      const deadline = performance.now() + 80;
      const poll = () => {
        if (disposed) {
          gl2.deleteSync(sync);
          return;
        }
        const status = gl2.clientWaitSync(sync, 0, 0);
        if (status !== gl2.TIMEOUT_EXPIRED || performance.now() >= deadline) {
          gl2.deleteSync(sync);
          rafId = requestAnimationFrame(cb);
        } else {
          fenceTimeoutId = setTimeout(poll, 4);
        }
      };
      fenceTimeoutId = setTimeout(poll, 4);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDelta = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;

      if (isPlayingRef.current) {
        simElapsed += rawDelta * speedRef.current;
      }

      const targetExplode = explodedRef.current ? 1 : 0;
      explodedMix = THREE.MathUtils.damp(explodedMix, targetExplode, 6.5, rawDelta);

      currentBuilt.update(simElapsed, rawDelta, explodedMix);

      if (camTransitionActive) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamPos.x, 5.5, rawDelta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamPos.y, 5.5, rawDelta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamPos.z, 5.5, rawDelta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredTarget.x, 5.5, rawDelta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredTarget.y, 5.5, rawDelta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredTarget.z, 5.5, rawDelta);
        if (camera.position.distanceTo(desiredCamPos) < 0.02) {
          camTransitionActive = false;
        }
      }

      controls.autoRotate = autoRotateRef.current && isPlayingRef.current;
      controls.update();
      renderer.render(scene, camera);

      afterDraw(tick);
    };

    afterDraw(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (fenceTimeoutId) clearTimeout(fenceTimeoutId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();

      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      currentBuilt.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      floorRingGeo.dispose();
      floorRingMat.dispose();
      textures.dispose();
      envTarget.dispose();
      pmremGenerator.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleSelectModel = (id: HealthcareModelId) => {
    setActiveModel(id);
    switchModelFnRef.current?.(id);
    onModelChange?.(id);
  };

  const handleToggleFullscreen = () => {
    const el = wrapperRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const currentMeta =
    HEALTHCARE_MODELS.find((m) => m.id === activeModel) || HEALTHCARE_MODELS[0];

  return (
    <div
      ref={wrapperRef}
      className={`relative w-full ${
        isFullscreen ? 'h-screen' : heightClass
      } rounded-xl overflow-hidden bg-[#08172C] border border-slate-800 select-none`}
    >
      {/* Isolated WebGL mount container — zero DOM overlays inside */}
      <div ref={mountRef} className="absolute inset-0" aria-label={`3D model: ${currentMeta.title}`} />

      {/* Fallback when WebGL is unavailable or context lost */}
      {(webglUnavailable || contextLost) && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 text-center bg-[#08172C]">
          <Cpu className="w-10 h-10 text-sky-400 mb-3" />
          <p className="font-display text-base font-semibold text-white">
            {currentMeta.title}
          </p>
          <p className="text-xs text-slate-300 mt-1 max-w-sm">
            {contextLost
              ? '3D graphics context paused. Restoring hardware acceleration...'
              : 'Interactive 3D rendering requires WebGL support in this browser.'}
          </p>
        </div>
      )}

      {/* Top-Left Title Caption Overlay (no backdrop-blur over WebGL) */}
      <div className="absolute top-3 left-3 right-3 z-10 pointer-events-none flex items-start justify-between gap-3">
        <div className="bg-[#0B1F3A]/92 border border-white/15 rounded-lg px-3.5 py-2.5 max-w-md pointer-events-auto">
          <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-sky-300">
            <span>Interactive 3D</span>
            <span className="text-slate-500">·</span>
            <span>{currentMeta.badge}</span>
          </div>
          <h3 className="font-display text-sm sm:text-base font-semibold text-white mt-0.5 leading-snug">
            {currentMeta.title}
          </h3>
          {!compact && (
            <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
              {currentMeta.subtitle}
            </p>
          )}
        </div>

        {/* Top-Right Compact Interaction Hint & Fullscreen */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <span className="hidden sm:inline-block bg-[#0B1F3A]/92 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-300 whitespace-nowrap">
            Drag to orbit · Scroll to zoom
          </span>
          <button
            type="button"
            onClick={handleToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen 3D view' : 'Expand 3D view'}
            className="p-2 rounded-lg bg-[#0B1F3A]/92 border border-white/15 text-slate-200 hover:text-white hover:border-sky-400/50 transition-colors"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Bottom Dock: Model Switcher & Playback/Inspection Controls */}
      <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        {/* Scene Selector */}
        <div className="flex flex-wrap items-center gap-1.5 bg-[#0B1F3A]/94 border border-white/15 rounded-lg p-1 pointer-events-auto">
          {HEALTHCARE_MODELS.map((model) => {
            const active = model.id === activeModel;
            return (
              <button
                key={model.id}
                type="button"
                onClick={() => handleSelectModel(model.id)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#2563EB] text-white'
                    : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
              >
                {model.title}
              </button>
            );
          })}
        </div>

        {/* Inspection Controls */}
        <div className="flex items-center gap-1.5 bg-[#0B1F3A]/94 border border-white/15 rounded-lg p-1 pointer-events-auto">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-label={isPlaying ? 'Pause 3D animation' : 'Play 3D animation'}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-200 hover:bg-white/10 hover:text-white transition-colors whitespace-nowrap"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>

          <button
            type="button"
            onClick={() => setExploded((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              exploded
                ? 'bg-sky-500/25 text-sky-200 border border-sky-400/40'
                : 'text-slate-200 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{exploded ? 'Assemble' : 'Explode'}</span>
          </button>

          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            aria-label="Toggle auto-orbit"
            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              autoRotate ? 'text-sky-300 bg-white/10' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Orbit className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Orbit</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setSpeedMultiplier((s) => (s === 1 ? 1.8 : s === 1.8 ? 0.5 : 1))
            }
            className="px-2 py-1.5 rounded-md text-xs font-mono tabular-nums text-slate-200 hover:bg-white/10 hover:text-white transition-colors whitespace-nowrap"
            title="Cycle animation speed"
          >
            {speedMultiplier}x
          </button>

          <button
            type="button"
            onClick={() => resetCameraFnRef.current?.()}
            aria-label="Reset 3D camera"
            className="p-1.5 rounded-md text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
            title="Reset camera view"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
