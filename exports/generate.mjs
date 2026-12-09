import * as THREE from "three";
import { OBJExporter } from "three/addons/exporters/OBJExporter.js";
import fs from "node:fs";
import path from "node:path";

const OUT = "./exports";

// helper same as in main file - simplified drone builder for static export
function buildDrone(accentHex = "#ff6a00") {
  const scene = new THREE.Group();
  const accent = new THREE.Color(accentHex);

  // materials with names (important for MTL)
  const matCarbon = new THREE.MeshStandardMaterial({ color: 0x1a1d21, roughness: 0.58, metalness: 0.18 });
  matCarbon.name = "Carbon";
  const matCarbonDark = new THREE.MeshStandardMaterial({ color: 0x131519, roughness: 0.42, metalness: 0.22 });
  matCarbonDark.name = "Carbon_Dark";
  const matAlu = new THREE.MeshStandardMaterial({ color: 0xd6d8dc, roughness: 0.32, metalness: 0.78 });
  matAlu.name = "Alu";
  const matAluDark = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.35, metalness: 0.75 });
  matAluDark.name = "AluDark";
  const matMotor = new THREE.MeshStandardMaterial({ color: 0x252a31, roughness: 0.38, metalness: 0.28 });
  matMotor.name = "Motor";
  const matMotorBell = new THREE.MeshStandardMaterial({ color: 0x2f353f, roughness: 0.45, metalness: 0.2 });
  matMotorBell.name = "MotorBell";
  const matProp = new THREE.MeshStandardMaterial({ color: 0x0d0f12, roughness: 0.52, metalness: 0.05 });
  matProp.name = "Prop";
  const matAccent = new THREE.MeshStandardMaterial({ color: accent, emissive: accent.clone(), emissiveIntensity: 0.6, roughness: 0.5 });
  matAccent.name = "Accent_" + accent.getHexString();
  const matBattery = new THREE.MeshStandardMaterial({ color: 0x252830, roughness: 0.48, metalness: 0.12 });
  matBattery.name = "Battery";
  const matCamera = new THREE.MeshStandardMaterial({ color: 0x1c1f25, roughness: 0.35, metalness: 0.2 });
  matCamera.name = "Camera";
  const matGopro = new THREE.MeshStandardMaterial({ color: 0x0e1014, roughness: 0.5, metalness: 0.08 });
  matGopro.name = "GoPro";
  const matScrew = new THREE.MeshStandardMaterial({ color: 0xe8e8ea, metalness: 0.85, roughness: 0.22 });
  matScrew.name = "Screw";

  const drone = new THREE.Group();
  drone.name = "FPV_Freestyle_5in";

  // bottom plate (extruded shape)
  const shape = new THREE.Shape();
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
  const bottom = new THREE.Mesh(extrude, matCarbon);
  bottom.name = "BottomPlate";
  drone.add(bottom);

  // arms
  const armPositions = [
    { x: 1.95, z: 1.25, ang: Math.atan2(1.25, 1.95) },
    { x:-1.95, z: 1.25, ang: Math.atan2(1.25,-1.95) },
    { x: 1.95, z:-1.25, ang: Math.atan2(-1.25,1.95) },
    { x:-1.95, z:-1.25, ang: Math.atan2(-1.25,-1.95) },
  ];
  armPositions.forEach(ap => {
    const len = 1.95, w = 0.32;
    const geo = new THREE.BoxGeometry(len, 0.07, w);
    const arm = new THREE.Mesh(geo, matCarbonDark);
    arm.name = `Arm_${ap.x>0?'R':'L'}${ap.z>0?'F':'B'}`;
    const holder = new THREE.Group();
    holder.position.set(ap.x*0.52, 0.01, ap.z*0.62);
    holder.rotation.y = ap.ang;
    arm.position.x = len*0.36;
    const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.23,0.23,0.02,16), matAluDark);
    mount.position.x = len*0.82;
    mount.name = "MotorMount";
    // led strip
    const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(len*0.45,0.012,0.02), matAccent);
    ledStrip.position.set(len*0.35, 0.045, w*0.32);
    ledStrip.name = "LEDStrip";
    holder.add(arm, mount, ledStrip);
    drone.add(holder);
  });

  // top plate
  const topShape = new THREE.Shape();
  topShape.moveTo( 0.82, 0.55);
  topShape.quadraticCurveTo(0.9, 0.2, 0.62, -0.08);
  topShape.lineTo( 0.55, -0.38);
  topShape.quadraticCurveTo(0.18, -0.54, -0.18, -0.54);
  topShape.quadraticCurveTo(-0.55, -0.38, -0.62, -0.08);
  topShape.quadraticCurveTo(-0.9, 0.2, -0.82, 0.55);
  topShape.quadraticCurveTo(0, 0.82, 0.82, 0.55);
  const topGeo = new THREE.ExtrudeGeometry(topShape, { depth: 0.05, bevelEnabled:true, bevelThickness:0.008, bevelSize:0.008, bevelSegments:2 });
  topGeo.center();
  const topPlate = new THREE.Mesh(topGeo, matCarbon);
  topPlate.position.y = 0.50;
  topPlate.name = "TopPlate";
  drone.add(topPlate);

  // standoffs
  [ [0.58,0.42], [-0.58,0.42], [0.58,-0.28], [-0.58,-0.28] ].forEach(p=>{
    const h=0.46;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032,0.032,h,12), matAlu);
    post.position.set(p[0], h/2+0.03, p[1]);
    post.name = "Standoff";
    drone.add(post);
  });

  // FPV cam
  const fpvGroup = new THREE.Group();
  fpvGroup.position.set(0, 0.26, 0.62);
  const cageL = new THREE.Mesh(new THREE.BoxGeometry(0.04,0.28,0.12), matAluDark); cageL.position.set(-0.22,0,-0.02); cageL.name="Cage";
  const cageR = cageL.clone(); cageR.position.x=0.22;
  const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.28,0.22,0.16), matCamera); camBody.position.y=0.02; camBody.name="FPV_Body";
  const lensBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.11,0.11,0.08,24), new THREE.MeshStandardMaterial({color:0x111214})); lensBarrel.rotation.x=Math.PI/2; lensBarrel.position.set(0,0.02,0.10); lensBarrel.name="LensBarrel";
  fpvGroup.add(cageL,cageR,camBody,lensBarrel);
  fpvGroup.rotation.x=0.28;
  drone.add(fpvGroup);

  // GoPro
  const goproGroup = new THREE.Group(); goproGroup.position.set(0,0.62,0.22);
  const gBody = new THREE.Mesh(new THREE.BoxGeometry(0.62,0.36,0.34), matGopro); gBody.position.y=0.22; gBody.name="GoPro_Body";
  const gLens = new THREE.Mesh(new THREE.CylinderGeometry(0.065,0.065,0.03,20), new THREE.MeshStandardMaterial({color:0x0d0d0d})); gLens.rotation.x=Math.PI/2; gLens.position.set(0,0.22,0.22); gLens.name="GoPro_Lens";
  goproGroup.add(gBody,gLens);
  drone.add(goproGroup);

  // battery
  const bat = new THREE.Mesh(new THREE.BoxGeometry(0.86,0.42,0.42), matBattery); bat.position.set(0,-0.42,-0.12); bat.name="Battery";
  drone.add(bat);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.94,0.06,0.10), matAccent); strap.position.set(0,-0.44,-0.12); strap.name="Strap";
  drone.add(strap);

  // motors + props at arm tips
  armPositions.forEach((ap,i)=>{
    const dir = new THREE.Vector3(ap.x,0,ap.z).normalize();
    const tip = new THREE.Vector3(ap.x*0.52,0.02,ap.z*0.62).add(dir.clone().multiplyScalar(1.95*0.82));
    tip.y=0.06;
    const mGroup = new THREE.Group(); mGroup.position.copy(tip); mGroup.name=`Motor_${i+1}`;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.19,0.19,0.08,20), matMotor); base.name="Motor_Base";
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.185,0.185,0.16,20), matMotorBell); bell.position.y=0.09; bell.name="Motor_Bell";
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028,0.028,0.18,12), matAlu); shaft.position.y=0.18; shaft.name="Shaft";
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.042,0.042,0.03,6), matAccent); nut.position.y=0.26; nut.name="Nut";
    mGroup.add(base,bell,shaft,nut);

    const prop = new THREE.Group(); prop.position.y=0.28; prop.name=`Prop_${i+1}`;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,0.02,12), new THREE.MeshStandardMaterial({color:0x181a1f})); hub.name="Hub";
    prop.add(hub);
    for(let b=0;b<3;b++){
      const bladeGeo = new THREE.BoxGeometry(0.92,0.015,0.11);
      bladeGeo.translate(0.46,0,0);
      const blade = new THREE.Mesh(bladeGeo, matProp);
      blade.rotation.y=(b/3)*Math.PI*2;
      blade.rotation.z=0.18;
      blade.name=`Blade_${b+1}`;
      prop.add(blade);
    }
    mGroup.add(prop);
    drone.add(mGroup);
  });

  // antennas
  const vtx = new THREE.Mesh(new THREE.CylinderGeometry(0.014,0.014,0.55,10), new THREE.MeshStandardMaterial({color:0x111214})); vtx.position.set(0,0.56,-0.58); vtx.rotation.x=-0.15; vtx.name="VTX_Antenna";
  drone.add(vtx);

  // recenter for export: Roblox expects Y up, we keep as built (Y up) already
  return drone;
}

