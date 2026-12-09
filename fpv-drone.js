import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { OBJExporter } from "three/addons/exporters/OBJExporter.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { STLExporter } from "three/addons/exporters/STLExporter.js";

// ---------- bootstrap ----------
const container = document.getElementById("scene-container");
const loaderEl = document.getElementById("loader");

let accent = "#ff6a00";

// clamp helper
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- renderer / scene ----------
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0c0f);
scene.fog = new THREE.Fog(0x0b0c0f, 16, 28);

const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
camera.position.set(5.6, 3.6, 6.2);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.outputColorSpace = THREE.SRGBColorSpace;
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 2.2;
controls.maxDistance = 14;
controls.maxPolarAngle = Math.PI * 0.49;
controls.target.set(0, 0.15, 0);
controls.update();

// ---------- procedural textures ----------
function carbonTexture(size = 512) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#0e1013";
  ctx.fillRect(0, 0, size, size);
  // carbon weave
  ctx.strokeStyle = "rgba(255,255,255,0.055)";
  ctx.lineWidth = 1;
  const step = 16;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      // horizontal weave highlight
      ctx.fillStyle =
        ((Math.floor(x / step) + Math.floor(y / step)) % 2 === 0)
          ? "rgba(255,255,255,0.06)"
          : "rgba(255,255,255,0.015)";
      ctx.fillRect(x, y, step, step * 0.55);
      // diagonal thread
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + step, y + step);
      ctx.stroke();
    }
  }
  // micro fibers (noise)
  for (let i = 0; i < 7000; i++) {
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 1, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 0.9);
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function carbonBump(size = 512) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, size, size);
  const id = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < id.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 18;
    id.data[i] += n;
    id.data[i + 1] += n;
    id.data[i + 2] += n;
  }
  ctx.putImageData(id, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function brushedTexture() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#8c8f96";
  ctx.fillRect(0, 0, c.width, c.height);
  for (let y = 0; y < c.height; y++) {
    const a = Math.random() * 0.08;
    ctx.fillStyle = `rgba(0,0,0,${a})`;
    ctx.fillRect(0, y, c.width, 1);
    if (Math.random() > 0.5) {
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      ctx.fillRect(Math.random() * c.width, y, 60, 1);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function noiseTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#2a2d33";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 12000; i++) {
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.07})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 1, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const texCarbon = carbonTexture();
const texCarbonBump = carbonBump();
const texBrushed = brushedTexture();
const texNoise = noiseTexture();

// ---------- lights / studio ----------
scene.add(new THREE.HemisphereLight(0xc5d1ff, 0x111318, 0.45));

const dir = new THREE.DirectionalLight(0xffffff, 2.2);
dir.position.set(6, 10, 4);
dir.castShadow = true;
dir.shadow.mapSize.set(2048, 2048);
dir.shadow.camera.near = 0.5;
dir.shadow.camera.far = 40;
dir.shadow.camera.left = -8;
dir.shadow.camera.right = 8;
dir.shadow.camera.top = 8;
dir.shadow.camera.bottom = -8;
dir.shadow.bias = -0.0003;
scene.add(dir);

const fill = new THREE.DirectionalLight(0x8fb2ff, 0.9);
fill.position.set(-7, 5, -6);
scene.add(fill);

const rim = new THREE.PointLight(accent, 8, 18, 2);
rim.position.set(0, 2.6, -1.8);
scene.add(rim);

const pointA = new THREE.PointLight(0xffffff, 6, 12);
pointA.position.set(4, 3.5, 4);
scene.add(pointA);

const pointB = new THREE.PointLight(0x7ad8ff, 4, 12);
pointB.position.set(-4, 3, 4);
scene.add(pointB);

// ground + reflection
const groundGeo = new THREE.CircleGeometry(18, 96);
const groundMat = new THREE.MeshStandardMaterial({
  color: 0x0f1115, metalness: 0.62, roughness: 0.36, envMapIntensity: 0.5
});
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -1.18;
ground.receiveShadow = true;
scene.add(ground);

const grid = new THREE.GridHelper(20, 20, 0x23262d, 0x1a1d22);
grid.position.y = -1.175;
scene.add(grid);

// subtle glow ground decal
const decalGeo = new THREE.RingGeometry(0.6, 3.2, 64);
const decalMat = new THREE.MeshBasicMaterial({ color: 0x1a1f27, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
const decal = new THREE.Mesh(decalGeo, decalMat);
decal.rotation.x = -Math.PI / 2;
decal.position.y = -1.16;
scene.add(decal);

// ---------- materials ----------
const matCarbon = new THREE.MeshStandardMaterial({
  color: 0x1a1d21, map: texCarbon, bumpMap: texCarbonBump, bumpScale: 0.015,
  roughness: 0.58, metalness: 0.18, envMapIntensity: 0.7
});
const matCarbonDark = new THREE.MeshStandardMaterial({
  color: 0x131519, roughness: 0.42, metalness: 0.22, map: texCarbon, bumpScale: 0.012
});
const matAlu = new THREE.MeshStandardMaterial({
  color: 0xd6d8dc, map: texBrushed, roughness: 0.32, metalness: 0.78
});
const matAluDark = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.35, metalness: 0.75 });
const matMotor = new THREE.MeshStandardMaterial({ color: 0x252a31, roughness: 0.38, metalness: 0.28 });
const matMotorBell = new THREE.MeshStandardMaterial({ color: 0x2f353f, roughness: 0.45, metalness: 0.2 });
const matProp = new THREE.MeshStandardMaterial({ color: 0x0d0f12, roughness: 0.52, metalness: 0.05 });
const matPropAccent = new THREE.MeshStandardMaterial({ color: new THREE.Color(accent), roughness: 0.45, metalness: 0.1 });
const matRubber = new THREE.MeshStandardMaterial({ color: 0x0a0b0d, roughness: 0.92, metalness: 0.0 });
const matBattery = new THREE.MeshStandardMaterial({ color: 0x252830, roughness: 0.48, metalness: 0.12, map: texNoise });
const matBatteryLabel = new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: 0.6 });
const matCamera = new THREE.MeshStandardMaterial({ color: 0x1c1f25, roughness: 0.35, metalness: 0.2 });
const matLens = new THREE.MeshPhysicalMaterial({
  color: 0x0d0d0d, roughness: 0.04, metalness: 0.0,
  clearcoat: 1, clearcoatRoughness: 0.08, transmission: 0.08, thickness: 0.3
});
const matGopro = new THREE.MeshStandardMaterial({ color: 0x0e1014, roughness: 0.5, metalness: 0.08 });
const matStack = new THREE.MeshStandardMaterial({ color: 0x123a1a, roughness: 0.6, metalness: 0.1, emissive: 0x0a1a0f, emissiveIntensity: 0.15 });
const matEsc = new THREE.MeshStandardMaterial({ color: 0x1a2740, roughness: 0.55 });
const matWireRed = new THREE.MeshStandardMaterial({ color: 0xcc2222, roughness: 0.6 });
const matWireBlack = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.7 });
const matAntenna = new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.8 });
const matGold = new THREE.MeshStandardMaterial({ color: 0xd4a84b, metalness: 0.8, roughness: 0.35 });
const matStrap = new THREE.MeshStandardMaterial({ color: 0x1b1e22, roughness: 0.8 });
const matStandoff = new THREE.MeshStandardMaterial({ color: 0xc8cad0, metalness: 0.7, roughness: 0.32 });
const matScrew = new THREE.MeshStandardMaterial({ color: 0xe8e8ea, metalness: 0.85, roughness: 0.22 });

