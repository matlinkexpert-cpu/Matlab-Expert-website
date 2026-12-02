import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { motion, AnimatePresence } from "motion/react";
import {
  Play,
  Pause,
  GitBranch,
  Box,
  Cpu,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Eye,
} from "lucide-react";
import type { WaveformType } from "../data/projects";
import type { SlxTopology, WaveformChannel } from "../types/project";

export interface ProjectMetricItem {
  parameter: string;
  targetSpec: string;
  outcome: string;
}

interface ProjectVisualizationProps {
  projectTitle: string;
  category: string;
  waveformTitle?: string;
  waveformType?: WaveformType;
  waveformChannelLabels?: [string, string];
  waveformTimeAxis?: number[];
  waveformChannels?: WaveformChannel[];
  architectureBlocks?: string[];
  slxTopology?: SlxTopology;
  metrics?: ProjectMetricItem[];
}

interface SignalStageNode {
  id: string;
  label: string;
  subType: string;
  stageIndex: number;
  role: string;
  sampleSignal: string;
}

type CameraPreset = "iso" | "front" | "top";

const STAGE_TITLES = [
  "01 · Reference & Input Conditioning",
  "02 · Control & Estimation Law",
  "03 · Physical Plant / Solver Stage",
  "04 · Sensing & Result Scope",
];

const FALLBACK_COLORS = ["#21D4FD", "#8B9FFF", "#10B981", "#F59E0B"];

// Module-scope reusable math helpers (zero GC in animation loop)
const _camTargetPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3(0, 0.4, 0);

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement("canvas");
    const gl = probeCanvas.getContext("webgl2");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createProceduralGridTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#060F1D";
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = "rgba(33, 212, 253, 0.12)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 512; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }

    ctx.strokeStyle = "rgba(40, 123, 255, 0.28)";
    ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += 128) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = Math.min(8, maxAnisotropy || 1);
  return tex;
}

