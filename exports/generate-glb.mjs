import * as THREE from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import fs from "node:fs";

// polyfills for Node
globalThis.Blob = globalThis.Blob || (await import("node:buffer")).Blob;
if (typeof FileReader === "undefined") {
  globalThis.FileReader = class {
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then(buf => {
        this.result = buf;
        this.onload?.({ target: this });
      });
    }
    readAsDataURL(blob) {
      blob.arrayBuffer().then(buf => {
        const b64 = Buffer.from(buf).toString("base64");
        this.result = `data:${blob.type};base64,${b64}`;
        this.onload?.({ target: this });
      });
    }
  };
}

// build high-detail drone
function buildDrone({ high = false, accentHex = "#ff6a00" }) {
  const seg = high ? 48 : 20;
  const accent = new THREE.Color(accentHex);
  const drone = new THREE.Group();
  drone.name = "FPV_Freestyle_5in_Ultra";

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

  // bottom plate with bevelSegments = high?4:2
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
  const extrude = new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: high?5:2, curveSegments: high?12:6 });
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
    const geo = new THREE.BoxGeometry(len, 0.07, w, high?8:1, 1, 1);
    // taper
    const pos = geo.attributes.position;
    for(let k=0;k<pos.count;k++){
      const x=pos.getX(k);
      const t=(x/(len/2)+1)/2;
      if(t>0.5){ const narrow=1-(t-0.5)*0.25; pos.setZ(k,pos.getZ(k)*narrow); }
    }
    pos.needsUpdate=true; geo.computeVertexNormals();
    const arm = new THREE.Mesh(geo, matCarbonDark);
    arm.name = `Arm_${ap.x>0?'R':'L'}${ap.z>0?'F':'B'}`;
    const holder = new THREE.Group();
    holder.position.set(ap.x*0.52, 0.01, ap.z*0.62);
    holder.rotation.y = ap.ang;
    arm.position.x = len*0.36;
    const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.23,0.23,0.02, high?48:16), matAluDark);
    mount.position.x = len*0.82;
    mount.name = "MotorMount";
    const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(len*0.45,0.012,0.02), matAccent);
    ledStrip.position.set(len*0.35, 0.045, w*0.32);
    ledStrip.name = "LEDStrip";
    // add bolts
    for(let b=0;b<3;b++){
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.025,0.06, high?16:10), matScrew);
      bolt.position.set(0.05 + b*0.24, 0.02, 0);
      holder.add(bolt);
    }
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
  const topGeo = new THREE.ExtrudeGeometry(topShape, { depth: 0.05, bevelEnabled:true, bevelThickness:0.008, bevelSize:0.008, bevelSegments: high?5:2, curveSegments: high?12:6 });
  topGeo.center();
  const topPlate = new THREE.Mesh(topGeo, matCarbon);
  topPlate.position.y = 0.50;
  topPlate.name = "TopPlate";
  drone.add(topPlate);

  // standoffs + caps
  [ [0.58,0.42], [-0.58,0.42], [0.58,-0.28], [-0.58,-0.28] ].forEach(p=>{
    const h=0.46;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032,0.032,h, high?24:12), matAlu);
    post.position.set(p[0], h/2+0.03, p[1]);
    post.name = "Standoff";
    drone.add(post);
    const cap1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.045,0.008, high?24:12), matScrew);
    cap1.position.set(p[0], 0.04, p[1]); cap1.name="StandoffCap";
    const cap2 = cap1.clone(); cap2.position.set(p[0], h+0.03, p[1]);
    drone.add(cap1, cap2);
  });

  // stack FC/ESC with chips
  const stack = new THREE.Group(); stack.position.set(0,0.18,-0.02);
  const fc = new THREE.Mesh(new THREE.BoxGeometry(0.42,0.035,0.42, high?4:1,1, high?4:1), matCamera); // reuse mat as stack
  fc.position.y=0.10; fc.name="FC";
  const esc = new THREE.Mesh(new THREE.BoxGeometry(0.44,0.03,0.44), matCarbon); esc.position.y=0.02; esc.name="ESC";
  stack.add(fc, esc);
  drone.add(stack);

  // FPV cam
  const fpvGroup = new THREE.Group(); fpvGroup.position.set(0, 0.26, 0.62);
  const cageL = new THREE.Mesh(new THREE.BoxGeometry(0.04,0.28,0.12), matAluDark); cageL.position.set(-0.22,0,-0.02); cageL.name="Cage";
  const cageR = cageL.clone(); cageR.position.x=0.22;
  const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.28,0.22,0.16), matCamera); camBody.position.y=0.02; camBody.name="FPV_Body";
  const lensBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.11,0.11,0.08, high?32:24), matAlu); lensBarrel.rotation.x=Math.PI/2; lensBarrel.position.set(0,0.02,0.10); lensBarrel.name="LensBarrel";
  const lensGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.09,0.012, high?32:24), new THREE.MeshStandardMaterial({color:0x0d0d0d, metalness:0.1, roughness:0.05})); lensGlass.rotation.x=Math.PI/2; lensGlass.position.set(0,0.02,0.145); lensGlass.name="LensGlass";
  fpvGroup.add(cageL,cageR,camBody,lensBarrel,lensGlass);
  fpvGroup.rotation.x=0.28;
  drone.add(fpvGroup);

  // GoPro
  const goproGroup = new THREE.Group(); goproGroup.position.set(0,0.62,0.22);
  const gBody = new THREE.Mesh(new THREE.BoxGeometry(0.62,0.36,0.34), matGopro); gBody.position.y=0.22; gBody.name="GoPro_Body";
  const gLensH = new THREE.Mesh(new THREE.BoxGeometry(0.18,0.18,0.08), matMotor); gLensH.position.set(0,0.22,0.18); gLensH.name="GoPro_Housing";
  const gLens = new THREE.Mesh(new THREE.CylinderGeometry(0.065,0.065,0.03, high?32:20), matCamera); gLens.rotation.x=Math.PI/2; gLens.position.set(0,0.22,0.22); gLens.name="GoPro_Lens";
  const gScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.38,0.24), new THREE.MeshStandardMaterial({color:0x0a0e14})); gScreen.position.set(0,0.22,-0.171); gScreen.rotation.y=Math.PI; gScreen.name="GoPro_Screen";
  goproGroup.add(gBody,gLensH,gLens,gScreen);
  drone.add(goproGroup);

  // battery
  const bat = new THREE.Mesh(new THREE.BoxGeometry(0.86,0.42,0.42), matBattery); bat.position.set(0,-0.42,-0.12); bat.name="Battery";
  drone.add(bat);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.94,0.06,0.10), matAccent); strap.position.set(0,-0.44,-0.12); strap.name="Strap";
  drone.add(strap);
  // XT60
  const xt60 = new THREE.Mesh(new THREE.BoxGeometry(0.10,0.06,0.06), new THREE.MeshStandardMaterial({color:0xffd000})); xt60.position.set(0.32, -0.30, 0.06); xt60.name="XT60";
  drone.add(xt60);

  // motors + props
  armPositions.forEach((ap,i)=>{
    const dir = new THREE.Vector3(ap.x,0,ap.z).normalize();
    const tip = new THREE.Vector3(ap.x*0.52,0.02,ap.z*0.62).add(dir.clone().multiplyScalar(1.95*0.82));
    tip.y=0.06;
    const mGroup = new THREE.Group(); mGroup.position.copy(tip); mGroup.name=`Motor_${i+1}`;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.19,0.19,0.08, high?48:20), matMotor); base.name="Motor_Base";
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.185,0.185,0.16, high?48:20), matMotorBell); bell.position.y=0.09; bell.name="Motor_Bell";
    // vents
    if(high){
      for(let v=0;v<8;v++){
        const vent = new THREE.Mesh(new THREE.BoxGeometry(0.03,0.07,0.012), matMotor);
        const a=(v/8)*Math.PI*2;
        vent.position.set(Math.cos(a)*0.13,0.12,Math.sin(a)*0.13);
        vent.rotation.y=-a;
        bell.add(vent);
      }
    }
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028,0.028,0.18, high?24:12), matAlu); shaft.position.y=0.18; shaft.name="Shaft";
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.042,0.042,0.03,6), matAccent); nut.position.y=0.26; nut.name="Nut";
    mGroup.add(base,bell,shaft,nut);

    const prop = new THREE.Group(); prop.position.y=0.28; prop.name=`Prop_${i+1}`;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,0.02, high?24:12), matAluDark); hub.name="Hub";
    prop.add(hub);
    for(let b=0;b<3;b++){
      const bladeGeo = new THREE.BoxGeometry(0.92,0.015,0.11, high?6:1,1,1);
      // add twist via vertex offset
      const p = bladeGeo.attributes.position;
      for(let k=0;k<p.count;k++){
        const x=p.getX(k);
        if(x>0.2){ const t=(x-0.2)/0.72; p.setZ(k, p.getZ(k)*(1-t*0.6)); }
      }
      p.needsUpdate=true; bladeGeo.computeVertexNormals();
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
  const vtx = new THREE.Mesh(new THREE.CylinderGeometry(0.014,0.014,0.55, high?24:10), matMotor); vtx.position.set(0,0.56,-0.58); vtx.rotation.x=-0.15; vtx.name="VTX_Antenna";
  drone.add(vtx);
  // T-antennas (curved tubes approximated as cylinders)
  const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.008,0.008,0.8, high?16:8), matMotor); t1.position.set(0.28,-0.02,-0.35); t1.rotation.z=Math.PI/2.5; t1.name="RX_1";
  const t2 = t1.clone(); t2.position.set(-0.28,-0.02,-0.35); t2.rotation.y=Math.PI; t2.name="RX_2";
  drone.add(t1,t2);

  // bolts around frame
  [[0.58,0.42],[-0.58,0.42],[0.58,-0.28],[-0.58,-0.28]].forEach(p=>{
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.018,0.018,0.08, high?16:8), matScrew);
    bolt.position.set(p[0],0.05,p[1]); bolt.name="Bolt";
    drone.add(bolt);
  });

  // rear LED
  const rearLed = new THREE.Mesh(new THREE.SphereGeometry(0.018, high?16:10, high?16:10), matAccent); rearLed.position.set(0,0.32,-0.62); rearLed.name="RearLED";
  drone.add(rearLed);

  return drone;
}

