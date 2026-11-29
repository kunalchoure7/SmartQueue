import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { useApp } from '../context/AppContext.tsx';

// Reusable math scratch objects (zero per-frame allocations)
const _dummy = new THREE.Object3D();
const _vecA = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createHolographicTokenTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Deep translucent glass base gradient
  const grad = ctx.createLinearGradient(0, 0, 768, 512);
  grad.addColorStop(0, '#0B1736');
  grad.addColorStop(0.55, '#0F2250');
  grad.addColorStop(1, '#141B44');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 512);

  // Subtle circuit grid
  ctx.strokeStyle = 'rgba(0, 217, 255, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 32; x < 768; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 32; y < 512; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(768, y);
    ctx.stroke();
  }

  // Subtle Pearl White specular reflection streak across upper glass edge
  const pearlStreak = ctx.createLinearGradient(0, 0, 768, 220);
  pearlStreak.addColorStop(0, 'rgba(242, 246, 255, 0.16)');
  pearlStreak.addColorStop(0.45, 'rgba(242, 246, 255, 0.04)');
  pearlStreak.addColorStop(1, 'rgba(242, 246, 255, 0)');
  ctx.fillStyle = pearlStreak;
  ctx.fillRect(18, 18, 732, 180);

  // Outer electric border with crisp Pearl White top highlight
  ctx.strokeStyle = 'rgba(0, 217, 255, 0.65)';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 732, 476);
  ctx.strokeStyle = 'rgba(242, 246, 255, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(20, 20);
  ctx.lineTo(748, 20);
  ctx.stroke();

  // Header brand bar
  ctx.fillStyle = '#00D9FF';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SMARTQUEUE DIGITAL PASS', 46, 68);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 18px "DM Sans", sans-serif';
  ctx.fillText('TEAM INNOV8 · SMART QUEUE NODE', 46, 98);

  // Token number
  ctx.fillStyle = '#F2F6FF';
  ctx.font = '800 92px "JetBrains Mono", monospace';
  ctx.fillText('OPD-014', 44, 224);

  // Live metadata rows
  ctx.fillStyle = '#38BDF8';
  ctx.font = '600 22px "DM Sans", sans-serif';
  ctx.fillText('COUNTER 02 · NOW SERVING', 46, 276);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '500 20px "DM Sans", sans-serif';
  ctx.fillText('Position #1  ·  Est. Wait 04 min', 46, 318);
  ctx.fillText('Senior Priority Fair Interleaving Active', 46, 354);

  // Progress bar track
  ctx.fillStyle = 'rgba(242, 246, 255, 0.14)';
  ctx.fillRect(46, 396, 420, 14);
  const barGrad = ctx.createLinearGradient(46, 0, 466, 0);
  barGrad.addColorStop(0, '#246BFD');
  barGrad.addColorStop(0.68, '#00D9FF');
  barGrad.addColorStop(1, '#F2F6FF');
  ctx.fillStyle = barGrad;
  ctx.fillRect(46, 396, 345, 14);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 17px "JetBrains Mono", monospace';
  ctx.fillText('HMAC-SHA256 SIGNED · ZERO PII QR', 46, 448);

  // Procedural stylized QR verification matrix on right (Pearl White quiet zone)
  const qrX = 516;
  const qrY = 128;
  const qrSize = 204;
  ctx.fillStyle = '#F2F6FF';
  ctx.fillRect(qrX - 12, qrY - 12, qrSize + 24, qrSize + 24);

  ctx.fillStyle = '#070B18';
  const cell = 12;
  const cols = 17;
  for (let r = 0; r < cols; r++) {
    for (let c = 0; c < cols; c++) {
      const inTopLeft = r < 5 && c < 5;
      const inTopRight = r < 5 && c >= cols - 5;
      const inBottomLeft = r >= cols - 5 && c < 5;
      if (inTopLeft || inTopRight || inBottomLeft) {
        const lr = inBottomLeft ? r - (cols - 5) : r;
        const lc = inTopRight ? c - (cols - 5) : c;
        const border = lr === 0 || lr === 4 || lc === 0 || lc === 4;
        const center = lr === 2 && lc === 2;
        if (border || center) {
          ctx.fillRect(qrX + c * cell, qrY + r * cell, cell - 1, cell - 1);
        }
      } else if (((r * 13 + c * 7 + r * c) % 5) < 2) {
        ctx.fillRect(qrX + c * cell, qrY + r * cell, cell - 1, cell - 1);
      }
    }
  }

  ctx.fillStyle = '#00D9FF';
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.fillText('VERIFY AT COUNTER', qrX + 4, qrY + qrSize + 38);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Interactive 3D Three.js Holographic Queue Hub Scene:
 * - Composite 3-12 part Holographic Token Slab with metallic bezel & procedural QR CanvasTexture
 * - 3 Architectural Glowing Service Counter Pylons mounted on a dark glass telemetry plinth
 * - Curved 3D network tubes & InstancedMesh pulse particles linking regional nodes
 * - Full software-WebGL detection, RoomEnvironment PBR reflections, and clean fallback for reduced motion
 */
