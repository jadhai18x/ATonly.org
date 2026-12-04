import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CharacterConfig } from '../types/game';
import {
  buildStudioCharacter3D,
  enableGlbPbrShadows,
} from './farm3d/farmModels3D';

export type StudioCameraPreset = 'full' | 'face' | 'back';

export interface CharacterStudioSceneHandle {
  focusPreset: (preset: StudioCameraPreset) => void;
  zoomIn: () => void;
  zoomOut: () => void;
}

interface CharacterStudioScene3DProps {
  character: CharacterConfig;
  autoRotate?: boolean;
  onModelSourceChange?: (source: 'glb' | 'pbr') => void;
}

const STAGE_TOP_Y = 0.24;

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const probeGl =
      probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!probeGl) return true;
    const ext = probeGl.getExtension('WEBGL_debug_renderer_info');
    let isSw = false;
    if (ext) {
      const rendererStr = String(
        probeGl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || ''
      );
      isSw = /SwiftShader|llvmpipe|Mesa|Software/i.test(rendererStr);
    }
    try {
      probeGl.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      // Ignore probe cleanup errors
    }
    return isSw;
  } catch {
    return true;
  }
}

function disposeObjectSubtree(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      if (child.geometry) child.geometry.dispose();
      const mats = Array.isArray(child.material)
        ? child.material
        : [child.material];
      for (const m of mats) {
        if (m && typeof m.dispose === 'function') m.dispose();
      }
    }
  });
}

// Cache whether ./models/male.glb or ./models/female.glb exists as a valid binary GLB
const glbAvailabilityCache = new Map<'male' | 'female', ArrayBuffer | null>();

async function tryFetchValidGlbBuffer(
  gender: 'male' | 'female'
): Promise<ArrayBuffer | null> {
  if (glbAvailabilityCache.has(gender)) {
    return glbAvailabilityCache.get(gender) ?? null;
  }
  try {
    const res = await fetch(`./models/${gender}.glb`, { cache: 'force-cache' });
    if (!res.ok) {
      glbAvailabilityCache.set(gender, null);
      return null;
    }
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('text/html')) {
      glbAvailabilityCache.set(gender, null);
      return null;
    }
    const buf = await res.arrayBuffer();
    // Verify binary glTF magic header: 'glTF' (0x46546C67 little-endian)
    if (buf.byteLength < 12) {
      glbAvailabilityCache.set(gender, null);
      return null;
    }
    const magic = new DataView(buf).getUint32(0, true);
    if (magic !== 0x46546c67) {
      glbAvailabilityCache.set(gender, null);
      return null;
    }
    glbAvailabilityCache.set(gender, buf);
    return buf;
  } catch {
    glbAvailabilityCache.set(gender, null);
    return null;
  }
}

export const CharacterStudioScene3D = forwardRef<
  CharacterStudioSceneHandle,
  CharacterStudioScene3DProps
