import * as THREE from 'three';
import { Stage04Textures } from '../CORE/ASSET_MANAGER/stage04TextureLibrary';

function createScreenCanvasTexture(lines: string[], accent: string, bg: string, grid = true): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);

  if (grid) {
    ctx.strokeStyle = 'rgba(120,210,175,0.14)';
    ctx.lineWidth = 1;
    for (let x = 0; x < c.width; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, c.height);
      ctx.stroke();
    }
    for (let y = 0; y < c.height; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(c.width, y);
      ctx.stroke();
    }
  }

  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, c.width - 16, c.height - 16);

  ctx.fillStyle = accent;
  ctx.font = 'bold 22px monospace';
  lines.forEach((ln, i) => {
    ctx.fillText(ln, 22, 48 + i * 34);
  });

  // Mini signal wave
  ctx.beginPath();
  ctx.lineWidth = 3;
  for (let x = 22; x < c.width - 22; x += 6) {
    const y = c.height - 38 + Math.sin(x * 0.14) * 10 * (x % 36 === 0 ? 1.5 : 0.6);
    if (x === 22) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
  name?: string
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  if (name) m.name = name;
  m.castShadow = false;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addCyl(
  parent: THREE.Object3D,
  rTop: number,
  rBot: number,
  len: number,
  segs: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
  name?: string
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, segs), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  if (name) m.name = name;
  m.castShadow = false;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/**
 * Reconstructed KR-74M 5.45mm Carbine — multi-part stamped receiver, ribbed dust cover,
 * bevelled pistol grip, vented polymer handguard, curved AG-4 bakelite magazine,
 * iron sight ears & post aligned on bore axis, slotted muzzle brake, selector lever, rivets,
 * folding stock frame, sling swivels, and brushed steel bolt carrier.
 */
export function buildReconstructedKr74(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'eq_kr74';

  const steel = Stage04Textures.getMaterial('wp_blued_steel', { envMapIntensity: 1.15 });
  const wornMetal = Stage04Textures.getMaterial('wp_scratched_receiver', { envMapIntensity: 1.1 });
  const parkerized = Stage04Textures.getMaterial('wp_parkerized_steel', { envMapIntensity: 0.95 });
  const boltSteel = Stage04Textures.getMaterial('wp_brushed_bolt', { envMapIntensity: 1.35 });
  const polymer = Stage04Textures.getMaterial('wp_polymer_dark', { envMapIntensity: 0.55 });
  const olivePoly = Stage04Textures.getMaterial('wp_polymer_olive', { envMapIntensity: 0.52 });
  const rubber = Stage04Textures.getMaterial('wp_rubber_grip', { envMapIntensity: 0.45 });
  const bakelite = Stage04Textures.getMaterial('wp_bakelite_mag', { envMapIntensity: 0.65 });
  const brass = Stage04Textures.getMaterial('wp_brass_worn', { envMapIntensity: 1.2 });
  const sightGlow = new THREE.MeshBasicMaterial({ color: 0x9ce2b4 });

  // Stamped receiver body + side magwell dimples + rivets
  addBox(g, 0.036, 0.058, 0.255, wornMetal, 0, 0.008, 0);
  // Top chamfered trunnion & receiver rails
  addBox(g, 0.038, 0.012, 0.252, steel, 0, 0.035, 0);
  // Ribbed curved dust cover
  const dcGeo = new THREE.CylinderGeometry(0.0185, 0.0195, 0.205, 12, 1, false, 0, Math.PI);
  const dustCover = new THREE.Mesh(dcGeo, parkerized);
  dustCover.rotation.z = Math.PI / 2;
  dustCover.rotation.y = Math.PI / 2;
  dustCover.position.set(0, 0.038, 0.018);
  g.add(dustCover);
  for (let i = 0; i < 4; i++) {
    addBox(g, 0.034, 0.006, 0.006, steel, 0, 0.054, -0.05 + i * 0.042);
  }
  // Dust cover release button
  addBox(g, 0.012, 0.011, 0.018, boltSteel, 0, 0.044, 0.125);

  // Side rivets along receiver (left & right)
  for (const sx of [-0.0188, 0.0188]) {
    for (const rz of [-0.11, -0.092, -0.02, 0.088, 0.112]) {
      addCyl(g, 0.0026, 0.0026, 0.003, 6, boltSteel, sx, 0.022, rz, 0, 0, Math.PI / 2);
      addCyl(g, 0.0022, 0.0022, 0.003, 6, boltSteel, sx, -0.008, rz, 0, 0, Math.PI / 2);
    }
  }
  // Side dovetail optic rail bracket (left side — great silhouette detail in 1P!)
  addBox(g, 0.008, 0.026, 0.112, steel, -0.021, 0.014, 0.022);
  addBox(g, 0.011, 0.007, 0.11, boltSteel, -0.022, 0.024, 0.022);

  // Ejection port recess + reciprocating brushed bolt carrier + charging handle
  addBox(g, 0.006, 0.024, 0.086, rubber, 0.017, 0.028, -0.022);
  const boltGroup = new THREE.Group();
  boltGroup.name = 'handling_bolt';
  boltGroup.position.set(0.014, 0.028, -0.018);
  addBox(boltGroup, 0.01, 0.019, 0.082, boltSteel, 0, 0, 0);
  // Swept charging handle knob
  addCyl(boltGroup, 0.0055, 0.0045, 0.028, 10, boltSteel, 0.015, 0.001, -0.024, 0, 0, Math.PI / 2);
  addCyl(boltGroup, 0.0072, 0.006, 0.011, 10, parkerized, 0.028, 0.001, -0.024, 0, 0, Math.PI / 2);
  g.add(boltGroup);

  // Fire selector lever on right side
  addBox(g, 0.004, 0.014, 0.095, steel, 0.021, 0.014, 0.036, -0.08);
  addCyl(g, 0.005, 0.005, 0.006, 8, boltSteel, 0.022, 0.018, 0.082, 0, 0, Math.PI / 2);

  // Rear sight block + adjustable leaf + notched sight ears
  addBox(g, 0.028, 0.026, 0.048, steel, 0, 0.048, -0.108);
  addBox(g, 0.018, 0.012, 0.042, parkerized, 0, 0.062, -0.094, 0.06);
  // Rear sight notch ears with subtle white-green contrast dots
  addBox(g, 0.0045, 0.011, 0.006, steel, -0.0075, 0.069, -0.075);
  addBox(g, 0.0045, 0.011, 0.006, steel, 0.0075, 0.069, -0.075);
  addBox(g, 0.0025, 0.0025, 0.002, sightGlow, -0.0075, 0.069, -0.071);
  addBox(g, 0.0025, 0.0025, 0.002, sightGlow, 0.0075, 0.069, -0.071);

  // Lower & upper handguard with heat vents & retainer rings
  addBox(g, 0.039, 0.036, 0.168, olivePoly, 0, 0.005, -0.214);
  addBox(g, 0.041, 0.014, 0.148, polymer, 0, -0.012, -0.214); // ribbed bottom swell
  // Picatinny lower mini-rail segment (empty — no flashlight!)
  for (let i = 0; i < 6; i++) {
    addBox(g, 0.022, 0.005, 0.008, steel, 0, -0.021, -0.175 - i * 0.017);
  }
  // Upper gas tube handguard cover + cooling slots
  addCyl(g, 0.016, 0.016, 0.118, 10, olivePoly, 0, 0.042, -0.205, Math.PI / 2);
  addBox(g, 0.041, 0.008, 0.014, steel, 0, 0.018, -0.296); // front handguard cap
  addBox(g, 0.039, 0.008, 0.014, steel, 0, 0.018, -0.132); // rear handguard collar
  for (let s = 0; s < 3; s++) {
    addBox(g, 0.041, 0.005, 0.022, rubber, 0, 0.014, -0.175 - s * 0.036);
  }

  // Exposed gas tube + gas block
  addCyl(g, 0.0105, 0.0105, 0.165, 10, parkerized, 0, 0.044, -0.235, Math.PI / 2);
  addBox(g, 0.022, 0.048, 0.028, steel, 0, 0.032, -0.326, 0.25);

  // Heavy barrel + cleaning rod underneath
  addCyl(g, 0.0088, 0.0105, 0.305, 12, steel, 0, 0.016, -0.355, Math.PI / 2);
  addCyl(g, 0.0028, 0.0028, 0.22, 6, parkerized, 0, -0.001, -0.335, Math.PI / 2);

  // Front sight base (A-frame protective ears + vertical post with bright tip)
  addBox(g, 0.018, 0.056, 0.024, steel, 0, 0.042, -0.442);
  addBox(g, 0.0038, 0.022, 0.014, steel, -0.009, 0.068, -0.442);
  addBox(g, 0.0038, 0.022, 0.014, steel, 0.009, 0.068, -0.442);
  addCyl(g, 0.0018, 0.0022, 0.016, 6, boltSteel, 0, 0.068, -0.442);
  addBox(g, 0.0026, 0.004, 0.003, sightGlow, 0, 0.072, -0.44);

  // Iconic AK-74 two-chamber slotted muzzle brake / compensator
  addCyl(g, 0.013, 0.0125, 0.068, 12, parkerized, 0, 0.016, -0.492, Math.PI / 2);
  addCyl(g, 0.014, 0.014, 0.012, 12, steel, 0, 0.016, -0.464, Math.PI / 2);
  addBox(g, 0.027, 0.01, 0.015, rubber, 0, 0.016, -0.502); // side expansion slots
  addCyl(g, 0.007, 0.007, 0.004, 8, rubber, 0, 0.016, -0.526, Math.PI / 2); // bore opening

  // Trigger guard + curved trigger + mag release paddle
  addBox(g, 0.014, 0.004, 0.056, steel, 0, -0.043, 0.036);
  addBox(g, 0.014, 0.024, 0.004, steel, 0, -0.031, 0.01);
  addBox(g, 0.014, 0.024, 0.004, steel, 0, -0.031, 0.062);
  addBox(g, 0.006, 0.022, 0.008, boltSteel, 0, -0.028, 0.04, 0.35);
  // Mag release paddle
  addBox(g, 0.012, 0.028, 0.007, steel, 0, -0.032, 0.004, -0.18);

  // Checkered ergonomic pistol grip with bottom cap & screw
  addBox(g, 0.028, 0.098, 0.038, rubber, 0, -0.066, 0.088, 0.28);
  addBox(g, 0.031, 0.01, 0.042, polymer, 0, -0.112, 0.102, 0.28);
  addCyl(g, 0.004, 0.004, 0.005, 8, brass, 0, -0.117, 0.103);

  // Side-folding triangle/polymer stock with hinge, cheek bar, rubber buttpad & sling loop
  addBox(g, 0.03, 0.042, 0.024, steel, 0, 0.006, 0.138); // folding hinge block
  addBox(g, 0.026, 0.024, 0.228, polymer, 0, 0.002, 0.256, 0.08); // upper strut
  addBox(g, 0.024, 0.022, 0.22, polymer, 0, -0.044, 0.252, -0.14); // lower strut
  addBox(g, 0.032, 0.096, 0.018, rubber, 0, -0.024, 0.366); // ribbed buttpad
  addBox(g, 0.028, 0.086, 0.014, steel, 0, -0.024, 0.354);
  // Sling swivel
  addCyl(g, 0.008, 0.008, 0.004, 10, boltSteel, -0.018, -0.032, 0.33, 0, 0, Math.PI / 2);

  // Curved AG-4 bakelite magazine with reinforcement ribs (animated group)
  const magGroup = new THREE.Group();
  magGroup.name = 'handling_mag';
  magGroup.position.set(0, -0.072, -0.052);
  addBox(magGroup, 0.028, 0.092, 0.054, bakelite, 0, 0.008, 0, -0.18);
  addBox(magGroup, 0.027, 0.092, 0.052, bakelite, 0, -0.068, -0.026, -0.38);
  // Side molding ribs
  for (let r = 0; r < 3; r++) {
    addBox(magGroup, 0.0305, 0.062, 0.004, steel, 0, -0.022, -0.016 + r * 0.016, -0.24);
  }
  // Steel floorplate
  addBox(magGroup, 0.03, 0.009, 0.056, parkerized, 0, -0.112, -0.044, -0.38);
  g.add(magGroup);

  const muzzleAnchor = new THREE.Group();
  muzzleAnchor.name = 'muzzle_anchor';
  muzzleAnchor.position.set(0, 0.016, -0.542);
  g.add(muzzleAnchor);

  return g;
}

/**
 * Reconstructed PB-9 Suppressed Sidearm — machined slide with rear serrations,
 * ejection port, glowing sight dots, knurled cylindrical suppressor, ergonomic frame,
 * trigger guard + trigger, checkered grip panels, hammer, and baseplate mag.
 */
export function buildReconstructedPb9(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'eq_pm9';

  const slideMat = Stage04Textures.getMaterial('wp_blued_steel', { envMapIntensity: 1.2 });
  const frameMat = Stage04Textures.getMaterial('wp_parkerized_steel', { envMapIntensity: 0.9 });
  const suppMat = Stage04Textures.getMaterial('wp_suppressor_coat', { envMapIntensity: 0.85 });
  const gripMat = Stage04Textures.getMaterial('wp_rubber_grip', { envMapIntensity: 0.45 });
  const woodGrip = Stage04Textures.getMaterial('wp_bakelite_mag', { envMapIntensity: 0.62 });
  const boltSteel = Stage04Textures.getMaterial('wp_brushed_bolt', { envMapIntensity: 1.35 });
  const sightGlow = new THREE.MeshBasicMaterial({ color: 0xa0ebb8 });

  // Lower dust cover & frame
  addBox(g, 0.024, 0.022, 0.148, frameMat, 0, 0.002, -0.004);
  addBox(g, 0.026, 0.01, 0.04, frameMat, 0, 0.008, 0.068); // beavertail
  // Exposed hammer
  addBox(g, 0.008, 0.018, 0.014, boltSteel, 0, 0.022, 0.072, -0.45);

  // Reciprocating machined slide
  const slideGroup = new THREE.Group();
  slideGroup.name = 'handling_bolt';
  slideGroup.position.set(0, 0.022, -0.004);
  addBox(slideGroup, 0.026, 0.025, 0.152, slideMat, 0, 0, 0);
  // Top flat sighting rib
  addBox(slideGroup, 0.016, 0.004, 0.148, frameMat, 0, 0.0135, 0);
  // Ejection port cutout showing brushed barrel hood
  addBox(slideGroup, 0.01, 0.01, 0.036, boltSteel, 0.0095, 0.005, -0.01);
  // Rear slide cocking serrations (left & right)
  for (let i = 0; i < 6; i++) {
    addBox(slideGroup, 0.0276, 0.019, 0.0028, gripMat, 0, -0.001, 0.038 + i * 0.0055);
  }
  // Rear U-notch sight + front blade with contrast dots
  addBox(slideGroup, 0.0045, 0.007, 0.008, frameMat, -0.006, 0.0175, 0.068);
  addBox(slideGroup, 0.0045, 0.007, 0.008, frameMat, 0.006, 0.0175, 0.068);
  addBox(slideGroup, 0.0022, 0.0022, 0.0018, sightGlow, -0.006, 0.018, 0.0725);
  addBox(slideGroup, 0.0022, 0.0022, 0.0018, sightGlow, 0.006, 0.018, 0.0725);
  addBox(slideGroup, 0.0038, 0.008, 0.009, frameMat, 0, 0.018, -0.068);
  addBox(slideGroup, 0.0022, 0.0026, 0.0018, sightGlow, 0, 0.019, -0.063);
  g.add(slideGroup);

  // Threaded barrel collar & knurled matte suppressor
  addCyl(g, 0.009, 0.009, 0.016, 10, boltSteel, 0, 0.02, -0.082, Math.PI / 2);
  addCyl(g, 0.0145, 0.0145, 0.132, 16, suppMat, 0, 0.02, -0.15, Math.PI / 2);
  // Suppressor thread bands
  addCyl(g, 0.0155, 0.0155, 0.012, 16, frameMat, 0, 0.02, -0.092, Math.PI / 2);
  addCyl(g, 0.0152, 0.0152, 0.01, 16, frameMat, 0, 0.02, -0.208, Math.PI / 2);
  addCyl(g, 0.005, 0.005, 0.004, 8, gripMat, 0, 0.02, -0.217, Math.PI / 2);

  // Trigger guard + trigger
  addBox(g, 0.012, 0.0035, 0.044, frameMat, 0, -0.028, -0.012);
  addBox(g, 0.012, 0.022, 0.004, frameMat, 0, -0.018, -0.032);
  addBox(g, 0.005, 0.018, 0.006, boltSteel, 0, -0.016, -0.006, 0.35);

  // Angled bakelite-wrapped pistol grip + screw
  addBox(g, 0.025, 0.098, 0.038, frameMat, 0, -0.048, 0.042, 0.24);
  addBox(g, 0.029, 0.082, 0.034, woodGrip, 0, -0.048, 0.044, 0.24);
  addCyl(g, 0.0035, 0.0035, 0.031, 8, boltSteel, 0, -0.048, 0.044, 0, 0, Math.PI / 2);

  // Removable magazine with bumper baseplate
  const magGroup = new THREE.Group();
  magGroup.name = 'handling_mag';
  magGroup.position.set(0, -0.056, 0.042);
  addBox(magGroup, 0.02, 0.084, 0.028, boltSteel, 0, 0, 0, 0.24);
  addBox(magGroup, 0.026, 0.01, 0.036, gripMat, 0, -0.044, 0.011, 0.24);
  g.add(magGroup);

  const muzzleAnchor = new THREE.Group();
  muzzleAnchor.name = 'muzzle_anchor';
  muzzleAnchor.position.set(0, 0.02, -0.228);
  g.add(muzzleAnchor);

  return g;
}

/**
 * Reconstructed DP-7 Field Environmental Scanner / Dosimeter.
 */
export function buildReconstructedScanner(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'eq_scanner';
  const bodyMat = Stage04Textures.getMaterial('wp_polymer_olive', { color: 0xbca060, envMapIntensity: 0.55 });
  const trimMat = Stage04Textures.getMaterial('wp_polymer_dark', { envMapIntensity: 0.5 });
  const metalMat = Stage04Textures.getMaterial('wp_brushed_bolt', { envMapIntensity: 1.1 });
  const rubber = Stage04Textures.getMaterial('wp_rubber_grip');

  addBox(g, 0.088, 0.034, 0.146, bodyMat, 0, 0, 0);
  addBox(g, 0.092, 0.014, 0.03, rubber, 0, 0, -0.058); // front bumper
  addBox(g, 0.092, 0.014, 0.026, rubber, 0, 0, 0.062); // rear bumper
  addBox(g, 0.042, 0.088, 0.042, rubber, 0, -0.052, 0.028, 0.18);

  const screenTex = createScreenCanvasTexture(['DP-7 SCAN', 'SIGNAL: OK', 'SWEEP 420Hz'], '#7ae2b6', '#101d19');
  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissive: new THREE.Color(0x2d7a5b),
    emissiveMap: screenTex,
    emissiveIntensity: 0.9,
    roughness: 0.18,
    metalness: 0.1,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.064, 0.048), screenMat);
  screen.rotation.x = -Math.PI / 2;
  screen.position.set(0, 0.0178, -0.012);
  g.add(screen);

  // Recessed screws & rotary knob
  for (const sx of [-0.036, 0.036]) {
    for (const sz of [-0.062, 0.062]) {
      addCyl(g, 0.0028, 0.0028, 0.004, 6, metalMat, sx, 0.0175, sz);
    }
  }
  addCyl(g, 0.01, 0.01, 0.012, 12, trimMat, 0.024, 0.021, 0.042);
  // Sensor probe tube + protective cage
  addCyl(g, 0.013, 0.015, 0.062, 12, metalMat, 0, 0.003, -0.098, Math.PI / 2);
  addCyl(g, 0.016, 0.016, 0.008, 12, trimMat, 0, 0.003, -0.122, Math.PI / 2);
  addBox(g, 0.092, 0.012, 0.022, trimMat, 0, 0.022, -0.062);

  return g;
}

