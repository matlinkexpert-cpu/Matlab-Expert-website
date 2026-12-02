import { useState } from "react";
import { Copy, Check, Download, FileCode2 } from "lucide-react";

interface MatlabCodeViewerProps {
  code: string;
  filename?: string;
}

export function MatlabCodeViewer({
  code,
  filename = "simulation_script.m",
}: MatlabCodeViewerProps) {
  const [copied, setCopied] = useState(false);
  const lines = code.split("\n");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard restricted
    }
  };

  const handleDownload = () => {
    const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename.endsWith(".m") ? filename : `${filename}.m`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-xl bg-[#07111F] border border-[#1E3354] overflow-hidden text-[#F8FAFC]">
      <div className="px-4 py-3 bg-[#0B1728] border-b border-[#182B49] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-mono text-[#21D4FD]">
          <FileCode2 className="w-4 h-4" />
          <span>{filename}</span>
          <span className="text-[#64748B]">· {lines.length} lines</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#07111F] border border-[#1E3354] text-[#A9B7CC] hover:text-white"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[#287BFF] hover:bg-[#1E68E6] text-white"
          >
            <Download className="w-3.5 h-3.5" />
            Download .m
          </button>
        </div>
      </div>

      <div className="max-h-96 overflow-auto p-4 font-mono text-xs leading-relaxed">
        {lines.map((line, i) => (
          <div key={i} className="flex gap-4 hover:bg-[#0B1728]/60 px-1 rounded">
            <span className="select-none text-[#475569] w-8 text-right shrink-0 tabular-nums">
              {i + 1}
            </span>
            <pre className="whitespace-pre text-[#E2E8F0]">{line || " "}</pre>
          </div>
        ))}
      </div>
    </div>
  );
}
