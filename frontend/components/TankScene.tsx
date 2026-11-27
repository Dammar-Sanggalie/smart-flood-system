// ──────────────────────────────────────────────────
// components/TankScene.tsx — Precision Industrial 3D Digital Twin
// Clear Optical Tank with Sensor-Responsive Water Level
// ──────────────────────────────────────────────────
'use client';

import { useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Edges } from '@react-three/drei';
import * as THREE from 'three';
import type { TankConfig, WaterStatus } from '@/types';

// ── Zero-Network Offline Canvas Sprite Text Label ───────────────────────────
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

// ── Water Color (Always Consistent Ocean Blue) ────
const WATER_COLOR = '#0284c7';

// ── Water Body (Dynamic Fluid Mesh Following Sensor with Gentle Wave Motion) ──
function WaterBody({
  targetFill,
  tankW,
  tankD,
  tankH,
  frozen,
}: {
  targetFill: number;
  tankW: number;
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

  // Inner water dimensions slightly inside glass walls
  const innerW = tankW * 0.98;
  const innerD = tankD * 0.98;

  useFrame((_, delta) => {
    if (!meshRef.current || !surfaceRef.current) return;

    const dt = Math.min(delta, 0.05);
    timeRef.current += dt;

    // Detect if water level is actively changing
    const fillDiff = Math.abs(targetFill - currentFillRef.current);
    const targetDiff = Math.abs(targetFill - prevTargetFillRef.current);
    prevTargetFillRef.current = targetFill;

    // Surge wave energy when water is actively moving up or down
    if (!frozen && (fillDiff > 0.001 || targetDiff > 0.001)) {
      waveEnergyRef.current = Math.min(
        waveEnergyRef.current + fillDiff * 10.0 * dt + targetDiff * 6.0,
        1.0,
      );
    }
    // Naturally decay back toward a subtle calm idle wave (baseline 0.1)
    waveEnergyRef.current = THREE.MathUtils.lerp(waveEnergyRef.current, 0.1, dt * 2.8);

    // Smoothly interpolate water level to sensor target (responsive & stable)
    if (!frozen) {
      const lerpSpeed = Math.min(dt * 4.5, 0.2);
      currentFillRef.current += (targetFill - currentFillRef.current) * lerpSpeed;
    }

    const fill = Math.max(currentFillRef.current, 0.001);
    const waterHeight = fill * tankH;
    const waterY = -tankH / 2 + waterHeight / 2;
    const surfaceY = -tankH / 2 + waterHeight;

    // Scale volumetric water block
    meshRef.current.scale.y = waterHeight / tankH;
    meshRef.current.position.y = waterY;

    // Position top surface plane
    surfaceRef.current.position.y = surfaceY;

    // Dynamic wave ripple deformation on surface geometry (gentle & organic)
    const geom = planeGeomRef.current;
    if (geom && !frozen) {
      const pos = geom.attributes.position;
      const t = timeRef.current * 3.4;
      const currentAmp = 0.0075 * waveEnergyRef.current; // subtle max 7.5mm at peak surge

      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const dist = Math.sqrt(vx * vx + vy * vy);

        // Natural compound fluid wave (radial ripple + cross-swell)
        const wave1 = Math.sin(dist * 22 - t);
        const wave2 = Math.cos(vx * 16 + t * 0.75) * 0.45;
        const wave3 = Math.sin(vy * 18 - t * 0.6) * 0.45;

        // Smooth perimeter damping so water stays cleanly within chamber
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
      {/* 1. Volumetric Water Body (Always Blue) */}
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

      {/* 2. Distinct Water Top Surface Plane with Wave Deformations */}
      <mesh
        ref={surfaceRef}
        position={[0, -tankH / 2 + 0.01, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry ref={planeGeomRef} args={[innerW, innerD, 24, 24]} />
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
        {/* Crisp Surface Rim Line */}
        <Edges color="#bae6fd" lineWidth={1.5} />
      </mesh>
    </group>
  );
}

// ── Open Optical Reservoir Chamber (100% Transparent Glass) ──
function ReservoirChamber({ w, h, d }: { w: number; h: number; d: number }) {
  const glassThickness = 0.004;

  return (
    <group>
      {/* Front Optical Glass Wall */}
      <mesh position={[0, 0, d / 2]}>
        <boxGeometry args={[w, h, glassThickness]} />
        <meshPhysicalMaterial
          color="#ffffff"
          transparent
          opacity={0.08}
          roughness={0.04}
          metalness={0}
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
          opacity={0.08}
          roughness={0.04}
          metalness={0}
          transmission={0.96}
          ior={1.48}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Left Optical Glass Wall */}
      <mesh position={[-w / 2, 0, 0]}>
        <boxGeometry args={[glassThickness, h, d]} />
        <meshPhysicalMaterial
          color="#ffffff"
          transparent
          opacity={0.08}
          roughness={0.04}
          metalness={0}
          transmission={0.96}
          ior={1.48}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Right Optical Glass Wall */}
      <mesh position={[w / 2, 0, 0]}>
        <boxGeometry args={[glassThickness, h, d]} />
        <meshPhysicalMaterial
          color="#ffffff"
          transparent
          opacity={0.08}
          roughness={0.04}
          metalness={0}
          transmission={0.96}
          ior={1.48}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Heavy Base Plate (Brushed Titanium / Steel) */}
      <mesh position={[0, -h / 2 - 0.008, 0]}>
        <boxGeometry args={[w + 0.03, 0.016, d + 0.03]} />
        <meshStandardMaterial color="#475569" roughness={0.35} metalness={0.7} />
      </mesh>

      {/* Top Open Frame Rim (Open Center so water is visible from above) */}
      <group position={[0, h / 2 + 0.004, 0]}>
        {/* Front Bar */}
        <mesh position={[0, 0, d / 2]}>
          <boxGeometry args={[w + 0.02, 0.008, 0.014]} />
          <meshStandardMaterial color="#64748b" roughness={0.3} metalness={0.7} />
        </mesh>
        {/* Back Bar */}
        <mesh position={[0, 0, -d / 2]}>
          <boxGeometry args={[w + 0.02, 0.008, 0.014]} />
          <meshStandardMaterial color="#64748b" roughness={0.3} metalness={0.7} />
        </mesh>
        {/* Left Bar */}
        <mesh position={[-w / 2, 0, 0]}>
          <boxGeometry args={[0.014, 0.008, d - 0.014]} />
          <meshStandardMaterial color="#64748b" roughness={0.3} metalness={0.7} />
        </mesh>
        {/* Right Bar */}
        <mesh position={[w / 2, 0, 0]}>
          <boxGeometry args={[0.014, 0.008, d - 0.014]} />
          <meshStandardMaterial color="#64748b" roughness={0.3} metalness={0.7} />
        </mesh>
      </group>

      {/* Four Precision Stainless Steel Corner Pillars */}
      {[
        [-w / 2, -d / 2],
        [w / 2, -d / 2],
        [-w / 2, d / 2],
        [w / 2, d / 2],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0, z]}>
          <boxGeometry args={[0.014, h + 0.008, 0.014]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.25} metalness={0.75} />
        </mesh>
      ))}

      {/* Crisp Chamber Contour Outline (Invisible core with visible cyan edges) */}
      <mesh visible={false}>
        <boxGeometry args={[w, h, d]} />
        <Edges color="#0284c7" lineWidth={1.5} />
      </mesh>
    </group>
  );
}