export const HeroQueue3DScene: React.FC = () => {
  const { accessibility } = useApp();
  const mountRef = useRef<HTMLDivElement>(null);
  const [fallbackActive, setFallbackActive] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReduced =
      accessibility.reducedMotion ||
      (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      const isSoftwareGl = detectSoftwareWebGL();
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const width = container.clientWidth || 560;
      const height = container.clientHeight || 440;
      renderer.setSize(width, height);
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x070b18, 0.045);

      const pmrem = new THREE.PMREMGenerator(renderer);
      const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRT.texture;
      pmrem.dispose();

      const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
      camera.position.set(0.3, 1.55, 7.2);
      camera.lookAt(0, 0.25, 0);

      // 3-Point Studio Lighting Rig (Pearl White key + cool hemisphere fill + cyan/pearl rim)
      const hemi = new THREE.HemisphereLight(0xf2f6ff, 0x0b1225, 1.2);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xf2f6ff, 2.35);
      keyLight.position.set(4.5, 6.5, 5.5);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      scene.add(keyLight);

      const cyanRim = new THREE.PointLight(0x00d9ff, 8, 16);
      cyanRim.position.set(-4.2, 2.2, -2.0);
      scene.add(cyanRim);

      const pearlRim = new THREE.PointLight(0xf2f6ff, 5.5, 15);
      pearlRim.position.set(3.8, 1.8, 3.0);
      scene.add(pearlRim);

      // Shared materials & geometries for disposal tracking
      const disposables: { dispose: () => void }[] = [];
      const track = <T extends { dispose: () => void }>(item: T): T => {
        disposables.push(item);
        return item;
      };

      const darkAlloyMat = track(
        new THREE.MeshStandardMaterial({
          color: 0x0f1a38,
          metalness: 0.85,
          roughness: 0.22,
        })
      );
      const brushedBezelMat = track(
        new THREE.MeshPhysicalMaterial({
          color: 0xdbeafe,
          metalness: 0.86,
          roughness: 0.14,
          clearcoat: 1.0,
          clearcoatRoughness: 0.08,
          specularColor: new THREE.Color(0xf2f6ff),
        })
      );
      const cyanGlowMat = track(
        new THREE.MeshStandardMaterial({
          color: 0x00d9ff,
          emissive: 0x00d9ff,
          emissiveIntensity: 1.6,
          roughness: 0.2,
          metalness: 0.1,
        })
      );
      const electricBlueGlowMat = track(
        new THREE.MeshStandardMaterial({
          color: 0x246bfd,
          emissive: 0x246bfd,
          emissiveIntensity: 1.4,
          roughness: 0.25,
          metalness: 0.2,
        })
      );
      const pearlGlowMat = track(
        new THREE.MeshPhysicalMaterial({
          color: 0xf2f6ff,
          emissive: 0xdbeafe,
          emissiveIntensity: 0.85,
          roughness: 0.14,
          metalness: 0.15,
          clearcoat: 1.0,
        })
      );

      // Root world assembly
      const worldGroup = new THREE.Group();
      scene.add(worldGroup);

      // 1. COMPOSITE MODEL A: Telemetry Base Plinth (3 parts)
      const plinthGroup = new THREE.Group();
      plinthGroup.position.set(0, -1.65, 0);
      const baseDiscGeo = track(new THREE.CylinderGeometry(2.55, 2.75, 0.18, 48));
      const baseDisc = new THREE.Mesh(baseDiscGeo, darkAlloyMat);
      baseDisc.receiveShadow = true;
      plinthGroup.add(baseDisc);

      const outerRingGeo = track(new THREE.TorusGeometry(2.62, 0.032, 16, 64));
      const outerRing = new THREE.Mesh(outerRingGeo, cyanGlowMat);
      outerRing.rotation.x = Math.PI / 2;
      outerRing.position.y = 0.09;
      plinthGroup.add(outerRing);

      const innerRingGeo = track(new THREE.TorusGeometry(1.72, 0.02, 12, 48));
      const innerRing = new THREE.Mesh(innerRingGeo, electricBlueGlowMat);
      innerRing.rotation.x = Math.PI / 2;
      innerRing.position.y = 0.11;
      plinthGroup.add(innerRing);
      worldGroup.add(plinthGroup);

      // 2. COMPOSITE MODEL B: Floating Holographic Queue Token Card (6 parts)
      const tokenGroup = new THREE.Group();
      tokenGroup.position.set(0, 0.45, 0.35);

      const tokenTex = track(createHolographicTokenTexture(renderer.capabilities.getMaxAnisotropy()));
      const tokenFaceMat = track(
        new THREE.MeshStandardMaterial({
          map: tokenTex,
          roughness: 0.28,
          metalness: 0.15,
          emissive: 0x102a5c,
          emissiveMap: tokenTex,
          emissiveIntensity: 0.45,
        })
      );

      // Main chamfered card body
      const cardShape = new THREE.Shape();
      const cw = 3.2;
      const ch = 2.05;
      const r = 0.18;
      cardShape.moveTo(-cw / 2 + r, -ch / 2);
      cardShape.lineTo(cw / 2 - r, -ch / 2);
      cardShape.quadraticCurveTo(cw / 2, -ch / 2, cw / 2, -ch / 2 + r);
      cardShape.lineTo(cw / 2, ch / 2 - r);
      cardShape.quadraticCurveTo(cw / 2, ch / 2, cw / 2 - r, ch / 2);
      cardShape.lineTo(-cw / 2 + r, ch / 2);
      cardShape.quadraticCurveTo(-cw / 2, ch / 2, -cw / 2, ch / 2 - r);
      cardShape.lineTo(-cw / 2, -ch / 2 + r);
      cardShape.quadraticCurveTo(-cw / 2, -ch / 2, -cw / 2 + r, -ch / 2);

      const slabGeo = track(
        new THREE.ExtrudeGeometry(cardShape, {
          depth: 0.12,
          bevelEnabled: true,
          bevelThickness: 0.025,
          bevelSize: 0.025,
          bevelSegments: 3,
        })
      );
      slabGeo.center();
      const slabMesh = new THREE.Mesh(slabGeo, darkAlloyMat);
      slabMesh.castShadow = true;
      tokenGroup.add(slabMesh);

      // Front illuminated screen plane
      const screenGeo = track(new THREE.PlaneGeometry(3.04, 1.9));
      const screenMesh = new THREE.Mesh(screenGeo, tokenFaceMat);
      screenMesh.position.z = 0.09;
      tokenGroup.add(screenMesh);

      // Back translucent glass panel
      const backGlassMat = track(
        new THREE.MeshPhysicalMaterial({
          color: 0x132652,
          metalness: 0.25,
          roughness: 0.12,
          clearcoat: 1.0,
          transparent: true,
          opacity: 0.9,
        })
      );
      const backMesh = new THREE.Mesh(screenGeo, backGlassMat);
      backMesh.rotation.y = Math.PI;
      backMesh.position.z = -0.09;
      tokenGroup.add(backMesh);

      // Top & bottom metallic edge rails
      const railGeo = track(new THREE.BoxGeometry(2.6, 0.045, 0.19));
      const topRail = new THREE.Mesh(railGeo, brushedBezelMat);
      topRail.position.y = ch / 2 + 0.03;
      tokenGroup.add(topRail);

      const bottomRail = new THREE.Mesh(railGeo, cyanGlowMat);
      bottomRail.position.y = -ch / 2 - 0.03;
      tokenGroup.add(bottomRail);

      // Floating accent corner beacon (Pearl White luminous prism)
      const chipGeo = track(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 24));
      const chipMesh = new THREE.Mesh(chipGeo, pearlGlowMat);
      chipMesh.rotation.x = Math.PI / 2;
      chipMesh.position.set(1.36, 0.8, 0.09);
      tokenGroup.add(chipMesh);

      worldGroup.add(tokenGroup);

      // 3. COMPOSITE MODEL C: 3 Architectural Service Counter Pylons (4 parts each)
      const counterConfigs = [
        { x: -2.05, z: -0.75, mat: cyanGlowMat, rotY: 0.45 },
        { x: 0, z: -1.65, mat: electricBlueGlowMat, rotY: 0 },
        { x: 2.05, z: -0.75, mat: pearlGlowMat, rotY: -0.45 },
      ];
      const pylonBodyGeo = track(new THREE.BoxGeometry(0.62, 0.88, 0.26));
      const pylonTopGeo = track(new THREE.BoxGeometry(0.7, 0.08, 0.34));
      const pylonStripGeo = track(new THREE.BoxGeometry(0.5, 0.05, 0.28));
      const pylonFootGeo = track(new THREE.BoxGeometry(0.72, 0.08, 0.36));

      counterConfigs.forEach((cfg) => {
        const ctr = new THREE.Group();
        ctr.position.set(cfg.x, -1.56, cfg.z);
        ctr.rotation.y = cfg.rotY;

        const foot = new THREE.Mesh(pylonFootGeo, darkAlloyMat);
        foot.position.y = 0.04;
        ctr.add(foot);

        const body = new THREE.Mesh(pylonBodyGeo, darkAlloyMat);
        body.position.y = 0.5;
        body.castShadow = true;
        ctr.add(body);

        const topCap = new THREE.Mesh(pylonTopGeo, brushedBezelMat);
        topCap.position.y = 0.96;
        ctr.add(topCap);

        const ledStrip = new THREE.Mesh(pylonStripGeo, cfg.mat);
        ledStrip.position.y = 0.72;
        ctr.add(ledStrip);

        worldGroup.add(ctr);
      });

      // 4. Abstract 3D Curved Network Connections + Instanced Data Pulses
      const curves: THREE.QuadraticBezierCurve3[] = [
        new THREE.QuadraticBezierCurve3(new THREE.Vector3(-2.05, -0.75, -0.75), new THREE.Vector3(-1.3, 0.4, -0.2), new THREE.Vector3(-0.7, 0.2, 0.2)),
        new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, -0.75, -1.65), new THREE.Vector3(0, 0.55, -0.8), new THREE.Vector3(0, 0.35, 0.15)),
        new THREE.QuadraticBezierCurve3(new THREE.Vector3(2.05, -0.75, -0.75), new THREE.Vector3(1.3, 0.4, -0.2), new THREE.Vector3(0.7, 0.2, 0.2)),
      ];

      const tubeMat = track(
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.35,
        })
      );
      curves.forEach((curve) => {
        const tubeGeo = track(new THREE.TubeGeometry(curve, 24, 0.014, 8, false));
        worldGroup.add(new THREE.Mesh(tubeGeo, tubeMat));
      });

      // InstancedMesh for orbiting queue nodes + curve pulse packets (24 instances: Cyan + Electric Blue + Pearl White)
      const pulseGeo = track(new THREE.OctahedronGeometry(0.065, 1));
      const pulseMat = track(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.9,
          roughness: 0.16,
          metalness: 0.1,
        })
      );
      const instanceCount = 24;
      const pulses = new THREE.InstancedMesh(pulseGeo, pulseMat, instanceCount);
      pulses.frustumCulled = false;
      const tintCyan = new THREE.Color(0x00d9ff);
      const tintPearl = new THREE.Color(0xf2f6ff);
      const tintBlue = new THREE.Color(0x246bfd);
      for (let i = 0; i < instanceCount; i++) {
        pulses.setColorAt(i, i % 3 === 0 ? tintPearl : i % 3 === 1 ? tintCyan : tintBlue);
      }
      if (pulses.instanceColor) pulses.instanceColor.needsUpdate = true;
      worldGroup.add(pulses);

      // Subtle pointer parallax
      let targetMouseX = 0;
      let targetMouseY = 0;
      const onPointerMove = (e: PointerEvent) => {
        const rect = container.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        targetMouseX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        targetMouseY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      };
      window.addEventListener('pointermove', onPointerMove, { passive: true });

      const onResize = () => {
        if (!renderer || !container) return;
        const w = container.clientWidth || 560;
        const h = container.clientHeight || 440;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', onResize);

      const onContextLost = (ev: Event) => {
        ev.preventDefault();
        setFallbackActive(true);
      };
      renderer.domElement.addEventListener('webglcontextlost', onContextLost);

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      let disposed = false;
      let frameId = 0;
      let smoothRotY = -0.18;
      let smoothRotX = 0.06;
      const clock = new THREE.Clock();

      const afterDraw = (cb: () => void) => {
        if (!renderer || disposed) return;
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || typeof gl.fenceSync !== 'function') {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      };

      const renderScene = () => {
        if (disposed || !renderer) return;
        const dt = Math.min(clock.getDelta(), 0.1);
        const t = clock.getElapsedTime();

        const desiredY = prefersReduced ? -0.18 : -0.18 + Math.sin(t * 0.55) * 0.16 + targetMouseX * 0.22;
        const desiredX = prefersReduced ? 0.05 : 0.05 + targetMouseY * 0.1;

        smoothRotY = THREE.MathUtils.damp(smoothRotY, desiredY, 4, dt || 0.016);
        smoothRotX = THREE.MathUtils.damp(smoothRotX, desiredX, 4, dt || 0.016);

        tokenGroup.rotation.y = smoothRotY;
        tokenGroup.rotation.x = smoothRotX;
        tokenGroup.position.y = prefersReduced ? 0.45 : 0.45 + Math.sin(t * 1.4) * 0.11;

        outerRing.rotation.z = prefersReduced ? 0 : t * 0.25;
        innerRing.rotation.z = prefersReduced ? 0 : -t * 0.35;

        // Update InstancedMesh positions (9 moving along 3 network curves + 15 ambient orbital nodes)
        for (let i = 0; i < instanceCount; i++) {
          if (i < 9) {
            const curveIdx = i % 3;
            const u = ((prefersReduced ? 0.4 : t * 0.32) + i * 0.33) % 1;
            curves[curveIdx].getPoint(u, _vecA);
            _dummy.position.copy(_vecA);
            _dummy.scale.setScalar(0.85);
          } else {
            const idx = i - 9;
            const angle = (idx / 15) * Math.PI * 2 + (prefersReduced ? 0 : t * 0.22);
            const radius = 2.65 + (idx % 3) * 0.22;
            _dummy.position.set(
              Math.cos(angle) * radius,
              -1.45 + Math.sin(angle * 2 + (prefersReduced ? 0 : t)) * 0.16,
              Math.sin(angle) * radius
            );
            _dummy.scale.setScalar(0.55 + (idx % 3) * 0.15);
          }
          _dummy.rotation.y = t + i;
          _dummy.updateMatrix();
          pulses.setMatrixAt(i, _dummy.matrix);
        }
        pulses.instanceMatrix.needsUpdate = true;

        renderer.render(scene, camera);

        if (prefersReduced) return; // Render a crisp static frame for reduced motion
        if (isSoftwareGl) {
          afterDraw(renderScene);
        } else {
          frameId = requestAnimationFrame(renderScene);
        }
      };

      renderScene();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('resize', onResize);
        renderer?.domElement.removeEventListener('webglcontextlost', onContextLost);
        envRT.dispose();
        disposables.forEach((d) => d.dispose());
        renderer?.dispose();
        if (container) container.innerHTML = '';
      };
    } catch {
      setFallbackActive(true);
      return undefined;
    }
  }, [accessibility.reducedMotion]);

  if (fallbackActive) {
    return (
      <div className="relative w-full h-[380px] sm:h-[430px] rounded-2xl bg-[#0B1225] border border-cyan-400/25 p-6 flex flex-col justify-between overflow-hidden">
        <div className="flex items-center justify-between text-xs text-cyan-300 font-mono">
          <span>SMARTQUEUE DIGITAL PASS</span>
          <span>COUNTER 02 · ACTIVE</span>
        </div>
        <div className="my-auto text-center">
          <p className="text-5xl font-display font-extrabold font-mono text-white tracking-tight">OPD-014</p>
          <p className="mt-2 text-sm text-slate-300">Position #1 · Estimated Wait 4 min</p>
        </div>
        <div className="text-xs font-mono text-slate-400 flex justify-between">
          <span>HMAC-SHA256 SIGNED QR</span>
          <span>TEAM INNOV8</span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[360px] sm:h-[430px] lg:h-[470px] rounded-2xl border border-[#F2F6FF]/20 bg-[#070B18] shadow-[inset_0_1px_0_rgba(242,246,255,0.16)] overflow-hidden">
      {/* Dedicated empty ref container for Three.js WebGLRenderer */}
      <div ref={mountRef} className="w-full h-full" aria-label="Interactive 3D Holographic SmartQueue Digital Token Showcase" />
      {/* Solid/rgba non-blurred HUD caption so software WebGL never stalls */}
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-[#0B1225]/92 border border-[#F2F6FF]/20 text-[11px] font-mono text-slate-300">
        <span className="truncate text-[#F2F6FF]">3D Holographic Token · Live Counter Mesh</span>
        <span className="shrink-0 text-cyan-300">Move pointer to inspect</span>
      </div>
    </div>
  );
};

/**
 * Reusable 3D-feel Holographic Glass Card wrapper using Motion for React.
 * Supports 'dark' (Midnight Navy glass), 'pearl' (Frosted Pearl White #F2F6FF glass), and 'pearl-soft' (Pearl veil).
 */
export const HolographicCard3D: React.FC<{
  children: React.ReactNode;
  className?: string;
  delay?: number;
  variant?: 'dark' | 'pearl' | 'pearl-soft';
  interactive?: boolean;
}> = ({ children, className = '', delay = 0, variant = 'dark', interactive = false }) => {
  const surfaceClass =
    variant === 'pearl'
      ? interactive
        ? 'ql-pearl-glass ql-pearl-card-interactive'
        : 'ql-pearl-glass ql-pearl-card-3d'
      : variant === 'pearl-soft'
        ? interactive
          ? 'ql-pearl-glass-soft ql-card-interactive'
          : 'ql-pearl-glass-soft ql-card-3d'
        : interactive
          ? 'ql-glass ql-card-interactive'
          : 'ql-glass ql-card-3d';

  return (
    <motion.div
      initial={{ opacity: 0, y: 26, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.48, delay, ease: [0.16, 1, 0.3, 1] }}
      className={`${surfaceClass} rounded-2xl ${className}`}
    >
      {children}
    </motion.div>
  );
};

/**
 * Futuristic India Regional Network Visualization (SVG + layered glow nodes)
 */
export const IndiaNetworkMapVisual: React.FC = () => {
  const hubs = [
    { name: 'New Delhi', region: 'NCT Delhi', x: 168, y: 122, color: '#00D9FF' },
    { name: 'Jaipur', region: 'Rajasthan', x: 144, y: 152, color: '#246BFD' },
    { name: 'Bhopal', region: 'Madhya Pradesh', x: 175, y: 196, color: '#00D9FF' },
    { name: 'Mumbai', region: 'Maharashtra', x: 118, y: 242, color: '#8B5CF6' },
    { name: 'Bengaluru', region: 'Karnataka', x: 162, y: 312, color: '#00D9FF' },
    { name: 'Chennai', region: 'Tamil Nadu', x: 204, y: 318, color: '#246BFD' },
    { name: 'Hyderabad', region: 'Telangana', x: 184, y: 264, color: '#246BFD' },
    { name: 'Kolkata', region: 'West Bengal', x: 274, y: 204, color: '#8B5CF6' },
    { name: 'Guwahati', region: 'Assam · NE', x: 324, y: 154, color: '#00D9FF' },
  ];

  const links: [number, number][] = [
    [0, 1],
    [0, 2],
    [1, 2],
    [2, 3],
    [2, 6],
    [2, 7],
    [3, 4],
    [6, 4],
    [6, 5],
    [4, 5],
    [7, 8],
    [0, 7],
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.97 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.16 }}
      transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
      className="relative rounded-2xl ql-glass p-5 overflow-hidden"
    >
      <div className="flex items-center justify-between text-xs text-slate-300 mb-3">
        <span className="font-semibold text-white">Pan-India Regional Queue Mesh</span>
        <span className="font-mono text-cyan-300 tabular-nums">28 States · 8 UTs</span>
      </div>
      <svg
        viewBox="0 0 400 390"
        className="w-full h-[300px] sm:h-[330px]"
        role="img"
        aria-label="Futuristic regional queue network map across India"
      >
        <defs>
          <radialGradient id="qlMapGlow" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#246BFD" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#070B18" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="qlLinkGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00D9FF" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.45" />
          </linearGradient>
        </defs>

        <rect width="400" height="390" fill="url(#qlMapGlow)" />

        {/* Stylized faceted India regional silhouette */}
        <path
          d="M168 38 L206 54 L224 88 L210 112 L242 134 L276 142 L318 128 L356 144 L344 178 L302 184 L290 218 L244 248 L226 292 L202 356 L176 368 L150 326 L124 274 L108 232 L82 204 L98 168 L128 138 L142 96 L154 64 Z"
          fill="rgba(16, 28, 62, 0.72)"
          stroke="rgba(56, 189, 248, 0.35)"
          strokeWidth="1.5"
        />

        {/* Inter-city network arcs */}
        {links.map(([a, b], idx) => (
          <line
            key={idx}
            x1={hubs[a].x}
            y1={hubs[a].y}
            x2={hubs[b].x}
            y2={hubs[b].y}
            stroke="url(#qlLinkGrad)"
            strokeWidth="1.4"
            strokeDasharray="4 4"
            className="ql-dash-flow"
          />
        ))}

        {/* Regional Nodes with Pearl White specular centers */}
        {hubs.map((h) => (
          <g key={h.name}>
            <circle cx={h.x} cy={h.y} r="9" fill={h.color} fillOpacity="0.2" />
            <circle cx={h.x} cy={h.y} r="4.5" fill={h.color} />
            <circle cx={h.x} cy={h.y} r="1.8" fill="#F2F6FF" />
            <text
              x={h.x + 8}
              y={h.y + 4}
              fill="#F2F6FF"
              fontSize="10.5"
              fontFamily="DM Sans, sans-serif"
              fontWeight="600"
            >
              {h.name}
            </text>
          </g>
        ))}
      </svg>
      <p className="mt-2 text-xs text-slate-400">
        Cascading region hierarchy: Country → State / Union Territory → District → City → Locality
      </p>
    </motion.div>
  );
};

