import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Line, Sparkles, Stars } from '@react-three/drei';
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';

/* ------------------------------------------------------------------ utils */
function mulberry(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const RED = '#ff2a1f';
const CYAN = '#00e5ff';

/** Pointer parallax driven by a window listener (no React re-renders). */
function usePointerParallax(ref, strength = 0.35) {
  const target = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const onMove = (e) => {
      target.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      target.current.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);
  useFrame((_, delta) => {
    if (!ref.current) return;
    const k = 1 - Math.pow(0.0015, delta); // frame-rate independent lerp
    ref.current.rotation.y += ((target.current.x * strength) - ref.current.rotation.y) * k;
    ref.current.rotation.x += ((target.current.y * -strength * 0.55) - ref.current.rotation.x) * k;
  });
}

/* ------------------------------------------------------------- globe bits */
function GlobePoints({ radius = 2.05, count = 1400 }) {
  const positions = useMemo(() => {
    const rand = mulberry(1337);
    const arr = new Float32Array(count * 3);
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i += 1) {
      const y = 1 - (i / (count - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i + rand() * 0.02;
      arr[i * 3] = Math.cos(theta) * r * radius;
      arr[i * 3 + 1] = y * radius;
      arr[i * 3 + 2] = Math.sin(theta) * r * radius;
    }
    return arr;
  }, [radius, count]);
  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.028} color="#67e8f9" transparent opacity={0.75} sizeAttenuation depthWrite={false} />
    </points>
  );
}

function makeArcs(radius = 2.05, count = 8) {
  const rand = mulberry(4242);
  const arcs = [];
  const surface = () => {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    return new THREE.Vector3(
      radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.sin(theta),
    );
  };
  for (let i = 0; i < count; i += 1) {
    const a = surface();
    let b = surface();
    if (a.distanceTo(b) < 1.6) b = surface();
    const mid = a.clone().add(b).multiplyScalar(0.5)
      .normalize().multiplyScalar(radius + a.distanceTo(b) * 0.34);
    arcs.push({
      curve: new THREE.QuadraticBezierCurve3(a, mid, b),
      color: i % 3 === 0 ? CYAN : RED,
      speed: 0.14 + rand() * 0.18,
      offset: rand(),
    });
  }
  return arcs;
}

function AttackArc({ arc }) {
  const packet = useRef();
  const points = useMemo(() => arc.curve.getPoints(56).map((p) => [p.x, p.y, p.z]), [arc]);
  useFrame(({ clock }) => {
    if (!packet.current) return;
    const t = (clock.elapsedTime * arc.speed + arc.offset) % 1;
    packet.current.position.copy(arc.curve.getPoint(t));
    const s = 0.7 + Math.sin(clock.elapsedTime * 6 + arc.offset * 20) * 0.25;
    packet.current.scale.setScalar(s);
  });
  return (
    <group>
      <Line points={points} color={arc.color} lineWidth={1.1} transparent opacity={0.55} />
      <mesh ref={packet}>
        <sphereGeometry args={[arc.color === CYAN ? 0.045 : 0.06, 10, 10]} />
        <meshBasicMaterial color={arc.color} />
      </mesh>
    </group>
  );
}

/** Debris field — one instanced draw call, matrices updated per frame. */
function Shards({ count = 90, inner = 2.55, outer = 3.9, color = RED }) {
  const mesh = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo(() => {
    const rand = mulberry(777);
    return Array.from({ length: count }, () => ({
      radius: inner + rand() * (outer - inner),
      speed: (rand() - 0.5) * 0.9,
      phase: rand() * Math.PI * 2,
      tilt: (rand() - 0.5) * 1.8,
      scale: 0.05 + rand() * 0.13,
      spin: rand() * 2.2,
    }));
  }, [count, inner, outer]);

  useFrame(({ clock }) => {
    const m = mesh.current;
    if (!m) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < seeds.length; i += 1) {
      const s = seeds[i];
      const a = s.phase + t * s.speed;
      dummy.position.set(Math.cos(a) * s.radius, Math.sin(a * 0.9 + s.phase) * s.radius * 0.42 * Math.cos(s.tilt), Math.sin(a) * s.radius);
      dummy.rotation.set(t * s.spin + s.phase, t * s.spin * 0.7, s.phase);
      dummy.scale.setScalar(s.scale);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
      <tetrahedronGeometry args={[1, 0]} />
      <meshBasicMaterial color={color} wireframe transparent opacity={0.65} />
    </instancedMesh>
  );
}

function PulsingCore() {
  const wrap = useRef();
  const shell = useRef();
  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    if (wrap.current) {
      wrap.current.rotation.y += delta * 0.3;
      wrap.current.rotation.x += delta * 0.11;
      const s = 1 + Math.sin(t * 2.2) * 0.035;
      wrap.current.scale.setScalar(s);
    }
    if (shell.current) shell.current.rotation.y -= delta * 0.18;
  });
  return (
    <group ref={wrap}>
      <mesh>
        <icosahedronGeometry args={[0.62, 1]} />
        <meshStandardMaterial color="#450a0a" emissive="#e10600" emissiveIntensity={0.55} wireframe />
      </mesh>
      <mesh ref={shell}>
        <icosahedronGeometry args={[0.92, 1]} />
        <meshBasicMaterial color={RED} wireframe transparent opacity={0.28} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.3, 24, 24]} />
        <meshStandardMaterial color="#ff2a1f" emissive="#ff2a1f" emissiveIntensity={2.4} roughness={0.25} />
      </mesh>
    </group>
  );
}

