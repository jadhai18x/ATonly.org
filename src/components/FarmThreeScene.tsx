import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BUILDINGS,
  BreederAnimal,
  BuildItemKind,
  CharacterAuraId,
  CharacterConfig,
  MapEntity,
  NpcCustomerOrder,
  OffspringAnimal,
  getWorldLayout,
  isTileUnlocked,
  isTileWalkable,
  isWithinWorldBounds,
  normalizeRarity,
  resolveWeaponVisualFromGear,
} from '../types/game';
import {
  RiverBridgeResult,
  TILE_3D_SIZE,
  ValleyBirdFlock,
  buildChibiPet3D,
  buildFarmHouse3D,
  buildNpcCharacter3D,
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
  loadGlbModelWithShadows,
  makeBeveledExtrudeBox,
  makeTurnedPostGeo,
  updateMagicDustSystem,
  updateRiverAndFish,
  updateValleyBirdFlock,
} from './farm3d/farmModels3D';
import {
  FantasyPetRig3D,
  updateFantasyPetAnimation,
} from './farm3d/battleEntities3D';
import {
  HumanoidRig3D,
  buildProceduralHumanoid3D,
  updateHumanoidAnimation,
} from './farm3d/character3DSystem';

export interface FarmThreeSceneHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  zoomReset: () => void;
  resetCameraAngle: () => void;
  loadGlbProp: (url: string, gridRow: number, gridCol: number, scale?: number) => Promise<THREE.Group | null>;
}

export interface ProjectedAnchorEntry {
  el: HTMLElement | null;
  yOffset: number;
  customPos?: { x: number; z: number };
}

interface FarmThreeSceneProps {
  farmSize: number;
  houseLevel: number;
  playerPos: { row: number; col: number };
  character: CharacterConfig;
  equippedAura: CharacterAuraId | null;
  equippedWeaponDefId?: string | null;
  equippedWeaponEnhance?: number;
  mapEntities: MapEntity[];
  pets: OffspringAnimal[];
  fatherBreeder: BreederAnimal | null;
  motherBreeder: BreederAnimal | null;
  npcCustomer: NpcCustomerOrder | null;
  buildKind: BuildItemKind | null;
  nowMs: number;
  anchorsMapRef: React.MutableRefObject<Map<string, ProjectedAnchorEntry>>;
  onHoverTileChange: (tile: { row: number; col: number } | null) => void;
  onWalkToTile: (row: number, col: number) => void;
  onPlaceBuilding: (row: number, col: number, kind: BuildItemKind) => void;
  onEntityClick: (entityId: string) => void;
  onOpenHouseModal: () => void;
  onGoToRanch: () => void;
  onOpenPetManager: (petId: string) => void;
  onMarketStallClick: () => void;
  onNpcClick: () => void;
  onCloseQuickPicker: () => void;
  onZoomPctChange: (pct: number) => void;
}

const DEFAULT_CAMERA_DISTANCE = 22;
const MIN_CAMERA_DISTANCE = 8.5;
const MAX_CAMERA_DISTANCE = 64;

function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|Mesa|Software/i.test(rendererStr);
  } catch {
    return false;
  } finally {
    try {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      // Ignore cleanup errors on probe context
    }
  }
}

function hashTile(r: number, c: number): number {
  const h = Math.imul(r ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(c ^ 0xc2b2ae35, 0x27d4eb2f);
  return Math.abs(h);
}

function disposeObjectSubtree(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      if (child.geometry) child.geometry.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const m of mats) {
        if (m && typeof m.dispose === 'function') m.dispose();
      }
    }
  });
}

function tileToWorldX(col: number, span = 1): number {
  return (col + span * 0.5) * TILE_3D_SIZE;
}

function tileToWorldZ(row: number, span = 1): number {
  return (row + span * 0.5) * TILE_3D_SIZE;
}

interface InteractMeta {
  type: 'house' | 'pen' | 'entity' | 'pet' | 'breeder' | 'marketStall' | 'npc';
  entityId?: string;
  petId?: string;
  row?: number;
  col?: number;
}

function tagInteract(obj: THREE.Object3D, meta: InteractMeta) {
  obj.userData.interact = meta;
  obj.traverse((child) => {
    child.userData.interact = meta;
  });
}

interface WaterParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
}

interface RoamAgent {
  key: string;
  type: 'pet' | 'breeder';
  petId?: string;
  signature: string;
  group: THREE.Group;
  rig: THREE.Group;
  auraRing: THREE.Object3D | null;
  fantasyPet?: FantasyPetRig3D;
  posX: number;
  posZ: number;
  targetX: number;
  targetZ: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  hopPhase: number;
  waitSec: number;
  anchorKey?: string;
}

interface EntityRecord {
  signature: string;
  kind: BuildItemKind;
  row: number;
  col: number;
  size: number;
  splashNonce: number;
  group: THREE.Group;
}