// accent LEDs material (will be swapped)
let matAccent = new THREE.MeshStandardMaterial({ color: new THREE.Color(accent), emissive: new THREE.Color(accent), emissiveIntensity: 1.6, roughness: 0.5 });
let matAccentDim = new THREE.MeshStandardMaterial({ color: new THREE.Color(accent), emissive: new THREE.Color(accent), emissiveIntensity: 0.35, roughness: 0.6 });

// ---------- build drone ----------
const drone = new THREE.Group();
scene.add(drone);

// keep nodes for exploded view
const explodedNodes = [];

// helper to register exploded offset
function register(node, offset) {
  node.userData.explodeOffset = offset.clone();
  node.userData.basePos = node.position.clone();
  explodedNodes.push(node);
}

// ----- bottom plate shape (true-X) -----
function makeBottomPlate() {
  const shape = new THREE.Shape();
  // approximate racing frame: central body + 4 arms
  // central hexagon-ish
  shape.moveTo( 1.05, 0.42);
  shape.quadraticCurveTo(1.18, 0.10, 0.92, -0.18);
  shape.lineTo( 0.62, -0.48);
  shape.lineTo( 0.22, -0.72);
  shape.lineTo(-0.22, -0.72);
  shape.lineTo(-0.62, -0.48);
  shape.lineTo(-0.92, -0.18);
  shape.quadraticCurveTo(-1.18, 0.10, -1.05, 0.42);
  shape.lineTo(-0.78, 0.78);
  shape.quadraticCurveTo(-0.28, 0.95, 0.28, 0.95);
  shape.quadraticCurveTo(0.78, 0.78, 1.05, 0.42);

  const extrude = new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 });
  extrude.center();
  const mesh = new THREE.Mesh(extrude, matCarbon);
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.rotation.y = 0;
  return mesh;
}

const bottomPlate = makeBottomPlate();
bottomPlate.position.y = 0.0;
drone.add(bottomPlate);

// ----- arms (4) -----
const armPositions = [
  { x: 1.95, z: 1.25, ang: Math.atan2(1.25, 1.95) },
  { x:-1.95, z: 1.25, ang: Math.atan2(1.25,-1.95) },
  { x: 1.95, z:-1.25, ang: Math.atan2(-1.25,1.95) },
  { x:-1.95, z:-1.25, ang: Math.atan2(-1.25,-1.95) },
];

const armGroup = new THREE.Group();
drone.add(armGroup);

