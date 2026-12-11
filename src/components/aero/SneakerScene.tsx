import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Html,
  Lightformer,
  OrbitControls,
  useGLTF,
  useProgress,
} from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import sneakerModel from "@/assets/models/aero-sneaker.glb.asset.json";
import { BASES, FINISHES, type Build, type PartConfig } from "@/lib/sneaker-config";

export type CameraView = "hero" | "side" | "sole" | "top";

const VIEWS: Record<CameraView, [number, number, number]> = {
  hero: [3.4, 1.6, 4.6],
  side: [0, 0.4, 6],
  sole: [1.4, -4.2, 2.6],
  top: [0.6, 5.8, 0.6],
};

export const HOTSPOTS = [
  {
    id: "upper",
    label: "Engineered upper",
    plain: "The fabric part that wraps your foot — snug in the middle, airy at the toes.", detail: "Zonal knit: tighter in the midfoot for lockdown, open at the toe for airflow.",
    pos: [0.3, 0.45, 0.42],
  },
  {
    id: "heel",
    label: "Heel counter",
    plain: "The firm cup at the back that keeps your heel from slipping out.", detail: "Moulded TPU clip stabilises the rearfoot and limits heel slip.",
    pos: [-1.45, 0.1, 0],
  },
  {
    id: "midsole",
    label: "Midsole foam",
    plain: "The soft, springy layer under your foot — this is the cushioning.", detail: "Supercritical foam: 30–39 mm heel stack, 8 mm drop.",
    pos: [-0.6, -0.5, 0.45],
  },
  {
    id: "outsole",
    label: "Outsole traction",
    plain: "The bottom that touches the ground — grippy rubber that lasts.", detail: "Carbon rubber pods with 3.5 mm multi-directional lugs.",
    pos: [0.9, -0.75, 0.1],
  },
] as const;

const SCALE = 1.5;
const SPLIT_Y = -0.5; // where the sole unit meets the upper, in scaled model space

function useSneakerParts(build: Build) {
  const gltf = useGLTF(sneakerModel.url);
  const geometry = useMemo(() => {
    let found: THREE.BufferGeometry | null = null;
    gltf.scene.traverse((o) => {
      if (!found && (o as THREE.Mesh).isMesh) found = (o as THREE.Mesh).geometry;
    });
    const g = (found as THREE.BufferGeometry | null)?.clone() ?? new THREE.BoxGeometry();
    g.center();
    g.scale(SCALE, SCALE, SCALE);
    return g;
  }, [gltf]);

  const [variants, setVariants] = useState<THREE.MeshStandardMaterial[] | null>(null);
  useEffect(() => {
    let alive = true;
    Promise.all(
      [0, 1, 2].map(
        (i) => gltf.parser.getDependency("material", i) as Promise<THREE.MeshStandardMaterial>,
      ),
    ).then((m) => {
      if (alive) setVariants(m);
    });
    return () => {
      alive = false;
    };
  }, [gltf]);

  const planes = useMemo(
    () => ({
      upper: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
      sole: new THREE.Plane(new THREE.Vector3(0, -1, 0), 0),
    }),
    [],
  );

  const materials = useMemo(() => {
    const src = variants?.[BASES[build.base].variant];
    const make = (plane: THREE.Plane) =>
      new THREE.MeshPhysicalMaterial({
        map: src?.map ?? null,
        normalMap: src?.normalMap ?? null,
        aoMap: src?.aoMap ?? null,
        roughnessMap: src?.roughnessMap ?? null,
        metalnessMap: src?.metalnessMap ?? null,
        clippingPlanes: [plane],
        side: THREE.DoubleSide,
        envMapIntensity: 1.1,
      });
    return { upper: make(planes.upper), sole: make(planes.sole) };
  }, [variants, build.base, planes]);

  useEffect(() => {
    const apply = (m: THREE.MeshPhysicalMaterial, cfg: PartConfig) => {
      const f = FINISHES[cfg.finish];
      m.color.set(cfg.color);
      m.roughness = f.roughness;
      m.metalness = f.metalness;
      m.clearcoat = f.clearcoat;
      m.clearcoatRoughness = 0.2;
      m.sheen = f.sheen;
      m.sheenColor.set(cfg.color);
      m.sheenRoughness = 0.6;
      m.needsUpdate = true;
    };
    apply(materials.upper, build.upper);
    apply(materials.sole, build.sole);
  }, [materials, build.upper, build.sole]);

  return { geometry, materials, planes, ready: variants !== null };
}

