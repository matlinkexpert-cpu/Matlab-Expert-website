import { Link } from "react-router-dom";
import { ArrowRight, HardDrive, ShieldCheck } from "lucide-react";
import { SeoHead } from "../components/SeoHead";
import { GoogleDriveBrowser } from "../components/GoogleDriveBrowser";

export function GoogleDrivePage() {
  return (
    <div className="bg-[#F5F8FC] text-[#0B1728] min-h-screen pb-20">
      <SeoHead
        title="Google Drive Workspace – MATLAB Expert"
        description="Connect Google Drive to browse, upload, and inspect MATLAB .m scripts, Simulink .slx models, telemetry CSV datasets, and simulation screenshots."
      />

      <section className="bg-[#07111F] text-[#F8FAFC] engineering-grid-dark pt-28 pb-14 border-b border-[#182B49]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-mono text-[#21D4FD] inline-flex items-center gap-2">
              <HardDrive className="w-3.5 h-3.5" />
              Google Workspace Integration
            </p>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight">
              Google Drive Engineering Workspace
            </h1>
            <p className="text-sm sm:text-base text-[#A9B7CC] leading-relaxed">
              Manage your <code className="font-mono text-white">.m</code>{" "}
              scripts, <code className="font-mono text-white">.slx</code>{" "}
              Simulink models, simulation telemetry CSVs, and figure captures
              directly with your Google Drive account.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#287BFF] hover:bg-[#1E68E6] rounded-lg transition-colors whitespace-nowrap"
            >
              Open Admin Project Studio
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        <div className="rounded-xl bg-white border border-slate-200 p-4 flex items-start gap-3 text-xs text-slate-600">
          <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Your Google Drive OAuth access token stays strictly in active browser
            memory and clears automatically on sign-out. Destructive actions
            such as renaming or trashing Drive files always prompt for explicit
            confirmation.
          </p>
        </div>

        <GoogleDriveBrowser mode="workspace" />
      </div>
    </div>
  );
}
