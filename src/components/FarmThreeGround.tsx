import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import * as THREE from 'three';
import { getWorldLayout, isTileUnlocked, isTileWalkable } from '../types/game';

export interface FarmThreeGroundHandle {
  syncCamera: (camX: number, camY: number, zoom?: number) => void;
}

interface FarmThreeGroundProps {
  farmSize: number;
  tilePx: number;
}

function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|Mesa|Software/i.test(rendererStr);
  } catch {
    return false;
  }
}

function hashTile(r: number, c: number): number {
  const h = Math.imul(r ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(c ^ 0xc2b2ae35, 0x27d4eb2f);
  return Math.abs(h);
}

export const FarmThreeGround = forwardRef<FarmThreeGroundHandle, FarmThreeGroundProps>(
  ({ farmSize, tilePx }, ref) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const engineRef = useRef<{
      renderer: THREE.WebGLRenderer;
      scene: THREE.Scene;
      camera: THREE.OrthographicCamera;
      worldGroup: THREE.Group;
      lastCamX: number;
      lastCamY: number;
      lastZoom: number;
      vw: number;
      vh: number;
      renderNow: () => void;
    } | null>(null);

    const sharedRef = useRef<{
      tileGeo: THREE.BoxGeometry;
      tileMat: THREE.MeshStandardMaterial;
      postGeo: THREE.BoxGeometry;
      railGeo: THREE.BoxGeometry;
      woodMat: THREE.MeshStandardMaterial;
      trunkGeo: THREE.CylinderGeometry;
      trunkMat: THREE.MeshStandardMaterial;
      canopyGeo: THREE.DodecahedronGeometry;
      canopyMat: THREE.MeshStandardMaterial;
    } | null>(null);

    const clearGroupMeshes = (group: THREE.Group) => {
      while (group.children.length > 0) {
        const child = group.children[0];
        group.remove(child);
        if (child instanceof THREE.InstancedMesh) {
          child.dispose();
        }
      }
    };

    const rebuildWorldInstances = (size: number) => {
      const engine = engineRef.current;
      const shared = sharedRef.current;
      if (!engine || !shared) return;

      clearGroupMeshes(engine.worldGroup);

      const layout = getWorldLayout(size);
      const totalTiles = layout.worldCols * layout.worldRows;

      // 1. InstancedMesh: Base 3D Ground Blocks (1 draw call for entire dynamic world)
      const tileMesh = new THREE.InstancedMesh(shared.tileGeo, shared.tileMat, totalTiles);
      tileMesh.frustumCulled = false;
      tileMesh.renderOrder = 0;

      const dummy = new THREE.Object3D();
      const color = new THREE.Color();

      // Pre-compute fence & tree transforms while iterating tiles
      const postMatrices: THREE.Matrix4[] = [];
      const railMatrices: THREE.Matrix4[] = [];
      const trunkMatrices: THREE.Matrix4[] = [];
      const canopyMatrices: THREE.Matrix4[] = [];
      const canopyColors: THREE.Color[] = [];

      const pushPost = (wx: number, wy: number, wz = 14) => {
        dummy.position.set(wx, wy, wz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        postMatrices.push(dummy.matrix.clone());
      };

      const pushHorizontalRail = (wx: number, wy: number) => {
        dummy.position.set(wx, wy, 15);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        railMatrices.push(dummy.matrix.clone());

        dummy.position.set(wx, wy, 9);
        dummy.updateMatrix();
        railMatrices.push(dummy.matrix.clone());
      };

      const pushVerticalRail = (wx: number, wy: number) => {
        dummy.position.set(wx, wy, 15);
        dummy.rotation.set(0, 0, Math.PI / 2);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        railMatrices.push(dummy.matrix.clone());

        dummy.position.set(wx, wy, 9);
        dummy.updateMatrix();
        railMatrices.push(dummy.matrix.clone());
      };

      let idx = 0;
      for (let r = layout.worldMinRow; r <= layout.worldMaxRow; r++) {
        for (let c = layout.worldMinCol; c <= layout.worldMaxCol; c++) {
          const cx = (c + 0.5) * tilePx;
          const cy = -(r + 0.5) * tilePx;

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
          const isFarmMeadowSide =
            walkable &&
            !unlockedFarm &&
            !road &&
            c >= layout.maxCol + 1 &&
            c <= layout.maxCol + 5 &&
            r >= 9 &&
            r <= 11;
          const isCheckerAlt = Math.abs(r + c) % 2 === 0;

          const isBorderUnlocked =
            unlockedFarm &&
            (r === layout.minRow ||
              r === layout.maxRow ||
              c === layout.minCol ||
              c === layout.maxCol);

          let zOffset = 0;
          if (!walkable) {
            color.set(isCheckerAlt ? '#547F40' : '#4D753A');
            zOffset = -2;
          } else if (road) {
            color.set(isCheckerAlt ? '#DEC599' : '#D4B888');
            zOffset = -0.5;
          } else if (isNpcPlaza) {
            color.set(isCheckerAlt ? '#D7C7AC' : '#CBB99B');
            zOffset = 0;
          } else if (isFarmMeadowSide) {
            color.set(isCheckerAlt ? '#94D662' : '#8BCE59');
            zOffset = 0.5;
          } else if (isBorderUnlocked) {
            color.set(isCheckerAlt ? '#9CD968' : '#94D15F');
            zOffset = 1;
          } else {
            color.set(isCheckerAlt ? '#8FD15E' : '#85C755');
            zOffset = 0.8;
          }

          dummy.position.set(cx, cy, zOffset);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          tileMesh.setMatrixAt(idx, dummy.matrix);
          tileMesh.setColorAt(idx, color);
          idx++;

          // 2. Dynamic Wooden Perimeter Fences around unlocked farm (leaving road entrance open)
          if (unlockedFarm) {
            const half = tilePx / 2 - 4;
            if (r === layout.minRow) {
              pushHorizontalRail(cx, cy + half);
              pushPost(cx - tilePx * 0.45, cy + half);
              if (c === layout.maxCol) pushPost(cx + tilePx * 0.45, cy + half);
            }
            if (r === layout.maxRow) {
              pushHorizontalRail(cx, cy - half);
              pushPost(cx - tilePx * 0.45, cy - half);
              if (c === layout.maxCol) pushPost(cx + tilePx * 0.45, cy - half);
            }
            if (c === layout.minCol) {
              pushVerticalRail(cx - half, cy);
              pushPost(cx - half, cy + tilePx * 0.45);
              if (r === layout.maxRow) pushPost(cx - half, cy - tilePx * 0.45);
            }
            if (c === layout.maxCol && !(r >= 6 && r <= 8)) {
              pushVerticalRail(cx + half, cy);
              pushPost(cx + half, cy + tilePx * 0.45);
              if (r === layout.maxRow) pushPost(cx + half, cy - tilePx * 0.45);
            }
          }

          // 3. Outer Forest 3D Trees on locked outer ring tiles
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
              const jx = ((h % 11) - 5) * 1.1;
              const jy = (((h >> 4) % 11) - 5) * 1.1;
              const scale = 0.82 + (h % 5) * 0.08;

              dummy.position.set(cx + jx, cy + jy, 10);
              dummy.rotation.set(Math.PI / 2, 0, 0);
              dummy.scale.set(scale, scale, scale);
              dummy.updateMatrix();
              trunkMatrices.push(dummy.matrix.clone());

              dummy.position.set(cx + jx, cy + jy + 2, 22 * scale);
              dummy.rotation.set(0.2, (h % 6) * 0.5, 0);
              dummy.scale.set(scale, scale, scale);
              dummy.updateMatrix();
              canopyMatrices.push(dummy.matrix.clone());

              const shade = h % 3 === 0 ? '#2E6B2E' : h % 3 === 1 ? '#387A35' : '#265929';
              canopyColors.push(new THREE.Color(shade));
            }
          }
        }
      }

      tileMesh.instanceMatrix.needsUpdate = true;
      if (tileMesh.instanceColor) tileMesh.instanceColor.needsUpdate = true;
      tileMesh.computeBoundingSphere();
      engine.worldGroup.add(tileMesh);

      if (postMatrices.length > 0) {
        const postMesh = new THREE.InstancedMesh(
          shared.postGeo,
          shared.woodMat,
          postMatrices.length
        );
        postMesh.frustumCulled = false;
        postMesh.renderOrder = 1;
        const postColor = new THREE.Color('#8B5A2B');
        for (let i = 0; i < postMatrices.length; i++) {
          postMesh.setMatrixAt(i, postMatrices[i]);
          postMesh.setColorAt(i, postColor);
        }
        postMesh.instanceMatrix.needsUpdate = true;
        if (postMesh.instanceColor) postMesh.instanceColor.needsUpdate = true;
        postMesh.computeBoundingSphere();
        engine.worldGroup.add(postMesh);
      }

      if (railMatrices.length > 0) {
        const railMesh = new THREE.InstancedMesh(
          shared.railGeo,
          shared.woodMat,
          railMatrices.length
        );
        railMesh.frustumCulled = false;
        railMesh.renderOrder = 2;
        const railColor = new THREE.Color('#A4713D');
        for (let i = 0; i < railMatrices.length; i++) {
          railMesh.setMatrixAt(i, railMatrices[i]);
          railMesh.setColorAt(i, railColor);
        }
        railMesh.instanceMatrix.needsUpdate = true;
        if (railMesh.instanceColor) railMesh.instanceColor.needsUpdate = true;
        railMesh.computeBoundingSphere();
        engine.worldGroup.add(railMesh);
      }

      if (trunkMatrices.length > 0) {
        const trunkMesh = new THREE.InstancedMesh(
          shared.trunkGeo,
          shared.trunkMat,
          trunkMatrices.length
        );
        trunkMesh.frustumCulled = false;
        trunkMesh.renderOrder = 2;
        for (let i = 0; i < trunkMatrices.length; i++) {
          trunkMesh.setMatrixAt(i, trunkMatrices[i]);
        }
        trunkMesh.instanceMatrix.needsUpdate = true;
        trunkMesh.computeBoundingSphere();
        engine.worldGroup.add(trunkMesh);

        const canopyMesh = new THREE.InstancedMesh(
          shared.canopyGeo,
          shared.canopyMat,
          canopyMatrices.length
        );
        canopyMesh.frustumCulled = false;
        canopyMesh.renderOrder = 3;
        for (let i = 0; i < canopyMatrices.length; i++) {
          canopyMesh.setMatrixAt(i, canopyMatrices[i]);
          canopyMesh.setColorAt(i, canopyColors[i]);
        }
        canopyMesh.instanceMatrix.needsUpdate = true;
        if (canopyMesh.instanceColor) canopyMesh.instanceColor.needsUpdate = true;
        canopyMesh.computeBoundingSphere();
        engine.worldGroup.add(canopyMesh);
      }

      engine.renderNow();
    };

    useImperativeHandle(ref, () => ({
      syncCamera: (camX: number, camY: number, zoom: number = 1) => {
        const engine = engineRef.current;
        if (!engine) return;
        const { camera, vw, vh } = engine;
        if (vw <= 0 || vh <= 0) return;

        const safeZoom = Math.max(0.12, Math.min(3.0, Number.isFinite(zoom) ? zoom : 1));
        if (
          Math.abs(engine.lastCamX - camX) < 0.05 &&
          Math.abs(engine.lastCamY - camY) < 0.05 &&
          Math.abs(engine.lastZoom - safeZoom) < 0.0005
        ) {
          return;
        }

        engine.lastCamX = camX;
        engine.lastCamY = camY;
        engine.lastZoom = safeZoom;
        const viewW = vw / safeZoom;
        const viewH = vh / safeZoom;
        camera.left = camX;
        camera.right = camX + viewW;
        camera.top = -camY;
        camera.bottom = -(camY + viewH);
        camera.updateProjectionMatrix();
        engine.renderNow();
      },
    }));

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

      if (!gl) {
        return;
      }

      const isSoftwareGl = detectSoftwareWebGL(gl);
      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setClearColor('#527C3E', 1);
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
      );

      const vw = Math.max(1, container.clientWidth);
      const vh = Math.max(1, container.clientHeight);
      renderer.setSize(vw, vh, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(0, vw, 0, -vh, -250, 250);
      camera.position.set(0, 0, 100);
      camera.lookAt(0, 0, 0);

      const ambientLight = new THREE.AmbientLight('#FFF9EB', 0.85);
      scene.add(ambientLight);

      const sunLight = new THREE.DirectionalLight('#FFF5D6', 0.55);
      sunLight.position.set(-180, 240, 320);
      scene.add(sunLight);

      const worldGroup = new THREE.Group();
      scene.add(worldGroup);

      const shared = {
        tileGeo: new THREE.BoxGeometry(tilePx - 1.2, tilePx - 1.2, 12),
        tileMat: new THREE.MeshStandardMaterial({
          color: '#FFFFFF',
          roughness: 0.88,
          metalness: 0.02,
        }),
        postGeo: new THREE.BoxGeometry(7, 7, 22),
        railGeo: new THREE.BoxGeometry(tilePx - 2, 4, 5),
        woodMat: new THREE.MeshStandardMaterial({
          color: '#FFFFFF',
          roughness: 0.82,
          metalness: 0.04,
        }),
        trunkGeo: new THREE.CylinderGeometry(3.5, 5, 14, 6),
        trunkMat: new THREE.MeshStandardMaterial({
          color: '#6D4C32',
          roughness: 0.9,
        }),
        canopyGeo: new THREE.DodecahedronGeometry(14, 0),
        canopyMat: new THREE.MeshStandardMaterial({
          color: '#FFFFFF',
          roughness: 0.85,
        }),
      };
      sharedRef.current = shared;

      const renderNow = () => {
        renderer.render(scene, camera);
      };

      engineRef.current = {
        renderer,
        scene,
        camera,
        worldGroup,
        lastCamX: -999999,
        lastCamY: -999999,
        lastZoom: 1,
        vw,
        vh,
        renderNow,
      };

      rebuildWorldInstances(farmSize);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
      };
      const handleContextRestored = () => {
        renderNow();
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

      const ro = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry || !engineRef.current) return;
        const nextW = Math.max(1, Math.floor(entry.contentRect.width));
        const nextH = Math.max(1, Math.floor(entry.contentRect.height));
        engineRef.current.vw = nextW;
        engineRef.current.vh = nextH;
        renderer.setSize(nextW, nextH, false);
        const z = engineRef.current.lastZoom || 1;
        const viewW = nextW / z;
        const viewH = nextH / z;
        camera.left = engineRef.current.lastCamX === -999999 ? 0 : engineRef.current.lastCamX;
        camera.right = camera.left + viewW;
        const topY = engineRef.current.lastCamY === -999999 ? 0 : -engineRef.current.lastCamY;
        camera.top = topY;
        camera.bottom = topY - viewH;
        camera.updateProjectionMatrix();
        renderNow();
      });
      ro.observe(container);

      return () => {
        ro.disconnect();
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
        clearGroupMeshes(worldGroup);
        shared.tileGeo.dispose();
        shared.tileMat.dispose();
        shared.postGeo.dispose();
        shared.railGeo.dispose();
        shared.woodMat.dispose();
        shared.trunkGeo.dispose();
        shared.trunkMat.dispose();
        shared.canopyGeo.dispose();
        shared.canopyMat.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
        engineRef.current = null;
        sharedRef.current = null;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tilePx]);

    useEffect(() => {
      rebuildWorldInstances(farmSize);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [farmSize]);

    return (
      <div
        ref={containerRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
      />
    );
  }
);

FarmThreeGround.displayName = 'FarmThreeGround';
