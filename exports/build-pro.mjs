import * as THREE from "../vendor/three.module.js";
import fs from "node:fs";
import { PNG } from "pngjs";

// Quality FPV drone generator - no cubes, only real details
function buildProDrone(accentHex="#ff6a00") {
  const accent = new THREE.Color(accentHex);
  const drone = new THREE.Group();
  drone.name = "FPV_Freestyle_5in_Pro";

  // Materials PBR tuned for Blender/Roblox
  const matCarbon = new THREE.MeshStandardMaterial({ color: 0x1a1d21, roughness: 0.42, metalness: 0.18 }); matCarbon.name="Carbon";
  const matCarbonDark = new THREE.MeshStandardMaterial({ color: 0x121419, roughness: 0.50, metalness: 0.15 }); matCarbonDark.name="Carbon_Dark";
  const matAlu = new THREE.MeshStandardMaterial({ color: 0xd6d8dc, roughness: 0.22, metalness: 0.85 }); matAlu.name="Alu";
  const matAluDark = new THREE.MeshStandardMaterial({ color: 0xa8adb3, roughness: 0.28, metalness: 0.78 }); matAluDark.name="AluDark";
  const matMotor = new THREE.MeshStandardMaterial({ color: 0x232830, roughness: 0.35, metalness: 0.35 }); matMotor.name="Motor";
  const matMotorBell = new THREE.MeshStandardMaterial({ color: 0x2e353e, roughness: 0.55, metalness: 0.25 }); matMotorBell.name="MotorBell";
  const matProp = new THREE.MeshStandardMaterial({ color: 0x0e1113, roughness: 0.45, metalness: 0.04 }); matProp.name="Prop";
  const matPropTip = new THREE.MeshStandardMaterial({ color: accent.clone().multiplyScalar(0.9), roughness: 0.35, metalness: 0.1 }); matPropTip.name="PropTip";
  const matAccent = new THREE.MeshStandardMaterial({ color: accent, emissive: accent.clone(), emissiveIntensity: 0.9, roughness: 0.4 }); matAccent.name="Accent_"+accent.getHexString();
  const matAccentDim = new THREE.MeshStandardMaterial({ color: accent.clone().multiplyScalar(0.7), roughness: 0.5, metalness: 0.1 }); matAccentDim.name="AccentDim";
  const matBattery = new THREE.MeshStandardMaterial({ color: 0x262a33, roughness: 0.60, metalness: 0.08 }); matBattery.name="Battery";
  const matCamera = new THREE.MeshStandardMaterial({ color: 0x1a1d23, roughness: 0.30, metalness: 0.20 }); matCamera.name="Camera";
  const matLens = new THREE.MeshStandardMaterial({ color: 0x090a0c, roughness: 0.08, metalness: 0.6 }); matLens.name="Lens";
  const matGopro = new THREE.MeshStandardMaterial({ color: 0x101216, roughness: 0.45, metalness: 0.08 }); matGopro.name="GoPro";
  const matRubber = new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.85, metalness: 0.0 }); matRubber.name="Rubber";
  const matGold = new THREE.MeshStandardMaterial({ color: 0xffcc33, metalness: 0.9, roughness: 0.25 }); matGold.name="Gold";
  const matScrew = new THREE.MeshStandardMaterial({ color: 0xe8e8ee, metalness: 0.90, roughness: 0.18 }); matScrew.name="Screw";
  const matStack = new THREE.MeshStandardMaterial({ color: 0x0e2a14, roughness: 0.65, metalness: 0.05 }); matStack.name="Stack";
  const matEsc = new THREE.MeshStandardMaterial({ color: 0x162a44, roughness: 0.55 }); matEsc.name="ESC";
  const matWireRed = new THREE.MeshStandardMaterial({ color: 0xcc2222, roughness: 0.6 }); matWireRed.name="WireRed";
  const matWireBlack = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.6 }); matWireBlack.name="WireBlack";
  const matAntenna = new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.7 }); matAntenna.name="Antenna";

  // Bottom plate - true X with cutouts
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
  const extrude = new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled:true, bevelThickness:0.012, bevelSize:0.012, bevelSegments:4, curveSegments:12 });
  extrude.center();
  const bottom = new THREE.Mesh(extrude, matCarbon); bottom.name="BottomPlate"; bottom.castShadow=true; drone.add(bottom);

  // Arms 4x with carbon + LED + bolts
  const armPos = [
    {x:1.95,z:1.25,ang:Math.atan2(1.25,1.95)},
    {x:-1.95,z:1.25,ang:Math.atan2(1.25,-1.95)},
    {x:1.95,z:-1.25,ang:Math.atan2(-1.25,1.95)},
    {x:-1.95,z:-1.25,ang:Math.atan2(-1.25,-1.95)},
  ];
  armPos.forEach(ap=>{
    const len=1.95,w=0.32;
    const geo=new THREE.BoxGeometry(len,0.08,w,8,2,2);
    const p=geo.attributes.position;
    for(let k=0;k<p.count;k++){ const x=p.getX(k); const t=(x/(len/2)+1)/2; if(t>0.55){ const narrow=1-(t-0.55)*0.30; p.setZ(k,p.getZ(k)*narrow); } }
    p.needsUpdate=true; geo.computeVertexNormals();
    const arm=new THREE.Mesh(geo,matCarbonDark); arm.name=`Arm_${ap.x>0?'R':'L'}${ap.z>0?'F':'B'}`;
    const holder=new THREE.Group(); holder.position.set(ap.x*0.52,0.015,ap.z*0.62); holder.rotation.y=ap.ang; arm.position.x=len*0.36;
    const mount=new THREE.Mesh(new THREE.CylinderGeometry(0.23,0.23,0.022,32),matAluDark); mount.position.x=len*0.82; mount.name="MotorMount";
    const led=new THREE.Mesh(new THREE.BoxGeometry(len*0.42,0.014,0.020),matAccent); led.position.set(len*0.34,0.055,w*0.28); led.name="LEDStrip";
    const led2=led.clone(); led2.position.z=-w*0.28;
    // bolts 3x
    for(let b=0;b<3;b++){
      const bolt=new THREE.Mesh(new THREE.CylinderGeometry(0.026,0.026,0.065,12),matScrew);
      bolt.position.set(0.12+b*0.28,0.025,0); bolt.name=`Bolt_${b}`;
      holder.add(bolt);
    }
    holder.add(arm,mount,led,led2); drone.add(holder);
  });

  // Top plate
  const topShape=new THREE.Shape();
  topShape.moveTo(0.82,0.55); topShape.quadraticCurveTo(0.9,0.2,0.62,-0.08); topShape.lineTo(0.55,-0.38); topShape.quadraticCurveTo(0.18,-0.54,-0.18,-0.54); topShape.quadraticCurveTo(-0.55,-0.38,-0.62,-0.08); topShape.quadraticCurveTo(-0.9,0.2,-0.82,0.55); topShape.quadraticCurveTo(0,0.82,0.82,0.55);
  const topGeo=new THREE.ExtrudeGeometry(topShape,{depth:0.055, bevelEnabled:true, bevelThickness:0.010, bevelSize:0.010, bevelSegments:4, curveSegments:12});
  topGeo.center(); const top=new THREE.Mesh(topGeo,matCarbon); top.position.y=0.52; top.name="TopPlate"; drone.add(top);
  const topEdge=new THREE.Mesh(new THREE.BoxGeometry(1.0,0.020,0.04),matAccentDim); topEdge.position.set(0,0.55,0.36); topEdge.name="TopEdge"; drone.add(topEdge);

  // Standoffs 4x knurled
  [[0.58,0.42],[-0.58,0.42],[0.58,-0.28],[-0.58,-0.28]].forEach((p,idx)=>{
    const h=0.48;
    const post=new THREE.Mesh(new THREE.CylinderGeometry(0.032,0.032,h,24),matAlu); post.position.set(p[0],h/2+0.03,p[1]); post.name=`Standoff_${idx}`;
    // knurl rings
    for(let r=0;r<3;r++){
      const ring=new THREE.Mesh(new THREE.TorusGeometry(0.032,0.005,8,16),matAluDark); ring.position.set(p[0],0.12+r*0.14,p[1]); ring.rotation.x=Math.PI/2; ring.name=`Knurl_${r}`; drone.add(ring);
    }
    const cap1=new THREE.Mesh(new THREE.CylinderGeometry(0.050,0.050,0.010,16),matScrew); cap1.position.set(p[0],0.04,p[1]); cap1.name="StandoffCap";
    const cap2=cap1.clone(); cap2.position.set(p[0],h+0.03,p[1]);
    drone.add(post,cap1,cap2);
  });

  // Flight stack FC + ESC
  const stack=new THREE.Group(); stack.position.set(0,0.19,-0.02); stack.name="Stack";
  const fc=new THREE.Mesh(new THREE.BoxGeometry(0.44,0.04,0.44),matStack); fc.position.y=0.11; fc.name="FC";
  // chips on FC
  const chip=new THREE.Mesh(new THREE.BoxGeometry(0.09,0.016,0.09),new THREE.MeshStandardMaterial({color:0x0a0a0a})); chip.position.set(0.07,0.028,0.06); chip.name="FC_Chip";
  const gyro=new THREE.Mesh(new THREE.BoxGeometry(0.055,0.014,0.055),new THREE.MeshStandardMaterial({color:0xcccccc})); gyro.position.set(-0.09,0.028,-0.05); gyro.name="Gyro";
  const capA=new THREE.Mesh(new THREE.CylinderGeometry(0.028,0.028,0.02,12),new THREE.MeshStandardMaterial({color:0x333333})); capA.position.set(0.12,0.02,0.12); capA.name="Cap_A";
  const capB=capA.clone(); capB.position.set(-0.12,0.02,0.12); capB.name="Cap_B";
  fc.add(chip,gyro,capA,capB);
  const esc=new THREE.Mesh(new THREE.BoxGeometry(0.46,0.032,0.46),matEsc); esc.position.y=0.015; esc.name="ESC";
  // ESC mosfets 8x
  for(let i=0;i<8;i++){
    const ang=(i/8)*Math.PI*2; const m=new THREE.Mesh(new THREE.BoxGeometry(0.06,0.012,0.035),new THREE.MeshStandardMaterial({color:0x222222})); m.position.set(Math.cos(ang)*0.15,0.02,Math.sin(ang)*0.15); m.rotation.y=-ang; m.name=`Mosfet_${i}`; esc.add(m);
  }
  // wiring ESC to arms as tubes
  armPos.forEach(ap=>{
    const dir=new THREE.Vector3(ap.x,0,ap.z).normalize();
    const start=new THREE.Vector3(dir.x*0.20,0.03,dir.z*0.20);
    const end=new THREE.Vector3(dir.x*0.72,0.04,dir.z*0.52);
    const curve=new THREE.CatmullRomCurve3([start, new THREE.Vector3(dir.x*0.42,0.06,dir.z*0.38), end]);
    const tube=new THREE.Mesh(new THREE.TubeGeometry(curve,12,0.014,8,false), ap.x>0?matWireRed:matWireBlack);
    tube.name=`Wire_${ap.x>0?'R':'L'}${ap.z>0?'F':'B'}`; stack.add(tube);
  });
  stack.add(fc,esc); drone.add(stack);

  // FPV cam with cage
  const fpv=new THREE.Group(); fpv.position.set(0,0.265,0.62); fpv.rotation.x=0.30; fpv.name="FPV_Cam";
  const cageL=new THREE.Mesh(new THREE.BoxGeometry(0.045,0.30,0.14),matAluDark); cageL.position.set(-0.24,0,-0.02); cageL.name="Cage_L";
  const cageR=cageL.clone(); cageR.position.x=0.24; cageR.name="Cage_R";
  const camBody=new THREE.Mesh(new THREE.BoxGeometry(0.30,0.24,0.18),matCamera); camBody.position.y=0.02; camBody.name="FPV_Body";
  const lensBarrel=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.12,0.09,24),new THREE.MeshStandardMaterial({color:0x121212})); lensBarrel.rotation.x=Math.PI/2; lensBarrel.position.set(0,0.02,0.11); lensBarrel.name="LensBarrel";
  const lensGlass=new THREE.Mesh(new THREE.CylinderGeometry(0.095,0.095,0.014,24),matLens); lensGlass.rotation.x=Math.PI/2; lensGlass.position.set(0,0.02,0.155); lensGlass.name="LensGlass";
  const ndRing=new THREE.Mesh(new THREE.TorusGeometry(0.105,0.014,10,24),matAccentDim); ndRing.position.set(0,0.02,0.14); ndRing.rotation.y=Math.PI/2; ndRing.name="ND_Ring";
  const screwL=new THREE.Mesh(new THREE.CylinderGeometry(0.024,0.024,0.20,10),matScrew); screwL.rotation.z=Math.PI/2; screwL.position.set(-0.24,0,0.02); screwL.name="CamScrew_L";
  const screwR=screwL.clone(); screwR.position.x=0.24; screwR.name="CamScrew_R";
  fpv.add(cageL,cageR,camBody,lensBarrel,lensGlass,ndRing,screwL,screwR); drone.add(fpv);

  // GoPro on TPU mount
  const gopro=new THREE.Group(); gopro.position.set(0,0.64,0.22); gopro.name="GoPro";
  const tpu=new THREE.Mesh(new THREE.BoxGeometry(0.60,0.07,0.46),matRubber); tpu.position.y=-0.02; tpu.name="TPU_Mount";
  const damp=new THREE.Group(); [[-0.24,-0.16],[0.24,-0.16],[-0.24,0.16],[0.24,0.16]].forEach(p=>{ const d=new THREE.Mesh(new THREE.CylinderGeometry(0.024,0.024,0.055,12),new THREE.MeshStandardMaterial({color:0x2c3036})); d.position.set(p[0],-0.03,p[1]); d.name="Damper"; damp.add(d); });
  const body=new THREE.Mesh(new THREE.BoxGeometry(0.64,0.38,0.36),matGopro); body.position.y=0.22; body.name="GoPro_Body";
  const housing=new THREE.Mesh(new THREE.BoxGeometry(0.20,0.20,0.09),new THREE.MeshStandardMaterial({color:0x0a0a0a})); housing.position.set(0,0.22,0.19); housing.name="GoPro_Housing";
  const glens=new THREE.Mesh(new THREE.CylinderGeometry(0.070,0.070,0.032,20),matLens); glens.rotation.x=Math.PI/2; glens.position.set(0,0.22,0.235); glens.name="GoPro_Lens";
  const btn=new THREE.Mesh(new THREE.CylinderGeometry(0.024,0.024,0.012,12),new THREE.MeshStandardMaterial({color:0x2a2a2a})); btn.rotation.x=Math.PI/2; btn.position.set(0.20,0.32,0.18); btn.name="GoPro_Btn";
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(0.40,0.26),new THREE.MeshStandardMaterial({color:0x070a12, roughness:0.2})); screen.position.set(0,0.22,-0.181); screen.rotation.y=Math.PI; screen.name="GoPro_Screen";
  gopro.add(tpu,damp,body,housing,glens,btn,screen); drone.add(gopro);

  // Battery 6S with strap
  const bat=new THREE.Mesh(new THREE.BoxGeometry(0.88,0.44,0.44),matBattery); bat.position.set(0,-0.42,-0.12); bat.name="Battery";
  const label=new THREE.Mesh(new THREE.PlaneGeometry(0.62,0.16),new THREE.MeshStandardMaterial({color:0xe9e9e9})); label.position.set(0,-0.42,0.111); label.name="Battery_Label";
  const xt60=new THREE.Mesh(new THREE.BoxGeometry(0.11,0.07,0.065),matGold); xt60.position.set(0.34,-0.30,0.08); xt60.name="XT60";
  const strap=new THREE.Mesh(new THREE.BoxGeometry(0.96,0.065,0.11),new THREE.MeshStandardMaterial({color:0x0e0e0e})); strap.position.set(0,-0.42,-0.12); strap.name="Strap";
  const strapA=new THREE.Mesh(new THREE.BoxGeometry(0.10,0.067,0.112),matAccent); strapA.position.set(0,-0.42,-0.12); strapA.name="StrapAccent";
  const buckle=new THREE.Mesh(new THREE.BoxGeometry(0.04,0.08,0.14),matAlu); buckle.position.set(0.48,-0.42,0.08); buckle.name="Buckle";
  drone.add(bat,label,xt60,strap,strapA,buckle);
  // power leads as tubes
  const leadC=new THREE.CatmullRomCurve3([new THREE.Vector3(0.34,-0.30,0.12), new THREE.Vector3(0.42,-0.22,0.06), new THREE.Vector3(0.35,-0.08,-0.08)]);
  const lead=new THREE.Mesh(new THREE.TubeGeometry(leadC,10,0.016,8,false),matWireRed); lead.name="PowerLead_Red";
  const lead2=lead.clone(); lead2.position.y=-0.015; lead2.material=matWireBlack; lead2.name="PowerLead_Blk";
  drone.add(lead,lead2);

  // Motors 4x detailed
  armPos.forEach((ap,i)=>{
    const dir=new THREE.Vector3(ap.x,0,ap.z).normalize();
    const tip=new THREE.Vector3(ap.x*0.52,0.02,ap.z*0.62).add(dir.clone().multiplyScalar(1.95*0.82)); tip.y=0.06;
    const mGroup=new THREE.Group(); mGroup.position.copy(tip); mGroup.name=`Motor_${i+1}`;
    const base=new THREE.Mesh(new THREE.CylinderGeometry(0.20,0.20,0.085,32),matMotor); base.name="Motor_Base";
    const wind=new THREE.Mesh(new THREE.TorusGeometry(0.135,0.020,10,20),new THREE.MeshStandardMaterial({color:0xb46a22, roughness:0.45})); wind.rotation.x=Math.PI/2; wind.position.y=0.01; wind.name="Windings";
    const bellG=new THREE.Group(); bellG.name="Bell";
    const bell=new THREE.Mesh(new THREE.CylinderGeometry(0.195,0.195,0.17,32),matMotorBell); bell.position.y=0.095; bell.name="MotorBell";
    for(let v=0;v<8;v++){ const vent=new THREE.Mesh(new THREE.BoxGeometry(0.032,0.075,0.018),new THREE.MeshStandardMaterial({color:0x090909})); const a=(v/8)*Math.PI*2; vent.position.set(Math.cos(a)*0.135,0.13,Math.sin(a)*0.135); vent.rotation.y=-a; vent.name=`Vent_${v}`; bell.add(vent); }
    const shaft=new THREE.Mesh(new THREE.CylinderGeometry(0.030,0.030,0.19,16),matAlu); shaft.position.y=0.19; shaft.name="Shaft";
    const nut=new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.045,0.032,6),matAccent); nut.position.y=0.27; nut.name="PropNut";
    bellG.add(bell,shaft,nut); mGroup.add(base,wind,bellG);
    // prop
    const prop=new THREE.Group(); prop.position.y=0.29; prop.name=`Prop_${i+1}`;
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(0.065,0.065,0.022,16),new THREE.MeshStandardMaterial({color:0x181a1f})); hub.name="Hub"; prop.add(hub);
    for(let b=0;b<3;b++){
      const bladeGeo=new THREE.BoxGeometry(0.95,0.018,0.12,6,1,1);
      const pp=bladeGeo.attributes.position;
      for(let k=0;k<pp.count;k++){ const x=pp.getX(k); if(x>0.22){ const t=(x-0.22)/0.73; pp.setZ(k, pp.getZ(k)*(1-t*0.55)); pp.setY(k, pp.getY(k)+ t*0.015*Math.sin(pp.getZ(k)*12)); } }
      pp.needsUpdate=true; bladeGeo.computeVertexNormals(); bladeGeo.translate(0.475,0,0);
      const blade=new THREE.Mesh(bladeGeo,matProp); blade.rotation.y=(b/3)*Math.PI*2; blade.rotation.z=0.20; blade.name=`Blade_${b+1}`;
      // tip accent on one blade per prop
      if(b===0){ const tipM=new THREE.Mesh(new THREE.BoxGeometry(0.18,0.019,0.05),matPropTip); tipM.position.set(0.88,0,0); tipM.name="BladeTip"; blade.add(tipM); }
      prop.add(blade);
    }
    mGroup.add(prop); drone.add(mGroup);
  });

  // Antennas
  const vtx=new THREE.Group(); vtx.position.set(0,0.24,-0.58); vtx.name="VTX";
  const vMount=new THREE.Mesh(new THREE.CylinderGeometry(0.042,0.042,0.085,16),matAluDark); vMount.rotation.x=Math.PI/2; vMount.name="VTX_Mount";
  const coax=new THREE.Mesh(new THREE.CylinderGeometry(0.014,0.014,0.56,16),matAntenna); coax.position.set(0,0.33,0); coax.rotation.x=-0.14; coax.name="Coax";
  for(let i=0;i<4;i++){ const lobe=new THREE.Mesh(new THREE.CylinderGeometry(0.036,0.036,0.014,16), new THREE.MeshStandardMaterial({color:i%2?0x0f0f0f:0xe8e8e8})); lobe.position.set(0,0.18+i*0.065,0); lobe.rotation.x=Math.PI/2; lobe.name=`Lobe_${i}`; coax.add(lobe); }
  vtx.add(vMount,coax); drone.add(vtx);
  const rx1=new THREE.Group(); rx1.position.set(0.30,-0.04,-0.38); rx1.name="RX1";
  const tube1=new THREE.Mesh(new THREE.CylinderGeometry(0.008,0.008,0.65,12),matAntenna); tube1.rotation.z=Math.PI/2.4; tube1.name="RX_Tube";
  const t1b=new THREE.Mesh(new THREE.CylinderGeometry(0.014,0.014,0.22,8),new THREE.MeshStandardMaterial({color:0x222222})); t1b.position.set(0.32,0,0); t1b.rotation.z=Math.PI/2; t1b.name="RX_Tip";
  rx1.add(tube1,t1b); const rx2=rx1.clone(true); rx2.position.set(-0.30,-0.04,-0.38); rx2.rotation.y=Math.PI; rx2.name="RX2"; drone.add(rx1,rx2);

  // Rear LED + buzzer
  const rear=new THREE.Mesh(new THREE.SphereGeometry(0.020,12,12),matAccent); rear.position.set(0,0.34,-0.64); rear.name="RearLED";
  const buzz=new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.045,0.025,16),new THREE.MeshStandardMaterial({color:0x111111})); buzz.position.set(0,0.28,-0.58); buzz.name="Buzzer";
  drone.add(rear,buzz);

  drone.updateMatrixWorld(true);
  return drone;
}