>(({ character, autoRotate = false, onModelSourceChange }, ref) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const charRef = useRef(character);
  charRef.current = character;

  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;

  const onModelSourceRef = useRef(onModelSourceChange);
  onModelSourceRef.current = onModelSourceChange;

  const apiRef = useRef<{
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    desiredCamPos: THREE.Vector3 | null;
    desiredTarget: THREE.Vector3 | null;
    rebuildCharacter: (withPulse: boolean) => void;
    renderNow: () => void;
    triggerPulse: () => void;
  } | null>(null);

  useImperativeHandle(
    ref,
    () => ({
      focusPreset(preset: StudioCameraPreset) {
        const api = apiRef.current;
        if (!api) return;
        if (preset === 'face') {
          api.desiredTarget = new THREE.Vector3(0, 1.72, 0);
          api.desiredCamPos = new THREE.Vector3(0.28, 1.76, 1.55);
        } else if (preset === 'back') {
          api.desiredTarget = new THREE.Vector3(0, 1.12, 0);
          api.desiredCamPos = new THREE.Vector3(0.55, 1.55, -3.25);
        } else {
          api.desiredTarget = new THREE.Vector3(0, 1.12, 0);
          api.desiredCamPos = new THREE.Vector3(0.75, 1.62, 3.35);
        }
        api.renderNow();
      },
      zoomIn() {
        const api = apiRef.current;
        if (!api) return;
        const offset = api.camera.position.clone().sub(api.controls.target);
        const nextLen = Math.max(1.4, offset.length() * 0.8);
        offset.setLength(nextLen);
        api.desiredCamPos = api.controls.target.clone().add(offset);
        api.desiredTarget = api.controls.target.clone();
        api.renderNow();
      },
      zoomOut() {
        const api = apiRef.current;
        if (!api) return;
        const offset = api.camera.position.clone().sub(api.controls.target);
        const nextLen = Math.min(5.4, offset.length() * 1.25);
        offset.setLength(nextLen);
        api.desiredCamPos = api.controls.target.clone().add(offset);
        api.desiredTarget = api.controls.target.clone();
        api.renderNow();
      },
    }),
    []
  );

  // Main Three.js Studio Scene lifecycle (mounts once)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: isSoftwareGl ? 'low-power' : 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 360);

    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = 'block w-full h-full touch-none cursor-grab active:cursor-grabbing';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#2B2118');
    scene.fog = new THREE.FogExp2('#2B2118', 0.045);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 45);
    camera.position.set(0.75, 1.62, 3.35);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 1.35;
    controls.maxDistance = 5.4;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.target.set(0, 1.12, 0);
    controls.update();

    // Studio Three-Point Lighting + SpotLight overhead casting soft shadows
    const hemiLight = new THREE.HemisphereLight('#E0F2FE', '#5C4028', 0.85);
    scene.add(hemiLight);

    const spotLight = new THREE.SpotLight(
      '#FFF3DC',
      30,
      18,
      Math.PI / 4.2,
      0.55,
      1.35
    );
    spotLight.position.set(2.4, 5.6, 2.8);
    spotLight.target.position.set(0, 0.9, 0);
    spotLight.castShadow = true;
    spotLight.shadow.mapSize.set(
      isSoftwareGl ? 1024 : 2048,
      isSoftwareGl ? 1024 : 2048
    );
    spotLight.shadow.camera.near = 1;
    spotLight.shadow.camera.far = 14;
    spotLight.shadow.bias = -0.0005;
    spotLight.shadow.normalBias = 0.02;
    scene.add(spotLight);
    scene.add(spotLight.target);

    const rimLight = new THREE.DirectionalLight('#FDE68A', 1.35);
    rimLight.position.set(-3.2, 3.4, -3.5);
    scene.add(rimLight);

    // Dressing Room Architecture: Warm Oak Floor, Backdrop Arch & Wooden Turntable Stage
    const studioGroup = new THREE.Group();
    scene.add(studioGroup);

    const floorMesh = new THREE.Mesh(
      new THREE.CircleGeometry(14, 48),
      new THREE.MeshStandardMaterial({
        color: '#3F2D20',
        roughness: 0.82,
        metalness: 0.04,
      })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    studioGroup.add(floorMesh);

    // Curved warm dressing-room backdrop wall behind character
    const backdropWall = new THREE.Mesh(
      new THREE.CylinderGeometry(6.8, 6.8, 6.2, 40, 1, true, Math.PI * 0.65, Math.PI * 0.7),
      new THREE.MeshStandardMaterial({
        color: '#4F3B2B',
        roughness: 0.88,
        metalness: 0.02,
        side: THREE.BackSide,
      })
    );
    backdropWall.position.y = 3.0;
    backdropWall.receiveShadow = true;
    studioGroup.add(backdropWall);

    // Timber beams framing the cozy farm dressing studio
    const beamMat = new THREE.MeshStandardMaterial({
      color: '#7C4A26',
      roughness: 0.78,
      metalness: 0.05,
    });
    for (const bx of [-2.4, 2.4]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 5.2, 0.24), beamMat);
      post.position.set(bx, 2.6, -2.5);
      post.castShadow = true;
      post.receiveShadow = true;
      studioGroup.add(post);
    }

    // Wooden Circular Standing Pedestal + Brass Bevel Trim
    const woodPlankMat = new THREE.MeshStandardMaterial({
      color: '#A16233',
      roughness: 0.62,
      metalness: 0.06,
    });
    const darkWoodMat = new THREE.MeshStandardMaterial({
      color: '#6D3E1C',
      roughness: 0.72,
      metalness: 0.05,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#F59E0B',
      roughness: 0.28,
      metalness: 0.82,
    });

    const stageBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.32, 0.14, 36),
      darkWoodMat
    );
    stageBase.position.y = 0.07;
    stageBase.receiveShadow = true;
    stageBase.castShadow = true;
    studioGroup.add(stageBase);

    const stageDeck = new THREE.Mesh(
      new THREE.CylinderGeometry(1.06, 1.12, 0.12, 36),
      woodPlankMat
    );
    stageDeck.position.y = 0.18;
    stageDeck.receiveShadow = true;
    stageDeck.castShadow = true;
    studioGroup.add(stageDeck);

    const brassRim = new THREE.Mesh(
      new THREE.TorusGeometry(1.07, 0.022, 10, 48),
      brassMat
    );
    brassRim.rotation.x = Math.PI / 2;
    brassRim.position.y = 0.24;
    studioGroup.add(brassRim);

    // Character Stage Anchor + AnimationMixer
    const characterHolder = new THREE.Group();
    characterHolder.position.y = STAGE_TOP_Y;
    scene.add(characterHolder);

    let activeMixer: THREE.AnimationMixer | null = null;
    let activeModelGroup: THREE.Group | null = null;
    let buildToken = 0;
    let pulseScaleTimer = 0;
    const gltfLoader = new GLTFLoader();

    const mountModel = (
      group: THREE.Group,
      clips: THREE.AnimationClip[],
      source: 'glb' | 'pbr',
      withPulse: boolean
    ) => {
      if (activeMixer) {
        activeMixer.stopAllAction();
        activeMixer = null;
      }
      if (activeModelGroup) {
        characterHolder.remove(activeModelGroup);
        disposeObjectSubtree(activeModelGroup);
        activeModelGroup = null;
      }
      activeModelGroup = group;
      characterHolder.add(group);
      onModelSourceRef.current?.(source);

      if (clips.length > 0) {
        activeMixer = new THREE.AnimationMixer(group);
        const action = activeMixer.clipAction(clips[0]);
        action.play();
      }
      if (withPulse) {
        pulseScaleTimer = 0.32;
      }
    };

    const rebuildCharacter = (withPulse: boolean) => {
      const currentChar = charRef.current;
      const myToken = ++buildToken;

      // Immediately mount or refresh our high-detail PBR procedural character
      const { root, idleClip } = buildStudioCharacter3D(currentChar);
      mountModel(root, [idleClip], 'pbr', withPulse);

      // Attempt loading ./models/male.glb or ./models/female.glb if present
      void tryFetchValidGlbBuffer(currentChar.gender).then((buf) => {
        if (!buf || myToken !== buildToken) return;
        gltfLoader.parse(
          buf.slice(0),
          './models/',
          (gltf) => {
            if (myToken !== buildToken) {
              disposeObjectSubtree(gltf.scene);
              return;
            }
            enableGlbPbrShadows(gltf.scene);
            // Normalize model height to ~1.82m standing cleanly on pedestal
            const box = new THREE.Box3().setFromObject(gltf.scene);
            const size = new THREE.Vector3();
            const center = new THREE.Vector3();
            box.getSize(size);
            box.getCenter(center);
            const targetH = 1.82;
            const scaleFactor = size.y > 0.05 ? targetH / size.y : 1;
            gltf.scene.scale.setScalar(scaleFactor);
            gltf.scene.position.set(
              -center.x * scaleFactor,
              -box.min.y * scaleFactor,
              -center.z * scaleFactor
            );
            mountModel(gltf.scene, gltf.animations ?? [], 'glb', withPulse);
          },
          () => {
            // Keep procedural PBR fallback silently
          }
        );
      });
    };

    rebuildCharacter(false);

    const onControlStart = () => {
      if (apiRef.current) {
        apiRef.current.desiredCamPos = null;
        apiRef.current.desiredTarget = null;
      }
    };
    controls.addEventListener('start', onControlStart);

    const renderNow = () => {
      renderer.render(scene, camera);
    };

    apiRef.current = {
      camera,
      controls,
      desiredCamPos: null,
      desiredTarget: null,
      rebuildCharacter,
      renderNow,
      triggerPulse: () => {
        pulseScaleTimer = 0.32;
      },
    };

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(Math.floor(entry.contentRect.width), 120);
      const h = Math.max(Math.floor(entry.contentRect.height), 120);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(container);

    const handleContextLost = (ev: Event) => {
      ev.preventDefault();
      setWebglFailed(true);
    };
    const handleContextRestored = () => {
      setWebglFailed(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener(
      'webglcontextrestored',
      handleContextRestored
    );

    let rafId = 0;
    let lastTime = performance.now();

    const afterDraw: FrameRequestCallback = () => {
      renderer.setRenderTarget(null);
      if (!rafId) return;
    };

    const animate = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (activeMixer) {
        activeMixer.update(dt);
      }

      if (autoRotateRef.current && activeModelGroup) {
        characterHolder.rotation.y += dt * 0.65;
      }

      if (pulseScaleTimer > 0) {
        pulseScaleTimer = Math.max(0, pulseScaleTimer - dt);
        const s = 1 + Math.sin((pulseScaleTimer / 0.32) * Math.PI) * 0.045;
        characterHolder.scale.set(s, s, s);
      } else if (characterHolder.scale.x !== 1) {
        characterHolder.scale.set(1, 1, 1);
      }

      const api = apiRef.current;
      if (api?.desiredCamPos && api.desiredTarget) {
        const lerpT = Math.min(1, dt * 7);
        camera.position.lerp(api.desiredCamPos, lerpT);
        controls.target.lerp(api.desiredTarget, lerpT);
        if (
          camera.position.distanceTo(api.desiredCamPos) < 0.02 &&
          controls.target.distanceTo(api.desiredTarget) < 0.02
        ) {
          camera.position.copy(api.desiredCamPos);
          controls.target.copy(api.desiredTarget);
          api.desiredCamPos = null;
          api.desiredTarget = null;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        requestAnimationFrame(afterDraw);
        return;
      }
      rafId = requestAnimationFrame(animate);
    };

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      const swInterval = window.setInterval(() => {
        if (activeMixer) activeMixer.update(0.15);
        controls.update();
        renderer.render(scene, camera);
      }, 280);

      return () => {
        window.clearInterval(swInterval);
        apiRef.current = null;
        controls.removeEventListener('start', onControlStart);
        controls.dispose();
        resizeObserver.disconnect();
        renderer.domElement.removeEventListener(
          'webglcontextlost',
          handleContextLost
        );
        renderer.domElement.removeEventListener(
          'webglcontextrestored',
          handleContextRestored
        );
        if (activeMixer) activeMixer.stopAllAction();
        disposeObjectSubtree(scene);
        envRT.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    }

    rafId = requestAnimationFrame(animate);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      apiRef.current = null;
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener(
        'webglcontextlost',
        handleContextLost
      );
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        handleContextRestored
      );
      if (activeMixer) activeMixer.stopAllAction();
      disposeObjectSubtree(scene);
      envRT.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  // Rebuild 3D character mesh live whenever gender / skin / hair / outfit / hat changes
  const charAppearanceKey = [
    character.gender,
    character.skinTone,
    character.hairStyle,
    character.hairColor,
    character.outfitStyle,
    character.outfitColor,
    character.hat,
  ].join('|');

  const prevAppearanceRef = useRef<string>(charAppearanceKey);
  useEffect(() => {
    if (prevAppearanceRef.current === charAppearanceKey) return;
    prevAppearanceRef.current = charAppearanceKey;
    apiRef.current?.rebuildCharacter(true);
  }, [charAppearanceKey]);

  return (
    <div
      ref={containerRef}
      aria-label="เวทีห้องแต่งตัว 3D หมุนดูตัวละคร 360 องศา"
      className="relative w-full h-full min-h-[380px] sm:min-h-[460px] lg:min-h-[540px] rounded-2xl overflow-hidden bg-gradient-to-b from-[#3B2C20] via-[#4F3B2B] to-[#2B2118] shadow-inner select-none"
    >
      {webglFailed && (
        <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-xs text-amber-100 bg-[#3B2C20]">
          ไม่สามารถเปิดเวที 3D WebGL บนเบราว์เซอร์นี้ได้ แต่คุณยังเลือกแต่งตัวและบันทึกตัวละครได้ตามปกติ
        </div>
      )}
    </div>
  );
});

CharacterStudioScene3D.displayName = 'CharacterStudioScene3D';
