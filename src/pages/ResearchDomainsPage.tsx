import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { SeoHead } from "../components/SeoHead";
import { researchDomainCategories } from "../data/domains";

export function ResearchDomainsPage() {
  return (
    <div>
      <SeoHead
        title="Research & Engineering Domains – MATLAB Expert"
        description="Explore MATLAB Expert research domains across Electrical Engineering, Renewable Energy, Electric Vehicles, Control Engineering, Artificial Intelligence, and Robotics."
      />

      <section className="bg-[#07111F] text-[#F8FAFC] engineering-grid-dark pt-28 pb-16 border-b border-[#182B49]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <p className="text-xs font-mono text-[#21D4FD]">
            Multidisciplinary Engineering Coverage
          </p>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-tight max-w-3xl">
            Research &amp; Engineering Domains
          </h1>
          <p className="text-base text-[#A9B7CC] max-w-2xl leading-relaxed">
            Our consultancy supports specialized simulation and algorithmic
            research across six core engineering pillars and thirty-six
            technical sub-disciplines.
          </p>
        </div>
      </section>

      <section className="bg-[#F5F8FC] text-[#0B1728] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {researchDomainCategories.map((domain) => (
            <div
              key={domain.id}
              className="rounded-xl bg-white border border-slate-200 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
            >
              <div className="lg:col-span-5 space-y-3">
                <span className="text-xs font-mono font-semibold text-[#287BFF]">
                  Domain {domain.index}
                </span>
                <h2 className="font-display font-bold text-2xl text-[#0B1728]">
                  {domain.title}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {domain.summary}
                </p>
                <p className="text-xs text-slate-500 pt-1">
                  <strong className="text-[#0B1728]">Primary Focus:</strong>{" "}
                  {domain.applicationFocus}
                </p>
              </div>

              <div className="lg:col-span-4 space-y-2.5">
                <h3 className="text-xs font-mono font-semibold text-slate-500">
                  Covered Research Topics
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {domain.subdomains.map((sub) => (
                    <li
                      key={sub}
                      className="text-sm text-[#0B1728] flex items-center gap-2"
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-[#287BFF] shrink-0"
                        aria-hidden="true"
                      />
                      <span>{sub}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-3 space-y-3 lg:border-l lg:border-slate-200 lg:pl-6">
                <h3 className="text-xs font-mono font-semibold text-slate-500">
                  Toolbox Stack
                </h3>
                <ul className="space-y-1 text-xs font-mono text-slate-700">
                  {domain.typicalTools.map((tool) => (
                    <li key={tool}>{tool}</li>
                  ))}
                </ul>
                <div className="pt-2">
                  <Link
                    to={`/consultation?domain=${encodeURIComponent(domain.title)}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#287BFF] hover:underline"
                  >
                    Discuss {domain.title} Project
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