/**
 * Animated Multi-Stage 3D-feel Queue Progress Visualizer
 */
export const QueueProgress3DBar: React.FC<{
  status: string;
  position: number;
}> = ({ status, position }) => {
  const stages = [
    { key: 'waiting', label: 'Booked' },
    { key: 'checked_in', label: 'QR Checked In' },
    { key: 'serving', label: 'Now Serving' },
    { key: 'completed', label: 'Completed' },
  ];

  const activeIndex =
    status === 'completed'
      ? 3
      : status === 'serving'
        ? 2
        : status === 'checked_in'
          ? 1
          : status === 'waiting'
            ? 0
            : -1;

  const progressPct = activeIndex < 0 ? 0 : ((activeIndex + 1) / stages.length) * 100;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-cyan-300">Live Queue Progression</span>
        <span className="font-mono text-slate-300 tabular-nums">
          {status === 'serving'
            ? 'At Counter Now'
            : status === 'completed'
              ? 'Visit Completed'
              : position > 0
                ? `${position} ahead in queue`
                : status.replace('_', ' ')}
        </span>
      </div>
      <div className="h-2.5 w-full rounded-full bg-slate-900/90 border border-[#F2F6FF]/20 overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progressPct}%` }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="h-full rounded-full bg-gradient-to-r from-[#246BFD] via-[#00D9FF] to-[#F2F6FF]"
        />
      </div>
      <div className="grid grid-cols-4 gap-2 text-[11px]">
        {stages.map((st, idx) => (
          <div
            key={st.key}
            className={`font-medium ${idx <= activeIndex ? 'text-[#F2F6FF]' : 'text-slate-500'}`}
          >
            {st.label}
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Futuristic Crystalline AI Assistant Orb (no pulsating dots — smooth orbital ring + Pearl White reflection)
 */
export const AiAssistantOrb: React.FC<{ size?: 'sm' | 'md' }> = ({ size = 'md' }) => {
  const dim = size === 'sm' ? 'w-7 h-7' : 'w-9 h-9';
  return (
    <span className={`relative inline-flex items-center justify-center ${dim} shrink-0`} aria-hidden="true">
      <span className="absolute inset-0 rounded-full border border-[#F2F6FF]/55 ql-orbit-slow border-t-cyan-400 border-r-transparent" />
      <span className="relative w-3/4 h-3/4 rounded-full bg-gradient-to-br from-[#F2F6FF] via-[#00D9FF] to-[#246BFD] shadow-[0_0_16px_rgba(0,217,255,0.55)]" />
    </span>
  );
};
