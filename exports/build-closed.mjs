import * as THREE from "../vendor/three.module.js";
import fs from "node:fs";
import { PNG } from "pngjs";

function buildClosedDrone(accentHex="#ff6a00") {
  const accent = new THREE.Color(accentHex);
  const drone = new THREE.Group(); drone.name="FPV_Closed_Body";

  const matCarbon = new THREE.MeshStandardMaterial({ color: 0x2f333c, roughness:0.45, metalness:0.12 }); matCarbon.name="Carbon";
  const matBody = new THREE.MeshStandardMaterial({ color: 0x242830, roughness:0.35, metalness:0.08 }); matBody.name="Body_Plastic";
  const matBodyAccent = new THREE.MeshStandardMaterial({ color: 0x1e242e, roughness:0.30, metalness:0.10 }); matBodyAccent.name="Body_Accent";
  const matAlu = new THREE.MeshStandardMaterial({ color: 0xd0d4db, roughness:0.25, metalness:0.80 }); matAlu.name="Alu";
  const matAluDark = new THREE.MeshStandardMaterial({ color: 0xb0b6be, roughness:0.32, metalness:0.75 }); matAluDark.name="AluDark";
  const matMotor = new THREE.MeshStandardMaterial({ color: 0x2a3038, roughness:0.40, metalness:0.30 }); matMotor.name="Motor";
  const matMotorBell = new THREE.MeshStandardMaterial({ color: 0x343c46, roughness:0.50, metalness:0.28 }); matMotorBell.name="MotorBell";
  const matProp = new THREE.MeshStandardMaterial({ color: 0x1a1f24, roughness:0.35, metalness:0.05 }); matProp.name="Prop";
  const matPropTip = new THREE.MeshStandardMaterial({ color: accent.clone(), emissive: accent.clone(), emissiveIntensity:0.3, roughness:0.35 }); matPropTip.name="PropTip";
  const matAccent = new THREE.MeshStandardMaterial({ color: accent, emissive: accent.clone(), emissiveIntensity:0.8, roughness:0.35, metalness:0.05 }); matAccent.name="Accent";
  const matAccentDim = new THREE.MeshStandardMaterial({ color: accent.clone().multiplyScalar(0.6), roughness:0.50 }); matAccentDim.name="AccentDim";
  const matBattery = new THREE.MeshStandardMaterial({ color: 0x2e333e, roughness:0.55, metalness:0.06 }); matBattery.name="Battery";
  const matCamera = new THREE.MeshStandardMaterial({ color: 0x1e2128, roughness:0.35, metalness:0.15 }); matCamera.name="Camera";
  const matLens = new THREE.MeshStandardMaterial({ color: 0x0a0c0e, roughness:0.05, metalness:0.4 }); matLens.name="Lens";
  const matGoPro = new THREE.MeshStandardMaterial({ color: 0x14171c, roughness:0.40, metalness:0.08 }); matGoPro.name="GoPro";
  const matRubber = new THREE.MeshStandardMaterial({ color: 0x23272f, roughness:0.90, metalness:0.0 }); matRubber.name="Rubber";
  const matGold = new THREE.MeshStandardMaterial({ color: 0xffd23d, metalness:0.85, roughness:0.30 }); matGold.name="Gold";
  const matScrew = new THREE.MeshStandardMaterial({ color: 0xe0e4ea, metalness:0.88, roughness:0.20 }); matScrew.name="Screw";
  const matGlass = new THREE.MeshStandardMaterial({ color: 0x0f141c, roughness:0.08, metalness:0.15, transparent:true, opacity:0.85 }); matGlass.name="Canopy_Glass";
  const matStack = new THREE.MeshStandardMaterial({ color: 0x12301a, roughness:0.60 }); matStack.name="Stack";

  // Bottom plate (thin carbon)
  const shape = new THREE.Shape();
  shape.moveTo(1.06,0.44); shape.quadraticCurveTo(1.19,0.11,0.93,-0.17); shape.lineTo(0.63,-0.47); shape.lineTo(0.23,-0.71); shape.lineTo(-0.23,-0.71); shape.lineTo(-0.63,-0.47); shape.lineTo(-0.93,-0.17); shape.quadraticCurveTo(-1.19,0.11,-1.06,0.44); shape.lineTo(-0.79,0.79); shape.quadraticCurveTo(-0.29,0.96,0.29,0.96); shape.quadraticCurveTo(0.79,0.79,1.06,0.44);
  const botGeo = new THREE.ExtrudeGeometry(shape, { depth:0.055, bevelEnabled:true, bevelThickness:0.008, bevelSize:0.008, bevelSegments:3, curveSegments:10 });
  botGeo.center(); botGeo.computeVertexNormals();
  const bottom = new THREE.Mesh(botGeo, matCarbon); bottom.name="BottomPlate"; drone.add(bottom);

  // Arms
  const armPos = [
    {x:1.95,z: 1.25, ang: Math.atan2(1.25,1.95)},
    {x:-1.95,z:1.25, ang: Math.atan2(1.25,-1.95)},
    {x:1.95,z:-1.25, ang: Math.atan2(-1.25,1.95)},
    {x:-1.95,z:-1.25, ang: Math.atan2(-1.25,-1.95)},
  ];
  armPos.forEach(ap=>{
    const len=1.95, w=0.34;
    const geo=new THREE.BoxGeometry(len,0.075,w, 8,1,2);
    const pos=geo.attributes.position; for(let k=0;k<pos.count;k++){ const x=pos.getX(k); const t=(x/(len/2)+1)/2; if(t>0.55){ const n=1-(t-0.55)*0.30; pos.setZ(k, pos.getZ(k)*n); } } pos.needsUpdate=true; geo.computeVertexNormals();
    const arm=new THREE.Mesh(geo, matCarbon); arm.name=`Arm_${ap.x>0?'R':'L'}${ap.z>0?'F':'B'}`;
    const holder=new THREE.Group(); holder.position.set(ap.x*0.52,0.015,ap.z*0.62); holder.rotation.y=ap.ang; arm.position.x=len*0.35;
    const mount=new THREE.Mesh(new THREE.CylinderGeometry(0.24,0.24,0.020,20), matAluDark); mount.position.x=len*0.80; mount.name="MotorMount";
    const led=new THREE.Mesh(new THREE.BoxGeometry(len*0.38,0.014,0.016), matAccent); led.position.set(len*0.32,0.048,w*0.26); led.name="LEDStrip";
    holder.add(arm,mount,led); drone.add(holder);
  });

  // === CLOSED BODY ===
  // Main fuselage - enclosed central body covering electronics (like TPU canopy + side panels)
  // Create using Box with bevel for aerodynamic look
  const bodyShape = new THREE.Shape();
  // Top view shape of closed body - rounded rectangle covering center 0.9 x 0.6
  bodyShape.moveTo(0.45, 0.30);
  bodyShape.quadraticCurveTo(0.45,0.10,0.35,-0.15);
  bodyShape.lineTo(0.15,-0.35);
  bodyShape.quadraticCurveTo(0,-0.40,-0.15,-0.35);
  bodyShape.lineTo(-0.35,-0.15);
  bodyShape.quadraticCurveTo(-0.45,0.10,-0.45,0.30);
  bodyShape.quadraticCurveTo(-0.45,0.42, -0.25,0.42);
  bodyShape.lineTo(0.25,0.42);
  bodyShape.quadraticCurveTo(0.45,0.42,0.45,0.30);
  
  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, { depth:0.18, bevelEnabled:true, bevelThickness:0.025, bevelSize:0.025, bevelSegments:4, curveSegments:12 });
  bodyGeo.center();
  // Move up to be on top of bottom plate
  bodyGeo.translate(0,0.22,0);
  bodyGeo.computeVertexNormals();
  const fuselage = new THREE.Mesh(bodyGeo, matBody); fuselage.name="Closed_Body_Main"; drone.add(fuselage);

  // Side accent stripe on body
  const stripeShape = new THREE.Shape();
  stripeShape.moveTo(0.42,0.28); stripeShape.lineTo(0.32,-0.12); stripeShape.lineTo(-0.32,-0.12); stripeShape.lineTo(-0.42,0.28); stripeShape.quadraticCurveTo(0,0.32,0.42,0.28);
  const stripeGeo = new THREE.ExtrudeGeometry(stripeShape, { depth:0.015, bevelEnabled:true, bevelThickness:0.005, bevelSize:0.005, bevelSegments:2 });
  stripeGeo.center(); stripeGeo.translate(0,0.28,0);
  const stripe = new THREE.Mesh(stripeGeo, matAccent); stripe.name="Body_Stripe"; drone.add(stripe);

  // Canopy windshield - sloped front glass
  const canopyShape = new THREE.Shape();
  canopyShape.moveTo(-0.18, -0.12);
  canopyShape.lineTo(0.18, -0.12);
  canopyShape.lineTo(0.16, 0.12);
  canopyShape.lineTo(-0.16, 0.12);
  canopyShape.quadraticCurveTo(-0.18,0, -0.18,-0.12);
  const canopyGeo = new THREE.ExtrudeGeometry(canopyShape, { depth:0.22, bevelEnabled:true, bevelThickness:0.015, bevelSize:0.015, bevelSegments:3 });
  canopyGeo.center(); 
  // Rotate to slope
  canopyGeo.rotateX(Math.PI*0.18);
  canopyGeo.translate(0,0.35,0.28);
  canopyGeo.computeVertexNormals();
  const canopy = new THREE.Mesh(canopyGeo, matBodyAccent); canopy.name="Canopy"; drone.add(canopy);

  // Windshield glass
  const glassGeo = new THREE.PlaneGeometry(0.36,0.18);
  const glass = new THREE.Mesh(glassGeo, matGlass); glass.position.set(0,0.38,0.42); glass.rotation.x= Math.PI*0.35; glass.name="Windshield_Glass"; drone.add(glass);

  // Top air vent (grille) - 3 slats
  for(let i=0;i<3;i++){
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.50,0.008,0.015), new THREE.MeshStandardMaterial({color:0x0a0a0a, roughness:0.8})); slat.position.set(0,0.32+i*0.025, -0.05); slat.name=`VentSlat_${i}`; drone.add(slat);
  }

  // Side air intakes (NACA ducts look)
  [-1,1].forEach(side=>{
    const duct = new THREE.Mesh(new THREE.BoxGeometry(0.08,0.06,0.12), new THREE.MeshStandardMaterial({color:0x0d0d0d})); duct.position.set(side*0.32,0.22,0.05); duct.rotation.y=side*0.3; duct.name=`SideDuct_${side>0?'R':'L'}`; drone.add(duct);
  });

  // === INTERNAL ELECTRONICS (visible through vents but protected) ===
  const stack=new THREE.Group(); stack.position.set(0,0.16,-0.02); stack.name="Stack";
  const fc=new THREE.Mesh(new THREE.BoxGeometry(0.42,0.035,0.42), matStack); fc.position.y=0.08; fc.name="FlightController"; stack.add(fc);
  drone.add(stack);

  // FPV Camera recessed in body front (not external cage)
  const fpvBody=new THREE.Mesh(new THREE.BoxGeometry(0.20,0.16,0.12), matCamera); fpvBody.position.set(0,0.26,0.58); fpvBody.name="FPV_Camera_Recessed";
  const fpvLens=new THREE.Mesh(new THREE.CylinderGeometry(0.10,0.10,0.08,20), matLens); fpvLens.rotation.x=Math.PI/2; fpvLens.position.set(0,0.26,0.66); fpvLens.name="FPV_Lens"; drone.add(fpvBody, fpvLens);

  // GoPro on top enclosed (integrated, not external TPU)
  const gopro=new THREE.Mesh(new THREE.BoxGeometry(0.52,0.30,0.32), matGoPro); gopro.position.set(0,0.52,0.10); gopro.name="GoPro_Hero"; drone.add(gopro);
  const gLens=new THREE.Mesh(new THREE.CylinderGeometry(0.065,0.065,0.04,16), matLens); gLens.rotation.x=Math.PI/2; gLens.position.set(0,0.52,0.28); gLens.name="GoPro_Lens_CLOSED"; drone.add(gLens);

  // Battery inside bay (rear, half visible) - enclosed battery door
  const bat=new THREE.Mesh(new THREE.BoxGeometry(0.70,0.30,0.38), matBattery); bat.position.set(0,-0.08,-0.22); bat.name="Battery_Bay"; drone.add(bat);
  const batDoor=new THREE.Mesh(new THREE.BoxGeometry(0.72,0.04,0.40), matCarbon); batDoor.position.set(0,-0.26,-0.22); batDoor.name="Battery_Door"; drone.add(batDoor);
  const batStrap=new THREE.Mesh(new THREE.BoxGeometry(0.74,0.06,0.10), matAccent); batStrap.position.set(0,-0.28,-0.22); batStrap.name="Battery_Strap_CLOSED"; drone.add(batStrap);

  // Standoffs hidden inside body (not visible, but keep for structure)
  [[0.38,0.28],[-0.38,0.28],[0.38,-0.15],[-0.38,-0.15]].forEach((p,i)=>{
    const h=0.36;
    const post=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.025,h,16), matAlu); post.position.set(p[0],h/2+0.04,p[1]); post.name=`Standoff_Hidden_${i}`; drone.add(post);
  });

  // Motors 4x
  armPos.forEach((ap,i)=>{
    const dir=new THREE.Vector3(ap.x,0,ap.z).normalize();
    const tip=new THREE.Vector3(ap.x*0.52,0.02,ap.z*0.62).add(dir.clone().multiplyScalar(1.95*0.82)); tip.y=0.06;
    const m=new THREE.Group(); m.position.copy(tip); m.name=`Motor_${i+1}`;
    const base=new THREE.Mesh(new THREE.CylinderGeometry(0.205,0.205,0.085,20), matMotor); base.name="MotorBase";
    const bell=new THREE.Mesh(new THREE.CylinderGeometry(0.200,0.200,0.17,20), matMotorBell); bell.position.y=0.095; bell.name="Bell";
    for(let v=0;v<6;v++){ const vent=new THREE.Mesh(new THREE.BoxGeometry(0.032,0.060,0.016), new THREE.MeshStandardMaterial({color:0x080808})); const a=(v/6)*Math.PI*2; vent.position.set(Math.cos(a)*0.13,0.12,Math.sin(a)*0.13); vent.rotation.y=-a; bell.add(vent); }
    const shaft=new THREE.Mesh(new THREE.CylinderGeometry(0.032,0.032,0.18,12), matAlu); shaft.position.y=0.18; shaft.name="Shaft";
    const nut=new THREE.Mesh(new THREE.CylinderGeometry(0.047,0.047,0.032,6), matAccent); nut.position.y=0.27; nut.name="PropNut";
    m.add(base,bell,shaft,nut);
    const prop=new THREE.Group(); prop.position.y=0.295; prop.name=`Prop_${i+1}`;
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(0.065,0.065,0.022,12), new THREE.MeshStandardMaterial({color:0x1a1e23})); hub.name="Hub"; prop.add(hub);
    for(let b=0;b<3;b++){
      const bladeGeo=new THREE.BoxGeometry(0.94,0.018,0.12,6,1,1);
      const pa=bladeGeo.attributes.position; for(let k=0;k<pa.count;k++){ const x=pa.getX(k); if(x>0.20){ const t=(x-0.20)/0.74; pa.setZ(k, pa.getZ(k)*(1-t*0.50)); } } pa.needsUpdate=true; bladeGeo.computeVertexNormals(); bladeGeo.translate(0.47,0,0);
      const blade=new THREE.Mesh(bladeGeo, matProp); blade.rotation.y=(b/3)*Math.PI*2; blade.rotation.z=0.18; blade.name=`Blade_${b+1}`; prop.add(blade);
    }
    m.add(prop); drone.add(m);
  });

  // Antennas - now internal, only tips visible
  const vtx=new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.012,0.30,12), new THREE.MeshStandardMaterial({color:0x222222})); vtx.position.set(0,0.38,-0.40); vtx.rotation.x=-0.15; vtx.name="VTX_Antenna_Closed"; drone.add(vtx);

  drone.updateMatrixWorld(true);
  return drone;
}