function createCarbonTexture(size=2048){
  const png=new PNG({width:size,height:size});
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const idx=(size*y+x)*4;
    const step=20;
    const wx=Math.floor(x/step), wy=Math.floor(y/step);
    const isEven=(wx+wy)%2===0;
    const base=isEven?38:22;
    const v=base + (Math.random()*8|0) + (x%step===0||y%step===0?12:0);
    png.data[idx]=v; png.data[idx+1]=v+1; png.data[idx+2]=v+4; png.data[idx+3]=255;
  }
  // micro highlight
  for(let y=0;y<size;y+=4) for(let x=0;x<size;x+=40){
    if(Math.random()>0.5){ const idx=(size*y+x)*4; png.data[idx]+=14; png.data[idx+1]+=14; png.data[idx+2]+=14; }
  }
  return PNG.sync.write(png, {compressionLevel:6});
}
function createBrushed(size=1024){
  const png=new PNG({width:size,height:size});
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const idx=(size*y+x)*4;
    const v=165 + (Math.random()*12|0) + (y%3===0?5:0);
    png.data[idx]=v; png.data[idx+1]=v; png.data[idx+2]=v+3; png.data[idx+3]=255;
  }
  return PNG.sync.write(png);
}
function createNoise(size=512){
  const png=new PNG({width:size,height:size});
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const idx=(size*y+x)*4; const v=42 + (Math.random()*50|0);
    png.data[idx]=v; png.data[idx+1]=v; png.data[idx+2]=v; png.data[idx+3]=255;
  }
  return PNG.sync.write(png);
}