/**
 * Reconstructed R-168 Field Transceiver Radio.
 */
export function buildReconstructedRadio(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'eq_radio';
  const shell = Stage04Textures.getMaterial('wp_polymer_olive', { envMapIntensity: 0.52 });
  const dark = Stage04Textures.getMaterial('wp_rubber_grip');
  const metal = Stage04Textures.getMaterial('wp_brushed_bolt', { envMapIntensity: 1.15 });
  const brass = Stage04Textures.getMaterial('wp_brass_worn');

  addBox(g, 0.066, 0.146, 0.036, shell, 0, 0, 0);
  addBox(g, 0.068, 0.056, 0.038, dark, 0, -0.044, -0.002); // battery pack
  // Speaker grille slits
  for (let i = 0; i < 6; i++) {
    addBox(g, 0.048, 0.004, 0.004, metal, 0, -0.018 - i * 0.0085, 0.019);
  }
  const lcdTex = createScreenCanvasTexture(['R-168 CH4', 'FREQ 44.6M', 'TX READY'], '#86e2aa', '#13211b', false);
  const lcdMat = new THREE.MeshStandardMaterial({
    map: lcdTex,
    emissive: new THREE.Color(0x3a885c),
    emissiveMap: lcdTex,
    emissiveIntensity: 0.85,
    roughness: 0.22,
  });
  const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.048, 0.032), lcdMat);
  lcd.position.set(0, 0.032, 0.0188);
  g.add(lcd);

  // Coiled rubber whip antenna + brass collar + tuning dial
  addCyl(g, 0.007, 0.008, 0.016, 10, brass, -0.018, 0.078, -0.004);
  addCyl(g, 0.004, 0.006, 0.155, 8, dark, -0.018, 0.16, -0.004);
  addCyl(g, 0.0095, 0.0095, 0.018, 12, brass, 0.018, 0.08, 0);
  addBox(g, 0.012, 0.028, 0.014, dark, -0.036, 0.016, 0); // PTT button

  return g;
}

