import { useMemo, useState } from "react";
import { Sliders, Activity, Cpu } from "lucide-react";

type SimulationMode = "control" | "converter" | "microgrid";

export function HeroSimulationDashboard() {
  const [mode, setMode] = useState<SimulationMode>("control");
  const [damping, setDamping] = useState<number>(0.65);

  const { primaryCurve, referenceCurve, overshootPct, settlingMs, thdOrError } =
    useMemo(() => {
      const points = 90;
      const width = 460;
      const height = 164;
      const pCoords: string[] = [];
      const rCoords: string[] = [];

      const zeta = damping;
      const omegaN = 9.5;
      const omegaD = omegaN * Math.sqrt(Math.max(0.05, 1 - zeta * zeta));

      for (let i = 0; i <= points; i++) {
        const tNorm = i / points;
        const x = (tNorm * width).toFixed(1);
        let yPrimary = 0;
        let yRef = 0;

        if (mode === "control") {
          const t = tNorm * 1.4;
          const step = t < 0.08 ? 0 : 1;
          const tAdj = Math.max(0, t - 0.08);
          const env = Math.exp(-zeta * omegaN * tAdj);
          const resp =
            t < 0.08
              ? 0
              : 1 -
                env *
                  (Math.cos(omegaD * tAdj) +
                    (zeta / Math.sqrt(Math.max(0.05, 1 - zeta * zeta))) *
                      Math.sin(omegaD * tAdj));
          yRef = height - 30 - step * 94;
          yPrimary = height - 30 - resp * 94;
        } else if (mode === "converter") {
          const phase = tNorm * Math.PI * 4;
          const rippleScale = 1.15 - zeta * 0.85;
          yRef = 84 - 52 * Math.sin(phase);
          yPrimary =
            84 -
            52 * Math.sin(phase) +
            14 * rippleScale * Math.sin(phase * 9);
        } else {
          const t = tNorm * 2.0;
          const islandAt = 0.5;
          const tDist = Math.max(0, t - islandAt);
          const sag =
            t < islandAt
              ? 0
              : Math.exp(-(1.2 + zeta * 4) * tDist) * Math.sin(tDist * 14);
          yRef = 82;
          yPrimary = 82 + sag * 46;
        }

        pCoords.push(
          `${i === 0 ? "M" : "L"}${x} ${Math.max(12, Math.min(height - 12, yPrimary)).toFixed(1)}`
        );
        rCoords.push(
          `${i === 0 ? "M" : "L"}${x} ${Math.max(12, Math.min(height - 12, yRef)).toFixed(1)}`
        );
      }

      const os =
        zeta < 1
          ? Math.exp((-Math.PI * zeta) / Math.sqrt(1 - zeta * zeta)) * 100
          : 0;
      const ts = (4 / (zeta * omegaN)) * 1000;
      const metric3 =
        mode === "control"
          ? `${(0.18 / Math.max(0.3, zeta)).toFixed(2)}% SSE`
          : mode === "converter"
          ? `${(4.8 - zeta * 2.4).toFixed(2)}% THD`
          : `${(50 - (0.35 - zeta * 0.2)).toFixed(2)} Hz Nadir`;

      return {
        primaryCurve: pCoords.join(" "),
        referenceCurve: rCoords.join(" "),
        overshootPct: os.toFixed(1),
        settlingMs: Math.round(ts),
        thdOrError: metric3,
      };
    }, [mode, damping]);

  const modeMeta: Record<
    SimulationMode,
    { label: string; blockChain: string[]; primaryLegend: string; refLegend: string }
  > = {
    control: {
      label: "Closed-Loop Control",
      blockChain: ["Step Ref", "MPC / PID", "2nd-Order Plant", "Scope"],
      primaryLegend: "Plant Output y(t)",
      refLegend: "Reference r(t)",
    },
    converter: {
      label: "Interleaved Converter",
      blockChain: ["AC Grid", "PWM Mod", "DAB / Boost", "FFT Probe"],
      primaryLegend: "Inductor Current i_L",
      refLegend: "Ideal Sinusoid",
    },
    microgrid: {
      label: "Microgrid Islanding",
      blockChain: ["PV + BESS", "Droop Ctrl", "PCC Switch", "Freq Probe"],
      primaryLegend: "Bus Frequency Response",
      refLegend: "Nominal 50 Hz",
    },
  };

  const activeMeta = modeMeta[mode];

  return (
    <div className="relative rounded-xl bg-[#0B1728] border border-[#1E3354] shadow-2xl overflow-hidden">
      {/* Subtle lab background header strip */}
      <div className="relative h-36 sm:h-40 overflow-hidden border-b border-[#1E3354]">
        <img
          src="/src/assets/images/hero_simulation_lab_1796213773012.jpg"
          alt="Engineering simulation laboratory testbench displaying sinusoidal control waveforms"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1728] via-[#0B1728]/50 to-transparent" />
        <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-[#F8FAFC]">
            <Activity className="w-4 h-4 text-[#21D4FD]" aria-hidden="true" />
            <span>Interactive Simulation Workspace</span>
          </div>
          <span className="text-xs font-mono text-[#A9B7CC]">
            ODE45 / Discrete Preview
          </span>
        </div>
      </div>

      {/* Mode Switcher Tabs */}
      <div className="p-4 sm:p-5 space-y-4">
        <div
          className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#07111F] border border-[#172A45]"
          role="tablist"
          aria-label="Simulation domain preview"
        >
          {(
            [
              ["control", "Control Loop"],
              ["converter", "Power Stage"],
              ["microgrid", "Microgrid"],
            ] as [SimulationMode, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={mode === key}
              onClick={() => setMode(key)}
              className={`px-2.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate ${
                mode === key
                  ? "bg-[#287BFF] text-white"
                  : "text-[#A9B7CC] hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Simulink-style Signal Chain Schematic */}
        <div className="grid grid-cols-4 gap-2 items-center">
          {activeMeta.blockChain.map((block, idx) => (
            <div key={block} className="relative flex items-center">
              <div className="w-full rounded-md bg-[#07111F] border border-[#223B61] px-2 py-2 text-center">
                <span className="block text-[11px] font-mono text-[#F8FAFC] truncate">
                  {block}
                </span>
              </div>
              {idx < activeMeta.blockChain.length - 1 && (
                <span
                  className="hidden sm:block w-2 h-px bg-[#287BFF]/70 shrink-0"
                  aria-hidden="true"
                />
              )}
            </div>
          ))}
        </div>

        {/* Dynamic Waveform Plot */}
        <div className="rounded-lg bg-[#07111F] border border-[#172A45] p-3">
          <svg
            viewBox="0 0 460 164"
            className="w-full h-auto block"
            role="img"
            aria-label={`${activeMeta.label} response plot`}
          >
            <g stroke="#132642" strokeWidth="1">
              <line x1="0" y1="41" x2="460" y2="41" strokeDasharray="3 3" />
              <line x1="0" y1="82" x2="460" y2="82" stroke="#1B355B" />
              <line x1="0" y1="123" x2="460" y2="123" strokeDasharray="3 3" />
              <line x1="115" y1="0" x2="115" y2="164" strokeDasharray="3 3" />
              <line x1="230" y1="0" x2="230" y2="164" strokeDasharray="3 3" />
              <line x1="345" y1="0" x2="345" y2="164" strokeDasharray="3 3" />
            </g>
            <path
              d={referenceCurve}
              fill="none"
              stroke="#8B9FFF"
              strokeWidth="1.5"
              strokeDasharray="5 4"
              opacity="0.8"
            />
            <path
              d={primaryCurve}
              fill="none"
              stroke="#21D4FD"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </svg>
          <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-[#A9B7CC]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-[#21D4FD]" aria-hidden="true" />
              {activeMeta.primaryLegend}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 border-t border-dashed border-[#8B9FFF]" aria-hidden="true" />
              {activeMeta.refLegend}
            </span>
          </div>
        </div>

        {/* Interactive Parameter Tuning Scrubber */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <label
            htmlFor="hero-damping-slider"
            className="flex items-center gap-2 text-xs font-medium text-[#A9B7CC]"
          >
            <Sliders className="w-3.5 h-3.5 text-[#287BFF]" aria-hidden="true" />
            <span>
              {mode === "control"
                ? "Damping Ratio (ζ)"
                : mode === "converter"
                ? "Filter Inductance Gain"
                : "Droop Damping"}
            </span>
            <span className="font-mono tabular-nums text-[#F8FAFC]">
              {damping.toFixed(2)}
            </span>
          </label>
          <input
            id="hero-damping-slider"
            type="range"
            min="0.25"
            max="1.0"
            step="0.05"
            value={damping}
            onChange={(e) => setDamping(parseFloat(e.target.value))}
            className="w-full sm:w-44 accent-[#287BFF] cursor-pointer"
          />
        </div>

        {/* Live Calculated Metrics Strip (Analytical outputs of the toy plot) */}
        <div className="grid grid-cols-3 gap-3 pt-3 border-t border-[#172A45]">
          <div>
            <span className="block text-[11px] text-[#A9B7CC]">
              {mode === "control" ? "Overshoot" : "Loop Mode"}
            </span>
            <span className="text-sm font-mono font-semibold tabular-nums text-[#F8FAFC]">
              {mode === "control" ? `${overshootPct}%` : "Closed-Loop"}
            </span>
          </div>
          <div>
            <span className="block text-[11px] text-[#A9B7CC]">
              {mode === "control" ? "Settling (2%)" : "Solver Step"}
            </span>
            <span className="text-sm font-mono font-semibold tabular-nums text-[#F8FAFC]">
              {mode === "control" ? `${settlingMs} ms` : "1.0 µs"}
            </span>
          </div>
          <div>
            <span className="block text-[11px] text-[#A9B7CC]">
              <Cpu className="w-3 h-3 inline mr-1 text-[#21D4FD]" aria-hidden="true" />
              {mode === "control"
                ? "Steady Error"
                : mode === "converter"
                ? "Est. THD"
                : "Freq Floor"}
            </span>
            <span className="text-sm font-mono font-semibold tabular-nums text-[#21D4FD]">
              {thdOrError}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
