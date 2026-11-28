// ──────────────────────────────────────────────────
// components/TankScene.tsx — 3-Chamber Divided Aquarium (Sekat-Sekat)
// Digital Twin 3D Tiga Wadah / Akuarium Independen dengan Sekat Akrilik
// ──────────────────────────────────────────────────
'use client';

import { useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Edges } from '@react-three/drei';
import * as THREE from 'three';
import type { TankConfig, WaterStatus } from '@/types';

// ── Offline Canvas Sprite Text Label ───────────────────────────
function SpriteLabel({
  text,
  position,
  color = '#0f172a',
  scale = [0.22, 0.06],
  align = 'center',
}: {
  text: string;
  position: [number, number, number];
  color?: string;
  scale?: [number, number];
  align?: 'left' | 'center';
}) {
  const texture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = 'bold 28px ui-sans-serif, system-ui, -apple-system, sans-serif';
      ctx.fillStyle = color;
      ctx.textBaseline = 'middle';
      ctx.textAlign = align;
      const x = align === 'left' ? 8 : canvas.width / 2;
      ctx.fillText(text, x, canvas.height / 2);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, [text, color, align]);

  useEffect(() => {
    return () => {
      texture?.dispose();
    };
  }, [texture]);

  if (!texture) return null;

  return (
    <sprite position={position} scale={[scale[0], scale[1], 1]}>
      <spriteMaterial map={texture} transparent depthWrite={false} />
    </sprite>
  );
}

const WATER_COLOR = '#0284c7';