armPositions.forEach((ap, i) => {
  // arm is a tapered box with chamfer
  const len = 1.95;
  const w = 0.32;
  const geo = new THREE.BoxGeometry(len, 0.07, w);
  // taper simulation: scale vertices near motor end (x positive in local)
  const pos = geo.attributes.position;
  for (let k = 0; k < pos.count; k++) {
    const x = pos.getX(k);
    const t = (x / (len / 2) + 1) / 2; // 0..1 from root to tip
    if (t > 0.5) {
      const narrow = 1 - (t - 0.5) * 0.25;
      pos.setZ(k, pos.getZ(k) * narrow);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();

  const arm = new THREE.Mesh(geo, matCarbonDark);
  arm.castShadow = true; arm.receiveShadow = true;
  const holder = new THREE.Group();
  holder.position.set(ap.x * 0.52, 0.01, ap.z * 0.62);
  holder.rotation.y = ap.ang;
  arm.position.x = len * 0.36;
  // motor mount reinforcement
  const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.02, 16), matAluDark);
  mount.rotation.z = Math.PI / 2; // will align via holder
  mount.position.x = len * 0.82;
  mount.castShadow = true;

  // arm LED strip (accent)
  const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(len * 0.45, 0.012, 0.02), matAccent);
  ledStrip.position.set(len * 0.35, 0.045, w * 0.32);
  // bolts on arm
  const bolts = new THREE.Group();
  for (let b = 0; b < 3; b++) {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.06, 10), matScrew);
    bolt.position.set(0.05 + b * 0.24, 0.02, 0);
    bolt.castShadow = true;
    bolts.add(bolt);
  }
  bolts.position.x = 0.08;

  holder.add(arm, mount, ledStrip, bolts);
  armGroup.add(holder);
  register(holder, new THREE.Vector3(ap.x * 0.55, ap.x > 0 ? 0.15 : -0.15, ap.z * 0.42));

  // store led for color change
  holder.userData.ledStrip = ledStrip;
});

// ----- standoffs (4) -----
const standoffs = new THREE.Group();
[ [0.58,0.42], [-0.58,0.42], [0.58,-0.28], [-0.58,-0.28] ].forEach((p) => {
  const h = 0.46;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, h, 12), matStandoff);
  post.position.set(p[0], h/2 + 0.03, p[1]);
  post.castShadow = true;
  const cap1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.045,0.008,12), matScrew);
  cap1.position.set(p[0], 0.04, p[1]);
  const cap2 = new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.045,0.008,12), matScrew);
  cap2.position.set(p[0], h+0.03, p[1]);
  standoffs.add(post, cap1, cap2);
});
drone.add(standoffs);
register(standoffs, new THREE.Vector3(0, 0.35, 0));

// ----- top plate -----
function makeTopPlate() {
  const shape = new THREE.Shape();
  shape.moveTo( 0.82, 0.55);
  shape.quadraticCurveTo(0.9, 0.2, 0.62, -0.08);
  shape.lineTo( 0.55, -0.38);
  shape.quadraticCurveTo(0.18, -0.54, -0.18, -0.54);
  shape.quadraticCurveTo(-0.55, -0.38, -0.62, -0.08);
  shape.quadraticCurveTo(-0.9, 0.2, -0.82, 0.55);
  shape.quadraticCurveTo(0, 0.82, 0.82, 0.55);
  // GoPro opening not needed: just shape
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled:true, bevelThickness:0.008, bevelSize:0.008, bevelSegments:2 });
  geo.center();
  const m1 = new THREE.Mesh(geo, matCarbon);
  m1.castShadow = true; m1.receiveShadow = true;

  // side carbon texture accent plates
  const edge = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.02, 0.04), matAccentDim);
  edge.position.set(0, 0.02, 0.35);

  const g = new THREE.Group();
  g.add(m1, edge);
  g.userData.edge = edge;
  return g;
}
const topPlate = makeTopPlate();
topPlate.position.y = 0.50;
topPlate.rotation.x = 0;
drone.add(topPlate);
register(topPlate, new THREE.Vector3(0, 0.9, 0));

// ----- flight stack (FC + ESC) -----
const stack = new THREE.Group();
stack.position.set(0, 0.18, -0.02);
{
  const fc = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.035, 0.42), matStack);
  fc.castShadow = true;
  fc.position.y = 0.10;
  // chips
  const chip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.015, 0.08), new THREE.MeshStandardMaterial({ color: 0x0a0a0a }));
  chip.position.set(0.06, 0.025, 0.06);
  fc.add(chip);
  const gyro = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.05), new THREE.MeshStandardMaterial({ color: 0xc9c9c9 }));
  gyro.position.set(-0.08, 0.022, -0.05);
  fc.add(gyro);
  // LEDs on FC
  const fcLed1 = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 10), new THREE.MeshStandardMaterial({ color: 0xff2200, emissive: 0xff2200, emissiveIntensity: 1 }));
  fcLed1.position.set(0.12, 0.02, 0.12);
  fc.add(fcLed1);
  const fcLed2 = fcLed1.clone(); fcLed2.position.set(-0.12, 0.02, 0.12); fcLed2.material = fcLed2.material.clone(); fcLed2.material.color.set(0x2aff00); fcLed2.material.emissive.set(0x2aff00);
  fc.add(fcLed2);

  const esc = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.03, 0.44), matEsc);
  esc.position.y = 0.02;
  esc.castShadow = true;

  // wires from esc to arms (simplified as small cylinders)
  const wires = new THREE.Group();
  armPositions.forEach((ap) => {
    const dirV = new THREE.Vector3(ap.x, 0, ap.z).normalize();
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.72, 8), ap.x > 0 ? matWireRed : matWireBlack);
    w.position.set(dirV.x * 0.62, 0.035, dirV.z * 0.42);
    w.rotation.z = Math.PI / 2;
    w.rotation.y = Math.atan2(dirV.z, dirV.x);
    wires.add(w);
  });

  stack.add(fc, esc, wires);
}
drone.add(stack);
register(stack, new THREE.Vector3(0, 0.35, 0));

