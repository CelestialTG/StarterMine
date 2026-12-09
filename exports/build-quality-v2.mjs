import * as THREE from "../vendor/three.module.js";
import fs from "node:fs";
import { PNG } from "pngjs";

function buildQualityDrone(accentHex="#ff6a00") {
  const accent = new THREE.Color(accentHex);
  const drone = new THREE.Group(); drone.name="FPV_Pro_V2";

  // PBR materials tuned to be VISIBLE in Blender (not too dark)
  const matCarbon = new THREE.MeshStandardMaterial({ color: 0x2f333c, roughness:0.45, metalness:0.12 }); matCarbon.name="Carbon";
  const matCarbonDark = new THREE.MeshStandardMaterial({ color: 0x242830, roughness:0.55, metalness:0.10 }); matCarbonDark.name="Carbon_Dark";
  const matAlu = new THREE.MeshStandardMaterial({ color: 0xd0d4db, roughness:0.25, metalness:0.80 }); matAlu.name="Alu";
  const matAluDark = new THREE.MeshStandardMaterial({ color: 0xb0b6be, roughness:0.32, metalness:0.75 }); matAluDark.name="AluDark";
  const matMotor = new THREE.MeshStandardMaterial({ color: 0x2a3038, roughness:0.40, metalness:0.30 }); matMotor.name="Motor";
  const matMotorBell = new THREE.MeshStandardMaterial({ color: 0x343c46, roughness:0.50, metalness:0.28 }); matMotorBell.name="MotorBell";
  const matProp = new THREE.MeshStandardMaterial({ color: 0x1a1f24, roughness:0.35, metalness:0.05 }); matProp.name="Prop";
  const matPropTip = new THREE.MeshStandardMaterial({ color: accent.clone(), emissive: accent.clone(), emissiveIntensity:0.3, roughness:0.35 }); matPropTip.name="PropTip";
  const matAccent = new THREE.MeshStandardMaterial({ color: accent, emissive: accent.clone(), emissiveIntensity:0.8, roughness:0.35, metalness:0.05 }); matAccent.name="Accent";
  const matAccentDim = new THREE.MeshStandardMaterial({ color: accent.clone().multiplyScalar(0.6), roughness:0.50 }); matAccentDim.name="AccentDim";
  const matBattery = new THREE.MeshStandardMaterial({ color: 0x2e333e, roughness:0.55, metalness:0.06 }); matBattery.name="Battery";
  const matBatteryLabel = new THREE.MeshStandardMaterial({ color: 0xe8ebf0, roughness:0.80 }); matBatteryLabel.name="BatteryLabel";
  const matCamera = new THREE.MeshStandardMaterial({ color: 0x1e2128, roughness:0.35, metalness:0.15 }); matCamera.name="Camera";
  const matLens = new THREE.MeshStandardMaterial({ color: 0x0a0c0e, roughness:0.05, metalness:0.4 }); matLens.name="Lens";
  const matGoPro = new THREE.MeshStandardMaterial({ color: 0x14171c, roughness:0.40, metalness:0.08 }); matGoPro.name="GoPro";
  const matRubber = new THREE.MeshStandardMaterial({ color: 0x23272f, roughness:0.90, metalness:0.0 }); matRubber.name="Rubber";
  const matGold = new THREE.MeshStandardMaterial({ color: 0xffd23d, metalness:0.85, roughness:0.30 }); matGold.name="Gold";
  const matScrew = new THREE.MeshStandardMaterial({ color: 0xe0e4ea, metalness:0.88, roughness:0.20 }); matScrew.name="Screw";
  const matStack = new THREE.MeshStandardMaterial({ color: 0x12301a, roughness:0.60, emissive: new THREE.Color(0x0a1a0f), emissiveIntensity:0.08 }); matStack.name="Stack";
  const matEsc = new THREE.MeshStandardMaterial({ color: 0x1a2f4a, roughness:0.50 }); matEsc.name="ESC";
  const matWireRed = new THREE.MeshStandardMaterial({ color: 0xd12d2d, roughness:0.50 }); matWireRed.name="WireRed";
  const matWireBlk = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness:0.55 }); matWireBlk.name="WireBlack";

  // Frame plates - clean X, high bevel quality
  const shape = new THREE.Shape();
  shape.moveTo(1.06,0.44); shape.quadraticCurveTo(1.19,0.11,0.93,-0.17); shape.lineTo(0.63,-0.47); shape.lineTo(0.23,-0.71); shape.lineTo(-0.23,-0.71); shape.lineTo(-0.63,-0.47); shape.lineTo(-0.93,-0.17); shape.quadraticCurveTo(-1.19,0.11,-1.06,0.44); shape.lineTo(-0.79,0.79); shape.quadraticCurveTo(-0.29,0.96,0.29,0.96); shape.quadraticCurveTo(0.79,0.79,1.06,0.44);
  const botGeo = new THREE.ExtrudeGeometry(shape, { depth:0.065, bevelEnabled:true, bevelThickness:0.010, bevelSize:0.010, bevelSegments:3, curveSegments:12 });
  botGeo.center(); // center to align
  // Fix UVs: extrude already has UVs, ensure they are in 0-1
  botGeo.computeVertexNormals();
  const bottom = new THREE.Mesh(botGeo, matCarbon); bottom.name="BottomPlate"; drone.add(bottom);

  // Arms - tapered box with proper thickness
  const armPos = [
    {x:1.95,z: 1.25, ang: Math.atan2(1.25,1.95)},
    {x:-1.95,z:1.25, ang: Math.atan2(1.25,-1.95)},
    {x:1.95,z:-1.25, ang: Math.atan2(-1.25,1.95)},
    {x:-1.95,z:-1.25, ang: Math.atan2(-1.25,-1.95)},
  ];
  armPos.forEach(ap=>{
    const len=1.95, w=0.34;
    const geo=new THREE.BoxGeometry(len,0.075,w, 8,1,2);
    const pos=geo.attributes.position;
    for(let k=0;k<pos.count;k++){
      const x=pos.getX(k);
      const t=(x/(len/2)+1)/2; // 0 root 1 tip
      if(t>0.55){ const n=1-(t-0.55)*0.30; pos.setZ(k, pos.getZ(k)*n); }
    }
    pos.needsUpdate=true; geo.computeVertexNormals();
    const arm=new THREE.Mesh(geo, matCarbonDark); arm.name=`Arm_${ap.x>0?'R':'L'}${ap.z>0?'F':'B'}`;
    const holder=new THREE.Group(); holder.position.set(ap.x*0.52,0.015,ap.z*0.62); holder.rotation.y=ap.ang; arm.position.x=len*0.35;
    const mount=new THREE.Mesh(new THREE.CylinderGeometry(0.24,0.24,0.020,24), matAluDark); mount.position.x=len*0.80; mount.name="MotorMount";
    const led=new THREE.Mesh(new THREE.BoxGeometry(len*0.40,0.015,0.018), matAccent); led.position.set(len*0.32,0.052,w*0.26); led.name="LEDStrip";
    // bolts on arm
    for(let b=0;b<2;b++){
      const bolt=new THREE.Mesh(new THREE.CylinderGeometry(0.028,0.028,0.060,12), matScrew); bolt.position.set(0.18+b*0.45,0.02,0); bolt.name="ArmBolt";
      holder.add(bolt);
    }
    holder.add(arm,mount,led); drone.add(holder);
  });

  // Top plate
  const topShape=new THREE.Shape();
  topShape.moveTo(0.83,0.56); topShape.quadraticCurveTo(0.91,0.20,0.63,-0.08); topShape.lineTo(0.56,-0.38); topShape.quadraticCurveTo(0.19,-0.54,-0.19,-0.54); topShape.quadraticCurveTo(-0.56,-0.38,-0.63,-0.08); topShape.quadraticCurveTo(-0.91,0.20,-0.83,0.56); topShape.quadraticCurveTo(0,0.83,0.83,0.56);
  const topGeo=new THREE.ExtrudeGeometry(topShape,{depth:0.052, bevelEnabled:true, bevelThickness:0.009, bevelSize:0.009, bevelSegments:3, curveSegments:12}); topGeo.center(); topGeo.computeVertexNormals();
  const top=new THREE.Mesh(topGeo, matCarbon); top.position.y=0.50; top.name="TopPlate"; drone.add(top);
  const topAccent=new THREE.Mesh(new THREE.BoxGeometry(1.02,0.018,0.035), matAccentDim); topAccent.position.set(0,0.53,0.36); topAccent.name="TopAccent"; drone.add(topAccent);

  // Standoffs 4x + knurl
  [[0.58,0.42],[-0.58,0.42],[0.58,-0.28],[-0.58,-0.28]].forEach((p,i)=>{
    const h=0.46;
    const post=new THREE.Mesh(new THREE.CylinderGeometry(0.032,0.032,h,20), matAlu); post.position.set(p[0],h/2+0.035,p[1]); post.name=`Standoff_${i}`;
    for(let r=0;r<2;r++){ const ring=new THREE.Mesh(new THREE.TorusGeometry(0.034,0.006,8,14), matAluDark); ring.position.set(p[0],0.14+r*0.16,p[1]); ring.rotation.x=Math.PI/2; ring.name="Knurl"; drone.add(ring); }
    const cap1=new THREE.Mesh(new THREE.CylinderGeometry(0.052,0.052,0.012,16), matScrew); cap1.position.set(p[0],0.04,p[1]); cap1.name="StandoffCap";
    const cap2=cap1.clone(); cap2.position.set(p[0],h+0.035,p[1]);
    drone.add(post,cap1,cap2);
  });

  // Stack FC/ESC
  const stack=new THREE.Group(); stack.position.set(0,0.18,-0.02); stack.name="Stack";
  const fc=new THREE.Mesh(new THREE.BoxGeometry(0.42,0.038,0.42), matStack); fc.position.y=0.10; fc.name="FlightController";
  const chip=new THREE.Mesh(new THREE.BoxGeometry(0.090,0.018,0.090), new THREE.MeshStandardMaterial({color:0x0b0b0b})); chip.position.set(0.07,0.028,0.06); chip.name="MCU";
  const gyro=new THREE.Mesh(new THREE.BoxGeometry(0.055,0.015,0.055), new THREE.MeshStandardMaterial({color:0xcfcfd1})); gyro.position.set(-0.09,0.028,-0.05); gyro.name="Gyro";
  fc.add(chip,gyro);
  const esc=new THREE.Mesh(new THREE.BoxGeometry(0.45,0.030,0.45), matEsc); esc.position.y=0.015; esc.name="4in1_ESC";
  // ESC caps
  for(let i=0;i<4;i++){ const a=(i/4)*Math.PI*2; const c=new THREE.Mesh(new THREE.CylinderGeometry(0.032,0.032,0.028,12), new THREE.MeshStandardMaterial({color:0x2b2b2b})); c.position.set(Math.cos(a)*0.12,0.02,Math.sin(a)*0.12); c.name="Cap"; esc.add(c); }
  // wiring to arms
  armPos.forEach(ap=>{
    const dir=new THREE.Vector3(ap.x,0,ap.z).normalize();
    const s=new THREE.Vector3(dir.x*0.20,0.03,dir.z*0.18);
    const e=new THREE.Vector3(dir.x*0.70,0.04,dir.z*0.50);
    const mid=new THREE.Vector3(dir.x*0.44,0.07,dir.z*0.36);
    const curve=new THREE.CatmullRomCurve3([s,mid,e]);
    const tube=new THREE.Mesh(new THREE.TubeGeometry(curve,14,0.015,8,false), ap.x>0?matWireRed:matWireBlk); tube.name=`ESC_Wire_${ap.x>0?'R':'L'}${ap.z>0?'F':'B'}`;
    stack.add(tube);
  });
  stack.add(fc,esc); drone.add(stack);

  // FPV Camera
  const fpv=new THREE.Group(); fpv.position.set(0,0.26,0.64); fpv.rotation.x=0.28; fpv.name="FPV_Camera";
  const cageL=new THREE.Mesh(new THREE.BoxGeometry(0.045,0.32,0.14), matAluDark); cageL.position.set(-0.25,0,-0.02); cageL.name="FPV_Cage_L";
  const cageR=cageL.clone(); cageR.position.x=0.25; cageR.name="FPV_Cage_R";
  const body=new THREE.Mesh(new THREE.BoxGeometry(0.32,0.26,0.20), matCamera); body.position.y=0.02; body.name="FPV_Body";
  const barrel=new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.13,0.095,24), new THREE.MeshStandardMaterial({color:0x131417})); barrel.rotation.x=Math.PI/2; barrel.position.set(0,0.02,0.12); barrel.name="LensBarrel";
  const glass=new THREE.Mesh(new THREE.CylinderGeometry(0.10,0.10,0.016,24), matLens); glass.rotation.x=Math.PI/2; glass.position.set(0,0.02,0.165); glass.name="LensGlass";
  const nd=new THREE.Mesh(new THREE.TorusGeometry(0.108,0.015,10,20), matAccentDim); nd.position.set(0,0.02,0.145); nd.rotation.y=Math.PI/2; nd.name="ND_Filter";
  fpv.add(cageL,cageR,body,barrel,glass,nd); drone.add(fpv);

  // GoPro + TPU
  const gopro=new THREE.Group(); gopro.position.set(0,0.63,0.22); gopro.name="GoPro_Mount";
  const tpu=new THREE.Mesh(new THREE.BoxGeometry(0.62,0.07,0.48), matRubber); tpu.position.y=-0.02; tpu.name="TPU_Base";
  // dampers 4
  [[-0.24,-0.16],[0.24,-0.16],[-0.24,0.16],[0.24,0.16]].forEach(p=>{ const d=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.025,0.060,12), new THREE.MeshStandardMaterial({color:0x2e333b})); d.position.set(p[0],-0.03,p[1]); d.name="Damper"; tpu.add(d); });
  const gBody=new THREE.Mesh(new THREE.BoxGeometry(0.66,0.40,0.38), matGoPro); gBody.position.y=0.24; gBody.name="GoPro_Body";
  const gHousing=new THREE.Mesh(new THREE.BoxGeometry(0.20,0.20,0.09), new THREE.MeshStandardMaterial({color:0x0a0a0a})); gHousing.position.set(0,0.24,0.20); gHousing.name="GoPro_Housing";
  const gLens=new THREE.Mesh(new THREE.CylinderGeometry(0.072,0.072,0.036,20), matLens); gLens.rotation.x=Math.PI/2; gLens.position.set(0,0.24,0.245); gLens.name="GoPro_Lens";
  const gScreen=new THREE.Mesh(new THREE.PlaneGeometry(0.42,0.28), new THREE.MeshStandardMaterial({color:0x080a12})); gScreen.position.set(0,0.24,-0.191); gScreen.rotation.y=Math.PI; gScreen.name="GoPro_Screen";
  gopro.add(tpu,gBody,gHousing,gLens,gScreen); drone.add(gopro);

  // Battery
  const bat=new THREE.Mesh(new THREE.BoxGeometry(0.90,0.46,0.46), matBattery); bat.position.set(0,-0.44,-0.12); bat.name="Battery_6S";
  const batLabel=new THREE.Mesh(new THREE.PlaneGeometry(0.64,0.18), matBatteryLabel); batLabel.position.set(0,-0.44,0.231); batLabel.name="BatteryLabel";
  const strap=new THREE.Mesh(new THREE.BoxGeometry(0.98,0.07,0.12), new THREE.MeshStandardMaterial({color:0x0d0e10})); strap.position.set(0,-0.44,-0.12); strap.name="BatteryStrap";
  const strapAccent=new THREE.Mesh(new THREE.BoxGeometry(0.11,0.072,0.122), matAccent); strapAccent.position.set(0,-0.44,-0.12); strapAccent.name="StrapAccent";
  const buckle=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.09,0.16), matAlu); buckle.position.set(0.49,-0.44,0.08); buckle.name="Buckle";
  const xt60=new THREE.Mesh(new THREE.BoxGeometry(0.12,0.08,0.07), matGold); xt60.position.set(0.34,-0.30,0.10); xt60.name="XT60";
  drone.add(bat,batLabel,strap,strapAccent,buckle,xt60);
  const leadCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(0.34,-0.30,0.13), new THREE.Vector3(0.44,-0.22,0.06), new THREE.Vector3(0.36,-0.06,-0.10)]);
  const lead=new THREE.Mesh(new THREE.TubeGeometry(leadCurve,12,0.018,8,false), matWireRed); lead.name="BatteryLead_Red";
  const lead2=lead.clone(); lead2.position.y=-0.02; lead2.material=matWireBlk; lead2.name="BatteryLead_Black";
  drone.add(lead,lead2);

  // Motors 4x - detailed
  armPos.forEach((ap,i)=>{
    const dir=new THREE.Vector3(ap.x,0,ap.z).normalize();
    const tip=new THREE.Vector3(ap.x*0.52,0.02,ap.z*0.62).add(dir.clone().multiplyScalar(1.95*0.82)); tip.y=0.06;
    const m=new THREE.Group(); m.position.copy(tip); m.name=`Motor_${i+1}`;
    const base=new THREE.Mesh(new THREE.CylinderGeometry(0.205,0.205,0.09,24), matMotor); base.name="MotorBase";
    const winding=new THREE.Mesh(new THREE.TorusGeometry(0.138,0.022,10,20), new THREE.MeshStandardMaterial({color:0xb56a1f, roughness:0.45})); winding.rotation.x=Math.PI/2; winding.position.y=0.01; winding.name="Windings";
    const bellGroup=new THREE.Group(); bellGroup.name="Bell";
    const bell=new THREE.Mesh(new THREE.CylinderGeometry(0.200,0.200,0.18,24), matMotorBell); bell.position.y=0.10; bell.name="BellBody";
    for(let v=0;v<8;v++){ const vent=new THREE.Mesh(new THREE.BoxGeometry(0.034,0.075,0.018), new THREE.MeshStandardMaterial({color:0x080808})); const a=(v/8)*Math.PI*2; vent.position.set(Math.cos(a)*0.14,0.135,Math.sin(a)*0.14); vent.rotation.y=-a; vent.name="Vent"; bell.add(vent); }
    const shaft=new THREE.Mesh(new THREE.CylinderGeometry(0.032,0.032,0.20,16), matAlu); shaft.position.y=0.195; shaft.name="Shaft";
    const nut=new THREE.Mesh(new THREE.CylinderGeometry(0.047,0.047,0.034,6), matAccent); nut.position.y=0.285; nut.name="PropNut";
    bellGroup.add(bell,shaft,nut); m.add(base,winding,bellGroup);
    // Propeller
    const prop=new THREE.Group(); prop.position.y=0.305; prop.name=`Prop_${i+1}`;
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(0.068,0.068,0.024,16), new THREE.MeshStandardMaterial({color:0x1c1e23})); hub.name="Hub"; prop.add(hub);
    for(let b=0;b<3;b++){
      const bladeGeo=new THREE.BoxGeometry(0.96,0.020,0.13,6,1,2);
      const pa=bladeGeo.attributes.position;
      for(let k=0;k<pa.count;k++){ const x=pa.getX(k); if(x>0.22){ const t=(x-0.22)/0.74; pa.setZ(k, pa.getZ(k)*(1-t*0.50)); pa.setY(k, pa.getY(k)+ t*0.018*Math.sin(pa.getZ(k)*10)); } }
      pa.needsUpdate=true; bladeGeo.computeVertexNormals(); bladeGeo.translate(0.48,0,0);
      const blade=new THREE.Mesh(bladeGeo, matProp); blade.rotation.y=(b/3)*Math.PI*2; blade.rotation.z=0.20; blade.name=`Blade_${b+1}`;
      if(b===0){ const tipM=new THREE.Mesh(new THREE.BoxGeometry(0.20,0.021,0.06), matPropTip); tipM.position.set(0.86,0,0); tipM.name="TipAccent"; blade.add(tipM); }
      prop.add(blade);
    }
    m.add(prop); drone.add(m);
  });

  // Antennas VTX + RX
  const vtx=new THREE.Group(); vtx.position.set(0,0.26,-0.60); vtx.name="VTX";
  const vBase=new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.045,0.09,16), matAluDark); vBase.rotation.x=Math.PI/2; vBase.name="VTX_Base";
  const vCoax=new THREE.Mesh(new THREE.CylinderGeometry(0.015,0.015,0.58,14), new THREE.MeshStandardMaterial({color:0x18191c})); vCoax.position.set(0,0.34,0); vCoax.rotation.x=-0.13; vCoax.name="VTX_Antenna";
  for(let i=0;i<5;i++){ const lobe=new THREE.Mesh(new THREE.CylinderGeometry(0.038,0.038,0.015,14), new THREE.MeshStandardMaterial({color:i%2?0x111111:0xe6e6e6})); lobe.position.set(0,0.18+i*0.065,0); lobe.rotation.x=Math.PI/2; lobe.name=`Lobe_${i}`; vCoax.add(lobe); }
  vtx.add(vBase,vCoax); drone.add(vtx);
  const rx1=new THREE.Group(); rx1.position.set(0.32,-0.06,-0.40); rx1.name="RX_Antenna_L";
  const rxTube=new THREE.Mesh(new THREE.CylinderGeometry(0.0085,0.0085,0.70,10), new THREE.MeshStandardMaterial({color:0x1a1a1a})); rxTube.rotation.z=Math.PI/2.35; rxTube.name="RX_Tube";
  const rxTip=new THREE.Mesh(new THREE.CylinderGeometry(0.015,0.015,0.24,8), new THREE.MeshStandardMaterial({color:0x2a2a2a})); rxTip.position.set(0.35,0,0); rxTip.rotation.z=Math.PI/2; rxTip.name="RX_Tip";
  rx1.add(rxTube,rxTip); const rx2=rx1.clone(true); rx2.position.set(-0.32,-0.06,-0.40); rx2.rotation.y=Math.PI; rx2.name="RX_Antenna_R"; drone.add(rx1,rx2);

  // Rear buzzer+LED
  const rearLed=new THREE.Mesh(new THREE.SphereGeometry(0.022,12,12), matAccent); rearLed.position.set(0,0.36,-0.66); rearLed.name="RearLED";
  const buzzer=new THREE.Mesh(new THREE.CylinderGeometry(0.055,0.055,0.030,16), new THREE.MeshStandardMaterial({color:0x111111})); buzzer.position.set(0,0.28,-0.60); buzzer.name="Buzzer";
  drone.add(rearLed,buzzer);

  drone.updateMatrixWorld(true);
  return drone;
}

