import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { FINISHES, type Build, type PartConfig } from "@/lib/sneaker-config";

export type CameraView = "hero" | "side" | "sole" | "top";

const VIEWS: Record<CameraView, [number, number, number]> = {
  hero: [3.4, 1.5, 6.0],
  side: [0, 0.6, 7.2],
  sole: [1.6, -4.8, 3.2],
  top: [0.8, 6.8, 0.8],
};

// ---------- procedural textures (generated once, no network) ----------
function makeTexture(draw: (ctx: CanvasRenderingContext2D, s: number) => void, repeat: number) {
  const s = 256;
  const c = document.createElement("canvas");
  c.width = c.height = s;
  const ctx = c.getContext("2d");
  if (ctx) draw(ctx, s);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 8;
  return t;
}

function useTextures() {
  return useMemo(() => {
    const knit = makeTexture((ctx, s) => {
      ctx.fillStyle = "#808080";
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 8) {
        for (let x = 0; x < s; x += 8) {
          const g = ctx.createRadialGradient(x + 4, y + 4, 0, x + 4, y + 4, 5);
          g.addColorStop(0, "#ffffff");
          g.addColorStop(1, "#3a3a3a");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(x + 4, y + 4, 3, 4, (x + y) % 16 === 0 ? 0.5 : -0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }, 6);
    const carbon = makeTexture((ctx, s) => {
      const n = 16;
      const w = s / n;
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const horiz = (x + y) % 2 === 0;
          const g = horiz ? ctx.createLinearGradient(x * w, 0, x * w + w, 0) : ctx.createLinearGradient(0, y * w, 0, y * w + w);
          g.addColorStop(0, "#9a9a9a");
          g.addColorStop(0.5, "#ffffff");
          g.addColorStop(1, "#7a7a7a");
          ctx.fillStyle = g;
          ctx.fillRect(x * w, y * w, w, w);
        }
    }, 4);
    const suede = makeTexture((ctx, s) => {
      ctx.fillStyle = "#dddddd";
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 9000; i++) {
        const v = 180 + Math.floor(Math.random() * 75);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(Math.random() * s, Math.random() * s, 1.5, 1.5);
      }
    }, 3);
    return { knit, carbon, suede };
  }, []);
}

function PartMaterial({ cfg, tex }: { cfg: PartConfig; tex: ReturnType<typeof useTextures> }) {
  const f = FINISHES[cfg.finish];
  const map = cfg.finish === "carbon" ? tex.carbon : cfg.finish === "suede" ? tex.suede : null;
  const bump = cfg.finish === "knit" ? tex.knit : cfg.finish === "carbon" ? tex.carbon : cfg.finish === "suede" ? tex.suede : null;
  return (
    <meshPhysicalMaterial
      key={cfg.finish}
      color={cfg.color}
      roughness={f.roughness}
      metalness={f.metalness}
      clearcoat={f.clearcoat}
      clearcoatRoughness={0.15}
      sheen={f.sheen}
      sheenColor={cfg.color}
      sheenRoughness={0.6}
      map={map}
      bumpMap={bump}
      bumpScale={cfg.finish === "knit" ? 0.8 : 0.5}
      envMapIntensity={1.1}
    />
  );
}

// ---------- geometry ----------
function footprint(scale = 1) {
  const s = new THREE.Shape();
  // outline of a right foot sole, x = length (heel -> toe), y = width
  s.moveTo(-1.45 * scale, 0);
  s.bezierCurveTo(-1.45 * scale, 0.42 * scale, -1.1 * scale, 0.5 * scale, -0.6 * scale, 0.46 * scale);
  s.bezierCurveTo(0.1 * scale, 0.42 * scale, 0.5 * scale, 0.58 * scale, 1.05 * scale, 0.56 * scale);
  s.bezierCurveTo(1.55 * scale, 0.52 * scale, 1.62 * scale, -0.2 * scale, 1.3 * scale, -0.4 * scale);
  s.bezierCurveTo(0.9 * scale, -0.55 * scale, 0.3 * scale, -0.42 * scale, -0.3 * scale, -0.4 * scale);
  s.bezierCurveTo(-1.0 * scale, -0.42 * scale, -1.45 * scale, -0.42 * scale, -1.45 * scale, 0);
  return s;
}