// ----- FPV camera + mount (front) -----
const fpvGroup = new THREE.Group();
fpvGroup.position.set(0, 0.26, 0.62);
{
  const cageL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.28, 0.12), matAluDark);
  cageL.position.set(-0.22, 0, -0.02);
  cageL.castShadow = true;
  const cageR = cageL.clone(); cageR.position.x = 0.22;
  const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.16), matCamera);
  camBody.castShadow = true;
  camBody.position.y = 0.02;
  // lens stack
  const lensBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 24), new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.3 }));
  lensBarrel.rotation.x = Math.PI / 2;
  lensBarrel.position.set(0, 0.02, 0.10);
  const lensGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.012, 24), matLens);
  lensGlass.rotation.x = Math.PI / 2;
  lensGlass.position.set(0, 0.02, 0.145);
  // ND filter ring (accent)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.012, 10, 24), matAccentDim);
  ring.position.set(0, 0.02, 0.138);
  ring.rotation.y = Math.PI / 2;

  // tilt screws
  const screwL = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.18, 10), matScrew);
  screwL.rotation.z = Math.PI / 2; screwL.position.set(-0.22, 0, 0.02);
  const screwR = screwL.clone(); screwR.position.x = 0.22;

  fpvGroup.add(cageL, cageR, camBody, lensBarrel, lensGlass, ring, screwL, screwR);
  // adjust ring ref
  fpvGroup.userData.ring = ring;
}
fpvGroup.rotation.x = 0.28; // camera tilt
drone.add(fpvGroup);
register(fpvGroup, new THREE.Vector3(0, 0.22, 0.55));

// ----- GoPro (top mount) -----
const goproGroup = new THREE.Group();
goproGroup.position.set(0, 0.62, 0.22);
{
  // base mount (TPU-like)
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 0.44), new THREE.MeshStandardMaterial({ color: 0x1e2025, roughness: 0.85 }));
  base.castShadow = true;
  // rubber dampeners
  const dampers = new THREE.Group();
  [[-0.22, -0.14], [0.22,-0.14], [-0.22,0.14], [0.22,0.14]].forEach(p=>{
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.022,0.05,10), new THREE.MeshStandardMaterial({ color: 0x2a2f36 }));
    d.position.set(p[0], -0.02, p[1]);
    dampers.add(d);
  });
  // GoPro body
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.34), matGopro);
  body.position.y = 0.22;
  body.castShadow = true;
  // lens front protrusion
  const lensHousing = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.08), new THREE.MeshStandardMaterial({ color: 0x0a0a0a }));
  lensHousing.position.set(0, 0.22, 0.18);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.065,0.065,0.03,20), matLens);
  lens.rotation.x = Math.PI/2; lens.position.set(0,0.22,0.22);
  // power button
  const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.022,0.01,12), new THREE.MeshStandardMaterial({ color: 0x2a2a2a }));
  btn.rotation.x = Math.PI/2; btn.position.set(0.18,0.32,0.17);
  // screen on back
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.38,0.24), new THREE.MeshStandardMaterial({ color: 0x0a0e14, roughness: 0.2, metalness: 0.1 }));
  screen.position.set(0,0.22,-0.171);
  screen.rotation.y = Math.PI;

  goproGroup.add(base, dampers, body, lensHousing, lens, btn, screen);
}
drone.add(goproGroup);
register(goproGroup, new THREE.Vector3(0, 0.65, 0));

// ----- battery (bottom) -----
const batteryGroup = new THREE.Group();
batteryGroup.position.set(0, -0.42, -0.12);
{
  const bat = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.42, 0.42), matBattery);
  bat.castShadow = true; bat.receiveShadow = true;
  // label
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.16), new THREE.MeshStandardMaterial({ color: 0xe8e8ea }));
  label.position.set(0, 0, 0.211);
  // XT60 connector
  const xt60 = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.06, 0.06), new THREE.MeshStandardMaterial({ color: 0xffd000 }));
  xt60.position.set(0.32, 0.12, 0.18);
  // strap
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.06, 0.10), new THREE.MeshStandardMaterial({ color: 0x0f1113, roughness: 0.9 }));
  strap.position.y = -0.02;
  const strapTex = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.061, 0.101), matAccent);
  strapTex.position.y = -0.02;

  // power wires
  const wireCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.32, 0.12, 0.22),
    new THREE.Vector3(0.42, 0.18, 0.18),
    new THREE.Vector3(0.48, 0.08, -0.02),
  ]);
  const wireGeo = new THREE.TubeGeometry(wireCurve, 10, 0.015, 8, false);
  const wireMesh = new THREE.Mesh(wireGeo, matWireRed);
  const wireMesh2 = wireMesh.clone();
  wireMesh2.position.y = -0.02;
  wireMesh2.material = matWireBlack;

  batteryGroup.add(bat, label, xt60, strap, strapTex, wireMesh);
}
drone.add(batteryGroup);
register(batteryGroup, new THREE.Vector3(0, -0.55, 0));