// build
const drone = buildDrone("#ff6a00");

// export OBJ
const objExporter = new OBJExporter();
const objText = objExporter.parse(drone);

// generate MTL with colors (same logic as browser)
const mats = new Map();
drone.traverse(o=>{
  if(o.isMesh && o.material){
    const m = Array.isArray(o.material)?o.material[0]:o.material;
    mats.set(m.name || m.uuid, m);
  }
});
let mtlText = "# FPV Freestyle 5in — materials for Blender / Roblox Studio\n";
mtlText += "# Generated: "+new Date().toISOString()+"\n";
mtlText += "# Units: meters (Blender) ~ studs (Roblox). Scale 1 unit = 0.3m recommended.\n";
for(const [key,m] of mats){
  const name = m.name || key.slice(0,8);
  const c = m.color || new THREE.Color(0xcccccc);
  mtlText += `\nnewmtl ${name}\n`;
  mtlText += `Kd ${c.r.toFixed(4)} ${c.g.toFixed(4)} ${c.b.toFixed(4)}\n`;
  mtlText += `Ka ${(c.r*0.2).toFixed(4)} ${(c.g*0.2).toFixed(4)} ${(c.b*0.2).toFixed(4)}\n`;
  if(m.emissive && m.emissive.getHex()!==0){
    mtlText += `Ke ${m.emissive.r.toFixed(4)} ${m.emissive.g.toFixed(4)} ${m.emissive.b.toFixed(4)}\n`;
  } else mtlText += `Ke 0 0 0\n`;
  mtlText += `Ns 32\n`;
  mtlText += `d ${(m.opacity??1).toFixed(3)}\n`;
  mtlText += `illum 2\n`;
}

// ensure mtllib header
let outObj = objText;
if(!outObj.startsWith("mtllib")) outObj = "mtllib drone.mtl\n# FPV Freestyle 5in — FPV дрон трюковой\n# Export for Blender & Roblox Studio (с цветами)\n"+outObj;

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT,"drone.obj"), outObj, "utf8");
fs.writeFileSync(path.join(OUT,"drone.mtl"), mtlText, "utf8");
console.log("OBJ verts approx:", (outObj.match(/^v /gm)||[]).length, "faces", (outObj.match(/^f /gm)||[]).length);
console.log("MTL materials:", mats.size);
console.log("Wrote", path.join(OUT,"drone.obj"), Buffer.byteLength(outObj)/1024|0, "KB");
console.log("Wrote", path.join(OUT,"drone.mtl"));

// also write a tiny GLB stub info (real GLB will be exported from browser; this is fallback OBJ->GLB note)
fs.writeFileSync(path.join(OUT,"drone.glb.README.txt"), "Открой fpv-drone.html в браузере и нажми 'GLB / GLTF' — браузер сгенерирует полный drone.glb с текстурами карбона и PBR материалами.\nСтатичный OBJ+MTL уже готов и напрямую импортируется в Blender и Roblox Studio.\n", "utf8");