export const FarmThreeScene = forwardRef<FarmThreeSceneHandle, FarmThreeSceneProps>(
  (props, ref) => {
    const {
      farmSize,
      houseLevel,
      playerPos,
      character,
      equippedAura,
      equippedWeaponDefId = null,
      equippedWeaponEnhance = 0,
      mapEntities,
      pets,
      fatherBreeder,
      motherBreeder,
      npcCustomer,
      buildKind,
      nowMs,
      anchorsMapRef,
      onHoverTileChange,
      onWalkToTile,
      onPlaceBuilding,
      onEntityClick,
      onOpenHouseModal,
      onGoToRanch,
      onOpenPetManager,
      onMarketStallClick,
      onNpcClick,
      onCloseQuickPicker,
      onZoomPctChange,
    } = props;

    const containerRef = useRef<HTMLDivElement | null>(null);

    // Keep fresh callbacks/props in refs so the WebGL loop never restarts on state updates
    const callbacksRef = useRef({
      onHoverTileChange,
      onWalkToTile,
      onPlaceBuilding,
      onEntityClick,
      onOpenHouseModal,
      onGoToRanch,
      onOpenPetManager,
      onMarketStallClick,
      onNpcClick,
      onCloseQuickPicker,
      onZoomPctChange,
    });
    callbacksRef.current = {
      onHoverTileChange,
      onWalkToTile,
      onPlaceBuilding,
      onEntityClick,
      onOpenHouseModal,
      onGoToRanch,
      onOpenPetManager,
      onMarketStallClick,
      onNpcClick,
      onCloseQuickPicker,
      onZoomPctChange,
    };

    const stateRef = useRef({
      farmSize,
      houseLevel,
      playerPos,
      character,
      equippedAura,
      equippedWeaponDefId,
      equippedWeaponEnhance,
      mapEntities,
      pets,
      fatherBreeder,
      motherBreeder,
      npcCustomer,
      buildKind,
      nowMs,
    });
    stateRef.current = {
      farmSize,
      houseLevel,
      playerPos,
      character,
      equippedAura,
      equippedWeaponDefId,
      equippedWeaponEnhance,
      mapEntities,
      pets,
      fatherBreeder,
      motherBreeder,
      npcCustomer,
      buildKind,
      nowMs,
    };

    const sceneApiRef = useRef<{
      renderer: THREE.WebGLRenderer;
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      controls: OrbitControls;
      sunLight: THREE.DirectionalLight;
      shadowTex: THREE.CanvasTexture;
      staticGroup: THREE.Group;
      entitiesGroup: THREE.Group;
      actorsGroup: THREE.Group;
      particlesGroup: THREE.Group;
      hoverMesh: THREE.Mesh;
      clouds: Array<{ group: THREE.Group; speed: number; baseZ: number }>;
      riverData: RiverBridgeResult | null;
      birdFlock: ValleyBirdFlock | null;
      marketStallGroup: THREE.Group | null;
      playerRig: HumanoidRig3D | null;
      playerSig: string;
      playerPos3D: { x: number; z: number; initialized: boolean; yaw: number; hopPhase: number };
      followPrev: { x: number; z: number; initialized: boolean };
      npcState: {
        id: string | null;
        group: THREE.Group | null;
        posX: number;
        posZ: number;
        targetX: number;
        targetZ: number;
        hopPhase: number;
      };
      entityRecords: Map<string, EntityRecord>;
      roamAgents: Map<string, RoamAgent>;
      particles: WaterParticle[];
      dropletGeo: THREE.SphereGeometry;
      dropletMat: THREE.MeshStandardMaterial;
      lastFarmSize: number;
      syncTerrain: (size: number) => void;
      syncEntities: () => void;
      syncPlayerVisual: () => void;
      syncNpcVisual: () => void;
      syncRoamAgents: () => void;
      spawnWaterSplash: (worldX: number, worldZ: number) => void;
      zoomByFactor: (factor: number) => void;
      resetZoom: () => void;
      resetAngle: () => void;
      loadGlbProp: (url: string, gridRow: number, gridCol: number, scale?: number) => Promise<THREE.Group | null>;
    } | null>(null);

    useImperativeHandle(ref, () => ({
      zoomIn: () => sceneApiRef.current?.zoomByFactor(0.8),
      zoomOut: () => sceneApiRef.current?.zoomByFactor(1.25),
      zoomReset: () => sceneApiRef.current?.resetZoom(),
      resetCameraAngle: () => sceneApiRef.current?.resetAngle(),
      loadGlbProp: async (url: string, gridRow: number, gridCol: number, scale = 1) => {
        if (!sceneApiRef.current) return null;
        return sceneApiRef.current.loadGlbProp(url, gridRow, gridCol, scale);
      },
    }));

    // Initialize WebGL Scene, OrbitControls, Environment & Animation Loop once
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const testCanvas = document.createElement('canvas');
      const gl = (testCanvas.getContext('webgl2') ||
        testCanvas.getContext('webgl') ||
        testCanvas.getContext('experimental-webgl')) as
        | WebGLRenderingContext
        | WebGL2RenderingContext
        | null;

      if (!gl) return;

      const isSoftwareGl = detectSoftwareWebGL(gl);
      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setClearColor('#9AD4F2', 1);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));

      const initW = Math.max(1, container.clientWidth);
      const initH = Math.max(1, container.clientHeight);
      renderer.setSize(initW, initH, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#9ED5F2');
      scene.fog = new THREE.FogExp2('#C4E5F5', 0.0056);

      // RoomEnvironment IBL for realistic PBR wood, steel armor, soil, and fur reflections
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.92;
      roomEnv.dispose();
      pmremGenerator.dispose();

      // PerspectiveCamera + Full 3D OrbitControls
      const camera = new THREE.PerspectiveCamera(44, initW / initH, 0.5, 280);
      const startPlayer = stateRef.current.playerPos;
      const startTargetX = tileToWorldX(startPlayer.col);
      const startTargetZ = tileToWorldZ(startPlayer.row);
      camera.position.set(startTargetX + 8.5, 14.5, startTargetZ + 17.5);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(startTargetX, 0.55, startTargetZ);
      controls.enableRotate = true;
      controls.enableZoom = true;
      controls.enablePan = false;
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.08;
      controls.rotateSpeed = 0.8;
      controls.zoomSpeed = 0.9;
      controls.minAzimuthAngle = -Infinity;
      controls.maxAzimuthAngle = Infinity;
      controls.minPolarAngle = 0.28;
      controls.maxPolarAngle = Math.PI / 2 - 0.14;
      controls.minDistance = MIN_CAMERA_DISTANCE;
      controls.maxDistance = MAX_CAMERA_DISTANCE;
      controls.mouseButtons = {
        LEFT: null as unknown as THREE.MOUSE,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.ROTATE,
      };
      controls.touches = {
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_ROTATE,
      };
      controls.update();

      // Fantasy-Realistic Golden Hour Sunlight & Sky/Moss Hemisphere Fill
      const hemiLight = new THREE.HemisphereLight(0xc2e6ff, 0x3b4d2b, 0.78);
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(0xffe4b5, 2.35);
      sunLight.position.set(startTargetX + 22, 34, startTargetZ + 18);
      sunLight.castShadow = !isSoftwareGl;
      sunLight.shadow.mapSize.width = 2048;
      sunLight.shadow.mapSize.height = 2048;
      sunLight.shadow.camera.near = 1;
      sunLight.shadow.camera.far = 95;
      const shadowHalfExtent = 26;
      sunLight.shadow.camera.left = -shadowHalfExtent;
      sunLight.shadow.camera.right = shadowHalfExtent;
      sunLight.shadow.camera.top = shadowHalfExtent;
      sunLight.shadow.camera.bottom = -shadowHalfExtent;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.02;
      sunLight.shadow.radius = 3.0;
      sunLight.target.position.set(startTargetX, 0, startTargetZ);
      scene.add(sunLight);
      scene.add(sunLight.target);

      const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.52);
      rimLight.position.set(-20, 14, -24);
      scene.add(rimLight);

      const grassTex = getWorldPbrTextures('grass');
      const woodTex = getWorldPbrTextures('wood');

      // Expansive Green Valley Ground Base with grass bumpMap (No abrupt void edges)
      const valleyFloor = new THREE.Mesh(
        new THREE.PlaneGeometry(320, 320),
        new THREE.MeshStandardMaterial({
          color: '#5D9B3F',
          bumpMap: grassTex.bumpMap,
          bumpScale: 0.045,
          roughnessMap: grassTex.roughnessMap,
          roughness: 0.94,
          metalness: 0.0,
        })
      );
      valleyFloor.rotation.x = -Math.PI / 2;
      valleyFloor.position.set(16, -0.26, 16);
      valleyFloor.receiveShadow = true;
      scene.add(valleyFloor);

      // Floating Golden & Emerald Magic Dust Motes in sunlit air
      const goldDust = createMagicDustSystem({
        count: 110,
        width: 42,
        height: 7.5,
        depth: 42,
        centerX: 14,
        centerY: 0.8,
        centerZ: 14,
        colorHex: '#FEF08A',
        size: 0.3,
      });
      const emeraldDust = createMagicDustSystem({
        count: 65,
        width: 38,
        height: 6,
        depth: 38,
        centerX: 14,
        centerY: 0.6,
        centerZ: 14,
        colorHex: '#6EE7B7',
        size: 0.24,
      });
      scene.add(goldDust.points, emeraldDust.points);

      // Scene Layer Groups
      const staticGroup = new THREE.Group();
      const entitiesGroup = new THREE.Group();
      const actorsGroup = new THREE.Group();
      const particlesGroup = new THREE.Group();
      scene.add(staticGroup, entitiesGroup, actorsGroup, particlesGroup);

      // 3D Ground Hover / Placement Footprint Indicator (Beveled Rounded Frame, Zero BoxGeometry)
      const hoverMesh = new THREE.Mesh(
        makeBeveledExtrudeBox(1, 0.09, 1, 0.1, 0.015, 0.015),
        new THREE.MeshBasicMaterial({
          color: '#FFFFFF',
          transparent: true,
          opacity: 0.36,
          depthWrite: false,
        })
      );
      hoverMesh.visible = false;
      hoverMesh.renderOrder = 3;
      scene.add(hoverMesh);

      // Drifting 3D Fluffy Clouds across the Sky
      const clouds: Array<{ group: THREE.Group; speed: number; baseZ: number }> = [];
      for (let i = 0; i < 10; i++) {
        const cloud = createCloudCluster3D(0.95 + (i % 3) * 0.45);
        const startX = -52 + i * 13.5;
        const baseZ = -28 + ((i * 19) % 72);
        const y = 17 + (i % 4) * 2.6;
        cloud.position.set(startX, y, baseZ);
        scene.add(cloud);
        clouds.push({
          group: cloud,
          speed: 0.55 + (i % 3) * 0.25,
          baseZ,
        });
      }

      const shadowTex = createContactShadowTexture();
      const dropletGeo = new THREE.SphereGeometry(0.085, 7, 6);
      const dropletMat = new THREE.MeshStandardMaterial({
        color: '#38BDF8',
        emissive: '#0EA5E9',
        emissiveIntensity: 0.5,
        roughness: 0.15,
        metalness: 0.1,
      });

      const sharedTileGeo = makeBeveledExtrudeBox(
        TILE_3D_SIZE - 0.04,
        0.22,
        TILE_3D_SIZE - 0.04,
        0.14,
        0.03,
        0.025
      );
      const sharedTileMat = new THREE.MeshStandardMaterial({
        color: '#FFFFFF',
        bumpMap: grassTex.bumpMap,
        bumpScale: 0.032,
        roughnessMap: grassTex.roughnessMap,
        roughness: 0.9,
        metalness: 0.02,
      });
      const sharedPostGeo = makeTurnedPostGeo(0.095, 0.85, true);
      sharedPostGeo.translate(0, -0.425, 0);
      const sharedRailGeo = new THREE.CylinderGeometry(0.052, 0.052, TILE_3D_SIZE - 0.06, 8);
      sharedRailGeo.rotateZ(Math.PI / 2);
      const sharedWoodMat = new THREE.MeshStandardMaterial({
        color: '#FFFFFF',
        bumpMap: woodTex.bumpMap,
        bumpScale: 0.04,
        roughnessMap: woodTex.roughnessMap,
        roughness: 0.82,
        metalness: 0.04,
      });
      const sharedTrunkGeo = new THREE.CylinderGeometry(0.14, 0.26, 1.08, 10);
      const sharedTrunkMat = new THREE.MeshStandardMaterial({
        color: '#734B2D',
        bumpMap: woodTex.bumpMap,
        bumpScale: 0.035,
        roughness: 0.9,
      });
      const sharedCanopyGeo = (() => {
        const geo = new THREE.IcosahedronGeometry(0.9, 2);
        const pos = geo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
          const vx = pos.getX(i);
          const vy = pos.getY(i);
          const vz = pos.getZ(i);
          const lobe =
            1 +
            0.16 * Math.sin(vx * 3.4 + 0.5) * Math.cos(vz * 3.2 - 0.3) +
            0.08 * Math.sin(vy * 4.1);
          pos.setXYZ(i, vx * lobe, vy * (0.94 + lobe * 0.06), vz * lobe);
        }
        geo.computeVertexNormals();
        return geo;
      })();
      const sharedCanopyMat = new THREE.MeshStandardMaterial({
        color: '#FFFFFF',
        bumpMap: grassTex.bumpMap,
        bumpScale: 0.02,
        roughness: 0.82,
      });

      const spawnWaterSplash = (worldX: number, worldZ: number) => {
        const api = sceneApiRef.current;
        if (!api) return;
        for (let i = 0; i < 16; i++) {
          const angle = (i / 16) * Math.PI * 2 + Math.random() * 0.35;
          const speed = 1.2 + Math.random() * 1.4;
          const mesh = new THREE.Mesh(dropletGeo, dropletMat);
          mesh.position.set(worldX, 0.42, worldZ);
          api.particlesGroup.add(mesh);
          api.particles.push({
            mesh,
            vx: Math.cos(angle) * speed,
            vy: 3.1 + Math.random() * 1.6,
            vz: Math.sin(angle) * speed,
            age: 0,
            life: 0.65 + Math.random() * 0.25,
          });
        }
      };

      const syncTerrain = (size: number) => {
        const api = sceneApiRef.current;
        if (!api) return;
        api.lastFarmSize = size;

        // Clear previous static group
        while (api.staticGroup.children.length > 0) {
          const child = api.staticGroup.children[0];
          api.staticGroup.remove(child);
          if (child instanceof THREE.InstancedMesh) {
            child.dispose();
          } else {
            disposeObjectSubtree(child);
          }
        }
        api.riverData = null;
        api.birdFlock = null;
        api.marketStallGroup = null;

        const layout = getWorldLayout(size);
        const totalTiles = layout.worldCols * layout.worldRows;
        const tileMesh = new THREE.InstancedMesh(sharedTileGeo, sharedTileMat, totalTiles);
        tileMesh.receiveShadow = true;
        tileMesh.castShadow = false;

        const dummy = new THREE.Object3D();
        const color = new THREE.Color();
        const postMatrices: THREE.Matrix4[] = [];
        const railMatrices: THREE.Matrix4[] = [];
        const trunkMatrices: THREE.Matrix4[] = [];
        const canopyMatrices: THREE.Matrix4[] = [];
        const canopyColors: THREE.Color[] = [];

        const pushPost = (wx: number, wz: number) => {
          dummy.position.set(wx, 0.42, wz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          postMatrices.push(dummy.matrix.clone());
        };

        const pushRailX = (wx: number, wz: number) => {
          for (const ry of [0.3, 0.62]) {
            dummy.position.set(wx, ry, wz);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            railMatrices.push(dummy.matrix.clone());
          }
        };

        const pushRailZ = (wx: number, wz: number) => {
          for (const ry of [0.3, 0.62]) {
            dummy.position.set(wx, ry, wz);
            dummy.rotation.set(0, Math.PI / 2, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            railMatrices.push(dummy.matrix.clone());
          }
        };

        let idx = 0;
        for (let r = layout.worldMinRow; r <= layout.worldMaxRow; r++) {
          for (let c = layout.worldMinCol; c <= layout.worldMaxCol; c++) {
            const wx = tileToWorldX(c);
            const wz = tileToWorldZ(r);
            const unlockedFarm = isTileUnlocked(r, c, size);
            const walkable = isTileWalkable(r, c, size);
            const road = r >= 6 && r <= 8 && c >= layout.roadMinCol && c <= layout.roadMaxCol;
            const isNpcPlaza =
              walkable &&
              !unlockedFarm &&
              c >= layout.maxCol + 1 &&
              c <= layout.maxCol + 4 &&
              r >= 4 &&
              r <= 5;
            const isMeadow =
              walkable &&
              !unlockedFarm &&
              !road &&
              c >= layout.maxCol + 1 &&
              c <= layout.maxCol + 5 &&
              r >= 9 &&
              r <= 11;
            const isAlt = Math.abs(r + c) % 2 === 0;
            const isBorder =
              unlockedFarm &&
              (r === layout.minRow ||
                r === layout.maxRow ||
                c === layout.minCol ||
                c === layout.maxCol);

            let topY = -0.11;
            if (!walkable) {
              color.set(isAlt ? '#5F9A3D' : '#568E36');
              topY = -0.16;
            } else if (road) {
              color.set(isAlt ? '#E9CE9A' : '#DFC18A');
              topY = -0.1;
            } else if (isNpcPlaza) {
              color.set(isAlt ? '#DFD0B8' : '#D3C1A5');
              topY = -0.09;
            } else if (isMeadow) {
              color.set(isAlt ? '#95DA5A' : '#89CF4F');
              topY = -0.08;
            } else if (isBorder) {
              color.set(isAlt ? '#9AE05F' : '#8FD655');
              topY = -0.07;
            } else {
              color.set(isAlt ? '#8CD652' : '#80CB47');
              topY = -0.08;
            }

            dummy.position.set(wx, topY, wz);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            tileMesh.setMatrixAt(idx, dummy.matrix);
            tileMesh.setColorAt(idx, color);
            idx++;

            // Wooden perimeter fences around unlocked farm (open at East Gate road rows 6-8)
            if (unlockedFarm) {
              const half = TILE_3D_SIZE * 0.5 - 0.14;
              if (r === layout.minRow) {
                pushRailX(wx, wz - half);
                pushPost(wx - TILE_3D_SIZE * 0.45, wz - half);
                if (c === layout.maxCol) pushPost(wx + TILE_3D_SIZE * 0.45, wz - half);
              }
              if (r === layout.maxRow) {
                pushRailX(wx, wz + half);
                pushPost(wx - TILE_3D_SIZE * 0.45, wz + half);
                if (c === layout.maxCol) pushPost(wx + TILE_3D_SIZE * 0.45, wz + half);
              }
              if (c === layout.minCol) {
                pushRailZ(wx - half, wz);
                pushPost(wx - half, wz - TILE_3D_SIZE * 0.45);
                if (r === layout.maxRow) pushPost(wx - half, wz + TILE_3D_SIZE * 0.45);
              }
              if (c === layout.maxCol && !(r >= 6 && r <= 8)) {
                pushRailZ(wx + half, wz);
                pushPost(wx + half, wz - TILE_3D_SIZE * 0.45);
                if (r === layout.maxRow) pushPost(wx + half, wz + TILE_3D_SIZE * 0.45);
              }
            }

            // Outer Forest Trees
            if (!walkable) {
              const distFromFarm = Math.max(
                layout.minRow - r,
                r - layout.maxRow,
                layout.minCol - c,
                c - layout.maxCol
              );
              const h = hashTile(r, c);
              const nearBorder = distFromFarm <= 3;
              if ((nearBorder && h % 3 === 0) || (!nearBorder && h % 7 === 0)) {
                const jx = ((h % 11) - 5) * 0.08;
                const jz = (((h >> 4) % 11) - 5) * 0.08;
                const sc = 0.85 + (h % 5) * 0.09;

                dummy.position.set(wx + jx, 0.46 * sc, wz + jz);
                dummy.rotation.set(0, 0, 0);
                dummy.scale.set(sc, sc, sc);
                dummy.updateMatrix();
                trunkMatrices.push(dummy.matrix.clone());

                dummy.position.set(wx + jx, 1.38 * sc, wz + jz);
                dummy.rotation.set(0.12, (h % 6) * 0.5, 0);
                dummy.scale.set(sc, sc * 1.12, sc);
                dummy.updateMatrix();
                canopyMatrices.push(dummy.matrix.clone());

                canopyColors.push(
                  new THREE.Color(h % 3 === 0 ? '#348C31' : h % 3 === 1 ? '#3FA138' : '#29722A')
                );
              }
            }
          }
        }

        tileMesh.instanceMatrix.needsUpdate = true;
        if (tileMesh.instanceColor) tileMesh.instanceColor.needsUpdate = true;
        tileMesh.computeBoundingSphere();
        api.staticGroup.add(tileMesh);

        if (postMatrices.length > 0) {
          const postMesh = new THREE.InstancedMesh(sharedPostGeo, sharedWoodMat, postMatrices.length);
          postMesh.castShadow = true;
          postMesh.receiveShadow = true;
          const postCol = new THREE.Color('#8B5A2B');
          for (let i = 0; i < postMatrices.length; i++) {
            postMesh.setMatrixAt(i, postMatrices[i]);
            postMesh.setColorAt(i, postCol);
          }
          postMesh.instanceMatrix.needsUpdate = true;
          if (postMesh.instanceColor) postMesh.instanceColor.needsUpdate = true;
          api.staticGroup.add(postMesh);
        }

        if (railMatrices.length > 0) {
          const railMesh = new THREE.InstancedMesh(sharedRailGeo, sharedWoodMat, railMatrices.length);
          railMesh.castShadow = true;
          railMesh.receiveShadow = true;
          const railCol = new THREE.Color('#A97441');
          for (let i = 0; i < railMatrices.length; i++) {
            railMesh.setMatrixAt(i, railMatrices[i]);
            railMesh.setColorAt(i, railCol);
          }
          railMesh.instanceMatrix.needsUpdate = true;
          if (railMesh.instanceColor) railMesh.instanceColor.needsUpdate = true;
          api.staticGroup.add(railMesh);
        }

        if (trunkMatrices.length > 0) {
          const trunkMesh = new THREE.InstancedMesh(sharedTrunkGeo, sharedTrunkMat, trunkMatrices.length);
          trunkMesh.castShadow = true;
          trunkMesh.receiveShadow = true;
          for (let i = 0; i < trunkMatrices.length; i++) {
            trunkMesh.setMatrixAt(i, trunkMatrices[i]);
          }
          trunkMesh.instanceMatrix.needsUpdate = true;
          api.staticGroup.add(trunkMesh);

          const canopyMesh = new THREE.InstancedMesh(sharedCanopyGeo, sharedCanopyMat, canopyMatrices.length);
          canopyMesh.castShadow = true;
          canopyMesh.receiveShadow = true;
          for (let i = 0; i < canopyMatrices.length; i++) {
            canopyMesh.setMatrixAt(i, canopyMatrices[i]);
            canopyMesh.setColorAt(i, canopyColors[i]);
          }
          canopyMesh.instanceMatrix.needsUpdate = true;
          if (canopyMesh.instanceColor) canopyMesh.instanceColor.needsUpdate = true;
          api.staticGroup.add(canopyMesh);
        }

        // Surrounding Valley Mountains Ring (Horizon scenery)
        const farmCenterX = tileToWorldX((layout.minCol + layout.maxCol) * 0.5);
        const farmCenterZ = tileToWorldZ((layout.minRow + layout.maxRow) * 0.5);
        const mountainRadius = Math.max(layout.worldCols, layout.worldRows) * TILE_3D_SIZE * 0.72 + 12;
        const mountains = createLowPolyMountainRing(farmCenterX, farmCenterZ, mountainRadius);
        api.staticGroup.add(mountains);

        // Winding River + Arched Wooden Bridge + Swimming Fish south of the farm
        const bridgeX = tileToWorldX(layout.maxCol + 2.5);
        const riverZ = tileToWorldZ(layout.worldMaxRow + 2.2);
        const riverSpan = Math.max(85, layout.worldCols * TILE_3D_SIZE + 34);
        const river = createRiverAndBridge(bridgeX, riverZ, riverSpan, isSoftwareGl);
        api.riverData = river;
        api.staticGroup.add(river.group);

        // Animated Flock of Valley Birds circling high above the valley
        const birdFlock = createValleyBirdFlock3D(farmCenterX, farmCenterZ, 4);
        api.birdFlock = birdFlock;
        api.staticGroup.add(birdFlock.group);

        // Decorative 8-Crop Showcase Planters along north plaza border
        const showcase = createEightCropShowcasePlanters();
        showcase.position.set(tileToWorldX(layout.minCol), 0, tileToWorldZ(layout.minRow - 1.4));
        api.staticGroup.add(showcase);

        // Fixed Market Stall at East Gate
        const stallGroup = buildStructure3D('marketStall', api.shadowTex);
        stallGroup.position.set(
          tileToWorldX(layout.marketStall.col),
          0,
          tileToWorldZ(layout.marketStall.row)
        );
        tagInteract(stallGroup, {
          type: 'marketStall',
          row: layout.marketStall.row,
          col: layout.marketStall.col,
        });
        api.marketStallGroup = stallGroup;
        api.staticGroup.add(stallGroup);
      };

      const syncEntities = () => {
        const api = sceneApiRef.current;
        if (!api) return;
        const { mapEntities: entities, houseLevel: hLvl, nowMs: now } = stateRef.current;
        const activeIds = new Set<string>();

        for (const ent of entities) {
          activeIds.add(ent.id);

          let growthBucket = 0;
          let progress = 0;
          let isReady = false;
          let isWatered = false;

          if (ent.kind === 'plot') {
            const status = ent.plotStatus ?? 'EMPTY';
            isWatered = status === 'GROWING' || status === 'READY';
            if (ent.cropId && ent.wateredAt && ent.readyAt) {
              const total = Math.max(1000, ent.readyAt - ent.wateredAt);
              progress = Math.min(1, Math.max(0, now - ent.wateredAt) / total);
            }
            isReady = status === 'READY' || (status === 'GROWING' && progress >= 1);
            growthBucket = isReady ? 5 : Math.floor(progress * 4);
          } else if (ent.kind === 'tree') {
            isReady = ent.treeReadyAt != null && now >= ent.treeReadyAt;
          }

          const signature =
            ent.kind === 'house'
              ? `house-${hLvl}-${ent.row}-${ent.col}`
              : ent.kind === 'plot'
              ? `plot-${ent.plotStatus}-${ent.cropId ?? 'none'}-${isWatered}-${isReady}-${growthBucket}-${ent.row}-${ent.col}`
              : `${ent.kind}-${isReady}-${ent.row}-${ent.col}`;

          const existing = api.entityRecords.get(ent.id);
          const wx = tileToWorldX(ent.col, ent.size);
          const wz = tileToWorldZ(ent.row, ent.size);

          // Spawn water droplet burst when splashNonce increments
          const nextSplash = ent.splashNonce ?? 0;
          if (existing && nextSplash > existing.splashNonce) {
            spawnWaterSplash(wx, wz);
            existing.splashNonce = nextSplash;
          }

          if (existing && existing.signature === signature) {
            continue;
          }

          if (existing) {
            api.entitiesGroup.remove(existing.group);
            disposeObjectSubtree(existing.group);
          }

          let model: THREE.Group;
          if (ent.kind === 'house') {
            model = buildFarmHouse3D(hLvl, api.shadowTex);
            tagInteract(model, {
              type: 'house',
              entityId: ent.id,
              row: ent.row,
              col: ent.col,
            });
          } else if (ent.kind === 'plot') {
            model = buildRaisedPlot3D(ent.cropId ?? null, progress, isWatered, isReady);
            tagInteract(model, {
              type: 'entity',
              entityId: ent.id,
              row: ent.row,
              col: ent.col,
            });
          } else {
            model = buildStructure3D(ent.kind, api.shadowTex, isReady);
            tagInteract(model, {
              type: ent.kind === 'pen' ? 'pen' : 'entity',
              entityId: ent.id,
              row: ent.row,
              col: ent.col,
            });
          }

          model.position.set(wx, 0, wz);
          api.entitiesGroup.add(model);
          api.entityRecords.set(ent.id, {
            signature,
            kind: ent.kind,
            row: ent.row,
            col: ent.col,
            size: ent.size,
            splashNonce: nextSplash,
            group: model,
          });
        }

        // Remove deleted entities
        for (const [id, rec] of api.entityRecords.entries()) {
          if (!activeIds.has(id)) {
            api.entitiesGroup.remove(rec.group);
            disposeObjectSubtree(rec.group);
            api.entityRecords.delete(id);
          }
        }
      };

      const syncPlayerVisual = () => {
        const api = sceneApiRef.current;
        if (!api) return;
        const {
          character: ch,
          equippedAura: aura,
          equippedWeaponDefId: wDefId,
          equippedWeaponEnhance: wEnhance,
          playerPos: pPos,
        } = stateRef.current;
        const weaponId = resolveWeaponVisualFromGear(wDefId, ch.weaponStyle);
        const enhanceLvl = Math.max(0, Math.min(20, wEnhance ?? 0));
        const sig = JSON.stringify({
          g: ch.gender,
          s: ch.skinTone,
          hs: ch.hairStyle,
          hc: ch.hairColor,
          os: ch.outfitStyle,
          bs: ch.bottomStyle ?? '',
          oc: ch.outfitColor,
          hat: ch.hat,
          ws: ch.weaponStyle ?? '',
          aura: aura ?? '',
          wid: weaponId,
          we: enhanceLvl,
        });

        if (api.playerSig === sig && api.playerRig) return;

        if (api.playerRig) {
          api.actorsGroup.remove(api.playerRig.root);
          disposeObjectSubtree(api.playerRig.root);
        }

        const rig = buildProceduralHumanoid3D({
          character: ch,
          equippedAura: aura ?? null,
          weaponId,
          weaponEnhanceLevel: enhanceLvl,
        });

        // Soft contact shadow disc under the player's feet
        const shadowDisc = new THREE.Mesh(
          new THREE.CircleGeometry(0.46, 20),
          new THREE.MeshBasicMaterial({
            map: api.shadowTex,
            transparent: true,
            opacity: 0.42,
            depthWrite: false,
          })
        );
        shadowDisc.rotation.x = -Math.PI / 2;
        shadowDisc.position.y = 0.015;
        rig.root.add(shadowDisc);

        const px = api.playerPos3D.initialized
          ? api.playerPos3D.x
          : tileToWorldX(pPos.col);
        const pz = api.playerPos3D.initialized
          ? api.playerPos3D.z
          : tileToWorldZ(pPos.row);

        rig.root.position.set(px, 0, pz);
        rig.root.rotation.y = api.playerPos3D.yaw;
        api.actorsGroup.add(rig.root);
        api.playerRig = rig;
        api.playerSig = sig;

        if (!api.playerPos3D.initialized) {
          api.playerPos3D.x = px;
          api.playerPos3D.z = pz;
          api.playerPos3D.initialized = true;
        }
      };

      const syncNpcVisual = () => {
        const api = sceneApiRef.current;
        if (!api) return;
        const { npcCustomer: npc, farmSize: fSize } = stateRef.current;
        const layout = getWorldLayout(fSize);

        if (!npc) {
          if (api.npcState.group) {
            api.actorsGroup.remove(api.npcState.group);
            disposeObjectSubtree(api.npcState.group);
            api.npcState.group = null;
            api.npcState.id = null;
          }
          return;
        }

        const targetX = tileToWorldX(layout.marketStall.col + 1);
        const targetZ = tileToWorldZ(layout.marketStall.row);
        api.npcState.targetX = targetX;
        api.npcState.targetZ = targetZ;

        if (api.npcState.id === npc.id && api.npcState.group) return;

        if (api.npcState.group) {
          api.actorsGroup.remove(api.npcState.group);
          disposeObjectSubtree(api.npcState.group);
        }

        const npcGroup = buildNpcCharacter3D(npc.persona, api.shadowTex);
        const startX = tileToWorldX(layout.npcStartCol);
        npcGroup.position.set(startX, 0, targetZ);
        npcGroup.rotation.y = -Math.PI / 2;
        tagInteract(npcGroup, { type: 'npc' });

        api.actorsGroup.add(npcGroup);
        api.npcState.id = npc.id;
        api.npcState.group = npcGroup;
        api.npcState.posX = startX;
        api.npcState.posZ = targetZ;
        api.npcState.hopPhase = 0;
      };

      const syncRoamAgents = () => {
        const api = sceneApiRef.current;
        if (!api) return;
        const {
          mapEntities: entities,
          pets: petList,
          fatherBreeder: father,
          motherBreeder: mother,
          farmSize: fSize,
        } = stateRef.current;
        const layout = getWorldLayout(fSize);
        const pens = entities.filter((e) => e.kind === 'pen');
        const desiredKeys = new Set<string>();

        const upsertAgent = (
          key: string,
          type: 'pet' | 'breeder',
          species: OffspringAnimal['species'],
          rarity: OffspringAnimal['rarity'] | undefined,
          isBaby: boolean,
          minX: number,
          maxX: number,
          minZ: number,
          maxZ: number,
          petId?: string,
          anchorKey?: string
        ) => {
          desiredKeys.add(key);
          const normRarity = rarity ? normalizeRarity(rarity) : undefined;
          const sig = `${species}-${normRarity ?? 'Common'}-${isBaby}`;
          const existing = api.roamAgents.get(key);

          if (existing && existing.signature === sig) {
            existing.minX = minX;
            existing.maxX = maxX;
            existing.minZ = minZ;
            existing.maxZ = maxZ;
            existing.anchorKey = anchorKey;
            return;
          }

          if (existing) {
            api.actorsGroup.remove(existing.group);
            disposeObjectSubtree(existing.group);
          }

          const built = buildChibiPet3D(species, normRarity, isBaby, api.shadowTex);
          tagInteract(built.root, {
            type: type === 'pet' ? 'pet' : 'breeder',
            petId,
          });
          const startX = existing
            ? Math.max(minX, Math.min(maxX, existing.posX))
            : minX + Math.random() * Math.max(0.2, maxX - minX);
          const startZ = existing
            ? Math.max(minZ, Math.min(maxZ, existing.posZ))
            : minZ + Math.random() * Math.max(0.2, maxZ - minZ);
          built.root.position.set(startX, 0, startZ);
          api.actorsGroup.add(built.root);

          api.roamAgents.set(key, {
            key,
            type,
            petId,
            signature: sig,
            group: built.root,
            rig: built.rig,
            auraRing: built.auraRing,
            fantasyPet: built.fantasyPet,
            posX: startX,
            posZ: startZ,
            targetX: minX + Math.random() * Math.max(0.2, maxX - minX),
            targetZ: minZ + Math.random() * Math.max(0.2, maxZ - minZ),
            minX,
            maxX,
            minZ,
            maxZ,
            hopPhase: Math.random() * Math.PI * 2,
            waitSec: Math.random() * 1.4,
            anchorKey,
          });
        };

        // 1. Pen Roaming Pets & Breeders
        if (pens.length > 0) {
          petList.forEach((pet, idx) => {
            const pen = pens[idx % pens.length];
            const minX = pen.col * TILE_3D_SIZE + 0.7;
            const maxX = (pen.col + 2) * TILE_3D_SIZE - 0.7;
            const minZ = pen.row * TILE_3D_SIZE + 0.7;
            const maxZ = (pen.row + 2) * TILE_3D_SIZE - 0.7;
            upsertAgent(
              `pen-pet-${pet.id}`,
              'pet',
              pet.species,
              pet.rarity,
              true,
              minX,
              maxX,
              minZ,
              maxZ,
              pet.id,
              `pet:${pet.id}`
            );
          });

          if (father) {
            const pen = pens[0];
            upsertAgent(
              `pen-breeder-${father.id}`,
              'breeder',
              father.species,
              undefined,
              false,
              pen.col * TILE_3D_SIZE + 0.7,
              (pen.col + 2) * TILE_3D_SIZE - 0.7,
              pen.row * TILE_3D_SIZE + 0.7,
              (pen.row + 2) * TILE_3D_SIZE - 0.7
            );
          }
          if (mother) {
            const pen = pens[1 % pens.length];
            upsertAgent(
              `pen-breeder-${mother.id}`,
              'breeder',
              mother.species,
              undefined,
              false,
              pen.col * TILE_3D_SIZE + 0.7,
              (pen.col + 2) * TILE_3D_SIZE - 0.7,
              pen.row * TILE_3D_SIZE + 0.7,
              (pen.row + 2) * TILE_3D_SIZE - 0.7
            );
          }
        }

        // 2. Meadow Roaming Animals beside East Gate
        const meadowMinX = (layout.maxCol + 1.35) * TILE_3D_SIZE;
        const meadowMaxX = (layout.maxCol + 4.45) * TILE_3D_SIZE;
        const meadowMinZ = 9.3 * TILE_3D_SIZE;
        const meadowMaxZ = 11.4 * TILE_3D_SIZE;

        if (father) {
          upsertAgent(
            `meadow-${father.id}`,
            'breeder',
            father.species,
            undefined,
            false,
            meadowMinX,
            meadowMaxX,
            meadowMinZ,
            meadowMaxZ
          );
        }
        if (mother) {
          upsertAgent(
            `meadow-${mother.id}`,
            'breeder',
            mother.species,
            undefined,
            false,
            meadowMinX,
            meadowMaxX,
            meadowMinZ,
            meadowMaxZ
          );
        }
        petList.slice(0, 6).forEach((pet) => {
          upsertAgent(
            `meadow-${pet.id}`,
            'pet',
            pet.species,
            pet.rarity,
            true,
            meadowMinX,
            meadowMaxX,
            meadowMinZ,
            meadowMaxZ,
            pet.id,
            pens.length === 0 ? `pet:${pet.id}` : undefined
          );
        });

        // Clean up removed agents
        for (const [k, agent] of api.roamAgents.entries()) {
          if (!desiredKeys.has(k)) {
            api.actorsGroup.remove(agent.group);
            disposeObjectSubtree(agent.group);
            api.roamAgents.delete(k);
          }
        }
      };

      const reportZoomPct = () => {
        const dist = camera.position.distanceTo(controls.target);
        const pct = Math.round((DEFAULT_CAMERA_DISTANCE / Math.max(1, dist)) * 100);
        callbacksRef.current.onZoomPctChange(pct);
      };

      const zoomByFactor = (factor: number) => {
        const offset = new THREE.Vector3().subVectors(camera.position, controls.target);
        const nextLen = Math.max(
          MIN_CAMERA_DISTANCE,
          Math.min(MAX_CAMERA_DISTANCE, offset.length() * factor)
        );
        offset.setLength(nextLen);
        camera.position.copy(controls.target).add(offset);
        controls.update();
        reportZoomPct();
      };

      const resetZoom = () => {
        const offset = new THREE.Vector3().subVectors(camera.position, controls.target);
        offset.setLength(DEFAULT_CAMERA_DISTANCE);
        camera.position.copy(controls.target).add(offset);
        controls.update();
        reportZoomPct();
      };

      const resetAngle = () => {
        camera.position.set(
          controls.target.x + 8.5,
          controls.target.y + 13.95,
          controls.target.z + 17.5
        );
        controls.update();
        reportZoomPct();
      };

      sceneApiRef.current = {
        renderer,
        scene,
        camera,
        controls,
        sunLight,
        shadowTex,
        staticGroup,
        entitiesGroup,
        actorsGroup,
        particlesGroup,
        hoverMesh,
        clouds,
        riverData: null,
        birdFlock: null,
        marketStallGroup: null,
        playerRig: null,
        playerSig: '',
        playerPos3D: {
          x: startTargetX,
          z: startTargetZ,
          initialized: true,
          yaw: 0,
          hopPhase: 0,
        },
        followPrev: {
          x: startTargetX,
          z: startTargetZ,
          initialized: true,
        },
        npcState: {
          id: null,
          group: null,
          posX: 0,
          posZ: 0,
          targetX: 0,
          targetZ: 0,
          hopPhase: 0,
        },
        entityRecords: new Map(),
        roamAgents: new Map(),
        particles: [],
        dropletGeo,
        dropletMat,
        lastFarmSize: -1,
        syncTerrain,
        syncEntities,
        syncPlayerVisual,
        syncNpcVisual,
        syncRoamAgents,
        spawnWaterSplash,
        zoomByFactor,
        resetZoom,
        resetAngle,
        loadGlbProp: async (url: string, gridRow: number, gridCol: number, scale = 1) => {
          const glbScene = await loadGlbModelWithShadows(url);
          glbScene.scale.setScalar(scale);
          glbScene.position.set(tileToWorldX(gridCol), 0, tileToWorldZ(gridRow));
          entitiesGroup.add(glbScene);
          return glbScene;
        },
      };

      syncTerrain(stateRef.current.farmSize);
      syncEntities();
      syncPlayerVisual();
      syncNpcVisual();
      syncRoamAgents();
      reportZoomPct();
      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      // Pointer & Raycaster interaction (Left-click walk/build/interact, Right-drag 360 orbit, Scroll zoom)
      const raycaster = new THREE.Raycaster();
      const pointerNdc = new THREE.Vector2();
      const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const groundHit = new THREE.Vector3();

      let pointerDownInfo: { x: number; y: number; button: number; time: number } | null = null;
      let lastHoverTile: { row: number; col: number } | null = null;

      const updatePointerNdc = (clientX: number, clientY: number) => {
        const rect = renderer.domElement.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return false;
        pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
        return true;
      };

      const raycastGroundTile = (clientX: number, clientY: number) => {
        if (!updatePointerNdc(clientX, clientY)) return null;
        raycaster.setFromCamera(pointerNdc, camera);
        const hit = raycaster.ray.intersectPlane(groundPlane, groundHit);
        if (!hit) return null;
        const col = Math.floor(hit.x / TILE_3D_SIZE);
        const row = Math.floor(hit.z / TILE_3D_SIZE);
        const fSize = stateRef.current.farmSize;
        if (!isWithinWorldBounds(row, col, fSize)) return null;
        return { row, col };
      };

      const handlePointerMove = (e: PointerEvent) => {
        const tile = raycastGroundTile(e.clientX, e.clientY);
        const bKind = stateRef.current.buildKind;

        if (!tile) {
          hoverMesh.visible = false;
          if (lastHoverTile !== null) {
            lastHoverTile = null;
            callbacksRef.current.onHoverTileChange(null);
          }
          return;
        }

        if (!lastHoverTile || lastHoverTile.row !== tile.row || lastHoverTile.col !== tile.col) {
          lastHoverTile = tile;
          callbacksRef.current.onHoverTileChange(tile);
        }

        const span = bKind ? BUILDINGS[bKind].size : 1;
        hoverMesh.scale.set(span * TILE_3D_SIZE - 0.12, 1, span * TILE_3D_SIZE - 0.12);
        hoverMesh.position.set(tileToWorldX(tile.col, span), 0.04, tileToWorldZ(tile.row, span));

        const mat = hoverMesh.material as THREE.MeshBasicMaterial;
        if (bKind) {
          const valid = (() => {
            const fSize = stateRef.current.farmSize;
            const entities = stateRef.current.mapEntities;
            for (let r = tile.row; r < tile.row + span; r++) {
              for (let c = tile.col; c < tile.col + span; c++) {
                if (!isTileUnlocked(r, c, fSize)) return false;
                for (const ent of entities) {
                  if (
                    r >= ent.row &&
                    r < ent.row + ent.size &&
                    c >= ent.col &&
                    c < ent.col + ent.size
                  ) {
                    return false;
                  }
                }
              }
            }
            return true;
          })();
          mat.color.set(valid ? '#34D399' : '#FB7185');
          mat.opacity = 0.55;
        } else {
          mat.color.set('#FFFFFF');
          mat.opacity = 0.28;
        }
        hoverMesh.visible = true;
      };

      const handlePointerDown = (e: PointerEvent) => {
        pointerDownInfo = {
          x: e.clientX,
          y: e.clientY,
          button: e.button,
          time: performance.now(),
        };
      };

      const handlePointerUp = (e: PointerEvent) => {
        if (!pointerDownInfo) return;
        const dist = Math.hypot(e.clientX - pointerDownInfo.x, e.clientY - pointerDownInfo.y);
        const btn = pointerDownInfo.button;
        pointerDownInfo = null;

        // Ignore orbit drags or non-primary mouse buttons
        if (dist > 10) return;
        if (e.pointerType === 'mouse' && btn !== 0) return;

        callbacksRef.current.onCloseQuickPicker();
        const bKind = stateRef.current.buildKind;

        if (bKind) {
          const tile = raycastGroundTile(e.clientX, e.clientY);
          if (tile) {
            callbacksRef.current.onPlaceBuilding(tile.row, tile.col, bKind);
          }
          return;
        }

        // Raycast 3D interactive meshes first (actors & buildings/plots)
        if (updatePointerNdc(e.clientX, e.clientY)) {
          raycaster.setFromCamera(pointerNdc, camera);
          const targets: THREE.Object3D[] = [actorsGroup, entitiesGroup];
          if (sceneApiRef.current?.marketStallGroup) {
            targets.push(sceneApiRef.current.marketStallGroup);
          }
          const hits = raycaster.intersectObjects(targets, true);
          for (const hit of hits) {
            const meta = hit.object.userData?.interact as InteractMeta | undefined;
            if (!meta) continue;
            if (meta.type === 'pet' && meta.petId) {
              callbacksRef.current.onOpenPetManager(meta.petId);
              return;
            }
            if (meta.type === 'breeder') {
              callbacksRef.current.onGoToRanch();
              return;
            }
            if (meta.type === 'npc') {
              callbacksRef.current.onNpcClick();
              return;
            }
            if (meta.type === 'marketStall') {
              if (meta.row != null && meta.col != null) {
                callbacksRef.current.onWalkToTile(meta.row, meta.col);
              }
              callbacksRef.current.onMarketStallClick();
              return;
            }
            if (meta.type === 'house') {
              if (meta.row != null && meta.col != null) {
                callbacksRef.current.onWalkToTile(meta.row, meta.col);
              }
              callbacksRef.current.onOpenHouseModal();
              return;
            }
            if (meta.type === 'pen') {
              if (meta.row != null && meta.col != null) {
                callbacksRef.current.onWalkToTile(meta.row, meta.col);
              }
              callbacksRef.current.onGoToRanch();
              return;
            }
            if (meta.type === 'entity' && meta.entityId) {
              if (meta.row != null && meta.col != null) {
                callbacksRef.current.onWalkToTile(meta.row, meta.col);
              }
              callbacksRef.current.onEntityClick(meta.entityId);
              return;
            }
          }
        }

        // Fallback: walk to clicked ground tile
        const tile = raycastGroundTile(e.clientX, e.clientY);
        if (tile) {
          callbacksRef.current.onWalkToTile(tile.row, tile.col);
        }
      };

      const handlePointerLeave = () => {
        hoverMesh.visible = false;
        if (lastHoverTile !== null) {
          lastHoverTile = null;
          callbacksRef.current.onHoverTileChange(null);
        }
      };

      const handleControlsChange = () => {
        reportZoomPct();
      };

      const domEl = renderer.domElement;
      domEl.addEventListener('pointermove', handlePointerMove);
      domEl.addEventListener('pointerdown', handlePointerDown);
      domEl.addEventListener('pointerup', handlePointerUp);
      domEl.addEventListener('pointerleave', handlePointerLeave);
      controls.addEventListener('change', handleControlsChange);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
      };
      domEl.addEventListener('webglcontextlost', handleContextLost);

      const ro = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        const w = Math.max(1, Math.floor(entry.contentRect.width));
        const h = Math.max(1, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      });
      ro.observe(container);

      // Pre-allocated scratch vectors for zero-GC 60fps animation & projection
      const projVec = new THREE.Vector3();
      let rafId = 0;
      let disposed = false;
      let lastTime = performance.now();

      const afterDraw = (cb: FrameRequestCallback) => {
        const wgl = renderer.getContext();
        if (isSoftwareGl) wgl.finish();
        rafId = window.requestAnimationFrame(cb);
      };

      const animate = (now: number) => {
        if (disposed) return;
        const api = sceneApiRef.current;
        if (!api) return;

        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        const elapsed = now * 0.001;

        const curState = stateRef.current;
        const curLayout = getWorldLayout(curState.farmSize);

        // 1. Drift fluffy 3D clouds
        const cloudMinX = -58;
        const cloudSpanX = Math.max(125, curLayout.worldCols * TILE_3D_SIZE + 70);
        for (const c of api.clouds) {
          c.group.position.x += c.speed * dt;
          if (c.group.position.x > cloudMinX + cloudSpanX) {
            c.group.position.x = cloudMinX;
          }
          c.group.position.z = c.baseZ + Math.sin(elapsed * 0.22 + c.baseZ) * 0.45;
        }

        // 2. River shimmering GPU wave ripples, floating lotuses, swimming fish & soaring valley birds
        if (api.riverData) {
          updateRiverAndFish(api.riverData, elapsed, dt);
        }
        if (api.birdFlock) {
          updateValleyBirdFlock(api.birdFlock, dt, elapsed);
        }

        // 2b. Floating magic dust motes drifting across sunlit farm
        updateMagicDustSystem(goldDust, elapsed);
        updateMagicDustSystem(emeraldDust, elapsed * 0.85);

        // 3. Spin windmill blades, floating gems & aura rings
        api.entitiesGroup.traverse((obj) => {
          if (obj.userData.spinWindmill) {
            obj.rotation.z = elapsed * 1.45;
          } else if (obj.userData.floatSpin) {
            obj.rotation.y = elapsed * 1.8;
          } else if (obj.userData.spinAura) {
            obj.rotation.z = elapsed * 0.9;
          }
        });

        // 4. Procedural Humanoid Player movement, natural gait, weapon FX & 3D Wings/Magic Circle
        if (api.playerRig) {
          const targetX = tileToWorldX(curState.playerPos.col);
          const targetZ = tileToWorldZ(curState.playerPos.row);
          const dx = targetX - api.playerPos3D.x;
          const dz = targetZ - api.playerPos3D.z;
          const dist = Math.hypot(dx, dz);

          const moveLerp = curState.equippedAura ? 11.5 : 8.5;
          if (dist > 0.03) {
            const step = Math.min(1, dt * moveLerp);
            api.playerPos3D.x += dx * step;
            api.playerPos3D.z += dz * step;
            api.playerPos3D.hopPhase += dt * 11;

            const desiredYaw = Math.atan2(dx, dz);
            let angleDiff = desiredYaw - api.playerPos3D.yaw;
            while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
            while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
            api.playerPos3D.yaw += angleDiff * Math.min(1, dt * 14);
          } else {
            api.playerPos3D.x = targetX;
            api.playerPos3D.z = targetZ;
            api.playerPos3D.hopPhase = 0;
          }

          const isMoving = dist > 0.05;
          api.playerRig.root.position.set(api.playerPos3D.x, 0, api.playerPos3D.z);
          api.playerRig.root.rotation.y = api.playerPos3D.yaw;
          updateHumanoidAnimation(api.playerRig, elapsed, isMoving, api.playerPos3D.hopPhase);

          // Camera Smooth Follow Delta (preserves OrbitControls rotation & zoom!)
          const followDx = api.playerPos3D.x - api.followPrev.x;
          const followDz = api.playerPos3D.z - api.followPrev.z;
          const followDamp = Math.min(1, dt * 8.5);
          const shiftX = followDx * followDamp;
          const shiftZ = followDz * followDamp;
          api.followPrev.x += shiftX;
          api.followPrev.z += shiftZ;
          controls.target.x += shiftX;
          controls.target.z += shiftZ;
          camera.position.x += shiftX;
          camera.position.z += shiftZ;

          // Dynamic Shadow Camera Follow (keeps crisp 2048x2048 shadow frustum centered on player!)
          api.sunLight.target.position.set(api.playerPos3D.x, 0, api.playerPos3D.z);
          api.sunLight.position.set(api.playerPos3D.x + 22, 34, api.playerPos3D.z + 18);
          api.sunLight.target.updateMatrixWorld();
        }

        // 5. NPC Walk-In Animation
        if (api.npcState.group) {
          const ndx = api.npcState.targetX - api.npcState.posX;
          const ndz = api.npcState.targetZ - api.npcState.posZ;
          const ndist = Math.hypot(ndx, ndz);
          if (ndist > 0.05) {
            const step = Math.min(1, dt * 3.8);
            api.npcState.posX += ndx * step;
            api.npcState.posZ += ndz * step;
            api.npcState.hopPhase += dt * 13;
            api.npcState.group.position.set(
              api.npcState.posX,
              Math.abs(Math.sin(api.npcState.hopPhase)) * 0.2,
              api.npcState.posZ
            );
            api.npcState.group.rotation.y = Math.atan2(ndx, ndz);
          } else {
            api.npcState.group.position.set(
              api.npcState.targetX,
              Math.sin(elapsed * 2.2) * 0.02,
              api.npcState.targetZ
            );
            api.npcState.group.rotation.y = -Math.PI / 2;
          }
        }

        // 6. Roaming 3D Pets & Breeders Articulated Animation (wings, tails, breathing, magic circles)
        for (const agent of api.roamAgents.values()) {
          const isMoving = agent.waitSec <= 0;
          if (agent.fantasyPet) {
            updateFantasyPetAnimation(
              agent.fantasyPet,
              elapsed,
              agent.hopPhase,
              isMoving ? 'DASH' : 'IDLE',
              isMoving ? (elapsed * 2.2) % 1 : 0,
              0
            );
          } else if (agent.auraRing) {
            agent.auraRing.rotation.z = elapsed * 1.3;
          }
          if (agent.waitSec > 0) {
            agent.waitSec -= dt;
            if (!agent.fantasyPet) {
              agent.rig.position.y = Math.sin(elapsed * 2.4 + agent.hopPhase) * 0.025;
            }
            if (agent.waitSec <= 0) {
              agent.targetX = agent.minX + Math.random() * Math.max(0.2, agent.maxX - agent.minX);
              agent.targetZ = agent.minZ + Math.random() * Math.max(0.2, agent.maxZ - agent.minZ);
            }
          } else {
            const adx = agent.targetX - agent.posX;
            const adz = agent.targetZ - agent.posZ;
            const adist = Math.hypot(adx, adz);
            if (adist < 0.08) {
              agent.waitSec = 1.0 + Math.random() * 1.8;
            } else {
              const speed = 1.35;
              const move = Math.min(adist, speed * dt);
              agent.posX += (adx / adist) * move;
              agent.posZ += (adz / adist) * move;
              agent.hopPhase += dt * 10;
              agent.group.position.set(agent.posX, 0, agent.posZ);
              agent.group.rotation.y = Math.atan2(adx, adz);
              if (!agent.fantasyPet) {
                agent.rig.position.y = Math.abs(Math.sin(agent.hopPhase)) * 0.18;
              }
            }
          }
        }

        // 7. Update Watering Droplet Splash Particles
        for (let i = api.particles.length - 1; i >= 0; i--) {
          const p = api.particles[i];
          p.age += dt;
          if (p.age >= p.life) {
            api.particlesGroup.remove(p.mesh);
            api.particles.splice(i, 1);
            continue;
          }
          p.vy -= 9.5 * dt;
          p.mesh.position.x += p.vx * dt;
          p.mesh.position.y += p.vy * dt;
          p.mesh.position.z += p.vz * dt;
          const sc = Math.max(0.1, 1 - p.age / p.life);
          p.mesh.scale.setScalar(sc);
        }

        controls.update();
        renderer.render(scene, camera);

        // 8. Project 3D world anchors onto 2D screen HUD overlays (zero React re-renders!)
        const vw = renderer.domElement.clientWidth;
        const vh = renderer.domElement.clientHeight;
        const anchors = anchorsMapRef.current;

        const projectToDom = (
          key: string,
          wx: number,
          wy: number,
          wz: number
        ) => {
          const entry = anchors.get(key);
          if (!entry || !entry.el) return;
          projVec.set(wx, wy + entry.yOffset, wz).project(camera);
          if (projVec.z < -1 || projVec.z > 1) {
            entry.el.style.opacity = '0';
            entry.el.style.pointerEvents = 'none';
            return;
          }
          const sx = (projVec.x * 0.5 + 0.5) * vw;
          const sy = (-projVec.y * 0.5 + 0.5) * vh;
          entry.el.style.opacity = '1';
          entry.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        };

        projectToDom('player', api.playerPos3D.x, 2.04, api.playerPos3D.z);
        projectToDom(
          'signpost',
          tileToWorldX(curLayout.minCol + 2.2),
          1.4,
          tileToWorldZ(curLayout.minRow - 0.85)
        );
        projectToDom(
          'marketStall',
          tileToWorldX(curLayout.marketStall.col),
          1.9,
          tileToWorldZ(curLayout.marketStall.row)
        );
        if (api.npcState.group) {
          projectToDom(
            'npc',
            api.npcState.group.position.x,
            1.85,
            api.npcState.group.position.z
          );
        }
        for (const [id, rec] of api.entityRecords.entries()) {
          const wx = tileToWorldX(rec.col, rec.size);
          const wz = tileToWorldZ(rec.row, rec.size);
          const baseH =
            rec.kind === 'house'
              ? 3.1
              : rec.kind === 'pen'
              ? 1.15
              : rec.kind === 'tree'
              ? 2.2
              : rec.kind === 'plot'
              ? 0.95
              : 1.6;
          projectToDom(`entity:${id}`, wx, baseH, wz);
        }
        for (const agent of api.roamAgents.values()) {
          if (agent.anchorKey) {
            projectToDom(agent.anchorKey, agent.posX, 1.05, agent.posZ);
          }
        }

        afterDraw(animate);
      };

      rafId = window.requestAnimationFrame(animate);

      return () => {
        disposed = true;
        window.cancelAnimationFrame(rafId);
        ro.disconnect();
        domEl.removeEventListener('pointermove', handlePointerMove);
        domEl.removeEventListener('pointerdown', handlePointerDown);
        domEl.removeEventListener('pointerup', handlePointerUp);
        domEl.removeEventListener('pointerleave', handlePointerLeave);
        domEl.removeEventListener('webglcontextlost', handleContextLost);
        controls.removeEventListener('change', handleControlsChange);
        controls.dispose();

        disposeObjectSubtree(staticGroup);
        disposeObjectSubtree(entitiesGroup);
        disposeObjectSubtree(actorsGroup);
        disposeObjectSubtree(particlesGroup);
        disposeObjectSubtree(hoverMesh);
        disposeObjectSubtree(valleyFloor);
        goldDust.points.geometry.dispose();
        (goldDust.points.material as THREE.Material).dispose();
        emeraldDust.points.geometry.dispose();
        (emeraldDust.points.material as THREE.Material).dispose();
        for (const c of clouds) disposeObjectSubtree(c.group);

        sharedTileGeo.dispose();
        sharedTileMat.dispose();
        sharedPostGeo.dispose();
        sharedRailGeo.dispose();
        sharedWoodMat.dispose();
        sharedTrunkGeo.dispose();
        sharedTrunkMat.dispose();
        sharedCanopyGeo.dispose();
        sharedCanopyMat.dispose();
        dropletGeo.dispose();
        dropletMat.dispose();
        shadowTex.dispose();
        envRT.dispose();
        renderer.dispose();
        if (domEl.parentNode === container) {
          container.removeChild(domEl);
        }
        sceneApiRef.current = null;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Sync terrain when farmSize expands
    useEffect(() => {
      const api = sceneApiRef.current;
      if (!api) return;
      if (api.lastFarmSize !== farmSize) {
        api.syncTerrain(farmSize);
      }
    }, [farmSize]);

    // Sync placed buildings/plots & growth ticks (throttle growth-only redraws to every 1s)
    const nowBucket = Math.floor(nowMs / 1000);
    useEffect(() => {
      const api = sceneApiRef.current;
      if (!api) return;
      api.syncEntities();
    }, [mapEntities, houseLevel, nowBucket]);

    // Sync player 3D model when cosmetics, weapon, or aura change
    useEffect(() => {
      const api = sceneApiRef.current;
      if (!api) return;
      api.syncPlayerVisual();
    }, [character, equippedAura, equippedWeaponDefId, equippedWeaponEnhance]);

    // Sync NPC customer 3D character
    useEffect(() => {
      const api = sceneApiRef.current;
      if (!api) return;
      api.syncNpcVisual();
    }, [npcCustomer, farmSize]);

    // Sync Roaming 3D Pets & Breeders
    useEffect(() => {
      const api = sceneApiRef.current;
      if (!api) return;
      api.syncRoamAgents();
    }, [pets, fatherBreeder, motherBreeder, mapEntities, farmSize]);

    return (
      <div
        ref={containerRef}
        onContextMenu={(e) => e.preventDefault()}
        className={`absolute inset-0 z-0 select-none touch-none ${
          buildKind ? 'cursor-crosshair' : 'cursor-pointer'
        }`}
      />
    );
  }
);

FarmThreeScene.displayName = 'FarmThreeScene';