// ----- motors (4) -----
const motorGroup = new THREE.Group();
drone.add(motorGroup);
const propellers = [];
const motorMeshes = [];

armPositions.forEach((ap, idx) => {
  const isCW = idx % 2 === 0; // alternate spin dirs
  const mHolder = new THREE.Group();
  // world pos of motor: arm tip
  const dir = new THREE.Vector3(ap.x, 0, ap.z).normalize();
  // compute tip position: holder already at 0.52*ap + len*0.36 + tip
  // simpler: compute actual tip approx:
  const tip = new THREE.Vector3(ap.x * 0.52, 0.02, ap.z * 0.62).add(dir.clone().multiplyScalar(1.95 * 0.82));
  mHolder.position.copy(tip);
  mHolder.position.y = 0.06;

  // motor base stator
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.08, 20), matMotor);
  base.castShadow = true;
  base.receiveShadow = true;

  // stator windings hint (torus)
  const winding = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 10, 20), new THREE.MeshStandardMaterial({ color: 0xb86a2a, roughness: 0.5 }));
  winding.rotation.x = Math.PI/2; winding.position.y = 0.01;

  // bell (rotating part)
  const bell = new THREE.Group();
  const bellMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.16, 20), matMotorBell);
  bellMesh.castShadow = true;
  bellMesh.position.y = 0.09;
  // cooling vents (torus cut illusion)
  for (let v = 0; v < 6; v++) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.07, 0.02), new THREE.MeshStandardMaterial({ color: 0x0a0a0a }));
    const a = (v / 6) * Math.PI * 2;
    vent.position.set(Math.cos(a)*0.13, 0.12, Math.sin(a)*0.13);
    vent.rotation.y = -a;
    bellMesh.add(vent);
  }
  // shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.18, 12), matAlu);
  shaft.position.y = 0.18;
  shaft.castShadow = true;
  // prop nut (accent)
  const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.03, 6), matAccent);
  nut.position.y = 0.26;

  // motor wires (small)
  const mv = new THREE.Mesh(new THREE.CylinderGeometry(0.01,0.01,0.18,6), matWireBlack);
  mv.rotation.z = Math.PI/2.2; mv.position.set(-0.14, -0.04, 0);

  bell.add(bellMesh, shaft, nut);
  mHolder.add(base, winding, bell, mv);
  mHolder.userData.bell = bell;
  mHolder.userData.isCW = isCW;

  // propeller assembly
  const prop = new THREE.Group();
  prop.position.y = 0.28;
  // hub
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 12), new THREE.MeshStandardMaterial({ color: 0x181a1f }));
  hub.castShadow = true;
  prop.add(hub);

  // 3 blades - shape via box + taper
  for (let b = 0; b < 3; b++) {
    const bladeGeo = new THREE.BoxGeometry(0.92, 0.015, 0.11);
    // taper & twist via vertex manipulation
    const p = bladeGeo.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k);
      const z = p.getZ(k);
      // x from -0.46 to 0.46, hub is at 0. Make one side longer
      // We want blade extending outward in +X
      // shift geometry so root at 0
      // easiest: we offset already; do taper at tip
      if (x > 0.2) {
        const t = (x - 0.2) / 0.72;
        p.setZ(k, z * (1 - t * 0.6));
        p.setY(k, p.getY(k) + t * 0.02 * Math.sin(z * 10));
      }
    }
    // move so blade starts at hub
    bladeGeo.translate(0.46, 0, 0);
    p.needsUpdate = true;
    bladeGeo.computeVertexNormals();
    const blade = new THREE.Mesh(bladeGeo, matProp);
    blade.castShadow = true;
    blade.rotation.y = (b / 3) * Math.PI * 2;
    // pitch
    blade.rotation.z = 0.18;
    prop.add(blade);
  }
  // blur disc (appears at high throttle)
  const blurGeo = new THREE.RingGeometry(0.06, 0.92, 32);
  // make blur material transparent gradient via vertex colors? simpler: use MeshBasic
  const blurMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const blur = new THREE.Mesh(blurGeo, blurMat);
  blur.rotation.x = Math.PI/2;
  blur.position.y = 0.01;
  prop.add(blur);
  prop.userData.blur = blur;
  prop.userData.blurMat = blurMat;

  mHolder.add(prop);
  propellers.push({ group: prop, isCW, basePos: mHolder.position.clone() });
  motorMeshes.push(mHolder);
  motorGroup.add(mHolder);

  // register exploded: motor lifts up
  register(mHolder, new THREE.Vector3(ap.x * 0.22, 0.45 + Math.random()*0.15, ap.z * 0.22));
});

// ----- antennas & VTX -----
// VTX antenna (back, up)
{
  const vtx = new THREE.Group();
  vtx.position.set(0, 0.24, -0.58);
  const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.04,0.08,12), matAluDark);
  mount.rotation.x = Math.PI/2;
  const coax = new THREE.Mesh(new THREE.CylinderGeometry(0.014,0.014,0.55,10), matAntenna);
  coax.position.set(0, 0.32, 0);
  coax.rotation.x = -0.15;
  // lobes (pagoda-like hint)
  for (let i=0;i<4;i++){
    const lobe = new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,0.012,12), new THREE.MeshStandardMaterial({ color: i%2?0x0f0f0f:0xe8e8e8 }));
    lobe.position.set(0, 0.18 + i*0.06, 0);
    lobe.rotation.x = Math.PI/2;
    coax.add(lobe);
  }
  vtx.add(mount, coax);
  drone.add(vtx);
  register(vtx, new THREE.Vector3(0, 0.5, -0.55));
}