function useGeometries() {
  return useMemo(() => {
    const outsole = new THREE.ExtrudeGeometry(footprint(1.0), { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 48 });
    outsole.rotateX(-Math.PI / 2);

    const midsole = new THREE.ExtrudeGeometry(footprint(0.985), { depth: 0.22, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 6, curveSegments: 48 });
    midsole.rotateX(-Math.PI / 2);

    const p = new THREE.Shape();
    p.moveTo(-1.36, 0);
    p.bezierCurveTo(-1.5, 0.35, -1.45, 0.8, -1.28, 1.08);
    p.bezierCurveTo(-1.1, 1.12, -0.9, 0.98, -0.62, 0.96);
    p.bezierCurveTo(-0.4, 0.98, -0.3, 1.12, -0.18, 1.1);
    p.bezierCurveTo(0.2, 0.9, 0.6, 0.6, 1.05, 0.45);
    p.bezierCurveTo(1.45, 0.32, 1.52, 0.1, 1.42, 0);
    p.lineTo(-1.36, 0);
    const upper = new THREE.ExtrudeGeometry(p, { depth: 0.56, bevelEnabled: true, bevelSize: 0.2, bevelThickness: 0.2, bevelSegments: 10, curveSegments: 40 });
    upper.translate(0, 0, -0.28);

    const tongue = new THREE.BoxGeometry(0.75, 0.06, 0.42, 1, 1, 1);
    const heel = new THREE.CylinderGeometry(0.42, 0.46, 0.5, 40, 1, true, Math.PI * 0.5, Math.PI);
    const pod = new THREE.CapsuleGeometry(0.11, 0.7, 8, 24);
    pod.rotateX(Math.PI / 2);

    const stripeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.2, 0.25, 0),
      new THREE.Vector3(-0.5, 0.5, 0),
      new THREE.Vector3(0.3, 0.62, 0),
      new THREE.Vector3(0.95, 0.3, 0),
    ]);
    const stripe = new THREE.TubeGeometry(stripeCurve, 48, 0.035, 10, false);
    return { outsole, midsole, upper, tongue, heel, pod, stripe };
  }, []);
}

const LACE_POINTS: [number, number][] = [
  [-0.08, 1.18], [0.12, 1.07], [0.32, 0.95], [0.52, 0.84], [0.72, 0.74],
];