// ── Graduated Measurement Scale (Etched Rulers) ────
function MetricScale({
  w,
  h,
  d,
  depthCm,
}: {
  w: number;
  h: number;
  d: number;
  depthCm: number;
}) {
  const steps = 10;
  const ticks = useMemo(() => {
    const arr: { pct: number; y: number; isMajor: boolean; label?: string }[] = [];
    for (let i = 0; i <= steps; i++) {
      const pct = (i / steps) * 100;
      const y = -h / 2 + (i / steps) * h;
      const isMajor = i % 2 === 0;
      const label = isMajor ? `${Math.round((pct / 100) * depthCm)}cm` : undefined;
      arr.push({ pct, y, isMajor, label });
    }
    return arr;
  }, [h, depthCm]);

  const scaleX = w / 2 + 0.015;
  const scaleZ = d / 2 + 0.002;

  return (
    <group position={[scaleX, 0, scaleZ]}>
      {ticks.map((t, idx) => (
        <group key={idx} position={[0, t.y, 0]}>
          {/* Tick marker */}
          <mesh position={[t.isMajor ? -0.015 : -0.008, 0, 0]}>
            <boxGeometry args={[t.isMajor ? 0.03 : 0.016, 0.002, 0.001]} />
            <meshBasicMaterial color={t.isMajor ? '#0f172a' : '#64748b'} />
          </mesh>
          {/* Offline Sprite Text Label */}
          {t.label && (
            <SpriteLabel
              text={t.label}
              position={[0.075, 0, 0]}
              color="#0f172a"
              scale={[0.14, 0.042]}
              align="left"
            />
          )}
        </group>
      ))}
    </group>
  );
}