// Receiver antennas (two T-antennas under arms)
{
  const rx1 = new THREE.Group();
  rx1.position.set(0.28, -0.02, -0.35);
  const tube1 = new THREE.Mesh(new THREE.CylinderGeometry(0.008,0.008,0.8,8), matAntenna);
  tube1.rotation.z = Math.PI/2.5;
  const tip1 = new THREE.Mesh(new THREE.CylinderGeometry(0.014,0.014,0.22,8), new THREE.MeshStandardMaterial({ color: 0x222222 }));
  tip1.position.set(0.35, 0, 0); tip1.rotation.z = Math.PI/2;
  rx1.add(tube1, tip1);

  const rx2 = rx1.clone(true);
  rx2.position.set(-0.28, -0.02, -0.35);
  rx2.rotation.y = Math.PI;

  drone.add(rx1, rx2);
  register(rx1, new THREE.Vector3(0.45, -0.18, -0.35));
  register(rx2, new THREE.Vector3(-0.45, -0.18, -0.35));
}

// ----- bolts around frame (detail) -----
{
  const boltGroup = new THREE.Group();
  const corners = [[0.58,0.42],[ -0.58,0.42],[0.58,-0.28],[-0.58,-0.28]];
  corners.forEach(p=>{
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.018,0.018,0.08,8), matScrew);
    bolt.position.set(p[0], 0.05, p[1]); bolt.castShadow = true;
    boltGroup.add(bolt);
  });
  drone.add(boltGroup);
}

// ----- small status LED on rear -----
const rearLed = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), matAccent);
rearLed.position.set(0, 0.32, -0.62);
drone.add(rearLed);

// ---------- animation / interaction ----------
let throttle = 0; // 0..1
let explode = 0;  // 0..1
let autorotate = true;
let wireframe = false;
let ledsOn = true;

const clock = new THREE.Clock();

// UI refs
const throttleEl = document.getElementById("throttle");
const throttleVal = document.getElementById("throttleVal");
const explodeEl = document.getElementById("explode");
const explodeVal = document.getElementById("explodeVal");
const autorotateEl = document.getElementById("autorotate");
const wireframeEl = document.getElementById("wireframe");
const ledsEl = document.getElementById("leds");
const viewGrid = document.getElementById("viewGrid");
const colorRow = document.getElementById("colorRow");

function updateThrottle(v) {
  throttle = v / 100;
  throttleVal.textContent = v + "%";
  // blur opacity depends on throttle
  propellers.forEach(p => {
    const o = clamp((throttle - 0.18) * 1.4, 0, 0.32);
    p.group.userData.blurMat.opacity = o;
  });
  // rear led brightness
  rearLed.material.emissiveIntensity = ledsOn ? (0.5 + throttle * 2.2) : 0;
}

function updateExplode(v) {
  explode = v / 100;
  explodeVal.textContent = v + "%";
  explodedNodes.forEach(n => {
    const off = n.userData.explodeOffset;
    n.position.lerpVectors(n.userData.basePos, n.userData.basePos.clone().add(off), explode);
  });
  // also fade decal slightly when exploded
  decal.material.opacity = 0.9 * (1 - explode * 0.45);
}

throttleEl.addEventListener("input", e => updateThrottle(parseInt(e.target.value, 10)));
explodeEl.addEventListener("input", e => updateExplode(parseInt(e.target.value, 10)));
autorotateEl.addEventListener("change", e => autorotate = e.target.checked);
wireframeEl.addEventListener("change", e => {
  wireframe = e.target.checked;
  scene.traverse(o => {
    if (o.isMesh && o.material && o.material.wireframe !== undefined) o.material.wireframe = wireframe;
  });
});
ledsEl.addEventListener("change", e => {
  ledsOn = e.target.checked;
  const targetOpacity = ledsOn ? 1 : 0.08;
  // tune accent emis
  matAccent.emissiveIntensity = ledsOn ? 1.6 : 0.08;
  matAccent.opacity = ledsOn ? 1 : 0.3;
  motorMeshes.forEach(m => {
    const nut = m.userData.bell.children.find(c => c.geometry && c.geometry.type === "CylinderGeometry" && c.geometry.parameters.radiusTop === 0.042);
    if (nut) nut.material.emissiveIntensity = ledsOn ? 0.6 : 0;
  });
  scene.traverse(o=>{
    if (o.isMesh && o.material === matAccent) {
      o.material.emissiveIntensity = ledsOn ? 1.6 : 0.08;
      o.visible = true;
      o.material.opacity = 1;
      o.material.transparent = !ledsOn;
    }
  });
  rearLed.material.emissiveIntensity = ledsOn ? 0.5 : 0;
});

