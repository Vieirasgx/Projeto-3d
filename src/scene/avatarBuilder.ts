import * as THREE from 'three';
import { AvatarGender, DEFAULT_SKIN_COLOR, MultiplayerPlayer } from './data';
import { createNameLabelSprite } from './worldBuilder';

export interface BuiltAvatarVisual {
  g: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  armLPivot: THREE.Group;
  armRPivot: THREE.Group;
  handLPivot: THREE.Group;
  handRPivot: THREE.Group;
  fingersLPivot: THREE.Group;
  fingersRPivot: THREE.Group;
  thumbLPivot: THREE.Group;
  thumbRPivot: THREE.Group;
  thumbL: THREE.Mesh;
  thumbR: THREE.Mesh;
  legLPivot: THREE.Group;
  legRPivot: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshStandardMaterial;
  earInnerMat: THREE.MeshStandardMaterial;
  hatMat: THREE.MeshStandardMaterial;
  nameSprite: THREE.Sprite;
}

const _tmpSkinColor = new THREE.Color();

/** Applies skin tone cleanly to both skinMat and its subtly shaded inner-ear material. */
export function applyAvatarSkinTone(
  skinMat: THREE.MeshStandardMaterial,
  earInnerMat: THREE.MeshStandardMaterial,
  skinHex?: string
): void {
  try {
    _tmpSkinColor.set(skinHex || DEFAULT_SKIN_COLOR);
  } catch {
    _tmpSkinColor.set(DEFAULT_SKIN_COLOR);
  }
  skinMat.color.copy(_tmpSkinColor);
  earInnerMat.color.copy(_tmpSkinColor).multiplyScalar(0.86);
}

// Cached shared procedural textures (never disposed when individual avatars leave)
let cachedMaleFaceTex: THREE.CanvasTexture | null = null;
let cachedFemaleFaceTex: THREE.CanvasTexture | null = null;
let cachedShadowTex: THREE.CanvasTexture | null = null;

/**
 * Generates a smooth rounded-box BufferGeometry (superellipsoid-inspired corner bevels)
 * with clean outward normals and front-face UVs so chibi heads, torsos, cargo pockets,
 * and sneakers have studio-grade soft vinyl edges instead of harsh box primitives.
 */