function OrbitSatellite({ radius, tilt, speed, color }) {
  const ref = useRef();
  useFrame((_, delta) => { if (ref.current) ref.current.rotation.z += delta * speed; });
  return (
    <group rotation={[tilt, 0, 0]}>
      <group ref={ref}>
        <mesh>
          <torusGeometry args={[radius, 0.006, 8, 160]} />
          <meshBasicMaterial color={color} transparent opacity={0.5} />
        </mesh>
        <mesh position={[radius, 0, 0]}>
          <octahedronGeometry args={[0.09, 0]} />
          <meshBasicMaterial color={color} wireframe />
        </mesh>
      </group>
    </group>
  );
}

function GlobeScene() {
  const group = useRef();
  usePointerParallax(group, 0.4);
  const spin = useRef();
  const arcs = useMemo(() => makeArcs(), []);
  useFrame((_, delta) => { if (spin.current) spin.current.rotation.y += delta * 0.09; });
  return (
    <group ref={group}>
      <ambientLight intensity={0.55} />
      <pointLight position={[5, 4, 5]} intensity={26} color="#ff2a1f" />
      <pointLight position={[-6, -3, 4]} intensity={18} color="#00e5ff" />
      <group ref={spin}>
        <mesh>
          <sphereGeometry args={[2.05, 40, 40]} />
          <meshBasicMaterial color="#e10600" wireframe transparent opacity={0.055} />
        </mesh>
        {[0, Math.PI / 3, -Math.PI / 3].map((r, i) => (
          <mesh key={i} rotation={[Math.PI / 2 + r * 0.35, 0, r]}>
            <torusGeometry args={[2.05, 0.004, 6, 140]} />
            <meshBasicMaterial color={i === 1 ? CYAN : RED} transparent opacity={0.3} />
          </mesh>
        ))}
        <GlobePoints />
        {arcs.map((arc, i) => <AttackArc key={i} arc={arc} />)}
      </group>
      <Float speed={1.6} rotationIntensity={0.3} floatIntensity={0.55}>
        <PulsingCore />
      </Float>
      <OrbitSatellite radius={2.7} tilt={Math.PI / 3.1} speed={0.5} color={CYAN} />
      <OrbitSatellite radius={3.0} tilt={-Math.PI / 4.2} speed={-0.34} color={RED} />
      <Shards />
      <Sparkles count={90} scale={[9, 6, 6]} size={2.2} speed={0.35} color={RED} opacity={0.7} />
      <Sparkles count={60} scale={[10, 7, 6]} size={1.7} speed={0.25} color={CYAN} opacity={0.55} />
      <Stars radius={26} depth={22} count={1500} factor={3} saturation={0} fade speed={0.6} />
    </group>
  );
}

function CoreScene() {
  const group = useRef();
  const knot = useRef();
  usePointerParallax(group, 0.55);
  useFrame((_, delta) => {
    if (!knot.current) return;
    knot.current.rotation.x += delta * 0.28;
    knot.current.rotation.y += delta * 0.36;
  });
  return (
    <group ref={group}>
      <ambientLight intensity={0.6} />
      <pointLight position={[4, 3, 4]} intensity={24} color="#ff2a1f" />
      <pointLight position={[-4, -2, 3]} intensity={14} color="#00e5ff" />
      <mesh ref={knot}>
        <torusKnotGeometry args={[1.05, 0.24, 120, 14]} />
        <meshBasicMaterial color={RED} wireframe transparent opacity={0.42} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.34, 24, 24]} />
        <meshStandardMaterial color="#7f1d1d" emissive="#e10600" emissiveIntensity={1.1} roughness={0.35} />
      </mesh>
      <OrbitSatellite radius={2.15} tilt={Math.PI / 3} speed={0.7} color={CYAN} />
      <OrbitSatellite radius={2.45} tilt={-Math.PI / 4} speed={-0.5} color={RED} />
      <Shards count={70} inner={1.9} outer={3.1} />
      <Sparkles count={70} scale={[7, 5, 5]} size={2} speed={0.4} color={RED} opacity={0.7} />
      <Stars radius={22} depth={18} count={1100} factor={3} saturation={0} fade speed={0.6} />
    </group>
  );
}

/* ------------------------------------------------------------------ shell */
export default function Scene3D({ variant = 'globe', className = '' }) {
  const hostRef = useRef(null);
  const [active, setActive] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [lowPower, setLowPower] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setReducedMotion(preference.matches);
    updatePreference();
    preference.addEventListener?.('change', updatePreference);
    setLowPower((navigator.hardwareConcurrency || 8) <= 4);
    return () => preference.removeEventListener?.('change', updatePreference);
  }, []);

  // Pause rendering entirely when the canvas scrolls out of view.
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return undefined;
    const obs = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { threshold: 0.04 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const isGlobe = variant === 'globe';
  if (reducedMotion || lowPower) {
    return <div ref={hostRef} className={`relative overflow-hidden bg-[radial-gradient(circle_at_55%_45%,rgba(225,6,0,0.2),transparent_42%),linear-gradient(135deg,#090909,#120606)] ${className}`} aria-hidden="true" />;
  }
  return (
    <div ref={hostRef} className={className} aria-hidden="true">
      <Canvas
        dpr={[1, 2]}
        frameloop={active && !reducedMotion ? 'always' : 'never'}
        camera={{ position: isGlobe ? [0, 0.35, 7.1] : [0, 0.2, 5.4], fov: isGlobe ? 42 : 45 }}
        gl={{ antialias: true, alpha: !isGlobe, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => gl.setClearColor('#000000', isGlobe ? 1 : 0)}
      >
        {isGlobe ? <GlobeScene /> : <CoreScene />}
        {isGlobe && (
          <EffectComposer multisampling={2}>
            <Bloom intensity={1.15} luminanceThreshold={0.18} luminanceSmoothing={0.32} mipmapBlur />
            <Noise opacity={0.055} />
            <Vignette eskil={false} offset={0.22} darkness={0.78} />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
}