function synthesizeReferenceSeries(
  type: WaveformType = "ai-step-response",
  labels: [string, string] = ["Primary Response", "Reference / Secondary"]
): { timeAxis: number[]; channels: WaveformChannel[] } {
  const count = 88;
  const timeAxis: number[] = [];
  const ptsA: number[] = [];
  const ptsB: number[] = [];

  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    timeAxis.push(Number((t * 0.05).toFixed(5)));
    let yA = 0;
    let yB = 0;

    switch (type) {
      case "ev-rl-hybrid-ess":
        yA = 140 * (1 - Math.exp(-t * 4)) * (0.65 + 0.25 * Math.sin(t * Math.PI * 3));
        yB =
          180 * Math.exp(-Math.pow((t - 0.32) / 0.08, 2)) -
          160 * Math.exp(-Math.pow((t - 0.72) / 0.07, 2));
        break;
      case "ev-14cell-thermal":
      case "btms-thermal":
        yA = 25 + 15.2 * (1 - Math.exp(-t * 3.1)) - 1.5 * Math.max(0, t - 0.65);
        yB = 24 + 4.8 * (1 - Math.exp(-t * 2.4));
        break;
      case "ev-bidirectional-obc":
      case "v2g-bidirectional":
        yA = t < 0.45 ? 6.6 * (1 - Math.exp(-t * 14)) : -5.0 * (1 - Math.exp(-(t - 0.45) * 14));
        yB = 400 + 16 * Math.exp(-Math.pow((t - 0.45) / 0.04, 2));
        break;
      case "motor-sixphase-rl-dtc":
      case "six-phase-torque":
        yA = 140 * (1 - Math.exp(-t * 9)) * (t > 0.55 ? 0.92 : 1);
        yB = 12 * Math.sin(t * Math.PI * 16) * Math.exp(-t * 2.5);
        break;
      case "motor-fivephase-pmsm":
      case "pmsm-foc":
        yA = 135 * (1 - Math.exp(-t * 8.5)) * (t > 0.6 ? 0.9 : 1);
        yB = 14 * Math.sin(t * Math.PI * 16) * Math.exp(-t * 4.5);
        break;
      case "motor-foc-vs-dtc":
        yA = t < 0.12 ? 0 : 105 * (1 - Math.exp(-(t - 0.12) * 38)) + 4.2 * Math.sin(t * 95);
        yB = t < 0.12 ? 0 : 105 * (1 - Math.exp(-(t - 0.12) * 16)) + 1.1 * Math.sin(t * 70);
        break;
      case "conv-dab-disturbance":
      case "dab-zvs":
        yA = 400 - 5.1 * Math.exp(-Math.pow((t - 0.48) / 0.04, 2));
        yB = 24 * Math.tanh(2.5 * Math.sin(t * Math.PI * 6 - 0.55));
        break;
      case "conv-llc-resonant":
      case "wpt-resonant": {
        const fn = 0.55 + t * 1.15;
        const k = 5;
        const Q = 0.35;
        yA = 1 / Math.hypot(1 + 1 / k - 1 / (k * fn * fn), Q * (fn - 1 / fn));
        yB = 0.9 * Math.sin(t * Math.PI * 10) * Math.exp(-0.2 * t);
        break;
      }
      case "conv-ttype-inverter": {
        const s = Math.sin(t * Math.PI * 4);
        yA = Math.round(s * 2) * 200;
        yB = 85 * s;
        break;
      }
      case "ren-grid-pv-thd":
      case "pfc-interleaved":
      case "upqc-harmonics":
        yA = (t < 0.45 ? 72 : 108) * Math.sin(t * Math.PI * 8);
        yB = t < 0.45 ? 68 : 100 * (1 - Math.exp(-(t - 0.45) * 18) * 0.32);
        break;
      case "ren-pmsg-lvfrt":
      case "microgrid-freq":
        yA = t >= 0.3 && t <= 0.55 ? 0.2 : 1.0;
        yB = t >= 0.3 && t <= 0.55 ? 1.0 * (1 - Math.exp(-(t - 0.3) * 18)) : 0.05;
        break;
      case "ren-microgrid-milp":
      case "ems-dispatch":
      case "bess-soc":
        yA = 65 + 22 * Math.cos(t * Math.PI * 2.4);
        yB = 40 - 38 * Math.sin(t * Math.PI * 2.4);
        break;
      case "ps-hv-transmission":
        yA = 1.01 + 0.57 * Math.exp(-t * 5.5) * Math.sin(t * 42);
        yB = 220 * Math.sin(t * Math.PI * 10);
        break;
      case "ps-agc-multiarea":
        yA = t < 0.1 ? 0 : -0.052 * Math.exp(-(t - 0.1) * 4.5) * Math.sin((t - 0.1) * 12.5);
        yB = t < 0.1 ? 0 : -0.024 * Math.exp(-(t - 0.1) * 3.8) * Math.sin((t - 0.1) * 9.5 - 0.3);
        break;
      case "ps-wavelet-fault":
        yA = (t >= 0.42 && t <= 0.72 ? 4.4 : 1.0) * Math.sin(t * Math.PI * 14);
        yB = t >= 0.42 && t <= 0.72 ? 4.8 * Math.exp(-(t - 0.42) * 14) : 0.08;
        break;
      case "ctrl-active-balancing":
        yA = 70.5 + 8.5 * Math.exp(-t * 4.2);
        yB = 70.5 - 9.5 * Math.exp(-t * 4.2);
        break;
      case "ctrl-mpc-adrc":
        yA = 1 - Math.exp(-t * 10) * Math.cos(t * 9) - (t >= 0.5 ? 0.08 * Math.exp(-(t - 0.5) * 14) : 0);
        yB = 1 - Math.exp(-t * 7.5) - (t >= 0.5 ? 0.12 * Math.exp(-(t - 0.5) * 10) : 0);
        break;
      case "ctrl-monte-carlo": {
        const x = t * 2.2;
        const r = Math.exp(-Math.pow(x / 1.45, 2.4));
        yA = r;
        yB = (2.4 / 1.45) * Math.pow(x / 1.45, 1.4) * r;
        break;
      }
      case "therm-ev-cabin-hvac":
        yA = 22 + 20 * Math.exp(-t * 4.5);
        yB = 21 + 19 * Math.exp(-t * 3.1);
        break;
      case "therm-vehicle-driveline":
        yA = 112 * (1 - Math.exp(-t * 3.8)) + 3 * Math.sin(t * 14);
        yB = 28 + 65 * Math.exp(-t * 3.0) * (1 + 0.12 * Math.sin(t * 28));
        break;
      case "therm-rail-traction":
        yA = t < 0.65 ? 128 * Math.sin((t / 0.65) * (Math.PI / 2)) : 128 * (1 - (t - 0.65) / 0.35);
        yB = t < 0.3 ? 110 : t < 0.65 ? 45 : -78;
        break;
      case "bio-insulin-control":
        yA = 95 + 68 * Math.pow(t * 2.6, 1.8) * Math.exp(1.8 * (1 - t * 2.6));
        yB = 12 + 48 * Math.exp(-Math.pow((t - 0.28) / 0.12, 2));
        break;
      case "bio-ecg-qrs": {
        const phase = (t * 3.4) % 1;
        const p = 0.14 * Math.exp(-Math.pow((phase - 0.18) / 0.035, 2));
        const q = -0.18 * Math.exp(-Math.pow((phase - 0.28) / 0.014, 2));
        const r = 1.45 * Math.exp(-Math.pow((phase - 0.31) / 0.015, 2));
        const s = -0.32 * Math.exp(-Math.pow((phase - 0.345) / 0.016, 2));
        const tw = 0.28 * Math.exp(-Math.pow((phase - 0.56) / 0.06, 2));
        yA = p + q + r + s + tw;
        yB = 1.15 * Math.exp(-Math.pow((phase - 0.32) / 0.04, 2));
        break;
      }
      case "bio-syringe-pump":
        yA = 50 * (1 - Math.exp(-t * 11) * Math.cos(t * 7));
        yB = 18 + 12 * (1 - Math.exp(-t * 5)) + (t > 0.7 ? (24 * (t - 0.7)) / 0.3 : 0);
        break;
      case "misc-falcon9-ascent":
        yA = 68 * Math.sin(t * Math.PI * 0.92);
        yB = 85 * Math.cos(t * Math.PI * 0.85);
        break;
      case "misc-edfa-gain": {
        const peak1 = 6.2 * Math.exp(-Math.pow((t - 0.14) / 0.08, 2));
        yA = 26.5 + 3.2 * Math.sin(t * Math.PI * 1.4) + peak1 - 4.5 * Math.pow(Math.max(0, t - 0.78), 1.6) * 8;
        yB = 16.2 + 2.1 * Math.exp(-Math.pow((t - 0.14) / 0.1, 2));
        break;
      }
      case "misc-ids-roc":
        yA = 1 - Math.exp(-t * 14);
        yB = 0.55 + 0.44 * (1 - Math.exp(-t * 7.5)) + 0.012 * Math.sin(t * 25) * Math.exp(-t * 3);
        break;
      case "ai-step-response":
      default:
        yA = 1.0 * (1 - Math.exp(-t * 8.5) * Math.cos(t * 14));
        yB =
          1.0 * (1 - Math.exp(-t * 4.2) * Math.cos(t * 20)) -
          0.25 * Math.exp(-t * 4) * Math.sin(t * 18);
        break;
    }

    ptsA.push(Number(yA.toFixed(3)));
    ptsB.push(Number(yB.toFixed(3)));
  }

  return {
    timeAxis,
    channels: [
      { name: labels[0], unit: "", color: "#21D4FD", points: ptsA },
      { name: labels[1], unit: "", color: "#8B9FFF", points: ptsB },
    ],
  };
}