function makeCarbonTexture(size=2048){
  const png=new PNG({width:size,height:size});
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const idx=(size*y+x)*4;
    const step=24;
    const wx=Math.floor(x/step), wy=Math.floor(y/step);
    const weave=(wx+wy)%2;
    // carbon fiber twill
    const base = weave===0 ? 58 : 44;
    const highlight = (x%step===0 || y%step===0) ? 16 : 0;
    const v = base + highlight + (Math.random()*8 |0);
    png.data[idx]=v; png.data[idx+1]=v+1; png.data[idx+2]=v+3; png.data[idx+3]=255;
    // micro gloss streak
    if(y%6===0 && Math.random()>0.6){ png.data[idx]+=10; png.data[idx+1]+=10; }
  }
  return PNG.sync.write(png, {compressionLevel:6});
}
function makeBrushed(size=1024){
  const png=new PNG({width:size,height:size});
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const idx=(size*y+x)*4;
    const v = 172 + (Math.random()*10|0) + (y%4===0?6:0) + (Math.sin(x*0.08)*3|0);
    png.data[idx]=v; png.data[idx+1]=v; png.data[idx+2]=v+2; png.data[idx+3]=255;
  }
  return PNG.sync.write(png);
}

function buildGLB(drone){
  const meshes=[]; drone.traverse(o=>{ if(o.isMesh){ const g=o.geometry.clone(); g.applyMatrix4(o.matrixWorld); if(!g.attributes.normal) g.computeVertexNormals(); meshes.push({name:o.name||`m_${meshes.length}`, geometry:g, material:o.material}); } });
  const carbonBuf=makeCarbonTexture(2048);
  const brushedBuf=makeBrushed(1024);
  const images=[{name:"carbon", buffer:carbonBuf, mime:"image/png"}, {name:"brushed", buffer:brushedBuf, mime:"image/png"}];
  const json={ asset:{version:"2.0", generator:"FPV Pro V2"}, scene:0, scenes:[{name:"Scene", nodes:[]}], nodes:[], meshes:[], materials:[], accessors:[], bufferViews:[], buffers:[{byteLength:0}], samplers:[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}], textures:[], images:[] };
  const matMap=new Map();
  const matIdxFor=(mat)=>{
    const key=mat.name||mat.uuid; if(matMap.has(key)) return matMap.get(key);
    const c=mat.color||new THREE.Color(0xffffff); const em=mat.emissive||new THREE.Color(0);
    const idx=json.materials.length;
    const m={ name:mat.name||`Mat${idx}`, pbrMetallicRoughness:{ baseColorFactor:[c.r,c.g,c.b, mat.opacity??1], metallicFactor:mat.metalness??0, roughnessFactor:mat.roughness??0.55 }, doubleSided:true };
    if(em.getHex()!==0) m.emissiveFactor=[em.r,em.g,em.b];
    // assign textures
    if(mat.name && mat.name.toLowerCase().includes("carbon")) m.pbrMetallicRoughness.baseColorTexture={index:0};
    else if(mat.name && (mat.name.includes("Alu")||mat.name==="Screw")) m.pbrMetallicRoughness.baseColorTexture={index:1};
    json.materials.push(m); matMap.set(key,idx); return idx;
  };
  const bins=[]; let off=0;
  function addView(data,target){
    const len=data.byteLength; const view={buffer:0,byteOffset:off,byteLength:len,target}; json.bufferViews.push(view); bins.push(Buffer.from(data)); const idx=json.bufferViews.length-1; off+=len; const pad=(4-(len%4))%4; if(pad){ bins.push(Buffer.alloc(pad)); off+=pad; } return idx;
  }
  const infos=[];
  for(const m of meshes){
    const g=m.geometry; const pos=g.attributes.position; if(!pos) continue; const nor=g.attributes.normal; const idx=g.index;
    const posArr=new Float32Array(pos.array); const posView=addView(new Uint8Array(posArr.buffer, posArr.byteOffset, posArr.byteLength),34962); g.computeBoundingBox(); const min=[g.boundingBox.min.x,g.boundingBox.min.y,g.boundingBox.min.z]; const max=[g.boundingBox.max.x,g.boundingBox.max.y,g.boundingBox.max.z]; const pA={bufferView:posView,byteOffset:0,componentType:5126,count:pos.count,type:"VEC3",min,max}; const pIdx=json.accessors.length; json.accessors.push(pA);
    const norArr=new Float32Array(nor.array); const nView=addView(new Uint8Array(norArr.buffer, norArr.byteOffset, norArr.byteLength),34962); const nA={bufferView:nView,byteOffset:0,componentType:5126,count:nor.count,type:"VEC3"}; const nIdx=json.accessors.length; json.accessors.push(nA);
    let iIdx; if(idx){ const arr=idx.array; const maxI=Math.max(...arr); let comp, buf; if(maxI<65535){ const a=arr instanceof Uint16Array?arr:new Uint16Array(arr); comp=5123; buf=new Uint8Array(a.buffer, a.byteOffset, a.byteLength); } else { const a=arr instanceof Uint32Array?arr:new Uint32Array(arr); comp=5125; buf=new Uint8Array(a.buffer, a.byteOffset, a.byteLength); } const v=addView(buf,34963); const ac={bufferView:v,byteOffset:0,componentType:comp,count:idx.count,type:"SCALAR"}; iIdx=json.accessors.length; json.accessors.push(ac); }
    const mi=matIdxFor(m.material); infos.push({name:m.name,pIdx,nIdx,iIdx,mi});
  }
  for(let i=0;i<images.length;i++){ const img=images[i]; const v=addView(img.buffer,undefined); json.images.push({name:img.name,mimeType:img.mime,bufferView:v}); json.textures.push({sampler:0,source:i}); }
  for(const inf of infos){ const mi=json.meshes.length; json.meshes.push({name:inf.name, primitives:[{attributes:{POSITION:inf.pIdx,NORMAL:inf.nIdx}, indices:inf.iIdx, material:inf.mi, mode:4}]}); const ni=json.nodes.length; json.nodes.push({name:inf.name, mesh:mi}); json.scenes[0].nodes.push(ni); }
  const total=bins.reduce((a,b)=>a+b.length,0); json.buffers[0].byteLength=total;
  const jStr=JSON.stringify(json); const jBuf=Buffer.from(jStr,'utf8'); const jPad=(4-(jBuf.length%4))%4; const jPadded=Buffer.concat([jBuf,Buffer.alloc(jPad,0x20)]); const bin=Buffer.concat(bins); const tot=12+8+jPadded.length+8+bin.length; const h=Buffer.alloc(12); h.writeUInt32LE(0x46546C67,0); h.writeUInt32LE(2,4); h.writeUInt32LE(tot,8); const c0=Buffer.alloc(8); c0.writeUInt32LE(jPadded.length,0); c0.writeUInt32LE(0x4E4F534A,4); const c1=Buffer.alloc(8); c1.writeUInt32LE(bin.length,0); c1.writeUInt32LE(0x004E4942,4); return Buffer.concat([h,c0,jPadded,c1,bin]);
}

console.log("Building QUALITY V2...");
const pro=buildQualityDrone("#ff6a00");
const glb=buildGLB(pro);
fs.writeFileSync("exports/drone.glb", glb);
console.log(`Wrote drone.glb ${(glb.length/1024/1024).toFixed(2)} MB - ${pro.children.length} groups`);

const ultra=buildQualityDrone("#00d4ff");
const glb2=buildGLB(ultra);
fs.writeFileSync("exports/drone-ultra.glb", glb2);
console.log(`Wrote ultra ${(glb2.length/1024/1024).toFixed(2)} MB`);