// color theme
function setAccent(color) {
  accent = color;
  document.documentElement.style.setProperty("--accent", color);
  // update CSS vars via root
  document.querySelectorAll(".brand-mark").forEach(el=> el.style.background = color);
  // materials
  const c = new THREE.Color(color);
  [matAccent, matAccentDim, matPropAccent].forEach(m => {
    m.color.copy(c);
    if (m.emissive) m.emissive.copy(c);
  });
  // motor nuts
  motorMeshes.forEach(m=>{
    // find nut (radius 0.042)
    m.traverse(o=>{
      if (o.isMesh && o.geometry && o.geometry.parameters && o.geometry.parameters.radiusTop === 0.042) {
        o.material.color.copy(c);
      }
    });
  });
  // rim light
  rim.color.copy(c);
  // stripes on arms
  armGroup.children.forEach(h=> {
    if (h.userData.ledStrip) h.userData.ledStrip.material.color.copy(c);
  });
  // fpv ring
  if (fpvGroup.userData.ring) fpvGroup.userData.ring.material.color.copy(c);
  rearLed.material.color.copy(c);
  rearLed.material.emissive.copy(c);
}
colorRow.addEventListener("click", e => {
  const btn = e.target.closest(".color-dot");
  if (!btn) return;
  colorRow.querySelectorAll(".color-dot").forEach(b=>b.classList.remove("active"));
  btn.classList.add("active");
  setAccent(btn.dataset.color);
});

// view presets
const views = {
  hero:  { pos: new THREE.Vector3(5.6, 3.6, 6.2), target: new THREE.Vector3(0, 0.15, 0) },
  front: { pos: new THREE.Vector3(0, 1.6, 5.8), target: new THREE.Vector3(0, 0.22, 0.4) },
  top:   { pos: new THREE.Vector3(0, 7.8, 0.2), target: new THREE.Vector3(0, 0, 0) },
  side:  { pos: new THREE.Vector3(6.2, 1.2, 0), target: new THREE.Vector3(0, 0.15, 0) },
  rear:  { pos: new THREE.Vector3(0, 1.8, -5.8), target: new THREE.Vector3(0, 0.2, -0.4) },
};
let animatingView = null;
function animateView(key) {
  const v = views[key];
  if (!v) return;
  const startPos = camera.position.clone();
  const startTarget = controls.target.clone();
  const dur = 900;
  const t0 = performance.now();
  animatingView = key;
  function tick(now) {
    const t = clamp((now - t0) / dur, 0, 1);
    const e = 1 - Math.pow(1 - t, 3); // easeOutCubic
    camera.position.lerpVectors(startPos, v.pos, e);
    controls.target.lerpVectors(startTarget, v.target, e);
    controls.update();
    if (t < 1) requestAnimationFrame(tick);
    else animatingView = null;
  }
  requestAnimationFrame(tick);
  viewGrid.querySelectorAll("button").forEach(b=> b.classList.toggle("active", b.dataset.view === key));
}
viewGrid.addEventListener("click", e => {
  const btn = e.target.closest("button");
  if (!btn) return;
  animateView(btn.dataset.view);
});

// keyboard view shortcuts
window.addEventListener("keydown", e => {
  if (e.key >= "1" && e.key <= "5") {
    const keys = ["hero","front","top","side","rear"];
    animateView(keys[parseInt(e.key,10)-1]);
  }
});

// resize
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------- render loop ----------
let hover = 0;
function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();
  const elapsed = clock.elapsedTime;

  // spin props
  const baseSpin = 2 + throttle * 42; // rad/s
  propellers.forEach(p => {
    const dir = p.isCW ? 1 : -1;
    // slight random jitter
    p.group.rotation.y += dir * baseSpin * dt * (0.95 + Math.random()*0.1);
    // blur visibility already set; make blur spin slowly too
    p.group.userData.blur.rotation.z += dt * baseSpin * 0.12;
  });
  // motor bells spin with props (visual)
  motorMeshes.forEach(m => {
    m.userData.bell.rotation.y += (m.userData.isCW ? 1 : -1) * baseSpin * dt;
  });

  // flight hover / pitch based on throttle
  const lift = throttle * 0.82;
  const pitch = throttle * 0.42; // forward tilt
  const targetY = lift + Math.sin(elapsed * 1.1) * 0.04 * (throttle > 0.05 ? 1 : 0.2);
  drone.position.y += (targetY - drone.position.y) * 0.06;
  drone.rotation.x += ( -pitch - drone.rotation.x ) * 0.08;
  // subtle wobble
  drone.rotation.z = Math.sin(elapsed * 0.9) * 0.02 * throttle
    + Math.sin(elapsed * 2.3) * 0.01;

  // autorotate when not dragging and not animating view
  if (autorotate && !controls.state /* not dragging via internal */ && !animatingView && throttle < 0.15 && explode < 0.1) {
    drone.rotation.y += dt * 0.35;
  }

  // LED pulse
  if (ledsOn) {
    const pulse = 1.0 + Math.sin(elapsed * 4.5) * 0.18;
    matAccent.emissiveIntensity = (1.6 + throttle * 0.8) * pulse;
    rearLed.material.emissiveIntensity = (0.7 + throttle * 1.2) * pulse;
  }

  // ground decal breathing
  decal.rotation.z = elapsed * 0.05;

  controls.update();
  renderer.render(scene, camera);
}