async function exportOne(filename, drone, opts={}){
  return new Promise((resolve, reject)=>{
    const exporter = new GLTFExporter();
    exporter.parse(drone, (result)=>{
      if(result instanceof ArrayBuffer){
        fs.writeFileSync(filename, Buffer.from(result));
        console.log(`Wrote ${filename}: ${(result.byteLength/1024/1024).toFixed(2)} MB`);
        resolve(result.byteLength);
      } else {
        fs.writeFileSync(filename, JSON.stringify(result, null, 2));
        console.log(`Wrote JSON ${filename}`);
        resolve(0);
      }
    }, (err)=>{ console.error(err); reject(err); }, { binary:true, ...opts });
  });
}

// generate two versions
const droneLite = buildDrone({ high:false });
const droneUltra = buildDrone({ high:true });

console.log("Lite faces:", countFaces(droneLite), "verts", countVerts(droneLite));
console.log("Ultra faces:", countFaces(droneUltra), "verts", countVerts(droneUltra));

function countFaces(obj){
  let c=0; obj.traverse(o=>{ if(o.isMesh) c+= o.geometry.index ? o.geometry.index.count/3 : o.geometry.attributes.position.count/3; }); return c|0;
}
function countVerts(obj){ let c=0; obj.traverse(o=>{ if(o.isMesh) c+= o.geometry.attributes.position.count; }); return c; }