// ---------- the sneaker ----------
function Sneaker({ build, explode }: { build: Build; explode: number }) {
  const tex = useTextures();
  const geo = useGeometries();
  const e = useRef(0);
  const outsole = useRef<THREE.Group>(null);
  const midsole = useRef<THREE.Group>(null);
  const upper = useRef<THREE.Group>(null);
  const laces = useRef<THREE.Group>(null);
  const heel = useRef<THREE.Group>(null);
  const root = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    e.current = THREE.MathUtils.damp(e.current, explode, 6, dt);
    const x = e.current;
    if (outsole.current) outsole.current.position.y = -0.9 * x;
    if (midsole.current) midsole.current.position.y = -0.35 * x;
    if (upper.current) upper.current.position.y = 0.35 * x;
    if (laces.current) laces.current.position.y = 0.7 * x;
    if (heel.current) {
      heel.current.position.x = -0.9 * x;
      heel.current.position.y = 0.35 * x;
    }
    if (root.current) root.current.position.y = Math.sin(state.clock.elapsedTime * 1.2) * 0.05;
  });

  const lacesCfg = build.laces;
  return (
    <group ref={root} position={[0, 0, 0]}>
      <group position={[0, -0.55, 0]}>
        <group ref={outsole}>
          <mesh geometry={geo.outsole} castShadow receiveShadow>
            <PartMaterial cfg={build.outsole} tex={tex} />
          </mesh>
          {Array.from({ length: 12 }, (_, i) => (
            <mesh key={i} position={[-1.2 + i * 0.22, -0.035, 0]} castShadow>
              <boxGeometry args={[0.07, 0.03, 0.7 - Math.abs(i - 6) * 0.025]} />
              <PartMaterial cfg={build.outsole} tex={tex} />
            </mesh>
          ))}
        </group>
        <group ref={midsole} position={[0, 0.11, 0]}>
          <mesh geometry={geo.midsole} castShadow receiveShadow>
            <PartMaterial cfg={build.midsole} tex={tex} />
          </mesh>
          {/* visible cushioning pod */}
          <mesh geometry={geo.pod} position={[-0.95, 0.14, 0]} rotation={[0, Math.PI / 2, 0]}>
            <meshPhysicalMaterial color={lacesCfg.color} transmission={0.9} thickness={0.4} roughness={0.05} ior={1.4} emissive={lacesCfg.color} emissiveIntensity={0.35} />
          </mesh>
        </group>
        <group ref={upper} position={[0, 0.42, 0]}>
          <mesh geometry={geo.upper} castShadow>
            <PartMaterial cfg={build.upper} tex={tex} />
          </mesh>
          <mesh geometry={geo.tongue} position={[-0.32, 1.22, 0]} rotation={[0, 0, 0.55]} castShadow>
            <PartMaterial cfg={build.upper} tex={tex} />
          </mesh>
          {/* side accent stripes */}
          {[0.5, -0.5].map((z) => (
            <mesh key={z} geometry={geo.stripe} position={[0, 0, z]} castShadow>
              <PartMaterial cfg={lacesCfg} tex={tex} />
            </mesh>
          ))}
        </group>
        <group ref={heel} position={[-1.12, 0.68, 0]}>
          <mesh geometry={geo.heel} rotation={[0, Math.PI, 0]} castShadow>
            <meshPhysicalMaterial color={build.outsole.color} roughness={0.3} clearcoat={1} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[-0.47, 0.05, 0]}>
            <boxGeometry args={[0.04, 0.22, 0.12]} />
            <PartMaterial cfg={lacesCfg} tex={tex} />
          </mesh>
        </group>
        <group ref={laces} position={[0, 0.42, 0]}>
          {LACE_POINTS.map(([x, y], i) => (
            <group key={i} position={[x, y, 0]} rotation={[0, 0, -0.55]}>
              <mesh castShadow>
                <capsuleGeometry args={[0.028, 0.62, 4, 10]} />
                <PartMaterial cfg={lacesCfg} tex={tex} />
              </mesh>
              {[0.37, -0.37].map((z) => (
                <mesh key={z} position={[0, 0, z]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.045, 0.015, 8, 20]} />
                  <meshStandardMaterial color="#d4d4d8" metalness={1} roughness={0.2} />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}

function CameraRig({ view, viewNonce }: { view: CameraView; viewNonce: number }) {
  const controls = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const target = useRef<THREE.Vector3 | null>(null);
  const lastInteract = useRef(performance.now());

  useEffect(() => {
    target.current = new THREE.Vector3(...VIEWS[view]);
  }, [view, viewNonce]);

  useFrame((_, delta) => {
    const c = controls.current;
    if (!c) return;
    const dt = Math.min(delta, 0.05);
    if (target.current) {
      camera.position.lerp(target.current, 1 - Math.exp(-5 * dt));
      c.target.lerp(new THREE.Vector3(0, 0, 0), 1 - Math.exp(-5 * dt));
      if (camera.position.distanceTo(target.current) < 0.02) target.current = null;
    }
    c.autoRotate = !target.current && performance.now() - lastInteract.current > 3500;
    c.update();
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      enableDamping
      minDistance={3.5}
      maxDistance={12}
      autoRotateSpeed={0.8}
      onStart={() => {
        target.current = null;
        lastInteract.current = performance.now();
      }}
      onEnd={() => {
        lastInteract.current = performance.now();
      }}
    />
  );
}

function FpsProbe() {
  const frames = useRef(0);
  const last = useRef(performance.now());
  const { gl } = useThree();
  useFrame(() => {
    frames.current++;
    const now = performance.now();
    if (now - last.current > 500) {
      const fps = Math.round((frames.current * 1000) / (now - last.current));
      frames.current = 0;
      last.current = now;
      const el = document.getElementById("aero-fps");
      if (el) el.textContent = String(fps).padStart(2, "0");
      gl.domElement.parentElement?.parentElement?.setAttribute("data-scene-ready", "true");
    }
  });
  return null;
}

export default function SneakerScene({ build, explode, view, viewNonce }: { build: Build; explode: number; view: CameraView; viewNonce: number }) {
  return (
    <Canvas shadows dpr={[1, 2]} camera={{ position: VIEWS.hero, fov: 35 }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}>
      <color attach="background" args={["#0a0a0d"]} />
      <fog attach="fog" args={["#0a0a0d", 9, 18]} />
      <ambientLight intensity={0.25} />
      <directionalLight position={[4, 6, 3]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} />
      <pointLight position={[-4, 1.5, -3]} intensity={30} color="#8B5CF6" />
      <pointLight position={[4, 0.5, -3]} intensity={18} color="#A3E635" />
      <Environment resolution={256}>
        <Lightformer intensity={2.5} position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[10, 10, 1]} />
        <Lightformer intensity={3} color="#8B5CF6" position={[-5, 1, -1]} rotation-y={Math.PI / 2} scale={[20, 1.5, 1]} />
        <Lightformer intensity={2} color="#D9F99D" position={[5, 1, 1]} rotation-y={-Math.PI / 2} scale={[20, 1, 1]} />
        <Lightformer intensity={1.5} position={[0, 1, 5]} scale={[8, 3, 1]} />
      </Environment>
      <Sneaker build={build} explode={explode} />
      <ContactShadows position={[0, -1.25, 0]} opacity={0.65} scale={9} blur={2.6} far={3} color="#000000" />
      <CameraRig view={view} viewNonce={viewNonce} />
      <FpsProbe />
    </Canvas>
  );
}