// ── HC-SR04 Ultrasonic Transducer & Mount ─────────
function SensorTransducer({
  tankH,
  sensorOffset,
}: {
  tankH: number;
  sensorOffset: number;
}) {
  const y = tankH / 2 + sensorOffset;

  return (
    <group position={[0, y, 0]}>
      {/* Sensor mounting bracket crossbar */}
      <mesh position={[0, 0.035, 0]}>
        <boxGeometry args={[0.26, 0.008, 0.04]} />
        <meshStandardMaterial color="#64748b" roughness={0.3} metalness={0.7} />
      </mesh>

      {/* Sensor PCB Body (Engineering Blue) */}
      <mesh position={[0, 0.018, 0]}>
        <boxGeometry args={[0.11, 0.028, 0.045]} />
        <meshStandardMaterial color="#1e3a8a" roughness={0.5} metalness={0.2} />
      </mesh>

      {/* Ultrasonic Transmitter & Receiver Transducers */}
      <mesh position={[-0.03, 0, 0]}>
        <cylinderGeometry args={[0.013, 0.013, 0.022, 24]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.2} metalness={0.8} />
      </mesh>
      <mesh position={[0.03, 0, 0]}>
        <cylinderGeometry args={[0.013, 0.013, 0.022, 24]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.2} metalness={0.8} />
      </mesh>

      {/* Transducer mesh face (black centers) */}
      <mesh position={[-0.03, -0.0115, 0]}>
        <cylinderGeometry args={[0.009, 0.009, 0.002, 24]} />
        <meshBasicMaterial color="#0f172a" />
      </mesh>
      <mesh position={[0.03, -0.0115, 0]}>
        <cylinderGeometry args={[0.009, 0.009, 0.002, 24]} />
        <meshBasicMaterial color="#0f172a" />
      </mesh>

      {/* Sensor label */}
      <SpriteLabel
        text="S1 HULU"
        position={[0, 0.068, 0]}
        color="#0369a1"
        scale={[0.18, 0.048]}
      />
    </group>
  );
}