function makeCarbonTexture(size=2048){
  const png=new PNG({width:size,height:size});
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const idx=(size*y+x)*4;
    const step=24; const wx=Math.floor(x/step), wy=Math.floor(y/step);
    const weave=(wx+wy)%2; const base=weave===0?62:46; const v=base + (Math.random()*8|0) + (x%step===0||y%step===0?12:0);
    png.data[idx]=v; png.data[idx+1]=v+1; png.data[idx+2]=v+3; png.data[idx+3]=255;
  }
  return PNG.sync.write(png, {compressionLevel:6});
}
function makeBrushed(size=1024){
  const png=new PNG({width:size,height:size});
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const idx=(size*y+x)*4; const v=170 + (Math.random()*12|0) + (y%4===0?5:0);
    png.data[idx]=v; png.data[idx+1]=v; png.data[idx+2]=v+2; png.data[idx+3]=255;
  }
  return PNG.sync.write(png);
}
function buildGLB(drone){
  const meshes=[]; drone.traverse(o=>{ if(o.isMesh){ const g=o.geometry.clone(); g.applyMatrix4(o.matrixWorld); if(!g.attributes.normal) g.computeVertexNormals(); meshes.push({name:o.name||`m_${meshes.length}`, geometry:g, material:o.material}); } });
  const carbonBuf=makeCarbonTexture(2048); const brushedBuf=makeBrushed(1024);
  const images=[{name:"carbon", buffer:carbonBuf, mime:"image/png"}, {name:"brushed", buffer:brushedBuf, mime:"image/png"}];
  const json={ asset:{version:"2.0", generator:"FPV Closed V3"}, scene:0, scenes:[{name:"Scene", nodes:[]}], nodes:[], meshes:[], materials:[], accessors:[], bufferViews:[], buffers:[{byteLength:0}], samplers:[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}], textures:[], images:[] };
  const matMap=new Map();
  const matIdxFor=(mat)=>{ const key=mat.name||mat.uuid; if(matMap.has(key)) return matMap.get(key); const c=mat.color||new THREE.Color(0xffffff); const em=mat.emissive||new THREE.Color(0); const idx=json.materials.length; const m={ name:mat.name||`Mat${idx}`, pbrMetallicRoughness:{ baseColorFactor:[c.r,c.g,c.b, mat.opacity??1], metallicFactor:mat.metalness??0, roughnessFactor:mat.roughness??0.5 }, doubleSided:true }; if(em.getHex()!==0) m.emissiveFactor=[em.r,em.g,em.b]; if(mat.name && mat.name.toLowerCase().includes("carbon")) m.pbrMetallicRoughness.baseColorTexture={index:0}; else if(mat.name && (mat.name.includes("Alu")||mat.name==="Screw")) m.pbrMetallicRoughness.baseColorTexture={index:1}; json.materials.push(m); matMap.set(key,idx); return idx; };
  const bins=[]; let off=0;
  function addView(data,target){ const len=data.byteLength; const view={buffer:0,byteOffset:off,byteLength:len,target}; json.bufferViews.push(view); bins.push(Buffer.from(data)); const idx=json.bufferViews.length-1; off+=len; const pad=(4-(len%4))%4; if(pad){ bins.push(Buffer.alloc(pad)); off+=pad; } return idx; }
  const infos=[];
  for(const m of meshes){
    const g=m.geometry; const pos=g.attributes.position; if(!pos) continue; const nor=g.attributes.normal; const idx=g.index;
    const posArr=new Float32Array(pos.array); const posView=addView(new Uint8Array(posArr.buffer, posArr.byteOffset, posArr.byteLength),34962); g.computeBoundingBox(); const min=[g.boundingBox.min.x,g.boundingBox.min.y,g.boundingBox.min.z]; const max=[g.boundingBox.max.x,g.boundingBox.max.y,g.boundingBox.max.z]; const pA={bufferView:posView,byteOffset:0,componentType:5126,count:pos.count,type:"VEC3",min,max}; const pIdx=json.accessors.length; json.accessors.push(pA);
    const norArr=new Float32Array(nor.array); const nView=addView(new Uint8Array(norArr.buffer, norArr.byteOffset, norArr.byteLength),34962); const nA={bufferView:nView,byteOffset:0,componentType:5126,count:nor.count,type:"VEC3"}; const nIdx=json.accessors.length; json.accessors.push(nA);
    let iIdx; if(idx){ const arr=idx.array; const maxI=Math.max(...arr); let comp, buf; if(maxI<65535){ const a=arr instanceof Uint16Array?arr:new Uint16Array(arr); comp=5123; buf=new Uint8Array(a.buffer,a.byteOffset,a.byteLength); } else { const a=arr instanceof Uint32Array?arr:new Uint32Array(arr); comp=5125; buf=new Uint8Array(a.buffer,a.byteOffset,a.byteLength); } const v=addView(buf,34963); const ac={bufferView:v,byteOffset:0,componentType:comp,count:idx.count,type:"SCALAR"}; iIdx=json.accessors.length; json.accessors.push(ac); }
    const mi=matIdxFor(m.material); infos.push({name:m.name,pIdx,nIdx,iIdx,mi});
  }
  for(let i=0;i<images.length;i++){ const img=images[i]; const v=addView(img.buffer,undefined); json.images.push({name:img.name,mimeType:img.mime,bufferView:v}); json.textures.push({sampler:0,source:i}); }
  for(const inf of infos){ const mi=json.meshes.length; json.meshes.push({name:inf.name, primitives:[{attributes:{POSITION:inf.pIdx,NORMAL:inf.nIdx}, indices:inf.iIdx, material:inf.mi, mode:4}]}); const ni=json.nodes.length; json.nodes.push({name:inf.name, mesh:mi}); json.scenes[0].nodes.push(ni); }
  const total=bins.reduce((a,b)=>a+b.length,0); json.buffers[0].byteLength=total;
  const jStr=JSON.stringify(json); const jBuf=Buffer.from(jStr,'utf8'); const jPad=(4-(jBuf.length%4))%4; const jPadded=Buffer.concat([jBuf,Buffer.alloc(jPad,0x20)]); const bin=Buffer.concat(bins); const tot=12+8+jPadded.length+8+bin.length; const h=Buffer.alloc(12); h.writeUInt32LE(0x46546C67,0); h.writeUInt32LE(2,4); h.writeUInt32LE(tot,8); const c0=Buffer.alloc(8); c0.writeUInt32LE(jPadded.length,0); c0.writeUInt32LE(0x4E4F534A,4); const c1=Buffer.alloc(8); c1.writeUInt32LE(bin.length,0); c1.writeUInt32LE(0x004E4942,4); return Buffer.concat([h,c0,jPadded,c1,bin]);
}

console.log("Building CLOSED body FPV...");
const closed=buildClosedDrone("#ff6a00");
const glb=buildGLB(closed);
fs.writeFileSync("exports/drone-closed.glb", glb);
console.log(`Wrote drone-closed.glb ${(glb.length/1024/1024).toFixed(2)} MB`);

// Also open version for comparison (previous quality)
console.log("Done closed body");
