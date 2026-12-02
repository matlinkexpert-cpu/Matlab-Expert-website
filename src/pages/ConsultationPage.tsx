import { useSearchParams } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { SeoHead } from "../components/SeoHead";
import { EnquiryForm } from "../components/EnquiryForm";

const consultationSteps = [
  "Share your engineering domain, target MATLAB release, and technical goals.",
  "Our technical team reviews governing equations, constraints, and required deliverables.",
  "Receive a structured scope plan, milestone schedule, and transparent quotation.",
];

export function ConsultationPage() {
  const [searchParams] = useSearchParams();
  const preselectedDomain = searchParams.get("domain") || undefined;
  const preselectedService = searchParams.get("service") || undefined;

  return (
    <div>
      <SeoHead
        title="Request Technical Consultation – MATLAB Expert"
        description="Submit your MATLAB and Simulink project requirements to schedule a structured technical scoping and engineering consultation."
      />

      <section className="bg-[#07111F] text-[#F8FAFC] engineering-grid-dark pt-28 pb-16 border-b border-[#182B49]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <p className="text-xs font-mono text-[#21D4FD]">
            Project Scoping &amp; Technical Intake
          </p>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-tight max-w-3xl">
            Request a Technical Consultation
          </h1>
          <p className="text-base text-[#A9B7CC] max-w-2xl leading-relaxed">
            Provide your simulation specifications below so we can evaluate
            solver architecture, toolbox requirements, and project milestones.
          </p>
        </div>
      </section>

      <section className="bg-[#F5F8FC] text-[#0B1728] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-8 rounded-xl bg-white border border-slate-200 p-6 sm:p-8">
            <h2 className="font-display font-bold text-xl mb-6">
              Project Requirement Brief
            </h2>
            <EnquiryForm
              mode="consultation"
              preselectedDomain={preselectedDomain}
              preselectedService={preselectedService}
            />
          </div>

          <aside className="lg:col-span-4 space-y-5">
            <div className="rounded-xl bg-[#0B1728] text-[#F8FAFC] border border-[#1E3354] p-6 space-y-4">
              <h3 className="font-display font-bold text-lg">
                What Happens Next
              </h3>
              <ul className="space-y-3.5 text-xs sm:text-sm text-[#A9B7CC]">
                {consultationSteps.map((step, idx) => (
                  <li key={step} className="flex items-start gap-3">
                    <span className="font-mono text-[#21D4FD] font-semibold shrink-0">
                      0{idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-3">
              <h3 className="font-display font-bold text-base">
                Helpful Details to Include
              </h3>
              <ul className="space-y-2 text-xs text-slate-600">
                {[
                  "Target MATLAB & Simulink version (e.g., R2024a)",
                  "Required toolboxes (Simscape, RL, MPC, etc.)",
                  "Key performance metrics (THD, settling time, RMSE)",
                  "Desired handover format (.slx, .m, .mlx, report)",
                ].map((tip) => (
                  <li key={tip} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#287BFF] shrink-0 mt-0.5" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