/**
 * Reconstructed AI-4 Field Trauma Kit pouch.
 */
export function buildReconstructedMedkit(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'eq_medkit';
  const pouch = Stage04Textures.getMaterial('ch_ripstop_olive', { envMapIntensity: 0.45 });
  const strap = Stage04Textures.getMaterial('ch_webbing_strap', { envMapIntensity: 0.45 });
  const brass = Stage04Textures.getMaterial('wp_brass_worn');
  const cross = new THREE.MeshStandardMaterial({ color: 0xc23c32, roughness: 0.72, metalness: 0.04 });

  addBox(g, 0.148, 0.106, 0.058, pouch, 0, 0, 0);
  addBox(g, 0.152, 0.028, 0.062, strap, 0, 0.04, 0); // flap lid
  addBox(g, 0.022, 0.112, 0.064, strap, -0.046, 0, 0); // left webbing
  addBox(g, 0.022, 0.112, 0.064, strap, 0.046, 0, 0); // right webbing
  addBox(g, 0.046, 0.014, 0.005, cross, 0, -0.008, 0.031);
  addBox(g, 0.014, 0.046, 0.005, cross, 0, -0.008, 0.031);
  addBox(g, 0.03, 0.022, 0.01, brass, 0, 0.028, 0.032);

  return g;
}