// ── Water Body (Dynamic Fluid Mesh Following Sensor with Gentle Wave Motion) ──
function ChamberWater({
  targetFill,
  chW,
  tankD,
  tankH,
  frozen,
}: {
  targetFill: number;
  chW: number;
  tankD: number;
  tankH: number;
  frozen: boolean;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const surfaceRef = useRef<THREE.Mesh>(null);
  const planeGeomRef = useRef<THREE.PlaneGeometry>(null);
  const currentFillRef = useRef(targetFill);
  const prevTargetFillRef = useRef(targetFill);
  const waveEnergyRef = useRef(0.1);
  const timeRef = useRef(0);

  const innerW = chW * 0.95;
  const innerD = tankD * 0.96;

  useFrame((_, delta) => {
    if (!meshRef.current || !surfaceRef.current) return;

    const dt = Math.min(delta, 0.05);
    timeRef.current += dt;

    const fillDiff = Math.abs(targetFill - currentFillRef.current);
    const targetDiff = Math.abs(targetFill - prevTargetFillRef.current);
    prevTargetFillRef.current = targetFill;

    if (!frozen && (fillDiff > 0.001 || targetDiff > 0.001)) {
      waveEnergyRef.current = Math.min(
        waveEnergyRef.current + fillDiff * 10.0 * dt + targetDiff * 6.0,
        1.0,
      );
    }
    waveEnergyRef.current = THREE.MathUtils.lerp(waveEnergyRef.current, 0.1, dt * 2.8);

    if (!frozen) {
      const lerpSpeed = Math.min(dt * 5.0, 0.25);
      currentFillRef.current += (targetFill - currentFillRef.current) * lerpSpeed;
    }

    const fill = Math.max(currentFillRef.current, 0.001);
    const waterHeight = fill * tankH;
    const waterY = -tankH / 2 + waterHeight / 2;
    const surfaceY = -tankH / 2 + waterHeight;

    meshRef.current.scale.y = Math.max(waterHeight / tankH, 0.001);
    meshRef.current.position.y = waterY;

    surfaceRef.current.position.y = surfaceY;

    const geom = planeGeomRef.current;
    if (geom && !frozen) {
      const pos = geom.attributes.position;
      const t = timeRef.current * 3.4;
      const currentAmp = 0.006 * waveEnergyRef.current;

      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const dist = Math.sqrt(vx * vx + vy * vy);

        const wave1 = Math.sin(dist * 20 - t);
        const wave2 = Math.cos(vx * 14 + t * 0.75) * 0.45;
        const wave3 = Math.sin(vy * 16 - t * 0.6) * 0.45;

        const taperX = Math.cos(Math.min(Math.abs(vx) / (innerW * 0.5), 1) * (Math.PI * 0.46));
        const taperY = Math.cos(Math.min(Math.abs(vy) / (innerD * 0.5), 1) * (Math.PI * 0.46));
        const taper = Math.max(taperX * taperY, 0.25);

        pos.setZ(i, (wave1 + wave2 + wave3) * currentAmp * taper);
      }
      pos.needsUpdate = true;
      geom.computeVertexNormals();
    }
  });

  return (
    <group>
      <mesh ref={meshRef} position={[0, -tankH / 2, 0]}>
        <boxGeometry args={[innerW, tankH, innerD]} />
        <meshPhysicalMaterial
          color={WATER_COLOR}
          transparent
          opacity={0.82}
          roughness={0.06}
          metalness={0.08}
          transmission={0.3}
          ior={1.333}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh
        ref={surfaceRef}
        position={[0, -tankH / 2 + 0.01, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry ref={planeGeomRef} args={[innerW, innerD, 16, 16]} />
        <meshPhysicalMaterial
          color={WATER_COLOR}
          transparent
          opacity={0.92}
          roughness={0.04}
          metalness={0.12}
          clearcoat={1}
          clearcoatRoughness={0.05}
          side={THREE.DoubleSide}
        />
        <Edges color="#bae6fd" lineWidth={1.5} />
      </mesh>
    </group>
  );
}

// ── Ultrasonic Transducer Model ─────────────────────────────────
function TransducerUnit({
  label,
  sublabel,
  labelColor = '#0369a1',
}: {
  label: string;
  sublabel?: string;
  labelColor?: string;
}) {
  return (
    <group>
      {/* PCB Body */}
      <mesh position={[0, 0.018, 0]}>
        <boxGeometry args={[0.095, 0.024, 0.04]} />
        <meshStandardMaterial color="#1e3a8a" roughness={0.5} metalness={0.2} />
      </mesh>

      {/* 2 Ultrasonic Eyes (Transmitter + Receiver) */}
      <mesh position={[-0.026, 0, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.02, 24]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.2} metalness={0.8} />
      </mesh>
      <mesh position={[0.026, 0, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.02, 24]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.2} metalness={0.8} />
      </mesh>
      <mesh position={[-0.026, -0.0105, 0]}>
        <cylinderGeometry args={[0.008, 0.008, 0.002, 24]} />
        <meshBasicMaterial color="#0f172a" />
      </mesh>
      <mesh position={[0.026, -0.0105, 0]}>
        <cylinderGeometry args={[0.008, 0.008, 0.002, 24]} />
        <meshBasicMaterial color="#0f172a" />
      </mesh>

      {/* Label Title */}
      <SpriteLabel
        text={label}
        position={[0, 0.055, 0]}
        color={labelColor}
        scale={[0.18, 0.045]}
      />
    </group>
  );
}

// ── Acoustic Measurement Beam ──────────────────────────────────
function ChamberBeam({
  sensorY,
  waterY,
  fillRatio,
}: {
  sensorY: number;
  waterY: number;
  fillRatio: number;
}) {
  const points = useMemo(() => {
    return [new THREE.Vector3(0, sensorY - 0.015, 0), new THREE.Vector3(0, waterY, 0)];
  }, [sensorY, waterY]);

  const geometry = useMemo(() => {
    return new THREE.BufferGeometry().setFromPoints(points);
  }, [points]);

  const beamColor =
    fillRatio >= 0.75 ? '#e11d48' : fillRatio >= 0.5 ? '#d97706' : '#0284c7';

  return (
    <group>
      <lineSegments geometry={geometry}>
        <lineDashedMaterial
          color={beamColor}
          dashSize={0.025}
          gapSize={0.018}
          transparent
          opacity={0.75}
        />
      </lineSegments>
      <mesh position={[0, waterY + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.012, 0.028, 24]} />
        <meshBasicMaterial color={beamColor} transparent opacity={0.8} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

// ── 3-Chamber Optical Glass Aquarium Frame with Acrylic Dividers (Sekat) ──
function ThreeCompartmentGlassRig({
  w,
  h,
  d,
  chW,
}: {
  w: number;
  h: number;
  d: number;
  chW: number;
}) {
  const glassThickness = 0.004;
  const dividerX1 = -w / 6;
  const dividerX2 = w / 6;

  return (
    <group>
      {/* Front Optical Glass Wall */}
      <mesh position={[0, 0, d / 2]}>
        <boxGeometry args={[w, h, glassThickness]} />
        <meshPhysicalMaterial
          color="#ffffff"
          transparent
          opacity={0.09}
          roughness={0.04}
          transmission={0.96}
          ior={1.48}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Back Optical Glass Wall */}
      <mesh position={[0, 0, -d / 2]}>
        <boxGeometry args={[w, h, glassThickness]} />
        <meshPhysicalMaterial
          color="#ffffff"
          transparent
          opacity={0.09}
          roughness={0.04}
          transmission={0.96}
          ior={1.48}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Outer Left Wall */}
      <mesh position={[-w / 2, 0, 0]}>
        <boxGeometry args={[glassThickness, h, d]} />
        <meshPhysicalMaterial
          color="#ffffff"
          transparent
          opacity={0.12}
          roughness={0.04}
          transmission={0.95}
          ior={1.48}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Outer Right Wall */}
      <mesh position={[w / 2, 0, 0]}>
        <boxGeometry args={[glassThickness, h, d]} />
        <meshPhysicalMaterial
          color="#ffffff"
          transparent
          opacity={0.12}
          roughness={0.04}
          transmission={0.95}
          ior={1.48}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* ── SEKAT 1 (Acrylic Divider between Wadah A & Wadah B) ── */}
      <group position={[dividerX1, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.006, h, d]} />
          <meshPhysicalMaterial
            color="#e0f2fe"
            transparent
            opacity={0.25}
            roughness={0.08}
            metalness={0.05}
            transmission={0.88}
            ior={1.49}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Frosted Divider Top Edge */}
        <mesh position={[0, h / 2, 0]}>
          <boxGeometry args={[0.008, 0.004, d]} />
          <meshStandardMaterial color="#0284c7" roughness={0.3} />
        </mesh>
      </group>

      {/* ── SEKAT 2 (Acrylic Divider between Wadah B & Wadah C) ── */}
      <group position={[dividerX2, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.006, h, d]} />
          <meshPhysicalMaterial
            color="#e0f2fe"
            transparent
            opacity={0.25}
            roughness={0.08}
            metalness={0.05}
            transmission={0.88}
            ior={1.49}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Frosted Divider Top Edge */}
        <mesh position={[0, h / 2, 0]}>
          <boxGeometry args={[0.008, 0.004, d]} />
          <meshStandardMaterial color="#0284c7" roughness={0.3} />
        </mesh>
      </group>

      {/* Heavy Steel Base Plate */}
      <mesh position={[0, -h / 2 - 0.008, 0]}>
        <boxGeometry args={[w + 0.03, 0.016, d + 0.03]} />
        <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.7} />
      </mesh>

      {/* Top Frame Outer Aluminum Rim */}
      <group position={[0, h / 2 + 0.004, 0]}>
        <mesh position={[0, 0, d / 2]}>
          <boxGeometry args={[w + 0.02, 0.008, 0.012]} />
          <meshStandardMaterial color="#64748b" roughness={0.3} metalness={0.7} />
        </mesh>
        <mesh position={[0, 0, -d / 2]}>
          <boxGeometry args={[w + 0.02, 0.008, 0.012]} />
          <meshStandardMaterial color="#64748b" roughness={0.3} metalness={0.7} />
        </mesh>
        <mesh position={[-w / 2, 0, 0]}>
          <boxGeometry args={[0.012, 0.008, d - 0.012]} />
          <meshStandardMaterial color="#64748b" roughness={0.3} metalness={0.7} />
        </mesh>
        <mesh position={[w / 2, 0, 0]}>
          <boxGeometry args={[0.012, 0.008, d - 0.012]} />
          <meshStandardMaterial color="#64748b" roughness={0.3} metalness={0.7} />
        </mesh>
      </group>

      {/* 4 Corner Aluminum Posts */}
      {[
        [-w / 2, -d / 2],
        [w / 2, -d / 2],
        [-w / 2, d / 2],
        [w / 2, d / 2],
      ].map(([px, pz], i) => (
        <mesh key={i} position={[px, 0, pz]}>
          <boxGeometry args={[0.012, h + 0.008, 0.012]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.25} metalness={0.75} />
        </mesh>
      ))}

      {/* Subtle Cyan Outlines on Aquarium Geometry */}
      <mesh visible={false}>
        <boxGeometry args={[w, h, d]} />
        <Edges color="#0284c7" lineWidth={1.2} />
      </mesh>
    </group>
  );
}

