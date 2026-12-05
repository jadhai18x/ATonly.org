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
import {
  CharacterAuraId,
  CharacterConfig,
  WeaponVisualId,
} from '../types/game';
import {
  HumanoidRig3D,
  buildProceduralHumanoid3D,
  disposeHumanoidRig,
  updateHumanoidAnimation,
} from './farm3d/character3DSystem';
import {
  MagicDustSystem,
  createMagicDustSystem,
  getWorldPbrTextures,
  makeBeveledExtrudeBox,
  updateMagicDustSystem,
} from './farm3d/farmModels3D';

export type StudioCameraPreset = 'full' | 'face' | 'back';

export interface CharacterStudioSceneHandle {
  focusPreset: (preset: StudioCameraPreset) => void;
  zoomIn: () => void;
  zoomOut: () => void;
}

interface CharacterStudioScene3DProps {
  character: CharacterConfig;
  equippedAura?: CharacterAuraId | null;
  weaponId?: WeaponVisualId;
  weaponEnhanceLevel?: number;
  isWalkingPreview?: boolean;
  autoRotate?: boolean;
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
    if (child instanceof THREE.Mesh || child instanceof THREE.Points) {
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

export const CharacterStudioScene3D = forwardRef<
  CharacterStudioSceneHandle,
  CharacterStudioScene3DProps
>(
  (
    {
      character,
      equippedAura = null,
      weaponId = 'none',
      weaponEnhanceLevel = 0,
      isWalkingPreview = false,
      autoRotate = false,
    },
    ref
  ) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [webglFailed, setWebglFailed] = useState(false);

    const charRef = useRef(character);
    charRef.current = character;

    const auraRef = useRef(equippedAura);
    auraRef.current = equippedAura;

    const weaponRef = useRef(weaponId);
    weaponRef.current = weaponId;

    const enhanceRef = useRef(weaponEnhanceLevel);
    enhanceRef.current = weaponEnhanceLevel;

    const walkPreviewRef = useRef(isWalkingPreview);
    walkPreviewRef.current = isWalkingPreview;

    const autoRotateRef = useRef(autoRotate);
    autoRotateRef.current = autoRotate;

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
            api.desiredTarget = new THREE.Vector3(0, 1.78, 0);
            api.desiredCamPos = new THREE.Vector3(0.22, 1.82, 1.48);
          } else if (preset === 'back') {
            api.desiredTarget = new THREE.Vector3(0, 1.15, 0);
            api.desiredCamPos = new THREE.Vector3(0.55, 1.55, -3.35);
          } else {
            api.desiredTarget = new THREE.Vector3(0, 1.15, 0);
            api.desiredCamPos = new THREE.Vector3(0.75, 1.58, 3.45);
          }
          api.renderNow();
        },
        zoomIn() {
          const api = apiRef.current;
          if (!api) return;
          const offset = api.camera.position.clone().sub(api.controls.target);
          const nextLen = Math.max(1.3, offset.length() * 0.8);
          offset.setLength(nextLen);
          api.desiredCamPos = api.controls.target.clone().add(offset);
          api.desiredTarget = api.controls.target.clone();
          api.renderNow();
        },
        zoomOut() {
          const api = apiRef.current;
          if (!api) return;
          const offset = api.camera.position.clone().sub(api.controls.target);
          const nextLen = Math.min(5.6, offset.length() * 1.25);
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
      renderer.domElement.className =
        'block w-full h-full touch-none cursor-grab active:cursor-grabbing';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#27232E');
      scene.fog = new THREE.FogExp2('#27232E', 0.042);

      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.95;
      roomEnv.dispose();
      pmremGenerator.dispose();

      const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 45);
      camera.position.set(0.75, 1.58, 3.45);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.07;
      controls.enablePan = false;
      controls.minDistance = 1.3;
      controls.maxDistance = 5.6;
      controls.minPolarAngle = 0.35;
      controls.maxPolarAngle = Math.PI * 0.495;
      controls.target.set(0, 1.15, 0);
      controls.update();

      // Fantasy-Realistic Golden Courtyard Atelier Lighting
      const hemiLight = new THREE.HemisphereLight('#C2E6FF', '#443527', 0.92);
      scene.add(hemiLight);

      const spotLight = new THREE.SpotLight(
        '#FFE4B5',
        36,
        20,
        Math.PI / 4,
        0.58,
        1.3
      );
      spotLight.position.set(2.8, 5.8, 3.0);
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

      const rimLight = new THREE.DirectionalLight('#7DD3FC', 1.35);
      rimLight.position.set(-3.4, 3.6, -3.5);
      scene.add(rimLight);

      // Courtyard Stone Floor, Carved Oak Pillars & Golden Rune Pedestal (Procedural PBR bumpMaps)
      const studioGroup = new THREE.Group();
      scene.add(studioGroup);

      const stonePbr = getWorldPbrTextures('stone');
      const woodPbr = getWorldPbrTextures('wood');

      const floorMesh = new THREE.Mesh(
        new THREE.CircleGeometry(14, 48),
        new THREE.MeshStandardMaterial({
          color: '#524B47',
          bumpMap: stonePbr.bumpMap,
          bumpScale: 0.04,
          roughnessMap: stonePbr.roughnessMap,
          roughness: 0.86,
          metalness: 0.06,
        })
      );
      floorMesh.rotation.x = -Math.PI / 2;
      floorMesh.receiveShadow = true;
      studioGroup.add(floorMesh);