function createRoundedBoxGeo(
  width: number,
  height: number,
  depth: number,
  radius: number,
  segments = 4
): THREE.BufferGeometry {
  const seg = Math.max(2, segments * 2);
  const geo = new THREE.BoxGeometry(width, height, depth, seg, seg, seg);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const r = Math.min(radius, width * 0.48, height * 0.48, depth * 0.48);
  const hx = width * 0.5 - r;
  const hy = height * 0.5 - r;
  const hz = depth * 0.5 - r;

  const v = new THREE.Vector3();
  const inner = new THREE.Vector3();
  const dir = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    inner.set(
      Math.max(-hx, Math.min(hx, v.x)),
      Math.max(-hy, Math.min(hy, v.y)),
      Math.max(-hz, Math.min(hz, v.z))
    );
    dir.subVectors(v, inner);
    const len = dir.length();
    if (len > 1e-6) {
      dir.multiplyScalar(r / len);
      v.copy(inner).add(dir);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a tapered curved hair strand using a CatmullRomCurve3 and custom radial rings.
 * Produces organic wavy hair locks (front framing strands, back wavy curtain, and spiky male bangs).
 */
function createTaperedStrandGeo(
  points: [number, number, number][],
  baseRadiusX: number,
  baseRadiusZ: number,
  tipScale = 0.14,
  bulgeMid = 1.08,
  tubularSegs = 12,
  radialSegs = 7
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(p[0], p[1], p[2]))
  );
  const frames = curve.computeFrenetFrames(tubularSegs, false);

  const vertices: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pt = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const binormal = new THREE.Vector3();
  const vertex = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, pt);
    normal.copy(frames.normals[i]);
    binormal.copy(frames.binormals[i]);

    // Smooth root -> slight plump mid -> tapered rounded tip
    const rootEase = t < 0.12 ? 0.68 + (t / 0.12) * 0.32 : 1.0;
    const midBell = 1 + Math.sin(t * Math.PI) * (bulgeMid - 1);
    const tipTaper = 1 - Math.pow(t, 1.75) * (1 - tipScale);
    const scale = rootEase * midBell * tipTaper;
    const rx = baseRadiusX * scale;
    const rz = baseRadiusZ * scale;

    for (let j = 0; j <= radialSegs; j++) {
      const a = (j / radialSegs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      vertex
        .copy(pt)
        .addScaledVector(normal, ca * rx)
        .addScaledVector(binormal, sa * rz);
      vertices.push(vertex.x, vertex.y, vertex.z);
      uvs.push(j / radialSegs, t);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  // Close the tip nicely with a center cap vertex
  const tipCenterIdx = vertices.length / 3;
  curve.getPointAt(1, pt);
  const tangent = curve.getTangentAt(1);
  pt.addScaledVector(tangent, Math.min(baseRadiusX, baseRadiusZ) * tipScale * 0.65);
  vertices.push(pt.x, pt.y, pt.z);
  uvs.push(0.5, 1);
  const lastRingStart = tubularSegs * stride;
  for (let j = 0; j < radialSegs; j++) {
    indices.push(lastRingStart + j, tipCenterIdx, lastRingStart + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a crisp curved front-face plane that hugs the rounded chibi head surface.
 */
function createCurvedFaceGeo(w: number, h: number, bendX: number, bendY: number): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(w, h, 10, 8);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / (w * 0.5);
    const y = pos.getY(i) / (h * 0.5);
    const zOffset = -x * x * bendX - y * y * bendY;
    pos.setZ(i, zOffset);
  }
  geo.computeVertexNormals();
  return geo;
}

function getFaceTexture(gender: AvatarGender): THREE.CanvasTexture {
  if (gender === 'masculino' && cachedMaleFaceTex) return cachedMaleFaceTex;
  if (gender === 'feminino' && cachedFemaleFaceTex) return cachedFemaleFaceTex;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Subtle rosy cheek warmth
    const drawBlush = (cx: number, cy: number, rx: number, ry: number, alpha: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, ry / rx);
      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, rx);
      grad.addColorStop(0, `rgba(229, 118, 92, ${alpha})`);
      grad.addColorStop(1, 'rgba(229, 118, 92, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const blushAlpha = gender === 'feminino' ? 0.24 : 0.14;
    drawBlush(124, 244, 42, 24, blushAlpha);
    drawBlush(388, 244, 42, 24, blushAlpha);

    // Eyebrows
    ctx.lineCap = 'round';
    ctx.strokeStyle = gender === 'feminino' ? '#2c1c14' : '#21150f';
    if (gender === 'feminino') {
      ctx.lineWidth = 17;
      ctx.beginPath();
      ctx.moveTo(132, 120);
      ctx.quadraticCurveTo(170, 96, 208, 112);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(304, 112);
      ctx.quadraticCurveTo(342, 96, 380, 120);
      ctx.stroke();
    } else {
      ctx.lineWidth = 24;
      ctx.beginPath();
      ctx.moveTo(128, 116);
      ctx.quadraticCurveTo(168, 98, 208, 108);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(304, 108);
      ctx.quadraticCurveTo(344, 98, 384, 116);
      ctx.stroke();
    }

    // Pill/oval expressive eyes with specular highlights
    const drawEye = (cx: number, cy: number, rx: number, ry: number, side: -1 | 1) => {
      // Eyelashes for female avatar
      if (gender === 'feminino') {
        ctx.fillStyle = '#19110d';
        ctx.beginPath();
        ctx.moveTo(cx + side * (rx - 4), cy - ry * 0.42);
        ctx.quadraticCurveTo(
          cx + side * (rx + 26),
          cy - ry * 0.64,
          cx + side * (rx + 24),
          cy - ry * 0.25
        );
        ctx.quadraticCurveTo(
          cx + side * (rx + 10),
          cy - ry * 0.08,
          cx + side * (rx - 2),
          cy - ry * 0.02
        );
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(cx + side * (rx - 12), cy - ry * 0.72);
        ctx.quadraticCurveTo(
          cx + side * (rx + 12),
          cy - ry * 0.96,
          cx + side * (rx + 14),
          cy - ry * 0.62
        );
        ctx.closePath();
        ctx.fill();
      }

      // Main dark eye iris/pupil pill
      ctx.fillStyle = '#1b120e';
      ctx.beginPath();
      ctx.roundRect(cx - rx, cy - ry, rx * 2, ry * 2, rx);
      ctx.fill();

      // Subtle warm brown lower inner reflection
      const irisGrad = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry);
      irisGrad.addColorStop(0, 'rgba(60, 36, 24, 0)');
      irisGrad.addColorStop(0.75, 'rgba(92, 54, 34, 0.25)');
      irisGrad.addColorStop(1, 'rgba(130, 82, 52, 0.35)');
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.roundRect(cx - rx + 3, cy - ry + 3, rx * 2 - 6, ry * 2 - 6, rx - 3);
      ctx.fill();

      // Crisp upper-left catchlight dot
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(cx - rx * 0.28, cy - ry * 0.34, rx * 0.24, rx * 0.28, -0.2, 0, Math.PI * 2);
      ctx.fill();

      // Tiny secondary lower-right sparkle on female eyes
      if (gender === 'feminino') {
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.arc(cx + rx * 0.26, cy + ry * 0.3, rx * 0.11, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    if (gender === 'feminino') {
      drawEye(174, 194, 29, 44, -1);
      drawEye(338, 194, 29, 44, 1);
    } else {
      drawEye(172, 194, 27, 42, -1);
      drawEye(340, 194, 27, 42, 1);
    }

    // Gentle friendly nose shadow dot (very subtle)
    ctx.fillStyle = 'rgba(176, 114, 78, 0.22)';
    ctx.beginPath();
    ctx.ellipse(256, 232, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft curved happy smile
    ctx.strokeStyle = '#7d442b';
    ctx.lineWidth = gender === 'feminino' ? 10 : 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(214, 278);
    ctx.quadraticCurveTo(256, 304, 298, 278);
    ctx.stroke();

    // Subtle soft lower lip tint
    ctx.strokeStyle = 'rgba(218, 126, 98, 0.32)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(234, 300);
    ctx.quadraticCurveTo(256, 308, 278, 300);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.userData.shared = true;
  if (gender === 'masculino') cachedMaleFaceTex = tex;
  else cachedFemaleFaceTex = tex;
  return tex;
}

function getContactShadowTexture(): THREE.CanvasTexture {
  if (cachedShadowTex) return cachedShadowTex;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    grad.addColorStop(0, 'rgba(10, 14, 22, 0.42)');
    grad.addColorStop(0.55, 'rgba(10, 14, 22, 0.18)');
    grad.addColorStop(1, 'rgba(10, 14, 22, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.userData.shared = true;
  cachedShadowTex = tex;
  return tex;
}

/**
 * Safely disposes an avatar group's own geometries & materials while keeping shared textures intact.
 */
export function disposeAvatarGroup(g: THREE.Group) {
  g.traverse((obj) => {
    const mesh = obj as THREE.Mesh | THREE.Sprite;
    if ((mesh as THREE.Mesh).geometry) {
      (mesh as THREE.Mesh).geometry.dispose();
    }
    const mat = (mesh as THREE.Mesh).material;
    if (mat) {
      const list = Array.isArray(mat) ? mat : [mat];
      for (const m of list) {
        const sm = m as THREE.MeshStandardMaterial | THREE.SpriteMaterial;
        if (sm.map && !sm.map.userData?.shared) {
          sm.map.dispose();
        }
        m.dispose();
      }
    }
  });
}

function buildChunkySneaker(
  shoeUpperMat: THREE.MeshStandardMaterial,
  shoeSoleMat: THREE.MeshStandardMaterial,
  shoeAccentMat: THREE.MeshStandardMaterial
): THREE.Group {
  const shoe = new THREE.Group();

  // Thick cushioned streetwear outsole
  const sole = new THREE.Mesh(createRoundedBoxGeo(0.175, 0.056, 0.275, 0.022, 2), shoeSoleMat);
  sole.position.set(0, 0.028, 0.032);
  sole.castShadow = true;
  shoe.add(sole);

  // Rounded shoe upper body
  const upper = new THREE.Mesh(createRoundedBoxGeo(0.16, 0.088, 0.235, 0.036, 3), shoeUpperMat);
  upper.position.set(0, 0.082, 0.022);
  upper.castShadow = true;
  shoe.add(upper);

  // Rounded toe box dome
  const toe = new THREE.Mesh(createRoundedBoxGeo(0.152, 0.068, 0.115, 0.032, 2), shoeUpperMat);
  toe.position.set(0, 0.068, 0.105);
  shoe.add(toe);

  // Padded ankle collar + tongue
  const tongue = new THREE.Mesh(createRoundedBoxGeo(0.095, 0.055, 0.06, 0.018, 2), shoeAccentMat);
  tongue.position.set(0, 0.125, 0.065);
  tongue.rotation.x = -0.35;
  shoe.add(tongue);

  // Two subtle lace bars across the top
  const laceGeo = createRoundedBoxGeo(0.082, 0.014, 0.016, 0.006, 1);
  for (let i = 0; i < 2; i++) {
    const lace = new THREE.Mesh(laceGeo, shoeAccentMat);
    lace.position.set(0, 0.118 - i * 0.012, 0.078 + i * 0.03);
    shoe.add(lace);
  }

  return shoe;
}

function buildBaggyCargoLeg(
  side: -1 | 1,
  isFemale: boolean,
  pantsMat: THREE.MeshStandardMaterial,
  pocketMat: THREE.MeshStandardMaterial,
  shoeUpperMat: THREE.MeshStandardMaterial,
  shoeSoleMat: THREE.MeshStandardMaterial,
  shoeAccentMat: THREE.MeshStandardMaterial
): THREE.Group {
  const pivot = new THREE.Group();
  pivot.position.set(side * (isFemale ? 0.108 : 0.118), 0.57, 0);

  // Upper baggy thigh
  const thighW = isFemale ? 0.172 : 0.188;
  const thighD = isFemale ? 0.172 : 0.186;
  const thigh = new THREE.Mesh(createRoundedBoxGeo(thighW, 0.25, thighD, 0.055, 3), pantsMat);
  thigh.position.set(0, -0.115, 0);
  thigh.castShadow = true;
  pivot.add(thigh);

  // Lower slightly flared baggy shin (stacking over chunky sneakers)
  const shinW = isFemale ? 0.184 : 0.198;
  const shinD = isFemale ? 0.184 : 0.198;
  const shin = new THREE.Mesh(createRoundedBoxGeo(shinW, 0.275, shinD, 0.052, 3), pantsMat);
  shin.position.set(0, -0.34, 0.006);
  shin.castShadow = true;
  pivot.add(shin);

  // Soft stacked hem cuff near ankle
  const cuff = new THREE.Mesh(
    createRoundedBoxGeo(shinW + 0.012, 0.052, shinD + 0.012, 0.022, 2),
    pocketMat
  );
  cuff.position.set(0, -0.455, 0.008);
  pivot.add(cuff);

  // Signature side cargo flap pocket on outer thigh
  const pocket = new THREE.Mesh(createRoundedBoxGeo(0.036, 0.135, 0.105, 0.012, 2), pocketMat);
  pocket.position.set(side * (thighW * 0.5 + 0.008), -0.185, 0.0);
  pocket.castShadow = true;
  pivot.add(pocket);

  const flap = new THREE.Mesh(createRoundedBoxGeo(0.044, 0.036, 0.112, 0.01, 2), pantsMat);
  flap.position.set(side * (thighW * 0.5 + 0.012), -0.125, 0.0);
  flap.rotation.z = side * -0.08;
  pivot.add(flap);

  // Subtle back pocket for rear 3rd-person view richness
  const backPocket = new THREE.Mesh(createRoundedBoxGeo(0.092, 0.072, 0.018, 0.008, 1), pocketMat);
  backPocket.position.set(side * 0.012, -0.055, -(thighD * 0.5 + 0.002));
  pivot.add(backPocket);

  // Chunky white sneaker resting flush at local y = -0.57 (world y = 0)
  const shoe = buildChunkySneaker(shoeUpperMat, shoeSoleMat, shoeAccentMat);
  shoe.position.set(0, -0.57, 0);
  pivot.add(shoe);

  return pivot;
}

function buildStylizedArm(
  side: -1 | 1,
  isFemale: boolean,
  bodyMat: THREE.MeshStandardMaterial,
  skinMat: THREE.MeshStandardMaterial
): {
  armPivot: THREE.Group;
  handPivot: THREE.Group;
  fingersPivot: THREE.Group;
  thumbPivot: THREE.Group;
  thumb: THREE.Mesh;
} {
  const shoulderX = isFemale ? 0.232 : 0.272;
  const armPivot = new THREE.Group();
  armPivot.position.set(side * shoulderX, isFemale ? 1.035 : 1.045, 0);
  // Right-hand rule around +Z: Rz(θ)*(0,-1,0) = (+sin θ, -cos θ, 0) -> side * +0.14 flares slightly outward away from torso
  armPivot.rotation.z = side * 0.14;

  // Rounded short sleeve (t-shirt / crop top sleeve)
  const sleeveRTop = isFemale ? 0.076 : 0.092;
  const sleeveRBot = isFemale ? 0.084 : 0.104;
  const sleeveLen = isFemale ? 0.145 : 0.175;
  const sleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(sleeveRTop, sleeveRBot, sleeveLen, 14),
    bodyMat
  );
  sleeve.position.set(0, -sleeveLen * 0.42, 0);
  sleeve.castShadow = true;
  armPivot.add(sleeve);

  // Rounded shoulder cap so sleeve merges seamlessly into torso
  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(sleeveRTop * 1.02, 12, 10), bodyMat);
  shoulderCap.position.set(0, 0.005, 0);
  armPivot.add(shoulderCap);

  // Sturdy rounded skin forearm (slightly fuller near wrist like chibi vinyl toy)
  const armLen = 0.255;
  const foreTop = isFemale ? 0.056 : 0.068;
  const foreBot = isFemale ? 0.052 : 0.062;
  const forearm = new THREE.Mesh(new THREE.CylinderGeometry(foreTop, foreBot, armLen, 12), skinMat);
  forearm.position.set(0, -(sleeveLen * 0.72 + armLen * 0.45), 0);
  forearm.castShadow = true;
  armPivot.add(forearm);

  // Soft wrist sphere so hand pitch/roll rotations never reveal a hard seam
  const wristJoint = new THREE.Mesh(new THREE.SphereGeometry(foreBot * 0.96, 10, 8), skinMat);
  wristJoint.position.set(0, -(sleeveLen * 0.72 + armLen * 0.9), 0);
  armPivot.add(wristJoint);

  // Articulated stylized hand (C-grip at rest, neat fist + upright thumb on thumbs-up, open on wave)
  const handPivot = new THREE.Group();
  handPivot.position.set(0, -(sleeveLen * 0.72 + armLen * 0.91), 0);

  const palmW = isFemale ? 0.082 : 0.094;
  const palmH = isFemale ? 0.076 : 0.084;
  const palmD = isFemale ? 0.072 : 0.082;
  const palm = new THREE.Mesh(createRoundedBoxGeo(palmW, palmH, palmD, 0.026, 2), skinMat);
  palm.position.set(0, -0.032, 0);
  palm.castShadow = true;
  handPivot.add(palm);

  // Outer curved fingers block pivoted at the base knuckles (curls cleanly inward into a fist)
  const fingersPivot = new THREE.Group();
  fingersPivot.position.set(side * (isFemale ? 0.028 : 0.033), -0.058, 0.002);
  // Negative sign for side=+1 curls downward vector (0,-1,0) inward toward -X (palm center)
  fingersPivot.rotation.z = side * -0.26;

  const fingersW = isFemale ? 0.04 : 0.048;
  const fingersH = isFemale ? 0.068 : 0.074;
  const fingersD = isFemale ? 0.066 : 0.076;
  const fingers = new THREE.Mesh(
    createRoundedBoxGeo(fingersW, fingersH, fingersD, 0.017, 2),
    skinMat
  );
  fingers.position.set(0, -fingersH * 0.44, 0);
  fingers.castShadow = true;
  fingersPivot.add(fingers);

  // Subtle knuckle/finger rounding pads so curled fist reads naturally without looking like a plain box
  const knuckleR = isFemale ? 0.014 : 0.0165;
  for (let fi = -1; fi <= 1; fi++) {
    const pad = new THREE.Mesh(new THREE.SphereGeometry(knuckleR, 8, 6), skinMat);
    pad.position.set(side * 0.004, -fingersH * 0.14, fi * (fingersD * 0.28));
    fingersPivot.add(pad);
  }
  handPivot.add(fingersPivot);

  // Thumb pivoted strictly at its base knuckle so rotation never detaches or stretches it
  const thumbPivot = new THREE.Group();
  thumbPivot.position.set(side * -(isFemale ? 0.028 : 0.033), -0.034, isFemale ? 0.022 : 0.025);
  thumbPivot.rotation.set(-0.18, 0, side * -0.44);

  const thumbR = isFemale ? 0.0185 : 0.0215;
  const thumbLen = isFemale ? 0.034 : 0.04;
  const thumbBase = new THREE.Mesh(new THREE.SphereGeometry(thumbR * 1.06, 8, 6), skinMat);
  thumbPivot.add(thumbBase);

  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(thumbR, thumbLen, 5, 10), skinMat);
  thumb.position.set(0, -(thumbLen * 0.56 + thumbR * 0.25), 0);
  thumb.castShadow = true;
  thumbPivot.add(thumb);
  handPivot.add(thumbPivot);

  armPivot.add(handPivot);
  return { armPivot, handPivot, fingersPivot, thumbPivot, thumb };
}

function addMaleSculptedHair(
  headGroup: THREE.Group,
  hairMat: THREE.MeshStandardMaterial,
  hairShadeMat: THREE.MeshStandardMaterial
) {
  // Base sculpted hair crown dome wrapping top, sides & back nape
  const crown = new THREE.Mesh(createRoundedBoxGeo(0.515, 0.255, 0.48, 0.125, 3), hairMat);
  crown.position.set(0, 0.135, -0.025);
  crown.castShadow = true;
  headGroup.add(crown);

  // Back nape coverage shell (so side & rear 3rd-person view has zero bald gap)
  const backShell = new THREE.Mesh(createRoundedBoxGeo(0.47, 0.31, 0.24, 0.1, 3), hairShadeMat);
  backShell.position.set(0, 0.01, -0.145);
  backShell.castShadow = true;
  headGroup.add(backShell);

  // Side temple strips behind cheeks / above ears
  for (const side of [-1, 1] as const) {
    const temple = new THREE.Mesh(createRoundedBoxGeo(0.095, 0.23, 0.22, 0.04, 2), hairMat);
    temple.position.set(side * 0.228, 0.06, -0.04);
    headGroup.add(temple);
  }

  // Sculpted layered messy front bangs sweeping naturally across forehead
  const frontLocks: [number, number, number][][] = [
    [
      [-0.02, 0.24, 0.08],
      [-0.03, 0.18, 0.22],
      [-0.08, 0.085, 0.255],
    ],
    [
      [0.05, 0.245, 0.08],
      [0.08, 0.18, 0.225],
      [0.04, 0.075, 0.258],
    ],
    [
      [-0.12, 0.23, 0.06],
      [-0.17, 0.16, 0.205],
      [-0.21, 0.065, 0.228],
    ],
    [
      [0.13, 0.23, 0.06],
      [0.18, 0.16, 0.205],
      [0.215, 0.07, 0.228],
    ],
    [
      [-0.19, 0.2, 0.02],
      [-0.26, 0.12, 0.12],
      [-0.275, 0.015, 0.135],
    ],
    [
      [0.19, 0.2, 0.02],
      [0.26, 0.12, 0.12],
      [0.275, 0.015, 0.135],
    ],
    [
      [-0.06, 0.265, 0.02],
      [-0.12, 0.245, 0.16],
      [-0.14, 0.16, 0.245],
    ],
    [
      [0.09, 0.265, 0.02],
      [0.14, 0.24, 0.165],
      [0.16, 0.155, 0.242],
    ],
  ];

  frontLocks.forEach((pts, idx) => {
    const m = new THREE.Mesh(
      createTaperedStrandGeo(pts, idx < 4 ? 0.068 : 0.058, 0.042, 0.14, 1.15, 8, 6),
      idx % 2 === 0 ? hairMat : hairShadeMat
    );
    m.castShadow = true;
    headGroup.add(m);
  });

  // Bouncy crown spikes & messy top volume locks (iconic chibi hair silhouette!)
  const topTufts: [number, number, number][][] = [
    [
      [-0.04, 0.21, -0.02],
      [-0.06, 0.295, 0.02],
      [-0.02, 0.345, 0.08],
    ],
    [
      [0.04, 0.215, -0.04],
      [0.09, 0.295, 0.0],
      [0.16, 0.315, 0.05],
    ],
    [
      [-0.12, 0.205, -0.05],
      [-0.2, 0.275, -0.02],
      [-0.26, 0.27, 0.03],
    ],
    [
      [0.12, 0.2, -0.06],
      [0.21, 0.26, -0.03],
      [0.28, 0.235, 0.02],
    ],
    [
      [-0.2, 0.16, -0.05],
      [-0.29, 0.185, -0.03],
      [-0.33, 0.145, 0.01],
    ],
    [
      [0.2, 0.16, -0.05],
      [0.29, 0.185, -0.03],
      [0.33, 0.145, 0.01],
    ],
    [
      [0.0, 0.21, -0.1],
      [0.02, 0.285, -0.15],
      [0.06, 0.275, -0.23],
    ],
  ];

  topTufts.forEach((pts, idx) => {
    const m = new THREE.Mesh(
      createTaperedStrandGeo(pts, 0.062, 0.048, 0.15, 1.12, 7, 6),
      idx % 3 === 0 ? hairShadeMat : hairMat
    );
    headGroup.add(m);
  });

  // Layered back hair locks (looks awesome during 3rd-person exploration!)
  const backLocks: [number, number, number][][] = [
    [
      [-0.17, 0.16, -0.16],
      [-0.22, 0.03, -0.235],
      [-0.19, -0.12, -0.22],
    ],
    [
      [-0.08, 0.17, -0.18],
      [-0.1, 0.02, -0.265],
      [-0.07, -0.145, -0.235],
    ],
    [
      [0.0, 0.18, -0.18],
      [0.0, 0.02, -0.275],
      [0.01, -0.155, -0.24],
    ],
    [
      [0.09, 0.17, -0.18],
      [0.11, 0.02, -0.265],
      [0.08, -0.145, -0.235],
    ],
    [
      [0.17, 0.16, -0.16],
      [0.22, 0.03, -0.235],
      [0.19, -0.12, -0.22],
    ],
    [
      [-0.22, 0.12, -0.09],
      [-0.28, 0.0, -0.14],
      [-0.25, -0.11, -0.14],
    ],
    [
      [0.22, 0.12, -0.09],
      [0.28, 0.0, -0.14],
      [0.25, -0.11, -0.14],
    ],
  ];

  backLocks.forEach((pts, idx) => {
    const m = new THREE.Mesh(
      createTaperedStrandGeo(pts, 0.068, 0.044, 0.18, 1.12, 8, 6),
      idx % 2 === 0 ? hairMat : hairShadeMat
    );
    headGroup.add(m);
  });
}

function addFemaleSculptedHair(
  headGroup: THREE.Group,
  hairMat: THREE.MeshStandardMaterial,
  hairShadeMat: THREE.MeshStandardMaterial
) {
  // Twin soft center-parted crown domes for natural volume + crisp middle part groove
  for (const side of [-1, 1] as const) {
    const crownHalf = new THREE.Mesh(
      createRoundedBoxGeo(0.285, 0.255, 0.475, 0.118, 3),
      hairMat
    );
    crownHalf.position.set(side * 0.125, 0.135, -0.028);
    crownHalf.rotation.z = side * -0.1;
    crownHalf.castShadow = true;
    headGroup.add(crownHalf);
  }

  // Deep middle part groove tint
  const partLine = new THREE.Mesh(
    createRoundedBoxGeo(0.022, 0.04, 0.26, 0.008, 1),
    hairShadeMat
  );
  partLine.position.set(0, 0.252, 0.02);
  headGroup.add(partLine);

  // Inner back crown shell
  const backCore = new THREE.Mesh(
    createRoundedBoxGeo(0.49, 0.54, 0.24, 0.11, 3),
    hairShadeMat
  );
  backCore.position.set(0, -0.11, -0.155);
  backCore.castShadow = true;
  headGroup.add(backCore);

  // Flowing front S-wave strands framing cheeks & falling gracefully over shoulders
  for (const side of [-1, 1] as const) {
    // Inner face-framing curtain bang
    const innerWave = new THREE.Mesh(
      createTaperedStrandGeo(
        [
          [side * 0.04, 0.225, 0.12],
          [side * 0.175, 0.16, 0.215],
          [side * 0.235, 0.02, 0.195],
          [side * 0.195, -0.16, 0.185],
          [side * 0.225, -0.34, 0.165],
          [side * 0.175, -0.49, 0.145],
        ],
        0.068,
        0.048,
        0.16,
        1.08,
        14,
        7
      ),
      hairMat
    );
    innerWave.castShadow = true;
    headGroup.add(innerWave);

    // Outer shoulder wave layer (gives wide lush wavy silhouette from front & side)
    const outerWave = new THREE.Mesh(
      createTaperedStrandGeo(
        [
          [side * 0.12, 0.215, 0.05],
          [side * 0.255, 0.12, 0.105],
          [side * 0.305, -0.05, 0.075],
          [side * 0.275, -0.22, 0.085],
          [side * 0.325, -0.4, 0.045],
          [side * 0.265, -0.56, 0.025],
        ],
        0.078,
        0.058,
        0.18,
        1.12,
        14,
        7
      ),
      hairShadeMat
    );
    outerWave.castShadow = true;
    headGroup.add(outerWave);

    // Side-back transitional wave
    const sideBackWave = new THREE.Mesh(
      createTaperedStrandGeo(
        [
          [side * 0.18, 0.18, -0.06],
          [side * 0.275, 0.03, -0.105],
          [side * 0.295, -0.18, -0.125],
          [side * 0.325, -0.39, -0.115],
          [side * 0.285, -0.58, -0.085],
        ],
        0.08,
        0.058,
        0.2,
        1.1,
        13,
        7
      ),
      hairMat
    );
    headGroup.add(sideBackWave);
  }

  // Full lush layered wavy back hair curtain (7 undulating strands reaching mid-back/waist)
  const backXCols = [-0.21, -0.14, -0.07, 0.0, 0.07, 0.14, 0.21];
  backXCols.forEach((bx, idx) => {
    const centerFactor = 1 - Math.abs(bx) / 0.28;
    const endY = -0.56 - centerFactor * 0.13;
    const waveSign = idx % 2 === 0 ? 1 : -1;
    const baseZ = -0.175 - centerFactor * 0.065;
    const strand = new THREE.Mesh(
      createTaperedStrandGeo(
        [
          [bx * 0.85, 0.18, baseZ + 0.04],
          [bx * 1.05, 0.01, baseZ - 0.045],
          [bx * 1.12 + waveSign * 0.02, -0.18, baseZ - 0.015],
          [bx * 1.2 - waveSign * 0.018, -0.38, baseZ - 0.06],
          [bx * 1.16, endY, baseZ - 0.015],
        ],
        0.078,
        0.052,
        0.22,
        1.12,
        14,
        7
      ),
      idx % 2 === 0 ? hairMat : hairShadeMat
    );
    strand.castShadow = true;
    headGroup.add(strand);
  });
}

function addAdminCrown(headGroup: THREE.Group, hatMat: THREE.MeshStandardMaterial, yOffset: number) {
  const crown = new THREE.Group();
  crown.position.set(0, yOffset, 0.01);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.105, 0.048, 12), hatMat);
  crown.add(band);
  const spikeGeo = new THREE.ConeGeometry(0.028, 0.065, 5);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(spikeGeo, hatMat);
    spike.position.set(Math.sin(a) * 0.088, 0.045, Math.cos(a) * 0.088);
    crown.add(spike);
  }
  headGroup.add(crown);
}