// init values
updateThrottle(0);
updateExplode(0);
setAccent(accent);

// hide loader after first frame
let started = false;
function startOnce() {
  if (started) return;
  started = true;
  loaderEl.classList.add("done");
  setTimeout(()=> loaderEl.style.display="none", 700);
}
renderer.compile(scene, camera);
animate();
requestAnimationFrame(()=> startOnce());

// also auto demo: after 1.2s nudge throttle demo if user idle
setTimeout(()=> {
  if (parseInt(throttleEl.value,10)===0) {
    throttleEl.value = 22; updateThrottle(22);
  }
}, 1600);
setTimeout(()=> {
  // settle back
  if (parseInt(throttleEl.value,10)===22) {
    throttleEl.value = 0; updateThrottle(0);
  }
}, 3800);

// ---------- export (OBJ/GLB/STL) с сохранением цветов ----------
function downloadText(filename, text) {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// подготовка сцены к экспорту: сбросить разнесение/полёт на момент снимка, но не ломать UI
function prepareForExport() {
  // сохраняем текущие
  const savedExplode = explode;
  const savedPos = drone.position.clone();
  const savedRot = drone.rotation.clone();
  // временно схлопываем для чистого экспорта
  if (explode > 0.01) {
    explodedNodes.forEach(n => n.position.copy(n.userData.basePos));
  }
  drone.position.set(0, 0, 0);
  drone.rotation.set(0, 0, 0);
  drone.updateMatrixWorld(true);
  return () => {
    // restore
    if (savedExplode > 0.01) updateExplode(savedExplode * 100);
    drone.position.copy(savedPos);
    drone.rotation.copy(savedRot);
    drone.updateMatrixWorld(true);
  };
}

function exportOBJ() {
  const restore = prepareForExport();
  try {
    const exporter = new OBJExporter();
    const objStr = exporter.parse(drone);
    // OBJExporter уже собирает usemtl по материалам; собираем mtl вручную для гарантии совместимости Blender/Roblox
    const mats = new Map();
    drone.traverse(o => {
      if (o.isMesh && o.material) {
        const m = Array.isArray(o.material) ? o.material[0] : o.material;
        if (m.name === "" && m.color) m.name = "mat_" + m.color.getHexString();
        mats.set(m.name || m.uuid, m);
      }
    });
    let mtlStr = "# FPV Freestyle 5\" — MTL with baked colors\n";
    mats.forEach((m, key) => {
      const name = m.name || key.slice(0, 8);
      const c = m.color ? m.color : new THREE.Color(0xcccccc);
      // KdDiffuse: sRGB -> linear approx via r component (three already linear but okay)
      mtlStr += `\nnewmtl ${name}\n`;
      mtlStr += `Kd ${c.r.toFixed(3)} ${c.g.toFixed(3)} ${c.b.toFixed(3)}\n`;
      mtlStr += `Ka ${(c.r*0.2).toFixed(3)} ${(c.g*0.2).toFixed(3)} ${(c.b*0.2).toFixed(3)}\n`;
      if (m.emissive && m.emissive.getHex() !== 0) {
        mtlStr += `Ke ${m.emissive.r.toFixed(3)} ${m.emissive.g.toFixed(3)} ${m.emissive.b.toFixed(3)}\n`;
      } else {
        mtlStr += `Ke 0 0 0\n`;
      }
      mtlStr += `Ns ${(m.shininess || 32).toFixed(1)}\n`;
      mtlStr += `d ${(m.opacity ?? 1).toFixed(3)}\n`;
      mtlStr += `illum 2\n`;
    });

    // вшиваем mtllib в начало OBJ если нет
    let outObj = objStr;
    if (!outObj.startsWith("mtllib")) outObj = "mtllib drone.mtl\n" + outObj;

    downloadText("drone.obj", outObj);
    setTimeout(() => downloadText("drone.mtl", mtlStr), 250);
  } catch (e) {
    console.error(e);
    alert("Ошибка экспорта OBJ: " + e.message);
  } finally {
    restore();
  }
}

function exportGLB() {
  const restore = prepareForExport();
  const exporter = new GLTFExporter();
  const opts = { binary: true, embedImages: true, maxTextureSize: 1024 };
  exporter.parse(drone, (result) => {
    restore();
    if (result instanceof ArrayBuffer) {
      downloadBlob("drone.glb", new Blob([result], { type: "model/gltf-binary" }));
    } else {
      downloadText("drone.gltf", JSON.stringify(result, null, 2));
    }
  }, (err) => {
    restore();
    console.error(err);
    alert("Ошибка GLB экспорта: " + err);
  }, opts);
}

function exportSTL() {
  const restore = prepareForExport();
  try {
    const ex = new STLExporter();
    const str = ex.parse(drone, { binary: false });
    downloadText("drone.stl", str);
  } finally {
    restore();
  }
}

// bind buttons
["btnOBJ","btnOBJMini"].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener("click", exportOBJ);
});
["btnGLB","btnGLBMini"].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener("click", exportGLB);
});
document.getElementById("btnSTL")?.addEventListener("click", exportSTL);

// expose for debug
window._drone = drone;
window._exportOBJ = exportOBJ;
window._exportGLB = exportGLB;
