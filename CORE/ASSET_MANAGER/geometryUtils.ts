import * as THREE from 'three';

/**
 * Generates world-space planar box UVs directly onto a BufferGeometry so that
 * walls, pillars, curbs, slabs, and beams share uniform texel density with ZERO stretching.
 */
export function applyWorldBoxUVs(geometry: THREE.BufferGeometry, tileMeters: number, offsetU = 0, offsetV = 0): THREE.BufferGeometry {
  const pos = geometry.attributes.position;
  const norm = geometry.attributes.normal;
  if (!pos || !norm) return geometry;

  const uv = new Float32Array(pos.count * 2);
  const inv = 1 / Math.max(0.1, tileMeters);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));

    let u = 0;
    let v = 0;
    if (ny >= nx && ny >= nz) {
      // Top / Bottom face -> project X, Z
      u = x * inv + offsetU;
      v = z * inv + offsetV;
    } else if (nx >= ny && nx >= nz) {
      // East / West face -> project Z, Y
      u = z * inv + offsetU;
      v = y * inv + offsetV;
    } else {
      // North / South face -> project X, Y
      u = x * inv + offsetU;
      v = y * inv + offsetV;
    }

    uv[i * 2] = u;
    uv[i * 2 + 1] = v;
  }

  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geometry;
}

/**
 * Creates a BoxGeometry whose bottom face sits at y = 0 (or center if specified)
 * with clean world-space UVs preventing texture stretching at eye-level distance.
 */
export function createScaledBox(
  w: number,
  h: number,
  d: number,
  tileMeters = 3.5,
  bottomAligned = true,
  offsetU = 0,
  offsetV = 0
): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(w, h, d);
  if (bottomAligned) {
    geo.translate(0, h * 0.5, 0);
  }
  applyWorldBoxUVs(geo, tileMeters, offsetU, offsetV);
  return geo;
}

/**
 * Creates a cylinder with bottom-center pivot at y = 0 and consistent radial UVs.
 */
export function createGroundedCylinder(
  radiusTop: number,
  radiusBottom: number,
  height: number,
  radialSegments = 16,
  tileMeters = 3.0
): THREE.CylinderGeometry {
  const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments);
  geo.translate(0, height * 0.5, 0);
  const uv = geo.attributes.uv;
  const avgCircumference = Math.PI * (radiusTop + radiusBottom);
  const repeatX = Math.max(1, Math.round(avgCircumference / tileMeters));
  const repeatY = Math.max(0.5, height / tileMeters);
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * repeatX, uv.getY(i) * repeatY);
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * Helper to create a cast/receive shadow mesh with optional name.
 */
export function makeMesh(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  opts?: { cast?: boolean; receive?: boolean; name?: string; x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number }
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = opts?.cast ?? true;
  mesh.receiveShadow = opts?.receive ?? true;
  if (opts?.name) mesh.name = opts.name;
  mesh.position.set(opts?.x ?? 0, opts?.y ?? 0, opts?.z ?? 0);
  if (opts?.rx || opts?.ry || opts?.rz) {
    mesh.rotation.set(opts?.rx ?? 0, opts?.ry ?? 0, opts?.rz ?? 0);
  }
  return mesh;
}

/**
 * Creates a chamfered concrete Jersey barrier profile via ExtrudeGeometry.
 */
export function createJerseyBarrierGeometry(length = 2.8): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.36, 0);
  shape.lineTo(0.36, 0);
  shape.lineTo(0.34, 0.14);
  shape.lineTo(0.16, 0.42);
  shape.lineTo(0.11, 0.88);
  shape.lineTo(-0.11, 0.88);
  shape.lineTo(-0.16, 0.42);
  shape.lineTo(-0.34, 0.14);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: length,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -length * 0.5);
  geo.computeVertexNormals();
  applyWorldBoxUVs(geo, 2.2);
  return geo;
}

/**
 * Simple seeded PRNG (Mulberry32) so environment composition is deterministic and authored.
 */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