/**
 * Builds the stylized chibi/blocky-rounded 3D character avatar (male & female)
 * with expressive procedural CanvasTexture face, layered wavy/spiky hair, baggy cargo pants
 * with side flap pockets, short-sleeve tee / crop top, C-grip hands, and chunky white sneakers.
 */
export function buildStylizedAvatar(p: MultiplayerPlayer): BuiltAvatarVisual {
  const g = new THREE.Group();
  const bodyGroup = new THREE.Group();
  g.add(bodyGroup);

  const gender: AvatarGender = p.gender === 'feminino' ? 'feminino' : 'masculino';
  const isFemale = gender === 'feminino';

  // Ground contact shadow disc (always keeps avatar grounded on concrete, grass, and court)
  const shadowMat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.85,
  });
  const shadowDisc = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.76), shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.014;
  g.add(shadowDisc);

  // Calibrated PBR materials with distinct roughness contrast across adjacent parts
  const bodyMat = new THREE.MeshStandardMaterial({
    color: p.color || '#181a1f',
    roughness: 0.82,
    metalness: 0.04,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: isFemale ? 0x9ea4ad : 0x23262d,
    roughness: 0.9,
    metalness: 0.02,
  });
  const pocketMat = new THREE.MeshStandardMaterial({
    color: isFemale ? 0x89909a : 0x1b1e24,
    roughness: 0.92,
    metalness: 0.02,
  });
  const shoeUpperMat = new THREE.MeshStandardMaterial({
    color: 0xf6f8fb,
    roughness: 0.36,
    metalness: 0.04,
  });
  const shoeSoleMat = new THREE.MeshStandardMaterial({
    color: 0xe3e8ef,
    roughness: 0.58,
    metalness: 0.02,
  });
  const shoeAccentMat = new THREE.MeshStandardMaterial({
    color: 0xd5dce6,
    roughness: 0.48,
    metalness: 0.02,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xedb88d,
    roughness: 0.56,
    metalness: 0.02,
  });
  const earInnerMat = new THREE.MeshStandardMaterial({
    color: 0xdca074,
    roughness: 0.65,
    metalness: 0.01,
  });
  applyAvatarSkinTone(skinMat, earInnerMat, p.skinColor);
  const hairMat = new THREE.MeshStandardMaterial({
    color: isFemale ? 0x412b1f : 0x2c1e16,
    roughness: 0.54,
    metalness: 0.06,
  });
  const hairShadeMat = new THREE.MeshStandardMaterial({
    color: isFemale ? 0x332017 : 0x211610,
    roughness: 0.6,
    metalness: 0.05,
  });
  const hatMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.25,
    metalness: 0.68,
  });

  // 1. Baggy Cargo Legs + Chunky White Sneakers (hip pivot y = 0.57, soles at y = 0)
  const legLPivot = buildBaggyCargoLeg(
    -1,
    isFemale,
    pantsMat,
    pocketMat,
    shoeUpperMat,
    shoeSoleMat,
    shoeAccentMat
  );
  const legRPivot = buildBaggyCargoLeg(
    1,
    isFemale,
    pantsMat,
    pocketMat,
    shoeUpperMat,
    shoeSoleMat,
    shoeAccentMat
  );

  // 2. Pelvis / Cargo Waistband
  const pelvis = new THREE.Mesh(
    createRoundedBoxGeo(isFemale ? 0.385 : 0.42, isFemale ? 0.175 : 0.15, isFemale ? 0.215 : 0.225, 0.055, 3),
    pantsMat
  );
  pelvis.position.set(0, isFemale ? 0.625 : 0.605, 0);
  pelvis.castShadow = true;
  bodyGroup.add(pelvis);

  if (isFemale) {
    // High-waist band + tiny metallic button detail matching the female turnaround
    const waistBand = new THREE.Mesh(
      createRoundedBoxGeo(0.365, 0.056, 0.205, 0.022, 2),
      pocketMat
    );
    waistBand.position.set(0, 0.715, 0);
    bodyGroup.add(waistBand);

    const btnMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.28,
      metalness: 0.65,
    });
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.014, 10), btnMat);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(0, 0.718, 0.104);
    bodyGroup.add(btn);

    // Subtle bare midriff band between high-waist cargo pants and black crop top
    const midriff = new THREE.Mesh(
      createRoundedBoxGeo(0.31, 0.125, 0.185, 0.048, 2),
      skinMat
    );
    midriff.position.set(0, 0.785, 0);
    bodyGroup.add(midriff);

    // Fitted short-sleeve crop top
    const cropTop = new THREE.Mesh(
      createRoundedBoxGeo(0.365, 0.275, 0.215, 0.068, 3),
      bodyMat
    );
    cropTop.position.set(0, 0.96, 0.004);
    cropTop.castShadow = true;
    bodyGroup.add(cropTop);

    // Soft subtle crop top bottom hem
    const hem = new THREE.Mesh(createRoundedBoxGeo(0.368, 0.03, 0.218, 0.012, 2), bodyMat);
    hem.position.set(0, 0.832, 0.004);
    bodyGroup.add(hem);
  } else {
    // Relaxed crew-neck t-shirt with smooth beveled silhouette
    const torso = new THREE.Mesh(
      createRoundedBoxGeo(0.435, 0.455, 0.238, 0.072, 3),
      bodyMat
    );
    torso.position.set(0, 0.89, 0);
    torso.castShadow = true;
    bodyGroup.add(torso);

    // Subtle shirt hem lip sitting cleanly over the black cargo pants
    const hem = new THREE.Mesh(createRoundedBoxGeo(0.442, 0.036, 0.244, 0.015, 2), bodyMat);
    hem.position.set(0, 0.678, 0);
    bodyGroup.add(hem);
  }

  // Crew neckline collar ring
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(isFemale ? 0.098 : 0.108, 0.018, 8, 18),
    bodyMat
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, isFemale ? 1.095 : 1.112, 0.004);
  bodyGroup.add(collar);

  // Sturdy warm skin neck cylinder
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.082, 0.11, 12), skinMat);
  neck.position.set(0, 1.135, 0);
  bodyGroup.add(neck);

  // 3. Articulated Arms + C-Grip Hands
  const leftArm = buildStylizedArm(-1, isFemale, bodyMat, skinMat);
  const rightArm = buildStylizedArm(1, isFemale, bodyMat, skinMat);

  // 4. Soft-Rounded Square Chibi Head + Expressive Face + Sculpted Layered Hair
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.365, 0);

  const headW = isFemale ? 0.46 : 0.475;
  const headH = isFemale ? 0.405 : 0.415;
  const headD = isFemale ? 0.415 : 0.425;
  const head = new THREE.Mesh(createRoundedBoxGeo(headW, headH, headD, 0.115, 4), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  // Cute rounded side ears
  for (const side of [-1, 1] as const) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 8), skinMat);
    ear.scale.set(0.62, 1.05, 0.78);
    ear.position.set(side * (headW * 0.5 + 0.005), -0.02, -0.015);
    headGroup.add(ear);

    const earIn = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), earInnerMat);
    earIn.scale.set(0.55, 0.9, 0.5);
    earIn.position.set(side * (headW * 0.5 + 0.018), -0.02, 0.008);
    headGroup.add(earIn);
  }

  // Curved transparent CanvasTexture face hugging the front of the rounded chibi head
  const faceMat = new THREE.MeshStandardMaterial({
    map: getFaceTexture(gender),
    transparent: true,
    alphaTest: 0.02,
    roughness: 0.42,
    metalness: 0.0,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const faceMesh = new THREE.Mesh(
    createCurvedFaceGeo(headW * 0.76, headH * 0.66, 0.024, 0.016),
    faceMat
  );
  faceMesh.position.set(0, -0.024, headD * 0.5 + 0.004);
  faceMesh.renderOrder = 2;
  headGroup.add(faceMesh);

  // Sculpted hair matching exact front, side & back turnaround sheets
  if (isFemale) {
    addFemaleSculptedHair(headGroup, hairMat, hairShadeMat);
  } else {
    addMaleSculptedHair(headGroup, hairMat, hairShadeMat);
  }

  // Subtle golden crown only for verified Admin DM avatars
  if (p.isAdmin) {
    addAdminCrown(headGroup, hatMat, isFemale ? 0.3 : 0.355);
  }

  bodyGroup.add(
    legLPivot,
    legRPivot,
    leftArm.armPivot,
    rightArm.armPivot,
    headGroup
  );

  const displayName = p.isAdmin ? `[ADM] ${p.name}` : p.name;
  const nameSprite = createNameLabelSprite(displayName, Boolean(p.isAdmin));
  nameSprite.position.y = p.isAdmin ? 2.04 : 1.94;
  g.add(nameSprite);

  return {
    g,
    bodyGroup,
    headGroup,
    armLPivot: leftArm.armPivot,
    armRPivot: rightArm.armPivot,
    handLPivot: leftArm.handPivot,
    handRPivot: rightArm.handPivot,
    fingersLPivot: leftArm.fingersPivot,
    fingersRPivot: rightArm.fingersPivot,
    thumbLPivot: leftArm.thumbPivot,
    thumbRPivot: rightArm.thumbPivot,
    thumbL: leftArm.thumb,
    thumbR: rightArm.thumb,
    legLPivot,
    legRPivot,
    bodyMat,
    skinMat,
    earInnerMat,
    hatMat,
    nameSprite,
  };
}
