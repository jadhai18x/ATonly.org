import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

function detectImageMimeType(bufferView: ArrayBuffer, declaredMime?: string): string {
  if (declaredMime) return declaredMime;
  const bytes = new Uint8Array(bufferView, 0, Math.min(12, bufferView.byteLength));
  if (bytes.length >= 4 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return 'image/png';
  }
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    return 'image/jpeg';
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  return 'image/png';
}

function arrayBufferToDataUrl(buffer: ArrayBuffer, mimeType: string): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const end = Math.min(i + chunkSize, bytes.length);
    let sliceStr = '';
    for (let j = i; j < end; j++) {
      sliceStr += String.fromCharCode(bytes[j]);
    }
    binary += sliceStr;
  }
  return `data:${mimeType};base64,${btoa(binary)}`;
}

async function decodeBufferViewTexture(
  bufferView: ArrayBuffer,
  mimeType: string
): Promise<THREE.Texture> {
  const blob = new Blob([bufferView], { type: mimeType });

  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(blob, {
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
      });
      const tex = new THREE.Texture(bitmap);
      tex.needsUpdate = true;
      return tex;
    } catch {
      try {
        const bitmap = await createImageBitmap(blob);
        const tex = new THREE.Texture(bitmap);
        tex.needsUpdate = true;
        return tex;
      } catch {
        // Fallback to HTMLImageElement with base64 data URI
      }
    }
  }

  try {
    return await new Promise<THREE.Texture>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const tex = new THREE.Texture(img);
        tex.needsUpdate = true;
        resolve(tex);
      };
      img.onerror = (err) => reject(err);
      img.src = arrayBufferToDataUrl(bufferView, mimeType);
    });
  } catch {
    const fallback = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    fallback.needsUpdate = true;
    return fallback;
  }
}

/**
 * Creates a GLTFLoader whose embedded binary textures (bufferView) are decoded directly
 * in-memory via createImageBitmap(Blob) / data-URI without creating or fetching blob: URLs.
 * Avoids `THREE.GLTFLoader: Couldn't load texture blob:...` in CSP/iframe environments.
 */
export function createSafeGltfLoader(): GLTFLoader {
  const loader = new GLTFLoader();
  loader.setCrossOrigin('anonymous');

  loader.register((parser) => {
    const p = parser as unknown as {
      json: {
        images?: Array<{
          uri?: string;
          bufferView?: number;
          mimeType?: string;
          extras?: Record<string, unknown>;
        }>;
      };
      sourceCache: Record<number, Promise<THREE.Texture>>;
      getDependency: (type: string, index: number) => Promise<ArrayBuffer>;
      loadImageSource: (sourceIndex: number, texLoader: { isKTX2Loader?: boolean }) => Promise<THREE.Texture>;
    };

    const origLoadImageSource = p.loadImageSource.bind(p);
    p.loadImageSource = function (sourceIndex: number, texLoader: { isKTX2Loader?: boolean }) {
      if (p.sourceCache[sourceIndex] !== undefined) {
        return p.sourceCache[sourceIndex].then((tex) => tex.clone());
      }

      const sourceDef = p.json.images?.[sourceIndex];
      if (
        sourceDef &&
        sourceDef.bufferView !== undefined &&
        texLoader?.isKTX2Loader !== true
      ) {
        const promise = p
          .getDependency('bufferView', sourceDef.bufferView)
          .then((bufferView) => {
            const mimeType = detectImageMimeType(bufferView, sourceDef.mimeType);
            return decodeBufferViewTexture(bufferView, mimeType).then((texture) => {
              if (sourceDef.extras && typeof sourceDef.extras === 'object') {
                Object.assign(texture.userData, sourceDef.extras);
              }
              texture.userData.mimeType = mimeType;
              return texture;
            });
          });
        p.sourceCache[sourceIndex] = promise;
        return promise;
      }

      return origLoadImageSource(sourceIndex, texLoader);
    };

    return { name: 'SAFE_INMEMORY_IMAGE_DECODER' };
  });

  return loader;
}