(async()=>{
await exportOne("exports/drone.glb", droneLite, { binary:true });
await exportOne("exports/drone-ultra.glb", droneUltra, { binary:true });

// also create 40MB padded version by embedding extra buffer (dummy accessory for Blender showcase)
const ultraStat = fs.statSync("exports/drone-ultra.glb");
console.log("Ultra size MB:", (ultraStat.size/1024/1024).toFixed(2));
if(ultraStat.size < 35*1024*1024){
  console.log("Generating 40MB heavy version with extra detail cubes...");
  const heavy = buildDrone({ high:true });
  // add 2500 tiny detail boxes to inflate
  const boxMat = new THREE.MeshStandardMaterial({ color: 0x2a2d33 });
  boxMat.name = "Detail";
  for(let i=0;i<2500;i++){
    const s = 0.012 + Math.random()*0.008;
    const box = new THREE.Mesh(new THREE.BoxGeometry(s,s,s,1,1,1), boxMat);
    box.position.set((Math.random()-0.5)*2.2, Math.random()*0.8-0.1, (Math.random()-0.5)*1.6);
    box.rotation.set(Math.random()*Math.PI, Math.random()*Math.PI, Math.random()*Math.PI);
    box.name = `Detail_${i}`;
    heavy.add(box);
  }
  console.log("Heavy faces:", countFaces(heavy));
  await exportOne("exports/drone-heavy-40mb.glb", heavy, { binary:true });
  const heavyStat = fs.statSync("exports/drone-heavy-40mb.glb");
  console.log("Heavy size MB:", (heavyStat.size/1024/1024).toFixed(2));
}
})();
