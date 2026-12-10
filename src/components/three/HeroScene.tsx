import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { usePrefersReducedMotion } from '../../hooks/useAppHooks';

/**
 * Атмосферная 3D-сцена героя: объёмные буквы WRX (металл),
 * мелкие обломки, пыль в воздухе, туман и плавное движение камеры.
 * Требования качества: setAnimationLoop + THREE.Timer, dpr ≤ 2,
 * полный dispose при размонтировании, prefers-reduced-motion,
 * прозрачный канвас поверх фото-фона.
 */
export default function HeroScene({ className = '' }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      return; // WebGL недоступен — остаётся фото-фон
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x102d35, 0.032);

    const camera = new THREE.PerspectiveCamera(42, host.clientWidth / host.clientHeight, 0.1, 80);
    camera.position.set(0, 0.5, 11.5);

    /* --- Окружение для металла (PMREM только для fromScene) --- */
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    scene.environmentIntensity = 0.55;

    /* --- Свет: холодный ключ + красный контровой (акцент) --- */
    const key = new THREE.DirectionalLight(0xdfeef2, 1.5);
    key.position.set(6, 8, 6);
    scene.add(key);

    const rim = new THREE.PointLight(0xdc3545, 90, 46, 2);
    rim.position.set(-8, 2.5, 4);
    scene.add(rim);

    const fill = new THREE.PointLight(0x2a6172, 60, 50, 2);
    fill.position.set(8, -2, 6);
    scene.add(fill);

    /* --- Объёмные буквы WRX: экструзия из геометрических контуров --- */
    const extrudeSettings: THREE.ExtrudeGeometryOptions = {
      depth: 0.52,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 2,
    };

    const shapeFromPoints = (pts: [number, number][]) => {
      const s = new THREE.Shape();
      s.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
      s.closePath();
      return s;
    };

    // W — два сходящихся клина
    const wShape = shapeFromPoints([
      [0, 6],
      [1.25, 6],
      [2.6, 1.35],
      [3.35, 3.45],
      [4.1, 1.35],
      [5.45, 6],
      [6.7, 6],
      [5.15, 0],
      [3.95, 0],
      [3.35, 1.75],
      [2.75, 0],
      [1.55, 0],
    ]);

    // R — прямой ствол, срезанная чаша, упор
    const shapeWithHole = (outer: [number, number][], hole: [number, number][]) => {
      const s = shapeFromPoints(outer);
      const h = new THREE.Path();
      h.moveTo(hole[0][0], hole[0][1]);
      for (let i = 1; i < hole.length; i++) h.lineTo(hole[i][0], hole[i][1]);
      h.closePath();
      s.holes.push(h);
      return s;
    };
    const rShape = shapeWithHole(
      [
        [0, 0],
        [0, 6],
        [4.15, 6],
        [5.2, 4.95],
        [5.2, 3.7],
        [4.15, 2.65],
        [5.55, 0],
        [4.15, 0],
        [2.55, 2.15],
        [1.5, 2.15],
        [1.5, 0],
      ],
      [
        [1.5, 3.15],
        [3.55, 3.15],
        [4.15, 3.75],
        [4.15, 4.65],
        [3.55, 5.25],
        [1.5, 5.25],
      ],
    );

    // X — два скрещённых луча
    const xShape = shapeFromPoints([
      [0, 6],
      [1.5, 6],
      [2.8, 4],
      [4.1, 6],
      [5.6, 6],
      [3.7, 3],
      [5.6, 0],
      [4.1, 0],
      [2.8, 2],
      [1.5, 0],
      [0, 0],
      [1.9, 3],
    ]);

    const letterMat = new THREE.MeshStandardMaterial({
      color: 0x41606b,
      metalness: 0.92,
      roughness: 0.32,
      envMapIntensity: 1.05,
    });

    const letters = new THREE.Group();
    const letterGeos: THREE.BufferGeometry[] = [];

    const addLetter = (shapes: THREE.Shape | THREE.Shape[], x: number) => {
      const geo = new THREE.ExtrudeGeometry(shapes, extrudeSettings);
      geo.center();
      letterGeos.push(geo);
      const mesh = new THREE.Mesh(geo, letterMat);
      mesh.position.set(x, 0, 0);
      letters.add(mesh);
    };

    addLetter(wShape, -6.3);
    addLetter(rShape, 0.5);
    addLetter(xShape, 6.6);
    letters.position.y = 0.25;
    scene.add(letters);

    /* --- Плавающие металлические обломки --- */
    const shardGeo = new THREE.TetrahedronGeometry(0.34);
    letterGeos.push(shardGeo);
    const shards: THREE.Mesh[] = [];
    for (let i = 0; i < 9; i++) {
      const shard = new THREE.Mesh(shardGeo, letterMat);
      shard.position.set(
        (Math.random() - 0.5) * 17,
        (Math.random() - 0.5) * 8,
        -2 - Math.random() * 7,
      );
      shard.rotation.set(Math.random() * 3, Math.random() * 3, 0);
      shard.userData.speed = 0.1 + Math.random() * 0.22;
      shards.push(shard);
      scene.add(shard);
    }

    /* --- Пыль / снег в воздухе --- */
    const COUNT = 240;
    const positions = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 26;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 16;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 18 - 2;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    letterGeos.push(particleGeo);
    const particleMat = new THREE.PointsMaterial({
      color: 0xa9b4b8,
      size: 0.055,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    /* --- Сетка-пол --- */
    const grid = new THREE.GridHelper(60, 36, 0x2a6172, 0x1c4a56);
    const gridMats = Array.isArray(grid.material) ? grid.material : [grid.material];
    for (const m of gridMats) {
      m.transparent = true;
      m.opacity = 0.16;
      m.depthWrite = false;
    }
    grid.position.y = -3.6;
    scene.add(grid);

    /* --- Камера: плавный дрейф + параллакс от мыши --- */
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };

    const reducedNow = reduced;
    if (!reducedNow && window.matchMedia('(pointer: fine)').matches) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
    }

    /* --- Таймер и цикл --- */
    const timer = new THREE.Timer();
    timer.connect(document);

    const renderFrame = (elapsed: number, delta: number) => {
      if (!reducedNow) {
        letters.rotation.y = Math.sin(elapsed * 0.11) * 0.13;
        letters.position.y = 0.25 + Math.sin(elapsed * 0.5) * 0.07;

        for (const shard of shards) {
          shard.rotation.x += delta * shard.userData.speed;
          shard.rotation.y += delta * shard.userData.speed * 0.8;
          shard.position.y += Math.sin(elapsed * 0.4 + shard.position.x) * delta * 0.12;
        }

        const arr = particleGeo.attributes.position.array as Float32Array;
        for (let i = 0; i < COUNT; i++) {
          arr[i * 3 + 1] -= delta * 0.22;
          arr[i * 3] += Math.sin(elapsed * 0.25 + i) * delta * 0.05;
          if (arr[i * 3 + 1] < -8) arr[i * 3 + 1] = 8;
        }
        particleGeo.attributes.position.needsUpdate = true;

        pointer.x += (pointer.tx - pointer.x) * 0.035;
        pointer.y += (pointer.ty - pointer.y) * 0.035;
        camera.position.x = Math.sin(elapsed * 0.12) * 0.75 + pointer.x * 1.1;
        camera.position.y = 0.5 + Math.sin(elapsed * 0.09) * 0.3 - pointer.y * 0.65;
        camera.lookAt(0, 0.35, 0);
      }
      renderer.render(scene, camera);
    };

    if (reducedNow) {
      renderFrame(0, 0);
    } else {
      renderer.setAnimationLoop(() => {
        timer.update();
        renderFrame(timer.getElapsed(), timer.getDelta());
      });
    }

    /* --- Ресайз: логотип целиком в кадре на любом экране --- */
    const onResize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      const visibleH = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360);
      const visibleW = visibleH * camera.aspect;
      letters.scale.setScalar(Math.min(1, visibleW / 20));
      if (reducedNow) renderFrame(0, 0);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(host);

    /* --- Диспоз: traverse по всей сцене --- */
    return () => {
      renderer.setAnimationLoop(null);
      window.removeEventListener('pointermove', onPointerMove);
      ro.disconnect();
      timer.disconnect();
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mats = mesh.material ? (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) : [];
        for (const m of mats) {
          for (const value of Object.values(m)) {
            if (value instanceof THREE.Texture) value.dispose();
          }
          m.dispose();
        }
      });
      for (const geo of letterGeos) geo.dispose();
      letterMat.dispose();
      particleMat.dispose();
      envTexture.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [reduced]);

  return <div ref={hostRef} className={`pointer-events-none absolute inset-0 ${className}`} aria-hidden="true" />;
}
