import { useMemo } from "react";
import type { WaveformType } from "../data/projects";

interface WaveformPreviewProps {
  type: WaveformType;
  channels: [string, string];
  compact?: boolean;
}

export function WaveformPreview({
  type,
  channels,
  compact = false,
}: WaveformPreviewProps) {
  const { pathA, pathB } = useMemo(() => {
    const pts = 96;
    const width = 400;
    const midY = 70;
    const coordsA: string[] = [];
    const coordsB: string[] = [];

    for (let i = 0; i <= pts; i++) {
      const t = i / pts;
      const x = (t * width).toFixed(1);
      let yA = 0;
      let yB = 0;

      switch (type) {
        case "ev-rl-hybrid-ess":
          yA = 26 * (1 - Math.exp(-t * 4)) * (0.65 + 0.25 * Math.sin(t * Math.PI * 3));
          yB =
            38 * Math.exp(-Math.pow((t - 0.32) / 0.08, 2)) -
            34 * Math.exp(-Math.pow((t - 0.72) / 0.07, 2));
          break;
        case "ev-14cell-thermal":
        case "btms-thermal":
          yA = -18 + 56 * (1 - Math.exp(-t * 3.2)) - 6 * Math.max(0, t - 0.65);
          yB = -24 + 28 * (1 - Math.exp(-t * 2.5));
          break;
        case "ev-bidirectional-obc":
        case "v2g-bidirectional":
          yA = t < 0.45 ? 36 * (1 - Math.exp(-t * 14)) : -34 * (1 - Math.exp(-(t - 0.45) * 14));
          yB = 18 + 14 * Math.exp(-Math.pow((t - 0.45) / 0.04, 2));
          break;
        case "motor-sixphase-rl-dtc":
        case "six-phase-torque":
          yA = 36 * (1 - Math.exp(-t * 9)) * (t > 0.55 ? 0.86 : 1);
          yB = 10 * Math.sin(t * Math.PI * 16) * Math.exp(-t * 2.5);
          break;
        case "motor-fivephase-pmsm":
        case "pmsm-foc":
          yA = 38 * (1 - Math.exp(-t * 7.5)) * (t > 0.6 ? 0.9 : 1);
          yB = 14 * Math.sin(t * Math.PI * 14) * Math.exp(-t * 4);
          break;
        case "motor-foc-vs-dtc":
          yA = t < 0.15 ? -20 : 34 * (1 - Math.exp(-(t - 0.15) * 28)) + 4 * Math.sin(t * 75);
          yB = t < 0.15 ? -20 : 34 * (1 - Math.exp(-(t - 0.15) * 13));
          break;
        case "conv-dab-disturbance":
        case "dab-zvs":
          yA = 28 - 14 * Math.exp(-Math.pow((t - 0.48) / 0.045, 2));
          yB = 34 * Math.tanh(2.5 * Math.sin(t * Math.PI * 6 - 0.55));
          break;
        case "conv-llc-resonant":
        case "wpt-resonant": {
          const fn = 0.55 + t * 1.15;
          const k = 5;
          const Q = 0.35;
          const gain = 1 / Math.hypot(1 + 1 / k - 1 / (k * fn * fn), Q * (fn - 1 / fn));
          yA = -38 + gain * 56;
          yB = 28 * Math.sin(t * Math.PI * 12) * Math.exp(-0.25 * t);
          break;
        }
        case "conv-ttype-inverter": {
          const s = Math.sin(t * Math.PI * 4);
          yA = Math.round(s * 2) * 20;
          yB = 36 * s;
          break;
        }
        case "ren-grid-pv-thd":
        case "pfc-interleaved":
        case "upqc-harmonics":
          yA = (t < 0.45 ? 28 : 42) * Math.sin(t * Math.PI * 8);
          yB = t < 0.45 ? 12 : 34 * (1 - Math.exp(-(t - 0.45) * 16));
          break;
        case "ren-pmsg-lvfrt":
        case "microgrid-freq":
          yA = t >= 0.3 && t <= 0.55 ? -26 : 30;
          yB = t >= 0.3 && t <= 0.55 ? 34 * (1 - Math.exp(-(t - 0.3) * 18)) : -18;
          break;
        case "ren-microgrid-milp":
        case "ems-dispatch":
        case "bess-soc":
          yA = 16 + 24 * Math.cos(t * Math.PI * 2.2);
          yB = -28 * Math.sin(t * Math.PI * 2.2);
          break;
        case "ps-hv-transmission":
          yA = (1 - Math.exp(-t * 8)) * 22 + 24 * Math.exp(-t * 5.5) * Math.sin(t * 42);
          yB = 30 * Math.sin(t * Math.PI * 10);
          break;
        case "ps-agc-multiarea":
          yA = t < 0.12 ? 0 : -40 * Math.exp(-(t - 0.12) * 4.5) * Math.sin((t - 0.12) * 13);
          yB = t < 0.12 ? 0 : -22 * Math.exp(-(t - 0.12) * 3.8) * Math.sin((t - 0.12) * 9.5 - 0.3);
          break;
        case "ps-wavelet-fault":
          yA = (t >= 0.4 && t <= 0.7 ? 42 : 12) * Math.sin(t * Math.PI * 14);
          yB = t >= 0.4 && t <= 0.7 ? 40 * Math.exp(-(t - 0.4) * 12) : -28;
          break;
        case "ctrl-active-balancing":
          yA = 36 * Math.exp(-t * 4.0);
          yB = -38 * Math.exp(-t * 4.0);
          break;
        case "ctrl-mpc-adrc":
        case "ai-step-response":
          yA = -24 + 62 * (1 - Math.exp(-t * 9.5) * Math.cos(t * 10)) - (t > 0.5 ? 10 * Math.exp(-(t - 0.5) * 14) : 0);
          yB = -24 + 62 * (1 - Math.exp(-t * 6.5)) - (t > 0.5 ? 16 * Math.exp(-(t - 0.5) * 9) : 0);
          break;
        case "ctrl-monte-carlo": {
          const x = t * 2.2;
          const r = Math.exp(-Math.pow(x / 1.45, 2.4));
          const pdf = (2.4 / 1.45) * Math.pow(x / 1.45, 1.4) * r;
          yA = -35 + 72 * r;
          yB = -35 + 68 * pdf;
          break;
        }
        case "therm-ev-cabin-hvac":
          yA = -25 + 64 * Math.exp(-t * 4.2);
          yB = -30 + 48 * Math.exp(-t * 2.8);
          break;
        case "therm-vehicle-driveline":
          yA = -32 + 68 * (1 - Math.exp(-t * 3.8));
          yB = -10 + 42 * Math.exp(-t * 3.0) * (1 + 0.14 * Math.sin(t * 26));
          break;
        case "therm-rail-traction":
          yA = t < 0.65 ? -32 + 68 * Math.sin((t / 0.65) * (Math.PI / 2)) : -32 + 68 * (1 - (t - 0.65) / 0.35);
          yB = t < 0.3 ? 34 : t < 0.65 ? 12 : -32;
          break;
        case "bio-insulin-control":
          yA = -18 + 50 * Math.pow(t * 2.6, 1.8) * Math.exp(1.8 * (1 - t * 2.6));
          yB = -28 + 44 * Math.exp(-Math.pow((t - 0.28) / 0.12, 2));
          break;
        case "bio-ecg-qrs": {
          const phase = (t * 3.2) % 1;
          const r = 46 * Math.exp(-Math.pow((phase - 0.32) / 0.018, 2));
          const q = -14 * Math.exp(-Math.pow((phase - 0.28) / 0.015, 2));
          const s = -18 * Math.exp(-Math.pow((phase - 0.36) / 0.016, 2));
          const tw = 12 * Math.exp(-Math.pow((phase - 0.56) / 0.06, 2));
          yA = -14 + q + r + s + tw;
          yB = -14 + 34 * Math.exp(-Math.pow((phase - 0.33) / 0.045, 2));
          break;
        }
        case "bio-syringe-pump":
          yA = -24 + 58 * (1 - Math.exp(-t * 10) * Math.cos(t * 7));
          yB = -24 + 18 * (1 - Math.exp(-t * 4)) + (t > 0.68 ? 36 * (t - 0.68) / 0.32 : 0);
          break;
        case "misc-falcon9-ascent":
          yA = -36 + 76 * Math.sin(t * Math.PI * 0.92);
          yB = 34 * Math.cos(t * Math.PI * 0.85);
          break;
        case "misc-edfa-gain": {
          const pk = 18 * Math.exp(-Math.pow((t - 0.15) / 0.08, 2));
          yA = 12 + pk + 10 * Math.sin(t * Math.PI * 1.3) - 18 * Math.pow(Math.max(0, t - 0.78), 1.5);
          yB = -18 + 8 * Math.exp(-Math.pow((t - 0.15) / 0.1, 2));
          break;
        }
        case "misc-ids-roc":
          yA = -34 + 74 * (1 - Math.exp(-t * 13));
          yB = -28 + 64 * (1 - Math.exp(-t * 6.5));
          break;
        default:
          yA = 42 * (1 - Math.exp(-t * 8.5) * Math.cos(t * 14));
          yB = 42 * (1 - Math.exp(-t * 4.2) * Math.cos(t * 20));
          break;
      }

      coordsA.push(`${i === 0 ? "M" : "L"}${x} ${(midY - yA).toFixed(1)}`);
      coordsB.push(`${i === 0 ? "M" : "L"}${x} ${(midY - yB).toFixed(1)}`);
    }

    return { pathA: coordsA.join(" "), pathB: coordsB.join(" ") };
  }, [type]);

  return (
    <div
      className={`w-full rounded-lg bg-[#07111F] border border-[#1E3354] overflow-hidden ${
        compact ? "p-3" : "p-4"
      }`}
    >
      <svg
        viewBox="0 0 400 140"
        className="w-full h-auto block"
        role="img"
        aria-label={`Simulated demonstration waveform for ${channels[0]} and ${channels[1]}`}
      >
        <g stroke="#162947" strokeWidth="1">
          <line x1="0" y1="35" x2="400" y2="35" strokeDasharray="3 3" />
          <line x1="0" y1="70" x2="400" y2="70" stroke="#1E3A63" />
          <line x1="0" y1="105" x2="400" y2="105" strokeDasharray="3 3" />
          <line x1="100" y1="0" x2="100" y2="140" strokeDasharray="3 3" />
          <line x1="200" y1="0" x2="200" y2="140" strokeDasharray="3 3" />
          <line x1="300" y1="0" x2="300" y2="140" strokeDasharray="3 3" />
        </g>

        <path
          d={pathB}
          fill="none"
          stroke="#8B9FFF"
          strokeWidth="1.75"
          strokeDasharray="5 3"
          opacity="0.85"
        />

        <path
          d={pathA}
          fill="none"
          stroke="#21D4FD"
          strokeWidth="2.25"
          strokeLinecap="round"
        />
      </svg>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono tabular-nums text-[#A9B7CC]">
        <span className="inline-flex items-center gap-2">
          <span
            className="w-3.5 h-0.5 bg-[#21D4FD] inline-block"
            aria-hidden="true"
          />
          <span>{channels[0]}</span>
        </span>
        <span className="inline-flex items-center gap-2">
          <span
            className="w-3.5 h-0.5 border-t border-dashed border-[#8B9FFF] inline-block"
            aria-hidden="true"
          />
          <span>{channels[1]}</span>
        </span>
      </div>
    </div>
  );
}
