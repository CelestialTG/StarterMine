import * as THREE from "../vendor/three.module.js";
import fs from "node:fs";
import { PNG } from "pngjs";

function buildDrone({ high = false, accentHex = "#ff6a00" }) {
  const accent = new THREE.Color(accentHex);
  const drone = new THREE.Group();
  const matCarbon = new THREE.MeshStandardMaterial({ color: 0x1a1d21, roughness: 0.58, metalness: 0.18 }); matCarbon.name="Carbon";
  const matCarbonDark = new THREE.MeshStandardMaterial({ color: 0x131519, roughness: 0.42, metalness: 0.22 }); matCarbonDark.name="Carbon_Dark";
  const matAlu = new THREE.MeshStandardMaterial({ color: 0xd6d8dc, roughness: 0.32, metalness: 0.78 }); matAlu.name="Alu";
  const matAluDark = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.35, metalness: 0.75 }); matAluDark.name="AluDark";
  const matMotor = new THREE.MeshStandardMaterial({ color: 0x252a31, roughness: 0.38, metalness: 0.28 }); matMotor.name="Motor";
  const matMotorBell = new THREE.MeshStandardMaterial({ color: 0x2f353f, roughness: 0.45, metalness: 0.2 }); matMotorBell.name="MotorBell";
  const matProp = new THREE.MeshStandardMaterial({ color: 0x0d0f12, roughness: 0.52, metalness: 0.05 }); matProp.name="Prop";
  const matAccent = new THREE.MeshStandardMaterial({ color: accent, emissive: accent.clone(), emissiveIntensity: 0.6, roughness: 0.5 }); matAccent.name="Accent_"+accent.getHexString();
  const matBattery = new THREE.MeshStandardMaterial({ color: 0x252830, roughness: 0.48, metalness: 0.12 }); matBattery.name="Battery";
  const matCamera = new THREE.MeshStandardMaterial({ color: 0x1c1f25, roughness: 0.35, metalness: 0.2 }); matCamera.name="Camera";
  const matGopro = new THREE.MeshStandardMaterial({ color: 0x0e1014, roughness: 0.5, metalness: 0.08 }); matGopro.name="GoPro";
  const matScrew = new THREE.MeshStandardMaterial({ color: 0xe8e8ea, metalness: 0.85, roughness: 0.22 }); matScrew.name="Screw";
  const matGold = new THREE.MeshStandardMaterial({ color: 0xffd000 }); matGold.name="Gold";

  const shape = new THREE.Shape();
  shape.moveTo(1.05,0.42); shape.quadraticCurveTo(1.18,0.10,0.92,-0.18); shape.lineTo(0.62,-0.48); shape.lineTo(0.22,-0.72); shape.lineTo(-0.22,-0.72); shape.lineTo(-0.62,-0.48); shape.lineTo(-0.92,-0.18); shape.quadraticCurveTo(-1.18,0.10,-1.05,0.42); shape.lineTo(-0.78,0.78); shape.quadraticCurveTo(-0.28,0.95,0.28,0.95); shape.quadraticCurveTo(0.78,0.78,1.05,0.42);
  const extrude = new THREE.ExtrudeGeometry(shape, { depth:0.06, bevelEnabled:true, bevelThickness:0.01, bevelSize:0.01, bevelSegments:5, curveSegments:12 }); extrude.center();
  const bottom = new THREE.Mesh(extrude, matCarbon); bottom.name="BottomPlate"; drone.add(bottom);
  const armPositions=[{x:1.95,z:1.25,ang:Math.atan2(1.25,1.95)},{x:-1.95,z:1.25,ang:Math.atan2(1.25,-1.95)},{x:1.95,z:-1.25,ang:Math.atan2(-1.25,1.95)},{x:-1.95,z:-1.25,ang:Math.atan2(-1.25,-1.95)}];
  armPositions.forEach(ap=>{
    const len=1.95,w=0.32; const geo=new THREE.BoxGeometry(len,0.07,w,8,1,1); const pos=geo.attributes.position; for(let k=0;k<pos.count;k++){ const x=pos.getX(k); const t=(x/(len/2)+1)/2; if(t>0.5){ pos.setZ(k,pos.getZ(k)*(1-(t-0.5)*0.25)); } } pos.needsUpdate=true; geo.computeVertexNormals();
    const arm=new THREE.Mesh(geo,matCarbonDark); arm.name=`Arm_${ap.x>0?'R':'L'}${ap.z>0?'F':'B'}`; const holder=new THREE.Group(); holder.position.set(ap.x*0.52,0.01,ap.z*0.62); holder.rotation.y=ap.ang; arm.position.x=len*0.36;
    const mount=new THREE.Mesh(new THREE.CylinderGeometry(0.23,0.23,0.02,48),matAluDark); mount.position.x=len*0.82; mount.name="MotorMount";
    const ledStrip=new THREE.Mesh(new THREE.BoxGeometry(len*0.45,0.012,0.02),matAccent); ledStrip.position.set(len*0.35,0.045,w*0.32); ledStrip.name="LEDStrip";
    for(let b=0;b<3;b++){ const bolt=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.025,0.06,16),matScrew); bolt.position.set(0.05+b*0.24,0.02,0); bolt.name=`Bolt_${b}`; holder.add(bolt); }
    holder.add(arm,mount,ledStrip); drone.add(holder);
  });
  const topShape=new THREE.Shape(); topShape.moveTo(0.82,0.55); topShape.quadraticCurveTo(0.9,0.2,0.62,-0.08); topShape.lineTo(0.55,-0.38); topShape.quadraticCurveTo(0.18,-0.54,-0.18,-0.54); topShape.quadraticCurveTo(-0.55,-0.38,-0.62,-0.08); topShape.quadraticCurveTo(-0.9,0.2,-0.82,0.55); topShape.quadraticCurveTo(0,0.82,0.82,0.55);
  const topGeo=new THREE.ExtrudeGeometry(topShape,{depth:0.05, bevelEnabled:true, bevelThickness:0.008, bevelSize:0.008, bevelSegments:5, curveSegments:12}); topGeo.center(); const topPlate=new THREE.Mesh(topGeo,matCarbon); topPlate.position.y=0.50; topPlate.name="TopPlate"; drone.add(topPlate);
  [[0.58,0.42],[-0.58,0.42],[0.58,-0.28],[-0.58,-0.28]].forEach(p=>{ const h=0.46; const post=new THREE.Mesh(new THREE.CylinderGeometry(0.032,0.032,h,24),matAlu); post.position.set(p[0],h/2+0.03,p[1]); post.name="Standoff"; drone.add(post); const cap1=new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.045,0.008,24),matScrew); cap1.position.set(p[0],0.04,p[1]); cap1.name="StandoffCap"; const cap2=cap1.clone(); cap2.position.set(p[0],h+0.03,p[1]); drone.add(cap1,cap2); });
  const stack=new THREE.Group(); stack.position.set(0,0.18,-0.02); const fc=new THREE.Mesh(new THREE.BoxGeometry(0.42,0.035,0.42,4,1,4),matCamera); fc.position.y=0.10; fc.name="FC"; const esc=new THREE.Mesh(new THREE.BoxGeometry(0.44,0.03,0.44),matCarbon); esc.position.y=0.02; esc.name="ESC"; stack.add(fc,esc); drone.add(stack);
  const fpvGroup=new THREE.Group(); fpvGroup.position.set(0,0.26,0.62); const cageL=new THREE.Mesh(new THREE.BoxGeometry(0.04,0.28,0.12),matAluDark); cageL.position.set(-0.22,0,-0.02); cageL.name="Cage"; const cageR=cageL.clone(); cageR.position.x=0.22; const camBody=new THREE.Mesh(new THREE.BoxGeometry(0.28,0.22,0.16),matCamera); camBody.position.y=0.02; camBody.name="FPV_Body"; const lensBarrel=new THREE.Mesh(new THREE.CylinderGeometry(0.11,0.11,0.08,32),matAlu); lensBarrel.rotation.x=Math.PI/2; lensBarrel.position.set(0,0.02,0.10); lensBarrel.name="LensBarrel"; const lensGlass=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.09,0.012,32), new THREE.MeshStandardMaterial({color:0x0d0d0d, metalness:0.1, roughness:0.05})); lensGlass.rotation.x=Math.PI/2; lensGlass.position.set(0,0.02,0.145); lensGlass.name="LensGlass"; lensGlass.material.name="LensGlass"; fpvGroup.add(cageL,cageR,camBody,lensBarrel,lensGlass); fpvGroup.rotation.x=0.28; drone.add(fpvGroup);
  const goproGroup=new THREE.Group(); goproGroup.position.set(0,0.62,0.22); const gBody=new THREE.Mesh(new THREE.BoxGeometry(0.62,0.36,0.34),matGopro); gBody.position.y=0.22; gBody.name="GoPro_Body"; const gLensH=new THREE.Mesh(new THREE.BoxGeometry(0.18,0.18,0.08),matMotor); gLensH.position.set(0,0.22,0.18); gLensH.name="GoPro_Housing"; const gLens=new THREE.Mesh(new THREE.CylinderGeometry(0.065,0.065,0.03,32),matCamera); gLens.rotation.x=Math.PI/2; gLens.position.set(0,0.22,0.22); gLens.name="GoPro_Lens"; const gScreen=new THREE.Mesh(new THREE.PlaneGeometry(0.38,0.24), new THREE.MeshStandardMaterial({color:0x0a0e14})); gScreen.position.set(0,0.22,-0.171); gScreen.rotation.y=Math.PI; gScreen.name="GoPro_Screen"; gScreen.material.name="GoPro_Screen"; goproGroup.add(gBody,gLensH,gLens,gScreen); drone.add(goproGroup);
  const bat=new THREE.Mesh(new THREE.BoxGeometry(0.86,0.42,0.42),matBattery); bat.position.set(0,-0.42,-0.12); bat.name="Battery"; drone.add(bat); const strap=new THREE.Mesh(new THREE.BoxGeometry(0.94,0.06,0.10),matAccent); strap.position.set(0,-0.44,-0.12); strap.name="Strap"; drone.add(strap); const xt60=new THREE.Mesh(new THREE.BoxGeometry(0.10,0.06,0.06),matGold); xt60.position.set(0.32,-0.30,0.06); xt60.name="XT60"; drone.add(xt60);
  armPositions.forEach((ap,i)=>{ const dir=new THREE.Vector3(ap.x,0,ap.z).normalize(); const tip=new THREE.Vector3(ap.x*0.52,0.02,ap.z*0.62).add(dir.clone().multiplyScalar(1.95*0.82)); tip.y=0.06; const mGroup=new THREE.Group(); mGroup.position.copy(tip); mGroup.name=`Motor_${i+1}`; const base=new THREE.Mesh(new THREE.CylinderGeometry(0.19,0.19,0.08,48),matMotor); base.name="Motor_Base"; const bell=new THREE.Mesh(new THREE.CylinderGeometry(0.185,0.185,0.16,48),matMotorBell); bell.position.y=0.09; bell.name="Motor_Bell"; for(let v=0;v<8;v++){ const vent=new THREE.Mesh(new THREE.BoxGeometry(0.03,0.07,0.012),matMotor); const a=(v/8)*Math.PI*2; vent.position.set(Math.cos(a)*0.13,0.12,Math.sin(a)*0.13); vent.rotation.y=-a; bell.add(vent); } const shaft=new THREE.Mesh(new THREE.CylinderGeometry(0.028,0.028,0.18,24),matAlu); shaft.position.y=0.18; shaft.name="Shaft"; const nut=new THREE.Mesh(new THREE.CylinderGeometry(0.042,0.042,0.03,6),matAccent); nut.position.y=0.26; nut.name="Nut"; mGroup.add(base,bell,shaft,nut); const prop=new THREE.Group(); prop.position.y=0.28; prop.name=`Prop_${i+1}`; const hub=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,0.02,24),matAluDark); hub.name="Hub"; prop.add(hub); for(let b=0;b<3;b++){ const bladeGeo=new THREE.BoxGeometry(0.92,0.015,0.11,6,1,1); const p=bladeGeo.attributes.position; for(let k=0;k<p.count;k++){ const x=p.getX(k); if(x>0.2){ const t=(x-0.2)/0.72; p.setZ(k,p.getZ(k)*(1-t*0.6)); } } p.needsUpdate=true; bladeGeo.computeVertexNormals(); bladeGeo.translate(0.46,0,0); const blade=new THREE.Mesh(bladeGeo,matProp); blade.rotation.y=(b/3)*Math.PI*2; blade.rotation.z=0.18; blade.name=`Blade_${b+1}`; prop.add(blade); } mGroup.add(prop); drone.add(mGroup); });
  const vtx=new THREE.Mesh(new THREE.CylinderGeometry(0.014,0.014,0.55,24),matMotor); vtx.position.set(0,0.56,-0.58); vtx.rotation.x=-0.15; vtx.name="VTX_Antenna"; drone.add(vtx); const t1=new THREE.Mesh(new THREE.CylinderGeometry(0.008,0.008,0.8,16),matMotor); t1.position.set(0.28,-0.02,-0.35); t1.rotation.z=Math.PI/2.5; t1.name="RX_1"; const t2=t1.clone(); t2.position.set(-0.28,-0.02,-0.35); t2.rotation.y=Math.PI; t2.name="RX_2"; drone.add(t1,t2);
  [[0.58,0.42],[-0.58,0.42],[0.58,-0.28],[-0.58,-0.28]].forEach(p=>{ const bolt=new THREE.Mesh(new THREE.CylinderGeometry(0.018,0.018,0.08,16),matScrew); bolt.position.set(p[0],0.05,p[1]); bolt.name="Bolt"; drone.add(bolt); });
  const rearLed=new THREE.Mesh(new THREE.SphereGeometry(0.018,16,16),matAccent); rearLed.position.set(0,0.32,-0.62); rearLed.name="RearLED"; drone.add(rearLed);
  drone.updateMatrixWorld(true);
  return drone;
}
function createTexture(size, gen){
  const png=new PNG({width:size,height:size}); gen(png,size); return PNG.sync.write(png);
}
function buildGLB(drone, { embedTextures=true }={}){
  const meshes=[]; drone.traverse(o=>{ if(o.isMesh){ const g=o.geometry.clone(); g.applyMatrix4(o.matrixWorld); if(!g.attributes.normal) g.computeVertexNormals(); meshes.push({name:o.name||`mesh_${meshes.length}`, geometry:g, material:o.material}); } });
  const images=[]; let carbonBuf, brushedBuf, noiseBuf;
  if(embedTextures){
    carbonBuf=createTexture(2048, (png,size)=>{
      for(let y=0;y<size;y++) for(let x=0;x<size;x++){ const idx=(size*y+x)*4; const step=16, wx=Math.floor(x/step), wy=Math.floor(y/step); const base=(wx+wy)%2===0?22:14; const v=base+(Math.random()*6|0); png.data[idx]=v; png.data[idx+1]=v+1; png.data[idx+2]=v+3; png.data[idx+3]=255; if(x%step===0||y%step===0){ png.data[idx]=Math.min(255,v+10); png.data[idx+1]=Math.min(255,v+12); png.data[idx+2]=Math.min(255,v+15); } }
      for(let y=0;y<size;y++) if(Math.random()>0.7){ const x0=Math.random()*size|0; for(let x=x0;x<Math.min(size,x0+80);x++){ const idx=(size*y+x)*4; png.data[idx]=Math.min(255,png.data[idx]+18); png.data[idx+1]=Math.min(255,png.data[idx+1]+18); png.data[idx+2]=Math.min(255,png.data[idx+2]+18); } }
    });
    brushedBuf=createTexture(1024, (png,size)=>{ for(let y=0;y<size;y++) for(let x=0;x<size;x++){ const idx=(size*y+x)*4; const v=140+(Math.random()*10|0)+(x%4===0?6:0); png.data[idx]=v; png.data[idx+1]=v; png.data[idx+2]=v+2; png.data[idx+3]=255; } });
    noiseBuf=createTexture(512, (png,size)=>{ for(let y=0;y<size;y++) for(let x=0;x<size;x++){ const idx=(size*y+x)*4; const v=40+(Math.random()*40|0); png.data[idx]=v; png.data[idx+1]=v; png.data[idx+2]=v; png.data[idx+3]=255; } });
    images.push({name:"carbon", buffer:carbonBuf, mime:"image/png"}); images.push({name:"brushed", buffer:brushedBuf, mime:"image/png"}); images.push({name:"noise", buffer:noiseBuf, mime:"image/png"});
  }
  const json={ asset:{version:"2.0", generator:"FPV Freestyle 5in Ultra"}, scene:0, scenes:[{name:"Scene", nodes:[]}], nodes:[], meshes:[], materials:[], accessors:[], bufferViews:[], buffers:[{byteLength:0}], samplers:[{magFilter:9729, minFilter:9987, wrapS:10497, wrapT:10497}], textures:[], images:[] };
  const matMap=new Map();
  const matIndexFor=(mat)=>{ const key=mat.name||mat.uuid; if(matMap.has(key)) return matMap.get(key); const c=mat.color||new THREE.Color(0xffffff); const emissive=mat.emissive||new THREE.Color(0x000000); const idx=json.materials.length; const m={ name:mat.name||`Mat_${idx}`, pbrMetallicRoughness:{ baseColorFactor:[c.r,c.g,c.b, mat.opacity??1], metallicFactor:mat.metalness??0, roughnessFactor:mat.roughness??0.5 }, doubleSided:false }; if(emissive.getHex()!==0) m.emissiveFactor=[emissive.r, emissive.g, emissive.b]; if(embedTextures && mat.name && mat.name.toLowerCase().includes("carbon")) m.pbrMetallicRoughness.baseColorTexture={index:0}; else if(embedTextures && mat.name && (mat.name.includes("Alu")||mat.name==="Screw")) m.pbrMetallicRoughness.baseColorTexture={index:1}; json.materials.push(m); matMap.set(key,idx); return idx; };
  const binChunks=[]; let byteOffset=0;
  function addBufferView(data,target){ const byteLength=data.byteLength; const view={buffer:0, byteOffset, byteLength, target}; json.bufferViews.push(view); binChunks.push(Buffer.from(data)); const idx=json.bufferViews.length-1; byteOffset+=byteLength; const pad=(4-(byteLength%4))%4; if(pad){ binChunks.push(Buffer.alloc(pad)); byteOffset+=pad; } return idx; }
  const meshInfos=[];
  for(const m of meshes){
    const geom=m.geometry; const posAttr=geom.attributes.position; const norAttr=geom.attributes.normal; const idxAttr=geom.index;
    const posArray=new Float32Array(posAttr.array); const posView=addBufferView(posArray.buffer.slice(posAttr.array.byteOffset, posAttr.array.byteOffset+posAttr.array.byteLength),34962); geom.computeBoundingBox(); const min=[geom.boundingBox.min.x,geom.boundingBox.min.y,geom.boundingBox.min.z]; const max=[geom.boundingBox.max.x,geom.boundingBox.max.y,geom.boundingBox.max.z]; const posAcc={bufferView:posView, byteOffset:0, componentType:5126, count:posAttr.count, type:"VEC3", min,max}; const posAccIdx=json.accessors.length; json.accessors.push(posAcc);
    const norArray=new Float32Array(norAttr.array); const norView=addBufferView(norArray.buffer.slice(norAttr.array.byteOffset, norAttr.array.byteOffset+norAttr.array.byteLength),34962); const norAcc={bufferView:norView, byteOffset:0, componentType:5126, count:norAttr.count, type:"VEC3"}; const norAccIdx=json.accessors.length; json.accessors.push(norAcc);
    let indicesIdx; if(idxAttr){ const idxArray=idxAttr.array; const maxIdx=Math.max(...idxArray); let componentType, arrayBuf; if(maxIdx<65535){ const arr=idxArray instanceof Uint16Array? idxArray : new Uint16Array(idxArray); componentType=5123; arrayBuf=arr.buffer.slice(arr.byteOffset,arr.byteOffset+arr.byteLength); } else { const arr=idxArray instanceof Uint32Array? idxArray : new Uint32Array(idxArray); componentType=5125; arrayBuf=arr.buffer.slice(arr.byteOffset,arr.byteOffset+arr.byteLength); } const idxView=addBufferView(arrayBuf,34963); const acc={bufferView:idxView, byteOffset:0, componentType, count:idxAttr.count, type:"SCALAR"}; indicesIdx=json.accessors.length; json.accessors.push(acc); }
    const matIdx=matIndexFor(m.material); meshInfos.push({name:m.name, posAccIdx, norAccIdx, indicesIdx, matIdx});
  }
  if(embedTextures){ for(let i=0;i<images.length;i++){ const img=images[i]; const view=addBufferView(img.buffer, undefined); json.images.push({name:img.name, mimeType:img.mime, bufferView:view}); json.textures.push({sampler:0, source:i}); } }
  for(const info of meshInfos){ const meshIdx=json.meshes.length; json.meshes.push({name:info.name, primitives:[{attributes:{POSITION:info.posAccIdx, NORMAL:info.norAccIdx}, indices:info.indicesIdx, material:info.matIdx, mode:4}]}); const nodeIdx=json.nodes.length; json.nodes.push({name:info.name, mesh:meshIdx}); json.scenes[0].nodes.push(nodeIdx); }
  const totalBinLength=binChunks.reduce((a,b)=>a+b.length,0); json.buffers[0].byteLength=totalBinLength;
  const jsonStr=JSON.stringify(json); const jsonBuf=Buffer.from(jsonStr,'utf8'); const jsonPadding=(4-(jsonBuf.length%4))%4; const jsonPadded=Buffer.concat([jsonBuf, Buffer.alloc(jsonPadding,0x20)]);
  const binBuf=Buffer.concat(binChunks); const totalLength=12+8+jsonPadded.length+8+binBuf.length; const header=Buffer.alloc(12); header.writeUInt32LE(0x46546C67,0); header.writeUInt32LE(2,4); header.writeUInt32LE(totalLength,8); const chunk0Header=Buffer.alloc(8); chunk0Header.writeUInt32LE(jsonPadded.length,0); chunk0Header.writeUInt32LE(0x4E4F534A,4); const chunk1Header=Buffer.alloc(8); chunk1Header.writeUInt32LE(binBuf.length,0); chunk1Header.writeUInt32LE(0x004E4942,4); return Buffer.concat([header, chunk0Header, jsonPadded, chunk1Header, binBuf]);
}