function Sneaker({ build, explode, callouts, onHotspot, activeHotspot }: SceneProps) {
  const { geometry, materials, planes, ready } = useSneakerParts(build);
  const e = useRef(0);
  const root = useRef<THREE.Group>(null);
  const upper = useRef<THREE.Group>(null);
  const sole = useRef<THREE.Group>(null);
  const { gl } = useThree();

  useEffect(() => {
    gl.localClippingEnabled = true;
  }, [gl]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    e.current = THREE.MathUtils.damp(e.current, explode, 6, dt);
    const float = Math.sin(state.clock.elapsedTime * 1.2) * 0.05;
    const up = 0.3 * e.current;
    const down = -0.3 * e.current;
    if (root.current) root.current.position.y = float;
    if (upper.current) upper.current.position.y = up;
    if (sole.current) sole.current.position.y = down;
    // keep each cut at the seam as the halves move apart
    planes.upper.constant = -(SPLIT_Y + up + float);
    planes.sole.constant = SPLIT_Y + down + float;
  });

  if (!ready) return null;
  return (
    <group ref={root}>
      <group ref={upper}>
        <mesh geometry={geometry} material={materials.upper} castShadow />
      </group>
      <group ref={sole}>
        <mesh geometry={geometry} material={materials.sole} castShadow />
      </group>
      {callouts &&
        HOTSPOTS.map((h) => {
          const offset = h.id === "midsole" || h.id === "outsole" ? -0.3 : 0.3;
          return (
            <Html
              key={h.id}
              position={[h.pos[0], h.pos[1] + offset * explode, h.pos[2]]}
              center
              zIndexRange={[15, 0]}
            >
              <button
                onClick={() => onHotspot(h.id)}
                className={`group flex items-center gap-2 whitespace-nowrap rounded-full border px-2 py-1 font-mono text-[10px] tracking-wider uppercase backdrop-blur-md transition-colors ${
                  activeHotspot === h.id
                    ? "border-volt bg-hud text-volt"
                    : "border-border bg-hud text-foreground hover:border-violet"
                }`}
              >
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-volt opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-volt" />
                </span>
                {h.label}
              </button>
            </Html>
          );
        })}
    </group>
  );
}

function CameraRig({ view, viewNonce }: { view: CameraView; viewNonce: number }) {
  const controls = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const target = useRef<THREE.Vector3 | null>(null);
  const lastInteract = useRef(performance.now());
  const origin = useMemo(() => new THREE.Vector3(0, 0, 0), []);

  useEffect(() => {
    target.current = new THREE.Vector3(...VIEWS[view]);
  }, [view, viewNonce]);

  useFrame((_, delta) => {
    const c = controls.current;
    if (!c) return;
    const k = 1 - Math.exp(-5 * Math.min(delta, 0.05));
    if (target.current) {
      camera.position.lerp(target.current, k);
      c.target.lerp(origin, k);
      if (camera.position.distanceTo(target.current) < 0.02) target.current = null;
    }
    c.autoRotate = !target.current && performance.now() - lastInteract.current > 4000;
    c.update();
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      enableZoom={false}
      enableDamping
      minDistance={2.8}
      maxDistance={10}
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
  useFrame(() => {
    frames.current++;
    const now = performance.now();
    if (now - last.current > 500) {
      const fps = Math.round((frames.current * 1000) / (now - last.current));
      frames.current = 0;
      last.current = now;
      const el = document.getElementById("aero-fps");
      if (el) el.textContent = String(fps).padStart(2, "0");
    }
  });
  return null;
}

function ReadyFlag() {
  const { gl } = useThree();
  useFrame(() => {
    gl.domElement.closest("[data-testid=viewport]")?.setAttribute("data-scene-ready", "true");
  });
  return null;
}

function LoadingBadge() {
  const { progress } = useProgress();
  if (progress >= 100) return null;
  return (
    <div className="pointer-events-none absolute inset-0 grid place-items-center">
      <div className="w-48 text-center font-mono text-[10px] tracking-widest text-muted-foreground">
        LOADING MODEL {Math.round(progress)}%
        <div className="mt-2 h-0.5 overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full bg-gradient-volt transition-[width]"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}

interface SceneProps {
  build: Build;
  explode: number;
  callouts: boolean;
  activeHotspot: string | null;
  onHotspot: (id: string) => void;
}

export default function SneakerScene(props: SceneProps & { view: CameraView; viewNonce: number }) {
  return (
    <div className="relative h-full w-full">
      <LoadingBadge />
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: VIEWS.hero, fov: 35 }}
        gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping }}
        onCreated={({ gl, scene }) => {
          gl.setClearColor(0x000000, 0);
          scene.background = null;
        }}
      >
        <color attach="background" args={["#0a0a0d"]} />
        <fog attach="fog" args={["#0a0a0d", 9, 18]} />
        <ambientLight intensity={0.35} />
        <directionalLight
          position={[4, 6, 3]}
          intensity={2}
          castShadow
          shadow-mapSize={[2048, 2048]}
        />
        <pointLight position={[-4, 1.5, -3]} intensity={30} color="#8B5CF6" />
        <pointLight position={[4, 0.5, -3]} intensity={16} color="#A3E635" />
        <Environment resolution={256}>
          <Lightformer
            intensity={2.5}
            position={[0, 5, 0]}
            rotation-x={Math.PI / 2}
            scale={[10, 10, 1]}
          />
          <Lightformer
            intensity={3}
            color="#8B5CF6"
            position={[-5, 1, -1]}
            rotation-y={Math.PI / 2}
            scale={[20, 1.5, 1]}
          />
          <Lightformer
            intensity={2}
            color="#D9F99D"
            position={[5, 1, 1]}
            rotation-y={-Math.PI / 2}
            scale={[20, 1, 1]}
          />
          <Lightformer intensity={1.5} position={[0, 1, 5]} scale={[8, 3, 1]} />
        </Environment>
        <Suspense fallback={null}>
          <Sneaker {...props} />
          <ReadyFlag />
        </Suspense>
        <ContactShadows
          position={[0, -1.05, 0]}
          opacity={0.65}
          scale={9}
          blur={2.6}
          far={3}
          color="#000000"
        />
        <CameraRig view={props.view} viewNonce={props.viewNonce} />
        <FpsProbe />
      </Canvas>
    </div>
  );
}