export function ProjectVisualization({
  projectTitle,
  category,
  waveformTitle,
  waveformType,
  waveformChannelLabels,
  waveformTimeAxis,
  waveformChannels,
  architectureBlocks,
  slxTopology,
  metrics = [],
}: ProjectVisualizationProps) {
  const [activeTab, setActiveTab] = useState<"waveform3d" | "simulink">(
    "waveform3d"
  );
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<0.5 | 1 | 2>(1);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("iso");
  const [dockExpanded, setDockExpanded] = useState(true);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [probeSampleIdx, setProbeSampleIdx] = useState(0);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(speed);
  const targetPresetRef = useRef<CameraPreset | null>(null);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  // Resolve waveform series (prefer live uploaded telemetry, else synthesized reference curves)
  const resolvedWaveform = useMemo(() => {
    if (
      waveformChannels &&
      waveformChannels.length > 0 &&
      waveformTimeAxis &&
      waveformTimeAxis.length > 1
    ) {
      return {
        timeAxis: waveformTimeAxis,
        channels: waveformChannels.slice(0, 4),
        isLiveTelemetry: true,
      };
    }
    const synth = synthesizeReferenceSeries(
      waveformType,
      waveformChannelLabels
    );
    return {
      ...synth,
      isLiveTelemetry: false,
    };
  }, [
    waveformChannels,
    waveformTimeAxis,
    waveformType,
    waveformChannelLabels,
  ]);

  // Build Simulink flow nodes for Framer Motion interactive block diagram
  const flowNodes: SignalStageNode[] = useMemo(() => {
    if (slxTopology?.blocks && slxTopology.blocks.length > 0) {
      return slxTopology.blocks.slice(0, 8).map((blk, i, arr) => {
        const stageIndex = Math.min(
          3,
          Math.floor((i / Math.max(1, arr.length)) * 4)
        );
        return {
          id: `slx-${i}`,
          label: blk.name,
          subType: blk.blockType,
          stageIndex,
          role: `Simulink path: ${blk.path}`,
          sampleSignal:
            stageIndex === 0
              ? "u_ref(k)"
              : stageIndex === 1
              ? "d_cmd(k)"
              : stageIndex === 2
              ? "x_state(t)"
              : "y_meas(t)",
        };
      });
    }

    const rawBlocks =
      architectureBlocks && architectureBlocks.length > 0
        ? architectureBlocks.slice(0, 8)
        : [
            "Reference Profile Generator",
            "Closed-Loop Controller Core",
            `${category} Plant Model`,
            "Performance Scope & Analyzer",
          ];

    return rawBlocks.map((name, i, arr) => {
      const stageIndex = Math.min(
        3,
        Math.floor((i / Math.max(1, arr.length)) * 4)
      );
      return {
        id: `arch-${i}`,
        label: name,
        subType:
          stageIndex === 0
            ? "Source / Reference"
            : stageIndex === 1
            ? "Control Subsystem"
            : stageIndex === 2
            ? "Physical Plant"
            : "Scope & Telemetry",
        stageIndex,
        role: `${category} subsystem executing at deterministic simulation step.`,
        sampleSignal:
          stageIndex === 0
            ? "r(t) setpoint"
            : stageIndex === 1
            ? "u(t) control"
            : stageIndex === 2
            ? "x(t) states"
            : "e(t), THD, η",
      };
    });
  }, [slxTopology, architectureBlocks, category]);

  const activeNode =
    flowNodes.find((n) => n.id === selectedNodeId) || flowNodes[0] || null;

  const triggerCameraPreset = (preset: CameraPreset) => {
    setCameraPreset(preset);
    targetPresetRef.current = preset;
  };

  // Three.js 3D Interactive Waveform Rig
  useEffect(() => {
    if (activeTab !== "waveform3d") return;
    const mount = canvasMountRef.current;
    if (!mount) return;

    const width = Math.max(320, mount.clientWidth);
    const height = Math.max(280, mount.clientHeight);
    const isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(width, height);
    mount.innerHTML = "";
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040b14);
    scene.fog = new THREE.FogExp2(0x040b14, 0.045);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
    camera.position.set(5.4, 4.1, 7.8);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(_camLookTarget);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4.2;
    controls.maxDistance = 16;
    controls.maxPolarAngle = Math.PI / 2 - 0.06;
    controls.addEventListener("start", () => {
      targetPresetRef.current = null;
    });

    // Studio 3-point warm/cool lighting rig
    const hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x0b1728, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.55);
    keyLight.position.set(6, 9, 6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -7;
    keyLight.shadow.camera.right = 7;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -7;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x21d4fd, 0.9);
    rimLight.position.set(-7, 4, -6);
    scene.add(rimLight);

    // Composite 3D Oscilloscope Rig (THREE.Group)
    const rigGroup = new THREE.Group();
    scene.add(rigGroup);

    const gridTexture = createProceduralGridTexture(
      renderer.capabilities.getMaxAnisotropy()
    );

    // Plinth deck
    const deckMat = new THREE.MeshStandardMaterial({
      map: gridTexture,
      roughness: 0.65,
      metalness: 0.25,
    });
    const deckMesh = new THREE.Mesh(
      new THREE.BoxGeometry(10.6, 0.24, 5.8),
      deckMat
    );
    deckMesh.position.y = -0.12;
    deckMesh.receiveShadow = !isSoftwareGl;
    rigGroup.add(deckMesh);

    // Machined brushed aluminum perimeter rails
    const railMat = new THREE.MeshStandardMaterial({
      color: 0x1e3354,
      roughness: 0.28,
      metalness: 0.88,
    });
    const frontRail = new THREE.Mesh(
      new THREE.BoxGeometry(10.8, 0.3, 0.16),
      railMat
    );
    frontRail.position.set(0, -0.1, 2.95);
    rigGroup.add(frontRail);

    const backRail = new THREE.Mesh(
      new THREE.BoxGeometry(10.8, 0.3, 0.16),
      railMat
    );
    backRail.position.set(0, -0.1, -2.95);
    rigGroup.add(backRail);

    // Reference backplane grid wall
    const backWallMat = new THREE.MeshStandardMaterial({
      color: 0x07111f,
      roughness: 0.82,
      metalness: 0.15,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(10.6, 2.8, 0.08),
      backWallMat
    );
    backWall.position.set(0, 1.4, -2.88);
    rigGroup.add(backWall);

    // Normalize channels into 3D world space (X: -4.6..4.6, Y: 0.2..2.5, Z per channel)
    const { channels, timeAxis } = resolvedWaveform;
    const sampleCount = Math.max(
      2,
      Math.min(timeAxis.length, ...channels.map((c) => c.points.length))
    );

    let minVal = Infinity;
    let maxVal = -Infinity;
    for (const ch of channels) {
      for (let i = 0; i < sampleCount; i++) {
        const v = ch.points[i];
        if (v < minVal) minVal = v;
        if (v > maxVal) maxVal = v;
      }
    }
    if (!Number.isFinite(minVal) || !Number.isFinite(maxVal)) {
      minVal = -1;
      maxVal = 1;
    }
    if (Math.abs(maxVal - minVal) < 1e-6) {
      minVal -= 1;
      maxVal += 1;
    }

    const xSpan = 9.2;
    const zSpacing = channels.length > 1 ? 3.2 / (channels.length - 1) : 0;
    const zStart = channels.length > 1 ? -1.4 : 0;

    interface Channel3DEntry {
      curve: THREE.CatmullRomCurve3;
      marker: THREE.Mesh;
      pointsCount: number;
    }
    const channelEntries: Channel3DEntry[] = [];
    const disposableGeos: THREE.BufferGeometry[] = [
      deckMesh.geometry,
      frontRail.geometry,
      backRail.geometry,
      backWall.geometry,
    ];
    const disposableMats: THREE.Material[] = [deckMat, railMat, backWallMat];

    channels.forEach((ch, idx) => {
      const zPos = zStart + idx * zSpacing;
      const colorHex = ch.color || FALLBACK_COLORS[idx % FALLBACK_COLORS.length];
      const curvePoints: THREE.Vector3[] = [];

      for (let i = 0; i < sampleCount; i++) {
        const u = i / (sampleCount - 1);
        const x = -xSpan / 2 + u * xSpan;
        const normY = (ch.points[i] - minVal) / (maxVal - minVal);
        const y = 0.25 + normY * 2.15;
        curvePoints.push(new THREE.Vector3(x, y, zPos));
      }

      const curve = new THREE.CatmullRomCurve3(curvePoints);
      const tubeGeo = new THREE.TubeGeometry(curve, 120, 0.048, 12, false);
      const tubeMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(colorHex),
        emissive: new THREE.Color(colorHex),
        emissiveIntensity: 0.45,
        roughness: 0.22,
        metalness: 0.45,
      });
      const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
      tubeMesh.castShadow = !isSoftwareGl;
      rigGroup.add(tubeMesh);
      disposableGeos.push(tubeGeo);
      disposableMats.push(tubeMat);

      // Translucent vertical curtain ribbon beneath the waveform tube
      const ribbonPositions = new Float32Array(sampleCount * 2 * 3);
      const ribbonIndices: number[] = [];
      for (let i = 0; i < sampleCount; i++) {
        const pt = curvePoints[i];
        const base = i * 6;
        ribbonPositions[base] = pt.x;
        ribbonPositions[base + 1] = 0.02;
        ribbonPositions[base + 2] = zPos;

        ribbonPositions[base + 3] = pt.x;
        ribbonPositions[base + 4] = pt.y;
        ribbonPositions[base + 5] = zPos;

        if (i < sampleCount - 1) {
          const a = i * 2;
          const b = a + 1;
          const c = a + 2;
          const d = a + 3;
          ribbonIndices.push(a, c, b, b, c, d);
        }
      }
      const ribbonGeo = new THREE.BufferGeometry();
      ribbonGeo.setAttribute(
        "position",
        new THREE.BufferAttribute(ribbonPositions, 3)
      );
      ribbonGeo.setIndex(ribbonIndices);
      ribbonGeo.computeVertexNormals();
      const ribbonMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(colorHex),
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
      rigGroup.add(ribbonMesh);
      disposableGeos.push(ribbonGeo);
      disposableMats.push(ribbonMat);

      // Live travelling probe sphere along waveform
      const markerGeo = new THREE.SphereGeometry(0.11, 20, 20);
      const markerMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: new THREE.Color(colorHex),
        emissiveIntensity: 0.9,
        roughness: 0.15,
        metalness: 0.3,
      });
      const markerMesh = new THREE.Mesh(markerGeo, markerMat);
      markerMesh.position.copy(curvePoints[0]);
      rigGroup.add(markerMesh);
      disposableGeos.push(markerGeo);
      disposableMats.push(markerMat);

      channelEntries.push({
        curve,
        marker: markerMesh,
        pointsCount: sampleCount,
      });
    });

    // Translucent scanning probe plane
    const scanGeo = new THREE.PlaneGeometry(0.04, 2.75);
    const scanMat = new THREE.MeshBasicMaterial({
      color: 0x21d4fd,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const scanBeam = new THREE.Mesh(scanGeo, scanMat);
    scanBeam.position.set(-xSpan / 2, 1.38, 0);
    scanBeam.rotation.y = Math.PI / 2;
    rigGroup.add(scanBeam);
    disposableGeos.push(scanGeo);
    disposableMats.push(scanMat);

    const handleResize = () => {
      if (!mount) return;
      const w = Math.max(320, mount.clientWidth);
      const h = Math.max(280, mount.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let sweepProgress = 0.25;
    let lastHudUpdate = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== "function") {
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
    }

    function tick(now: number) {
      if (disposed) return;
      const dt = Math.min(0.08, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (isPlayingRef.current) {
        sweepProgress = (sweepProgress + dt * 0.22 * speedRef.current) % 1;
      }

      // Smoothly damp camera toward preset if requested
      if (targetPresetRef.current) {
        const preset = targetPresetRef.current;
        if (preset === "iso") _camTargetPos.set(5.4, 4.1, 7.8);
        else if (preset === "front") _camTargetPos.set(0, 1.8, 9.4);
        else _camTargetPos.set(0, 9.6, 1.4);

        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          _camTargetPos.x,
          5.5,
          dt
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          _camTargetPos.y,
          5.5,
          dt
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          _camTargetPos.z,
          5.5,
          dt
        );
        controls.target.lerp(_camLookTarget, 1 - Math.exp(-5.5 * dt));

        if (camera.position.distanceTo(_camTargetPos) < 0.04) {
          targetPresetRef.current = null;
        }
      }

      controls.update();

      // Update moving probe spheres along curves
      scanBeam.position.x = -xSpan / 2 + sweepProgress * xSpan;
      for (const entry of channelEntries) {
        entry.curve.getPointAt(sweepProgress, entry.marker.position);
      }

      if (now - lastHudUpdate > 90) {
        lastHudUpdate = now;
        const idx = Math.min(
          sampleCount - 1,
          Math.max(0, Math.round(sweepProgress * (sampleCount - 1)))
        );
        setProbeSampleIdx(idx);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(() => tick(performance.now()));
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener("resize", handleResize);
      controls.dispose();
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
      gridTexture.dispose();
      envTex.dispose();
      renderer.dispose();
      mount.innerHTML = "";
    };
  }, [activeTab, resolvedWaveform]);

  return (
    <div className="rounded-xl bg-[#07111F] border border-[#1E3354] p-5 sm:p-6 space-y-5 text-[#F8FAFC]">
      {/* Header & Visualization Mode Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#182B49] pb-4">
        <div className="space-y-1">
          <p className="text-[11px] font-mono text-[#21D4FD]">
            3D Three.js &amp; Framer Motion Results · {category}
          </p>
          <h2 className="font-display font-bold text-lg sm:text-xl text-white">
            {waveformTitle || `${projectTitle} — Interactive Simulation Results`}
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="Simulation results visualization mode"
          className="inline-flex rounded-lg bg-[#0B1728] border border-[#1E3354] p-1 text-xs font-semibold w-fit"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "waveform3d"}
            onClick={() => setActiveTab("waveform3d")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md transition-colors ${
              activeTab === "waveform3d"
                ? "bg-[#287BFF] text-white"
                : "text-[#A9B7CC] hover:text-white"
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            3D Waveform Lab
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "simulink"}
            onClick={() => setActiveTab("simulink")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md transition-colors ${
              activeTab === "simulink"
                ? "bg-[#287BFF] text-white"
                : "text-[#A9B7CC] hover:text-white"
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            Simulink Block Animation
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === "waveform3d" ? (
          <motion.div
            key="waveform-3d-panel"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="space-y-3.5"
          >
            {/* Unobstructed 3D Three.js Viewport with Collapsible Bottom Dock */}
            <div className="relative rounded-xl bg-[#040B14] border border-[#162947] overflow-hidden">
              {webglUnavailable ? (
                <div className="h-[340px] flex flex-col items-center justify-center p-6 text-center space-y-2">
                  <p className="text-sm font-semibold text-white">
                    WebGL 3D Context Unavailable
                  </p>
                  <p className="text-xs text-[#A9B7CC] max-w-md">
                    Your browser environment has WebGL disabled. Switch to the
                    Simulink Block Animation tab to inspect dynamic signal flow.
                  </p>
                </div>
              ) : (
                <div
                  ref={canvasMountRef}
                  className="w-full h-[360px] sm:h-[420px] cursor-grab active:cursor-grabbing"
                  aria-label={`Interactive 3D simulation waveform for ${projectTitle}`}
                />
              )}

              {/* Minimal Top-Left Live Telemetry Spec Readout */}
              <div className="pointer-events-none absolute top-3 left-3 rounded-lg bg-[#07111F]/90 border border-[#1E3354] px-3 py-2 space-y-1 text-[11px] font-mono tabular-nums">
                <p className="text-[#21D4FD]">
                  {resolvedWaveform.isLiveTelemetry
                    ? "Live Telemetry 3D Scope"
                    : "Simulated 3D Dynamics"}{" "}
                  · t = {resolvedWaveform.timeAxis[probeSampleIdx]?.toFixed(4) ?? "0.0000"} s
                </p>
                <div className="flex flex-wrap items-center gap-3 text-[#F8FAFC]">
                  {resolvedWaveform.channels.map((ch, idx) => (
                    <span key={ch.name} className="inline-flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-sm"
                        style={{
                          backgroundColor:
                            ch.color ||
                            FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
                        }}
                      />
                      <span className="text-[#A9B7CC]">{ch.name}:</span>
                      <span>
                        {ch.points[probeSampleIdx]?.toFixed(2) ?? "--"}
                      </span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Unified Collapsible Bottom Control Dock (Zero Mid-Screen Occlusion) */}
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 max-w-[94%] flex flex-col items-center z-10">
                <button
                  type="button"
                  onClick={() => setDockExpanded((v) => !v)}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-t-md bg-[#0B1728] border border-b-0 border-[#1E3354] text-[10px] font-mono text-[#A9B7CC] hover:text-white"
                >
                  {dockExpanded ? (
                    <>
                      <ChevronDown className="w-3 h-3" />
                      Hide Controls
                    </>
                  ) : (
                    <>
                      <ChevronUp className="w-3 h-3" />
                      Show Controls
                    </>
                  )}
                </button>

                {dockExpanded && (
                  <div className="rounded-lg bg-[#0B1728] border border-[#1E3354] px-3 py-2 flex flex-wrap items-center justify-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setIsPlaying((p) => !p)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#287BFF] hover:bg-[#1E68E6] text-white font-semibold"
                    >
                      {isPlaying ? (
                        <Pause className="w-3.5 h-3.5" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                      {isPlaying ? "Pause" : "Sweep"}
                    </button>

                    <div className="inline-flex items-center rounded bg-[#07111F] border border-[#1E3354] p-0.5 text-[11px] font-mono">
                      {([0.5, 1, 2] as const).map((spd) => (
                        <button
                          key={spd}
                          type="button"
                          onClick={() => setSpeed(spd)}
                          className={`px-2 py-0.5 rounded ${
                            speed === spd
                              ? "bg-[#287BFF] text-white"
                              : "text-[#A9B7CC]"
                          }`}
                        >
                          {spd}x
                        </button>
                      ))}
                    </div>

                    <div className="inline-flex items-center gap-1 rounded bg-[#07111F] border border-[#1E3354] p-0.5 text-[11px] font-mono">
                      <Eye className="w-3 h-3 text-[#21D4FD] ml-1.5" />
                      {(
                        [
                          { id: "iso", label: "3D Iso" },
                          { id: "front", label: "Front" },
                          { id: "top", label: "Top" },
                        ] as const
                      ).map((view) => (
                        <button
                          key={view.id}
                          type="button"
                          onClick={() => triggerCameraPreset(view.id)}
                          className={`px-2 py-0.5 rounded ${
                            cameraPreset === view.id
                              ? "bg-[#11223B] text-[#21D4FD]"
                              : "text-[#A9B7CC] hover:text-white"
                          }`}
                        >
                          {view.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <p className="text-[11px] font-mono text-[#8A9BB5]">
              Drag to orbit 3D oscilloscope traces · Scroll to zoom · Use camera
              presets for phase and magnitude inspection
            </p>
          </motion.div>
        ) : (
          <motion.div
            key="simulink-flow-panel"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#A9B7CC]">
              <span>
                Solver:{" "}
                <strong className="text-white">
                  {slxTopology?.solver || "Fixed-Step Discrete / ode23tb"}
                </strong>{" "}
                · Stop Time:{" "}
                <strong className="text-white">
                  {slxTopology?.stopTime || "0.05 s"}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-[#0B1728] border border-[#1E3354] text-white"
              >
                {isPlaying ? (
                  <Pause className="w-3 h-3 text-[#21D4FD]" />
                ) : (
                  <Play className="w-3 h-3 text-[#21D4FD]" />
                )}
                {isPlaying ? "Pause Flow" : "Animate Flow"}
              </button>
            </div>

            <div className="relative rounded-xl bg-[#040B14] border border-[#162947] p-4 sm:p-5 overflow-hidden">
              <svg
                viewBox="0 0 800 84"
                className="w-full h-11 mb-2 hidden md:block"
                aria-hidden="true"
              >
                <path
                  d="M 40 40 L 760 40"
                  stroke="#182B49"
                  strokeWidth="2.5"
                  strokeDasharray="6 6"
                  fill="none"
                />
                <path
                  d="M 690 40 L 690 70 L 130 70 L 130 40"
                  stroke="#1E3A63"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                  fill="none"
                />
                {isPlaying && (
                  <>
                    <motion.circle
                      r="5"
                      fill="#21D4FD"
                      cy={40}
                      initial={{ cx: 40, opacity: 0.3 }}
                      animate={{ cx: [40, 760], opacity: [0.4, 1, 0.4] }}
                      transition={{
                        duration: 2.4 / speed,
                        repeat: Infinity,
                        ease: "linear",
                      }}
                    />
                    <motion.circle
                      r="3.5"
                      fill="#10B981"
                      cy={70}
                      initial={{ cx: 690 }}
                      animate={{ cx: [690, 130] }}
                      transition={{
                        duration: (2.4 / speed) * 1.15,
                        repeat: Infinity,
                        ease: "linear",
                      }}
                    />
                  </>
                )}
              </svg>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 relative z-10">
                {[0, 1, 2, 3].map((stageIdx) => {
                  const stageNodes = flowNodes.filter(
                    (n) => n.stageIndex === stageIdx
                  );
                  return (
                    <div
                      key={stageIdx}
                      className="rounded-lg bg-[#07111F]/90 border border-[#182B49] p-3 space-y-2.5"
                    >
                      <p className="text-[10px] font-mono text-[#21D4FD] tracking-wide">
                        {STAGE_TITLES[stageIdx]}
                      </p>

                      {stageNodes.length === 0 ? (
                        <div className="rounded border border-dashed border-[#182B49] p-3 text-[11px] text-[#64748B]">
                          Pass-through bus
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {stageNodes.map((node, localIdx) => {
                            const selected = activeNode?.id === node.id;
                            return (
                              <motion.button
                                key={node.id}
                                type="button"
                                onClick={() => setSelectedNodeId(node.id)}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{
                                  opacity: 1,
                                  y: 0,
                                  borderColor: selected
                                    ? "#287BFF"
                                    : isPlaying
                                    ? ["#1E3354", "#21D4FD", "#1E3354"]
                                    : "#1E3354",
                                }}
                                transition={{
                                  opacity: {
                                    duration: 0.25,
                                    delay: stageIdx * 0.06,
                                  },
                                  y: { duration: 0.25, delay: stageIdx * 0.06 },
                                  borderColor:
                                    isPlaying && !selected
                                      ? {
                                          duration: 2.4 / speed,
                                          repeat: Infinity,
                                          delay:
                                            (stageIdx + localIdx * 0.2) *
                                            (2.4 / speed / 4),
                                        }
                                      : { duration: 0.2 },
                                }}
                                whileHover={{ scale: 1.02 }}
                                className={`w-full text-left rounded-lg p-3 border transition-colors cursor-pointer ${
                                  selected ? "bg-[#11223B]" : "bg-[#0B1728]"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-[#8B9FFF]">
                                  <span className="truncate">{node.subType}</span>
                                  <ArrowRight className="w-3 h-3 shrink-0 text-[#21D4FD]" />
                                </div>
                                <p className="text-xs font-semibold text-white mt-1 leading-snug">
                                  {node.label}
                                </p>
                                <p className="text-[10px] font-mono text-[#64748B] mt-1">
                                  Out: {node.sampleSignal}
                                </p>
                              </motion.button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {activeNode && (
              <motion.div
                key={activeNode.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-lg bg-[#0B1728] border border-[#1E3354] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-mono text-[#21D4FD]">
                    <Cpu className="w-3.5 h-3.5" />
                    <span>Selected Subsystem · {activeNode.subType}</span>
                  </div>
                  <h3 className="font-display font-bold text-sm sm:text-base text-white">
                    {activeNode.label}
                  </h3>
                  <p className="text-xs text-[#A9B7CC]">{activeNode.role}</p>
                </div>
                <div className="rounded-md bg-[#07111F] border border-[#182B49] px-3.5 py-2 text-xs font-mono shrink-0">
                  <span className="text-[#8A9BB5]">Signal Bus: </span>
                  <span className="text-[#21D4FD]">
                    {activeNode.sampleSignal}
                  </span>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Verified Engineering Results Benchmarks */}
      {metrics.length > 0 && (
        <div className="pt-2 border-t border-[#182B49] space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-mono text-[#A9B7CC]">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#21D4FD]" />
            <span>Simulation Results Summary vs Specification</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {metrics.slice(0, 4).map((m, idx) => (
              <motion.div
                key={m.parameter}
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.25, delay: idx * 0.06 }}
                className="rounded-lg bg-[#0B1728] border border-[#1E3354] p-3.5 space-y-1"
              >
                <p className="text-[11px] text-[#A9B7CC] truncate">
                  {m.parameter}
                </p>
                <p className="font-mono font-bold text-sm text-[#21D4FD] tabular-nums">
                  {m.outcome}
                </p>
                <p className="text-[10px] font-mono text-[#64748B]">
                  Spec: {m.targetSpec}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