// ── Ultrasonic Acoustic Measurement Beam ──────────
function UltrasonicBeam({
  sensorY,
  waterY,
  status,
}: {
  sensorY: number;
  waterY: number;
  status: WaterStatus;
}) {
  const points = useMemo(() => {
    return [new THREE.Vector3(0, sensorY - 0.02, 0), new THREE.Vector3(0, waterY, 0)];
  }, [sensorY, waterY]);

  const geometry = useMemo(() => {
    return new THREE.BufferGeometry().setFromPoints(points);
  }, [points]);

  const beamColor =
    status === 'DANGER' ? '#e11d48' : status === 'WARNING' ? '#d97706' : '#0284c7';

  return (
    <group>
      {/* Dashed acoustic beam line */}
      <lineSegments geometry={geometry}>
        <lineDashedMaterial
          color={beamColor}
          dashSize={0.03}
          gapSize={0.02}
          transparent
          opacity={0.7}
        />
      </lineSegments>

      {/* Target ripple ring on the water surface */}
      <mesh position={[0, waterY + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.015, 0.035, 24]} />
        <meshBasicMaterial
          color={beamColor}
          transparent
          opacity={0.75}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

// ── Precision 3D Scene Assembly (3-Zone Spatial Rig) ─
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

function DownstreamSpillwayAndPlain({
  tankW,
  tankH,
  tankD,
  s2Fill,
  s3Fill,
  runoutRatio,
  spillActive,
  status,
}: {
  tankW: number;
  tankH: number;
  tankD: number;
  s2Fill: number;
  s3Fill: number;
  runoutRatio: number;
  spillActive: boolean;
  status: WaterStatus;
}) {
  const ch2W = 0.42;
  const ch2D = Math.min(tankD * 0.56, 0.44);
  const ch2H = Math.max(tankH * 0.34, 0.24);
  const ch2X = tankW / 2 + ch2W / 2 + 0.005;
  const ch2BaseY = -tankH / 2 + 0.04;

  const pl3W = 0.48;
  const pl3D = Math.min(tankD * 0.72, 0.54);
  const pl3H = 0.14;
  const pl3X = ch2X + ch2W / 2 + pl3W / 2 + 0.005;
  const pl3BaseY = -tankH / 2 + 0.015;

  const s2WaterH = Math.max(s2Fill * ch2H * 0.9, 0.002);
  const s3WaterH = Math.max(s3Fill * pl3H * 0.85, 0.002);
  const spreadLen = Math.max(runoutRatio * pl3W, s3Fill > 0.02 ? pl3W * 0.45 : 0.02);

  return (
    <group>
      {/* Spillway Waterfall Lip when S1 exceeds weir */}
      {spillActive && (
        <mesh position={[tankW / 2 + 0.01, -tankH / 2 + tankH * 0.56, 0]} rotation={[0, 0, -0.32]}>
          <boxGeometry args={[0.04, tankH * 0.28, ch2D * 0.58]} />
          <meshPhysicalMaterial
            color="#38bdf8"
            transparent
            opacity={0.72}
            roughness={0.05}
            transmission={0.35}
          />
        </mesh>
      )}

      {/* ZONE 2: Mid Spillway Acrylic Channel (S2) */}
      <group position={[ch2X, ch2BaseY + ch2H / 2, 0]}>
        <mesh position={[0, -ch2H / 2, 0]}>
          <boxGeometry args={[ch2W, 0.01, ch2D]} />
          <meshStandardMaterial color="#64748b" roughness={0.35} metalness={0.6} />
        </mesh>
        <mesh position={[0, 0, ch2D / 2]}>
          <boxGeometry args={[ch2W, ch2H, 0.004]} />
          <meshPhysicalMaterial color="#ffffff" transparent opacity={0.14} transmission={0.9} roughness={0.05} />
        </mesh>
        <mesh position={[0, 0, -ch2D / 2]}>
          <boxGeometry args={[ch2W, ch2H, 0.004]} />
          <meshPhysicalMaterial color="#ffffff" transparent opacity={0.14} transmission={0.9} roughness={0.05} />
        </mesh>
        {s2Fill > 0.01 && (
          <mesh position={[0, -ch2H / 2 + s2WaterH / 2 + 0.005, 0]}>
            <boxGeometry args={[ch2W * 0.98, s2WaterH, ch2D * 0.94]} />
            <meshPhysicalMaterial color="#0d9488" transparent opacity={0.78} roughness={0.08} />
          </mesh>
        )}
        {/* Overhead Sensor S2 */}
        <group position={[0, tankH / 2 + 0.14, 0]}>
          <mesh position={[0, 0.01, 0]}>
            <boxGeometry args={[0.09, 0.022, 0.036]} />
            <meshStandardMaterial color="#0f766e" roughness={0.4} />
          </mesh>
          <SpriteLabel
            text="S2 PELIMPAH"
            position={[0, 0.052, 0]}
            color="#0f766e"
            scale={[0.2, 0.05]}
          />
        </group>
      </group>

      {/* ZONE 3: Flat Downstream Floodplain Tray (S3) */}
      <group position={[pl3X, pl3BaseY + pl3H / 2, 0]}>
        <mesh position={[0, -pl3H / 2, 0]}>
          <boxGeometry args={[pl3W, 0.01, pl3D]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.4} metalness={0.5} />
        </mesh>
        <mesh position={[0, 0, pl3D / 2]}>
          <boxGeometry args={[pl3W, pl3H, 0.004]} />
          <meshPhysicalMaterial color="#ffffff" transparent opacity={0.14} transmission={0.9} roughness={0.05} />
        </mesh>
        <mesh position={[0, 0, -pl3D / 2]}>
          <boxGeometry args={[pl3W, pl3H, 0.004]} />
          <meshPhysicalMaterial color="#ffffff" transparent opacity={0.14} transmission={0.9} roughness={0.05} />
        </mesh>
        <mesh position={[pl3W / 2, 0, 0]}>
          <boxGeometry args={[0.004, pl3H, pl3D]} />
          <meshPhysicalMaterial color="#ffffff" transparent opacity={0.14} transmission={0.9} roughness={0.05} />
        </mesh>

        {/* Spreading Flood Sheet advancing from left toward houses */}
        {(s3Fill > 0.01 || runoutRatio > 0.45) && (
          <mesh position={[-pl3W / 2 + spreadLen / 2, -pl3H / 2 + s3WaterH / 2 + 0.005, 0]}>
            <boxGeometry args={[Math.min(spreadLen, pl3W * 0.98), s3WaterH, pl3D * 0.94]} />
            <meshPhysicalMaterial
              color={status === 'DANGER' ? '#0284c7' : '#38bdf8'}
              transparent
              opacity={0.78}
              roughness={0.08}
            />
          </mesh>
        )}

        {/* Miniature Architectural Scale Settlement Houses at Far Right */}
        {[-pl3D * 0.22, pl3D * 0.2].map((hz, i) => (
          <group key={i} position={[pl3W * 0.34, -pl3H / 2 + 0.032, hz]}>
            <mesh>
              <boxGeometry args={[0.055, 0.05, 0.065]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.035, 0]} rotation={[0, Math.PI / 4, 0]}>
              <coneGeometry args={[0.048, 0.035, 4]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.5} />
            </mesh>
          </group>
        ))}

        {/* Overhead Sensor S3 */}
        <group position={[0, tankH / 2 + 0.165, 0]}>
          <mesh position={[0, 0.01, 0]}>
            <boxGeometry args={[0.09, 0.022, 0.036]} />
            <meshStandardMaterial color="#c2410c" roughness={0.4} />
          </mesh>
          <SpriteLabel
            text="S3 HILIR"
            position={[0, 0.052, 0]}
            color="#c2410c"
            scale={[0.18, 0.05]}
          />
        </group>
      </group>

      {/* Overhead Aluminum Mounting Rail Spanning All 3 Sensors */}
      <mesh position={[tankW / 2 + ch2W * 0.95, tankH / 2 + 0.125, 0]}>
        <boxGeometry args={[tankW + ch2W + pl3W + 0.14, 0.012, 0.022]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.8} />
      </mesh>
    </group>
  );
}

function Scene({
  fillPercentage,
  waterLevelS2Cm = 0,
  waterLevelS3Cm = 0,
  spilloverActive = false,
  estimatedRunoutCm = 0,
  totalReachCm = 90,
  tankConfig,
  sensorValid,
  isStale,
  status,
}: TankSceneProps) {
  const SCALE = 1 / 100;
  const tankW = tankConfig.widthCm * SCALE;
  const tankH = tankConfig.depthCm * SCALE;
  const tankD = tankConfig.lengthCm * SCALE;
  const sensorOffset = Math.max(
    (tankConfig.sensorHeightCm - tankConfig.depthCm) * SCALE,
    0.08,
  );
  const sensorY = tankH / 2 + sensorOffset;

  const targetFill = sensorValid && !isStale ? Math.min(Math.max(fillPercentage / 100, 0), 1) : 0;
  const s2Fill = sensorValid && !isStale ? Math.min(Math.max(waterLevelS2Cm / 30, 0), 1) : 0;
  const s3Fill = sensorValid && !isStale ? Math.min(Math.max(waterLevelS3Cm / 20, 0), 1) : 0;
  const runoutRatio = Math.min(Math.max(estimatedRunoutCm / Math.max(totalReachCm, 1), 0), 1);

  const waterY = -tankH / 2 + targetFill * tankH;
  const frozen = !sensorValid || isStale;

  return (
    <>
      <ambientLight intensity={1.25} />
      <directionalLight
        position={[4, 8, 4]}
        intensity={2.0}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight position={[-4, 4, -4]} intensity={0.75} color="#f0f9ff" />
      <pointLight position={[0, sensorY + 0.2, 0]} intensity={0.5} color="#38bdf8" />

      <group position={[-0.38, 0, 0]}>
        <ReservoirChamber w={tankW} h={tankH} d={tankD} />
        <WaterBody
          targetFill={targetFill}
          tankW={tankW}
          tankD={tankD}
          tankH={tankH}
          frozen={frozen}
        />
        <MetricScale
          w={tankW}
          h={tankH}
          d={tankD}
          depthCm={tankConfig.depthCm}
        />
        <SensorTransducer tankH={tankH} sensorOffset={sensorOffset} />
        {!frozen && targetFill > 0 && (
          <UltrasonicBeam sensorY={sensorY} waterY={waterY} status={status} />
        )}
        <DownstreamSpillwayAndPlain
          tankW={tankW}
          tankH={tankH}
          tankD={tankD}
          s2Fill={s2Fill}
          s3Fill={s3Fill}
          runoutRatio={runoutRatio}
          spillActive={spilloverActive || s2Fill > 0.05}
          status={status}
        />
      </group>

      {/* Studio Floor Circle */}
      <mesh position={[0.05, -tankH / 2 - 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.25, 48]} />
        <meshBasicMaterial color="#f1f5f9" transparent opacity={0.65} />
      </mesh>

      <OrbitControls
        enablePan={false}
        minDistance={0.9}
        maxDistance={5.0}
        minPolarAngle={Math.PI / 8}
        maxPolarAngle={Math.PI / 2.05}
        target={[0.12, -0.02, 0]}
        autoRotate={!frozen}
        autoRotateSpeed={0.28}
        dampingFactor={0.05}
      />
    </>
  );
}

export default function TankScene(props: TankSceneProps) {
  return (
    <Canvas
      camera={{ position: [1.55, 0.92, 1.92], fov: 38 }}
      shadows
      gl={{ antialias: true, alpha: true }}
      style={{ background: 'transparent' }}
    >
      <Scene {...props} />
    </Canvas>
  );
}
