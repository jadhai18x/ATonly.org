import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { INITIAL_CHARACTER } from '../types/game';
import {
  buildChibiPet3D,
  buildFarmHouse3D,
  buildRaisedPlot3D,
  buildStructure3D,
  createCloudCluster3D,
  createContactShadowTexture,
  createEightCropShowcasePlanters,
  createLowPolyMountainRing,
  createMagicDustSystem,
  createRiverAndBridge,
  createValleyBirdFlock3D,
  getWorldPbrTextures,
  makeBeveledExtrudeBox,
  updateMagicDustSystem,
  updateRiverAndFish,
  updateValleyBirdFlock,
} from './farm3d/farmModels3D';
import {
  buildProceduralHumanoid3D,
  updateHumanoidAnimation,
} from './farm3d/character3DSystem';

interface LoginFarmBackdrop3DProps {
  onSoftwareGl?: (isSoftware: boolean) => void;
}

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
      // Ignore cleanup errors on probe context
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

export const LoginFarmBackdrop3D: React.FC<LoginFarmBackdrop3DProps> = ({
  onSoftwareGl,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    onSoftwareGl?.(isSoftwareGl);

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
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = 'block w-full h-full';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#A0D6F5');
    scene.fog = new THREE.FogExp2('#C7E9FA', 0.0115);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.92;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 180);
    camera.position.set(-10, 9.5, 19);

    // Warm Golden Fantasy-Realistic Morning Sunlight + Cool Sky Hemisphere Fill
    const hemiLight = new THREE.HemisphereLight('#C9ECFF', '#446033', 0.82);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#FFE4B5', 2.35);
    sunLight.position.set(14, 22, 12);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(
      isSoftwareGl ? 1024 : 2048,
      isSoftwareGl ? 1024 : 2048
    );
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 65;
    sunLight.shadow.camera.left = -22;
    sunLight.shadow.camera.right = 22;
    sunLight.shadow.camera.top = 22;
    sunLight.shadow.camera.bottom = -22;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);
    scene.add(sunLight.target);

    const shadowTex = createContactShadowTexture();
    const grassTex = getWorldPbrTextures('grass');
    const stoneTex = getWorldPbrTextures('stone');

    // Rolling Meadow Base + Checkerboard Tile Lawn with grass bumpMap
    const valleyGround = new THREE.Mesh(
      new THREE.CircleGeometry(90, 48),
      new THREE.MeshStandardMaterial({
        color: '#6CA84D',
        bumpMap: grassTex.bumpMap,
        bumpScale: 0.045,
        roughnessMap: grassTex.roughnessMap,
        roughness: 0.92,
        metalness: 0.01,
      })
    );
    valleyGround.rotation.x = -Math.PI / 2;
    valleyGround.position.y = -0.05;
    valleyGround.receiveShadow = true;
    scene.add(valleyGround);

    const meadowPad = new THREE.Mesh(
      makeBeveledExtrudeBox(26, 0.16, 22, 1.4, 0.06, 0.05),
      new THREE.MeshStandardMaterial({
        color: '#82C05E',
        bumpMap: grassTex.bumpMap,
        bumpScale: 0.036,
        roughnessMap: grassTex.roughnessMap,
        roughness: 0.88,
        metalness: 0.02,
      })
    );
    meadowPad.position.set(-1, -0.02, 0);
    meadowPad.receiveShadow = true;
    scene.add(meadowPad);

    const magicDust = createMagicDustSystem({
      count: 75,
      width: 28,
      height: 6,
      depth: 26,
      centerX: -1,
      centerY: 0.5,
      centerZ: 0,
      colorHex: '#FEF08A',
      size: 0.28,
    });
    scene.add(magicDust.points);

    // Surrounding Mountains
    scene.add(createLowPolyMountainRing(0, -4, 42));

    // Scenic River + Arched Bridge + Glowing Celestial Lotuses + Swimming Fish
    const riverObj = createRiverAndBridge(-2, 7.6, 46, isSoftwareGl);
    scene.add(riverObj.group);

    // Cobblestone Plaza Path with chiseled stone bumpMap
    const stoneMat = new THREE.MeshStandardMaterial({
      color: '#E7DEC8',
      bumpMap: stoneTex.bumpMap,
      bumpScale: 0.04,
      roughnessMap: stoneTex.roughnessMap,
      roughness: 0.85,
      metalness: 0.04,
    });
    for (let i = -3; i <= 5; i++) {
      const stone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.72, 0.08, 8),
        stoneMat
      );
      stone.position.set(-2 + Math.sin(i * 0.4) * 0.4, 0.06, i * 1.45 - 2);
      stone.receiveShadow = true;
      scene.add(stone);
    }

    // Hero Barn Farmhouse (Level 2) + Windmill + Market Stall
    const farmhouse = buildFarmHouse3D(2, shadowTex);
    farmhouse.position.set(-6.5, 0.06, -4.6);
    farmhouse.rotation.y = 0.22;
    scene.add(farmhouse);

    const windmill = buildStructure3D('windmill', shadowTex);
    windmill.position.set(2.4, 0.06, -5.2);
    windmill.rotation.y = -0.25;
    scene.add(windmill);

    const stall = buildStructure3D('marketStall', shadowTex);
    stall.position.set(-2.2, 0.06, -4.4);
    scene.add(stall);

    const fountain = buildStructure3D('fountain', shadowTex);
    fountain.position.set(3.2, 0.06, 0.6);
    scene.add(fountain);

    // Crops Showcase & Active Farm Plots
    const showcase = createEightCropShowcasePlanters();
    showcase.position.set(-10.5, 0.06, -0.2);
    showcase.scale.setScalar(0.85);
    scene.add(showcase);

    const cropList: Array<'carrot' | 'corn' | 'tomato'> = [
      'carrot',
      'corn',
      'tomato',
      'carrot',
      'corn',
      'tomato',
    ];
    cropList.forEach((cropId, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const plot = buildRaisedPlot3D(cropId, 0.92, true, idx % 2 === 0);
      plot.position.set(-7.6 + col * 2.1, 0.06, 1.8 + row * 2.1);
      scene.add(plot);
    });

    // Animal Paddock + Cute Chibi Pets
    const pen = buildStructure3D('pen', shadowTex);
    pen.position.set(6.5, 0.06, -1.6);
    scene.add(pen);

    const penAnimals: Array<{
      rig: THREE.Group;
      baseX: number;
      baseZ: number;
      phase: number;
    }> = [];
    const petSpecs: Array<{
      species: 'chick' | 'sheep' | 'cow';
      ox: number;
      oz: number;
    }> = [
      { species: 'chick', ox: 5.8, oz: -2.1 },
      { species: 'sheep', ox: 7.2, oz: -1.4 },
      { species: 'cow', ox: 6.2, oz: -0.7 },
    ];
    petSpecs.forEach((spec, idx) => {
      const pet = buildChibiPet3D(spec.species, 'Common', false, shadowTex);
      pet.root.position.set(spec.ox, 0.1, spec.oz);
      pet.root.rotation.y = idx * 1.4;
      scene.add(pet.root);
      penAnimals.push({
        rig: pet.rig,
        baseX: spec.ox,
        baseZ: spec.oz,
        phase: idx * 2.1,
      });
    });

    // Welcoming Fantasy-Realistic Humanoid Hero near the arched bridge
    const heroRig = buildProceduralHumanoid3D({
      character: INITIAL_CHARACTER,
      equippedAura: 'heavenly_wings',
      weaponId: 'sword',
      weaponEnhanceLevel: 10,
    });
    heroRig.root.position.set(-2.0, 0.08, 3.6);
    heroRig.root.rotation.y = 0.25;
    scene.add(heroRig.root);

    // Decorative Perimeter Trees & Lamps
    for (const [tx, tz] of [
      [-11.2, -6.5],
      [-10.6, 4.8],
      [9.5, -5.8],
      [9.8, 3.6],
    ] as Array<[number, number]>) {
      const tree = buildStructure3D('tree', shadowTex, true);
      tree.position.set(tx, 0.05, tz);
      scene.add(tree);
    }

    // Drifting Clouds
    const clouds: Array<{
      group: THREE.Group;
      speed: number;
      baseZ: number;
    }> = [];
    for (let i = 0; i < 6; i++) {
      const cloud = createCloudCluster3D(1.3 + (i % 3) * 0.45);
      const cx = -28 + i * 11.5;
      const cz = -16 - (i % 3) * 7;
      cloud.position.set(cx, 12.5 + (i % 2) * 2.4, cz);
      scene.add(cloud);
      clouds.push({ group: cloud, speed: 0.45 + (i % 3) * 0.18, baseZ: cz });
    }

    // Animated Flock of Valley Birds soaring above the farm
    const birdFlock = createValleyBirdFlock3D(-1, -1, 4);
    scene.add(birdFlock.group);

    // Collect animated nodes once (zero traverse per frame)
    const windmillHubs: THREE.Object3D[] = [];
    const floatSpinNodes: THREE.Object3D[] = [];
    scene.traverse((obj) => {
      if (obj.userData.spinWindmill) windmillHubs.push(obj);
      if (obj.userData.floatSpin) floatSpinNodes.push(obj);
    });

    // ResizeObserver for crisp responsive viewport
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(Math.floor(entry.contentRect.width), 100);
      const h = Math.max(Math.floor(entry.contentRect.height), 100);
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

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    const lookTarget = new THREE.Vector3(-0.5, 1.35, -0.8);

    const afterDraw: FrameRequestCallback = () => {
      renderer.setRenderTarget(null);
      if (!rafId) return;
    };

    const animate = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      if (!prefersReducedMotion) {
        elapsed += dt;
      }

      // Smooth cinematic slow camera pan sweeping across the sunlit farm
      const panAngle = Math.sin(elapsed * 0.14) * 0.42;
      const camRadius = 19.5 + Math.cos(elapsed * 0.11) * 1.4;
      camera.position.set(
        Math.sin(panAngle) * camRadius - 2.5,
        8.4 + Math.sin(elapsed * 0.18) * 0.7,
        Math.cos(panAngle) * camRadius + 1.5
      );
      lookTarget.set(
        -0.5 + Math.sin(elapsed * 0.14) * 1.5,
        1.45,
        -0.8
      );
      camera.lookAt(lookTarget);

      // Animate windmill blades
      for (let i = 0; i < windmillHubs.length; i++) {
        windmillHubs[i].rotation.z += dt * 0.85;
      }

      // Animate floating ready crop stars / fountain lotus
      for (let i = 0; i < floatSpinNodes.length; i++) {
        const node = floatSpinNodes[i];
        node.rotation.y += dt * 1.3;
      }

      // Gentle lotus bobbing, river ripples, swimming fish & soaring birds
      updateRiverAndFish(riverObj, elapsed, dt);
      updateValleyBirdFlock(birdFlock, dt, elapsed);

      // Drifting clouds
      for (let i = 0; i < clouds.length; i++) {
        const c = clouds[i];
        c.group.position.x += c.speed * dt;
        if (c.group.position.x > 36) c.group.position.x = -36;
        c.group.position.z = c.baseZ + Math.sin(elapsed * 0.25 + i) * 0.4;
      }

      // Floating golden magic dust + Cute animal hop & hero idle breathing
      updateMagicDustSystem(magicDust, elapsed);
      for (let i = 0; i < penAnimals.length; i++) {
        const a = penAnimals[i];
        a.rig.position.y = Math.abs(Math.sin(elapsed * 2.2 + a.phase)) * 0.08;
      }
      updateHumanoidAnimation(heroRig, elapsed, false, 0);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        requestAnimationFrame(afterDraw);
        return;
      }
      rafId = requestAnimationFrame(animate);
    };

    if (isSoftwareGl) {
      // Single clean crisp render for software WebGL, plus occasional low-rate pan frame if needed
      renderer.render(scene, camera);
      const swInterval = window.setInterval(() => {
        elapsed += 0.2;
        updateRiverAndFish(riverObj, elapsed, 0.2);
        updateValleyBirdFlock(birdFlock, 0.2, elapsed);
        const panAngle = Math.sin(elapsed * 0.14) * 0.42;
        camera.position.set(
          Math.sin(panAngle) * 19.5 - 2.5,
          8.4,
          Math.cos(panAngle) * 19.5 + 1.5
        );
        camera.lookAt(lookTarget);
        renderer.render(scene, camera);
      }, 400);

      return () => {
        window.clearInterval(swInterval);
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
        shadowTex.dispose();
        envRT.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    }

    rafId = requestAnimationFrame(animate);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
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
      shadowTex.dispose();
      envRT.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [onSoftwareGl]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full overflow-hidden bg-gradient-to-b from-[#9AD6F7] via-[#C3E59D] to-[#5D943D]"
    >
      {webglFailed && (
        <div className="absolute inset-0 bg-gradient-to-b from-[#A7DCF9] via-[#CBE8A6] to-[#659E45]" />
      )}
    </div>
  );
};