// ── Scene Assembly ──────────────────────────────────────────────
interface TankSceneProps {
  distanceCm: number;
  waterLevelCm: number;
  waterLevelS2Cm?: number;
  waterLevelS3Cm?: number;
  fillPercentage: number;
  spilloverActive?: boolean;
  estimatedRunoutCm?: number;
  totalReachCm?: number;
  tankConfig: TankConfig;
  sensorValid: boolean;
  isStale: boolean;
  status: WaterStatus;
}

function Scene({
  fillPercentage,
  waterLevelCm = 0,
  waterLevelS2Cm = 0,
  waterLevelS3Cm = 0,
  tankConfig,
  sensorValid,
  isStale,
  status,
}: TankSceneProps) {
  // Rig Dimensions: 3 Equal Compartments (Wadah A, B, C)
  const totalW = 1.05; // 105 cm normalized scale
  const chW = totalW / 3; // 35 cm per chamber
  const depthCm = tankConfig.depthCm > 0 ? tankConfig.depthCm : 50;
  const tankH = 0.42;
  const tankD = 0.36;

  const sensorOffset = 0.12;
  const sensorY = tankH / 2 + sensorOffset;
  const frozen = !sensorValid || isStale;

  // Center X coordinates for the 3 chambers
  const xA = -chW; // -0.35 (Wadah A)
  const xB = 0;    // 0.00 (Wadah B)
  const xC = chW;  // +0.35 (Wadah C)

  // Calculate individual fill ratio [0, 1] for each chamber
  const fillA = !frozen
    ? Math.min(Math.max((waterLevelCm > 0 ? waterLevelCm : (fillPercentage / 100) * depthCm) / depthCm, 0), 1)
    : 0;

  const fillB = !frozen
    ? Math.min(Math.max(waterLevelS2Cm / depthCm, 0), 1)
    : 0;

  const fillC = !frozen
    ? Math.min(Math.max(waterLevelS3Cm / depthCm, 0), 1)
    : 0;

  const waterYA = -tankH / 2 + fillA * tankH;
  const waterYB = -tankH / 2 + fillB * tankH;
  const waterYC = -tankH / 2 + fillC * tankH;

  return (
    <>
      <ambientLight intensity={1.3} />
      <directionalLight position={[4, 8, 4]} intensity={2.0} castShadow />
      <directionalLight position={[-4, 4, -4]} intensity={0.75} color="#f0f9ff" />
      <pointLight position={[0, sensorY + 0.25, 0]} intensity={0.6} color="#38bdf8" />

      <group position={[0, -0.02, 0]}>
        {/* 1. Main 3-Compartment Aquarium Frame with Acrylic Sekat */}
        <ThreeCompartmentGlassRig w={totalW} h={tankH} d={tankD} chW={chW} />

        {/* 2. Overhead Aluminum Mounting Bar Across All 3 Transducers */}
        <mesh position={[0, sensorY + 0.028, 0]}>
          <boxGeometry args={[totalW + 0.08, 0.01, 0.03]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.8} />
        </mesh>

        {/* ── WADAH A (Akuarium 1 / S1 Hulu) ── */}
        <group position={[xA, 0, 0]}>
          <ChamberWater
            targetFill={fillA}
            chW={chW}
            tankD={tankD}
            tankH={tankH}
            frozen={frozen}
          />
          <group position={[0, sensorY, 0]}>
            <TransducerUnit
              label="WADAH A (S1)"
              labelColor="#0284c7"
            />
          </group>
          {!frozen && fillA > 0.01 && (
            <ChamberBeam sensorY={sensorY} waterY={waterYA} fillRatio={fillA} />
          )}
        </group>

        {/* ── WADAH B (Akuarium 2 / S2 Tengah) ── */}
        <group position={[xB, 0, 0]}>
          <ChamberWater
            targetFill={fillB}
            chW={chW}
            tankD={tankD}
            tankH={tankH}
            frozen={frozen}
          />
          <group position={[0, sensorY, 0]}>
            <TransducerUnit
              label="WADAH B (S2)"
              labelColor="#0d9488"
            />
          </group>
          {!frozen && fillB > 0.01 && (
            <ChamberBeam sensorY={sensorY} waterY={waterYB} fillRatio={fillB} />
          )}
        </group>

        {/* ── WADAH C (Akuarium 3 / S3 Hilir) ── */}
        <group position={[xC, 0, 0]}>
          <ChamberWater
            targetFill={fillC}
            chW={chW}
            tankD={tankD}
            tankH={tankH}
            frozen={frozen}
          />
          <group position={[0, sensorY, 0]}>
            <TransducerUnit
              label="WADAH C (S3)"
              labelColor="#c2410c"
            />
          </group>
          {!frozen && fillC > 0.01 && (
            <ChamberBeam sensorY={sensorY} waterY={waterYC} fillRatio={fillC} />
          )}
        </group>
      </group>

      {/* Studio Floor Circle */}
      <mesh position={[0, -tankH / 2 - 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.15, 48]} />
        <meshBasicMaterial color="#f1f5f9" transparent opacity={0.7} />
      </mesh>

      <OrbitControls
        enablePan={false}
        minDistance={0.8}
        maxDistance={4.5}
        minPolarAngle={Math.PI / 8}
        maxPolarAngle={Math.PI / 2.05}
        target={[0, 0, 0]}
        autoRotate={!frozen}
        autoRotateSpeed={0.25}
        dampingFactor={0.05}
      />
    </>
  );
}

export default function TankScene(props: TankSceneProps) {
  return (
    <Canvas
      camera={{ position: [0.0, 0.75, 1.65], fov: 38 }}
      shadows
      gl={{ antialias: true, alpha: true }}
      style={{ background: 'transparent' }}
    >
      <Scene {...props} />
    </Canvas>
  );
}