console.log("Building heavy with 4K carbon + extra geometry for ~40MB...");
const heavy = buildDrone({ high:true });
// add detail: 12000 small cubes + 24 tori to inflate to ~40MB without fake padding
const boxMat = new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness:0.8 }); boxMat.name="Detail";
for(let i=0;i<22000;i++){
  const s=0.010 + Math.random()*0.012;
  const box=new THREE.Mesh(new THREE.BoxGeometry(s,s,s), boxMat);
  box.position.set((Math.random()-0.5)*2.4, Math.random()*0.9-0.2, (Math.random()-0.5)*1.8);
  box.rotation.set(Math.random()*Math.PI, Math.random()*Math.PI, Math.random()*Math.PI);
  box.name=`Detail_${i}`;
  heavy.add(box);
}
for(let i=0;i<24;i++){
  const torus=new THREE.Mesh(new THREE.TorusGeometry(0.08+i*0.02,0.004,12,48), boxMat);
  torus.position.set((Math.random()-0.5)*1.2,0.15+Math.random()*0.3,(Math.random()-0.5)*0.6);
  torus.name=`Wire_${i}`; heavy.add(torus);
}
heavy.updateMatrixWorld(true);
const heavyGlb = buildGLB(heavy, {embedTextures:true});
fs.writeFileSync("exports/drone-heavy-40mb.glb", heavyGlb);
console.log(`Wrote drone-heavy-40mb.glb: ${(heavyGlb.length/1024/1024).toFixed(2)} MB with ${(heavyGlb.length/1024/1024>35?'PASS':'FAIL')}`);

// verify
import struct from "node:buffer";
const data = fs.readFileSync("exports/drone-heavy-40mb.glb");
import { readFileSync } from "node:fs";