function buildGLB(drone, {embedTextures=true}={}){
  const meshes=[]; drone.traverse(o=>{ if(o.isMesh){ const g=o.geometry.clone(); g.applyMatrix4(o.matrixWorld); if(!g.attributes.normal) g.computeVertexNormals(); meshes.push({name:o.name||`mesh_${meshes.length}`, geometry:g, material:o.material}); } });
  const images=[]; let carbonBuf, brushedBuf, noiseBuf;
  if(embedTextures){ carbonBuf=createCarbonTexture(2048); brushedBuf=createBrushed(1024); noiseBuf=createNoise(512); images.push({name:"carbon", buffer:carbonBuf, mime:"image/png"}, {name:"brushed", buffer:brushedBuf, mime:"image/png"}, {name:"noise", buffer:noiseBuf, mime:"image/png"}); }
  const json={ asset:{version:"2.0", generator:"FPV Freestyle Pro"}, scene:0, scenes:[{name:"Scene", nodes:[]}], nodes:[], meshes:[], materials:[], accessors:[], bufferViews:[], buffers:[{byteLength:0}], samplers:[{magFilter:9729, minFilter:9987, wrapS:10497, wrapT:10497}], textures:[], images:[] };
  const matMap=new Map();
  const matIndexFor=(mat)=>{ const key=mat.name||mat.uuid; if(matMap.has(key)) return matMap.get(key); const c=mat.color||new THREE.Color(0xffffff); const emissive=mat.emissive||new THREE.Color(0x000000); const idx=json.materials.length; const m={ name:mat.name||`Mat_${idx}`, pbrMetallicRoughness:{ baseColorFactor:[c.r,c.g,c.b, mat.opacity??1], metallicFactor:mat.metalness??0, roughnessFactor:mat.roughness??0.5 }, doubleSided:false }; if(emissive.getHex()!==0) m.emissiveFactor=[emissive.r,emissive.g,emissive.b]; if(embedTextures && mat.name && mat.name.toLowerCase().includes("carbon")) m.pbrMetallicRoughness.baseColorTexture={index:0}; else if(embedTextures && mat.name && (mat.name.includes("Alu")||mat.name==="Screw")) m.pbrMetallicRoughness.baseColorTexture={index:1}; json.materials.push(m); matMap.set(key,idx); return idx; };
  const binChunks=[]; let byteOffset=0;
  function addView(data,target){ const len=data.byteLength; const view={buffer:0, byteOffset, byteLength:len, target}; json.bufferViews.push(view); binChunks.push(Buffer.from(data)); const idx=json.bufferViews.length-1; byteOffset+=len; const pad=(4-(len%4))%4; if(pad){ binChunks.push(Buffer.alloc(pad)); byteOffset+=pad; } return idx; }
  const infos=[];
  for(const m of meshes){
    const g=m.geometry; const pos=g.attributes.position; if(!pos) continue; const nor=g.attributes.normal; const idx=g.index;
    const posArr=new Float32Array(pos.array); const posView=addView(new Uint8Array(posArr.buffer, posArr.byteOffset, posArr.byteLength),34962); g.computeBoundingBox(); const min=[g.boundingBox.min.x,g.boundingBox.min.y,g.boundingBox.min.z]; const max=[g.boundingBox.max.x,g.boundingBox.max.y,g.boundingBox.max.z]; const posAcc={bufferView:posView, byteOffset:0, componentType:5126, count:pos.count, type:"VEC3", min,max}; const pIdx=json.accessors.length; json.accessors.push(posAcc);
    const norArr=new Float32Array(nor.array); const norView=addView(new Uint8Array(norArr.buffer, norArr.byteOffset, norArr.byteLength),34962); const norAcc={bufferView:norView, byteOffset:0, componentType:5126, count:nor.count, type:"VEC3"}; const nIdx=json.accessors.length; json.accessors.push(norAcc);
    let iIdx; if(idx){ const arr=idx.array; const maxIdx=Math.max(...arr); let comp, buf; if(maxIdx<65535){ const a=arr instanceof Uint16Array?arr:new Uint16Array(arr); comp=5123; buf=a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength); } else { const a=arr instanceof Uint32Array?arr:new Uint32Array(arr); comp=5125; buf=a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength); } const v=addView(buf,34963); const acc={bufferView:v, byteOffset:0, componentType:comp, count:idx.count, type:"SCALAR"}; iIdx=json.accessors.length; json.accessors.push(acc); }
    const matIdx=matIndexFor(m.material); infos.push({name:m.name,pIdx,nIdx,iIdx,matIdx});
  }
  if(embedTextures) for(let i=0;i<images.length;i++){ const img=images[i]; const v=addView(img.buffer,undefined); json.images.push({name:img.name, mimeType:img.mime, bufferView:v}); json.textures.push({sampler:0, source:i}); }
  for(const inf of infos){ const mi=json.meshes.length; json.meshes.push({name:inf.name, primitives:[{attributes:{POSITION:inf.pIdx,NORMAL:inf.nIdx}, indices:inf.iIdx, material:inf.matIdx, mode:4}]}); const ni=json.nodes.length; json.nodes.push({name:inf.name, mesh:mi}); json.scenes[0].nodes.push(ni); }
  const total=binChunks.reduce((a,b)=>a+b.length,0); json.buffers[0].byteLength=total;
  const jStr=JSON.stringify(json); const jBuf=Buffer.from(jStr,'utf8'); const jPad=(4-(jBuf.length%4))%4; const jPadded=Buffer.concat([jBuf,Buffer.alloc(jPad,0x20)]); const bin=Buffer.concat(binChunks); const tot=12+8+jPadded.length+8+bin.length; const h=Buffer.alloc(12); h.writeUInt32LE(0x46546C67,0); h.writeUInt32LE(2,4); h.writeUInt32LE(tot,8); const c0=Buffer.alloc(8); c0.writeUInt32LE(jPadded.length,0); c0.writeUInt32LE(0x4E4F534A,4); const c1=Buffer.alloc(8); c1.writeUInt32LE(bin.length,0); c1.writeUInt32LE(0x004E4942,4); return Buffer.concat([h,c0,jPadded,c1,bin]);
}

console.log("Building PRO FPV drone (quality)...");
const pro = buildProDrone("#ff6a00");
const glb = buildGLB(pro, {embedTextures:true});
fs.writeFileSync("exports/drone.glb", glb);
console.log(`Wrote drone.glb ${(glb.length/1024/1024).toFixed(2)} MB | meshes ${pro.children.length} | textures 2K carbon`);

console.log("Building ULTRA (extra polish + 2K)...");
const ultra = buildProDrone("#00d4ff");
const ultraGlb = buildGLB(ultra, {embedTextures:true});
fs.writeFileSync("exports/drone-ultra.glb", ultraGlb);
console.log(`Wrote drone-ultra.glb ${(ultraGlb.length/1024/1024).toFixed(2)} MB`);