      const backdropWall = new THREE.Mesh(
        new THREE.CylinderGeometry(
          6.8,
          6.8,
          6.2,
          40,
          1,
          true,
          Math.PI * 0.65,
          Math.PI * 0.7
        ),
        new THREE.MeshStandardMaterial({
          color: '#3B3642',
          bumpMap: stonePbr.bumpMap,
          bumpScale: 0.035,
          roughness: 0.9,
          metalness: 0.04,
          side: THREE.BackSide,
        })
      );
      backdropWall.position.y = 3.0;
      backdropWall.receiveShadow = true;
      studioGroup.add(backdropWall);

      const beamMat = new THREE.MeshStandardMaterial({
        color: '#6B4226',
        bumpMap: woodPbr.bumpMap,
        bumpScale: 0.03,
        roughness: 0.78,
        metalness: 0.06,
      });
      for (const bx of [-2.4, 2.4]) {
        const post = new THREE.Mesh(
          makeBeveledExtrudeBox(0.26, 5.2, 0.26, 0.06, 0.025, 0.025),
          beamMat
        );
        post.position.set(bx, 2.6, -2.5);
        post.castShadow = true;
        post.receiveShadow = true;
        studioGroup.add(post);
      }

      const woodPlankMat = new THREE.MeshStandardMaterial({
        color: '#9A6338',
        bumpMap: woodPbr.bumpMap,
        bumpScale: 0.025,
        roughnessMap: woodPbr.roughnessMap,
        roughness: 0.65,
        metalness: 0.06,
      });
      const darkStoneMat = new THREE.MeshStandardMaterial({
        color: '#475569',
        bumpMap: stonePbr.bumpMap,
        bumpScale: 0.03,
        roughness: 0.72,
        metalness: 0.14,
      });
      const brassMat = new THREE.MeshStandardMaterial({
        color: '#FACC15',
        emissive: '#92400E',
        emissiveIntensity: 0.22,
        roughness: 0.24,
        metalness: 0.88,
      });

      const stageBase = new THREE.Mesh(
        new THREE.CylinderGeometry(1.22, 1.38, 0.14, 36),
        darkStoneMat
      );
      stageBase.position.y = 0.07;
      stageBase.receiveShadow = true;
      stageBase.castShadow = true;
      studioGroup.add(stageBase);

      const stageDeck = new THREE.Mesh(
        new THREE.CylinderGeometry(1.08, 1.14, 0.12, 36),
        woodPlankMat
      );
      stageDeck.position.y = 0.18;
      stageDeck.receiveShadow = true;
      stageDeck.castShadow = true;
      studioGroup.add(stageDeck);

      const brassRim = new THREE.Mesh(
        new THREE.TorusGeometry(1.09, 0.024, 10, 48),
        brassMat
      );
      brassRim.rotation.x = Math.PI / 2;
      brassRim.position.y = 0.24;
      studioGroup.add(brassRim);

      // Floating Golden Magic Dust Motes around pedestal
      const studioDust: MagicDustSystem = createMagicDustSystem({
        count: isSoftwareGl ? 18 : 34,
        width: 5.5,
        height: 3.4,
        depth: 5.5,
        centerX: 0,
        centerY: 0.35,
        centerZ: 0,
        colorHex: '#FDE68A',
        size: 0.13,
      });
      scene.add(studioDust.points);

      // Procedural Humanoid Anchor
      const characterHolder = new THREE.Group();
      characterHolder.position.y = STAGE_TOP_Y;
      scene.add(characterHolder);

      let activeRig: HumanoidRig3D | null = null;
      let pulseScaleTimer = 0;

      const rebuildCharacter = (withPulse: boolean) => {
        if (activeRig) {
          disposeHumanoidRig(activeRig);
          characterHolder.remove(activeRig.root);
          disposeObjectSubtree(activeRig.root);
          activeRig = null;
        }
        activeRig = buildProceduralHumanoid3D({
          character: charRef.current,
          equippedAura: auraRef.current,
          weaponId: weaponRef.current,
          weaponEnhanceLevel: enhanceRef.current,
        });
        characterHolder.add(activeRig.root);
        if (withPulse) {
          pulseScaleTimer = 0.32;
        }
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
      let elapsed = 0;
      let walkPhase = 0;

      const stepScene = (dt: number) => {
        elapsed += dt;
        const walking = walkPreviewRef.current;
        if (walking) {
          walkPhase += dt * 7.2;
        }

        if (activeRig) {
          updateHumanoidAnimation(activeRig, elapsed, walking, walkPhase);
        }
        updateMagicDustSystem(studioDust, elapsed);

        if (autoRotateRef.current && activeRig) {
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
      };

      const animate = (now: number) => {
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        stepScene(dt);
        rafId = requestAnimationFrame(animate);
      };

      if (isSoftwareGl) {
        stepScene(0.016);
        const swInterval = window.setInterval(() => {
          stepScene(0.14);
        }, 220);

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
          disposeObjectSubtree(scene);
          envRT.dispose();
          renderer.dispose();
          renderer.domElement.remove();
        };
      }

      rafId = requestAnimationFrame(animate);

      return () => {
        if (rafId) cancelAnimationFrame(rafId);
        disposeHumanoidRig(activeRig);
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
        disposeObjectSubtree(scene);
        envRT.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    }, []);

    // Rebuild 3D humanoid mesh live whenever character appearance, weapon, or wings/aura change
    const charAppearanceKey = [
      character.gender,
      character.skinTone,
      character.hairStyle,
      character.hairColor,
      character.outfitStyle,
      character.bottomStyle ?? '',
      character.outfitColor,
      character.hat,
      character.weaponStyle ?? '',
      equippedAura ?? 'none',
      weaponId,
      weaponEnhanceLevel,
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
  }
);

CharacterStudioScene3D.displayName = 'CharacterStudioScene3D';
