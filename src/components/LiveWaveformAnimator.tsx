import { useEffect, useMemo, useState } from "react";
import { Play, Pause, RotateCcw, Download } from "lucide-react";
import type { WaveformChannel } from "../types/project";

interface LiveWaveformAnimatorProps {
  title?: string;
  timeAxis: number[];
  channels: WaveformChannel[];
  autoAnimate?: boolean;
  compact?: boolean;
}

export function LiveWaveformAnimator({
  title = "Live Simulation Telemetry",
  timeAxis,
  channels,
  autoAnimate = true,
  compact = false,
}: LiveWaveformAnimatorProps) {
  const [playing, setPlaying] = useState(() => {
    if (typeof window === "undefined") return false;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return autoAnimate && !reduced;
  });
  const [speed, setSpeed] = useState<0.5 | 1 | 2>(1);
  const [progress, setProgress] = useState<number>(() => {
    if (typeof window === "undefined") return 1;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return autoAnimate && !reduced ? 0.15 : 1;
  });
  const [hiddenChannels, setHiddenChannels] = useState<Record<string, boolean>>({});
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const count = Math.min(
    timeAxis.length,
    ...channels.map((c) => c.points.length)
  );

  useEffect(() => {
    if (!playing || count < 2) return;
    let frameId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;
      setProgress((prev) => {
        const next = prev + dt * 0.24 * speed;
        return next > 1 ? 0.03 : next;
      });
      frameId = requestAnimationFrame(step);
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [playing, speed, count]);

  const { yMin, yMax, paths } = useMemo(() => {
    if (count < 2 || channels.length === 0) {
      return { yMin: 0, yMax: 1, paths: [] as { name: string; color: string; d: string; lastX: number; lastY: number }[] };
    }

    const visible = channels.filter((c) => !hiddenChannels[c.name]);
    const activeSet = visible.length > 0 ? visible : channels;

    let minVal = Infinity;
    let maxVal = -Infinity;
    for (const ch of activeSet) {
      for (let i = 0; i < count; i++) {
        const v = ch.points[i];
        if (v < minVal) minVal = v;
        if (v > maxVal) maxVal = v;
      }
    }
    if (!Number.isFinite(minVal) || !Number.isFinite(maxVal)) {
      minVal = -1;
      maxVal = 1;
    }
    if (Math.abs(maxVal - minVal) < 1e-9) {
      minVal -= 1;
      maxVal += 1;
    } else {
      const pad = (maxVal - minVal) * 0.1;
      minVal -= pad;
      maxVal += pad;
    }

    const width = 560;
    const height = compact ? 150 : 210;
    const maxSample = Math.max(1, Math.floor(progress * (count - 1)));

    const computedPaths = activeSet.map((ch) => {
      const coords: string[] = [];
      let lastX = 0;
      let lastY = height / 2;
      for (let i = 0; i <= maxSample; i++) {
        const x = (i / (count - 1)) * width;
        const normY = (ch.points[i] - minVal) / (maxVal - minVal);
        const y = height - 14 - normY * (height - 28);
        coords.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`);
        lastX = x;
        lastY = y;
      }
      return {
        name: ch.name,
        color: ch.color || "#21D4FD",
        d: coords.join(" "),
        lastX,
        lastY,
      };
    });

    return { yMin: minVal, yMax: maxVal, paths: computedPaths };
  }, [channels, count, hiddenChannels, progress, compact]);

  const width = 560;
  const height = compact ? 150 : 210;

  const handleDownloadCsv = () => {
    const header = ["time", ...channels.map((c) => `${c.name}${c.unit ? `(${c.unit})` : ""}`)].join(",");
    const rows: string[] = [header];
    for (let i = 0; i < count; i++) {
      rows.push(
        [timeAxis[i], ...channels.map((c) => c.points[i])].join(",")
      );
    }
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "simulation_waveform_telemetry.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  if (count < 2 || channels.length === 0) {
    return (
      <div className="rounded-xl bg-[#07111F] border border-[#1E3354] p-6 text-xs text-[#A9B7CC]">
        Upload or paste multi-column raw simulation data (.csv / .txt / .json) to render an interactive animated waveform.
      </div>
    );
  }

  const probeIdx =
    hoverIdx !== null
      ? Math.min(count - 1, Math.max(0, hoverIdx))
      : Math.min(count - 1, Math.max(0, Math.floor(progress * (count - 1))));

  return (
    <div className="rounded-xl bg-[#07111F] border border-[#1E3354] p-4 sm:p-5 space-y-3.5 text-[#F8FAFC]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono text-[#21D4FD]">
            Live Telemetry Scope · {count} Samples
          </p>
          <h3 className="font-display font-bold text-sm sm:text-base">
            {title}
          </h3>
        </div>

        {!compact && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (progress >= 0.99 && !playing) setProgress(0.05);
                setPlaying((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[#287BFF] hover:bg-[#1E68E6] text-white transition-colors"
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {playing ? "Pause" : "Animate"}
            </button>

            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setProgress(1);
              }}
              title="Show full trace"
              className="p-1.5 rounded-md bg-[#0B1728] border border-[#1E3354] text-[#A9B7CC] hover:text-white"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center rounded-md bg-[#0B1728] border border-[#1E3354] p-0.5 text-[11px] font-mono">
              {([0.5, 1, 2] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setSpeed(spd)}
                  className={`px-2 py-1 rounded ${
                    speed === spd ? "bg-[#287BFF] text-white" : "text-[#A9B7CC]"
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md bg-[#0B1728] border border-[#1E3354] text-[#A9B7CC] hover:text-white"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
          </div>
        )}
      </div>

      {/* Oscilloscope Canvas */}
      <div className="relative rounded-lg bg-[#040B14] border border-[#162947] p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block cursor-crosshair"
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            setHoverIdx(Math.round(relX * (count - 1)));
          }}
          onMouseLeave={() => setHoverIdx(null)}
          role="img"
          aria-label={title}
        >
          <g stroke="#12233E" strokeWidth="1">
            {[0.25, 0.5, 0.75].map((r) => (
              <line
                key={`h-${r}`}
                x1="0"
                y1={height * r}
                x2={width}
                y2={height * r}
                strokeDasharray="3 3"
              />
            ))}
            {[0.2, 0.4, 0.6, 0.8].map((r) => (
              <line
                key={`v-${r}`}
                x1={width * r}
                y1="0"
                x2={width * r}
                y2={height}
                strokeDasharray="3 3"
              />
            ))}
          </g>

          {paths.map((p) => (
            <g key={p.name}>
              <path
                d={p.d}
                fill="none"
                stroke={p.color}
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              {playing && (
                <circle cx={p.lastX} cy={p.lastY} r="3.5" fill={p.color} />
              )}
            </g>
          ))}

          {hoverIdx !== null && (
            <line
              x1={(probeIdx / (count - 1)) * width}
              y1="0"
              x2={(probeIdx / (count - 1)) * width}
              y2={height}
              stroke="#F8FAFC"
              strokeOpacity="0.45"
              strokeWidth="1"
            />
          )}
        </svg>

        <div className="mt-1.5 flex items-center justify-between text-[10px] font-mono tabular-nums text-[#8A9BB5]">
          <span>Range: [{yMin.toFixed(2)}, {yMax.toFixed(2)}]</span>
          <span>
            t = {timeAxis[probeIdx]?.toFixed(4)} s
          </span>
        </div>
      </div>

      {/* Interactive Channel Legend & Crosshair Readout */}
      <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
        {channels.map((ch) => {
          const isHidden = Boolean(hiddenChannels[ch.name]);
          const val = ch.points[probeIdx];
          return (
            <button
              key={ch.name}
              type="button"
              onClick={() =>
                setHiddenChannels((prev) => ({
                  ...prev,
                  [ch.name]: !prev[ch.name],
                }))
              }
              className={`inline-flex items-center gap-2 px-2.5 py-1 rounded border transition-opacity ${
                isHidden
                  ? "border-[#182B49] bg-[#0B1728]/50 opacity-45"
                  : "border-[#1E3354] bg-[#0B1728]"
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: ch.color || "#21D4FD" }}
              />
              <span className="text-[#A9B7CC]">{ch.name}:</span>
              <span className="text-[#F8FAFC] font-semibold">
                {typeof val === "number" ? val.toFixed(3) : "--"}
                {ch.unit ? ` ${ch.unit}` : ""}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
