import { useState } from "react";
import { Box, ArrowRight, Cpu } from "lucide-react";
import type { SlxTopology } from "../types/project";

interface SimulinkDiagramViewerProps {
  topology: SlxTopology;
  filename?: string;
}

export function SimulinkDiagramViewer({
  topology,
  filename,
}: SimulinkDiagramViewerProps) {
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const blocks = topology.blocks || [];
  const connections = topology.connections || [];
  const activeBlock = blocks[selectedIdx] || null;

  return (
    <div className="rounded-xl bg-[#07111F] border border-[#1E3354] p-5 space-y-4 text-[#F8FAFC]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#182B49] pb-3">
        <div>
          <p className="text-[11px] font-mono text-[#21D4FD]">
            Extracted Simulink Architecture {filename ? `· ${filename}` : ""}
          </p>
          <h3 className="font-display font-bold text-base sm:text-lg mt-0.5">
            {topology.modelName || "Simulink Model"}
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-[#A9B7CC]">
          <span>Solver: {topology.solver || "Auto"}</span>
          <span>Stop Time: {topology.stopTime || "Default"}</span>
          <span>{blocks.length} Blocks · {connections.length} Signals</span>
        </div>
      </div>

      {blocks.length === 0 ? (
        <p className="text-xs text-[#A9B7CC]">
          No block nodes extracted from this archive.
        </p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Visual Block Matrix */}
          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
            {blocks.map((blk, idx) => {
              const selected = idx === selectedIdx;
              return (
                <button
                  key={`${blk.path}-${idx}`}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`text-left rounded-lg p-3 border transition-colors ${
                    selected
                      ? "bg-[#11223B] border-[#287BFF] text-white"
                      : "bg-[#0B1728] border-[#182B49] text-[#A9B7CC] hover:border-[#287BFF]/50 hover:text-white"
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[10px] font-mono text-[#21D4FD] truncate">
                    <Box className="w-3 h-3 shrink-0" />
                    <span className="truncate">{blk.blockType}</span>
                  </div>
                  <p className="text-xs font-semibold text-[#F8FAFC] mt-1 truncate">
                    {blk.name}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Block Inspector & Signal Routing */}
          <div className="lg:col-span-4 rounded-lg bg-[#0B1728] border border-[#182B49] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono text-[#21D4FD]">
              <Cpu className="w-3.5 h-3.5" />
              <span>Block Inspector</span>
            </div>
            {activeBlock && (
              <div className="space-y-1.5 text-xs">
                <p className="font-display font-bold text-sm text-white">
                  {activeBlock.name}
                </p>
                <p className="font-mono text-[#A9B7CC]">
                  Type: {activeBlock.blockType}
                </p>
                <p className="font-mono text-[#8A9BB5] break-all">
                  Path: {activeBlock.path}
                </p>
              </div>
            )}

            {connections.length > 0 && (
              <div className="pt-2 border-t border-[#182B49] space-y-1.5">
                <p className="text-[11px] font-mono text-[#A9B7CC]">
                  Signal Connections ({Math.min(connections.length, 6)} shown)
                </p>
                <ul className="space-y-1 text-[11px] font-mono text-[#F8FAFC]">
                  {connections.slice(0, 6).map((c, i) => (
                    <li
                      key={`${c.src}-${c.dst}-${i}`}
                      className="flex items-center gap-1.5 truncate"
                    >
                      <span className="truncate text-[#21D4FD]">{c.src}</span>
                      <ArrowRight className="w-3 h-3 shrink-0 text-[#64748B]" />
                      <span className="truncate">{c.dst}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
