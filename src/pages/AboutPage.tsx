import { Link } from "react-router-dom";
import { ArrowRight, ShieldCheck, Globe, Compass, Layers } from "lucide-react";
import { SeoHead } from "../components/SeoHead";
import { siteConfig } from "../config/siteConfig";

const principles = [
  {
    icon: Compass,
    title: "First-Principles Rigor",
    description:
      "Every Simulink block diagram is rooted in verified governing equations, conservation laws, and realistic physical tolerances.",
  },
  {
    icon: Layers,
    title: "Transparent Modularity",
    description:
      "We structure models with clean masked subsystems, centralized initialization scripts (.m), and clear signal bus naming—never black-box clutter.",
  },
  {
    icon: ShieldCheck,
    title: "Ethical Academic Collaboration",
    description:
      "We support graduate researchers and scholars with technical modelling, troubleshooting, and verification while upholding institutional authorship integrity.",
  },
  {
    icon: Globe,
    title: "Global Engineering Reach",
    description:
      "Headquartered in India and collaborating seamlessly with universities, research labs, and engineering professionals across North America, Europe, UK, Australia, and the Middle East.",
  },
];

export function AboutPage() {
  return (
    <div>
      <SeoHead
        title="About MATLAB Expert – Engineering & Simulation Consultancy"
        description="Learn about MATLAB Expert, an international engineering consultancy specializing in MATLAB programming, Simulink modelling, and research-grade simulation support."
      />

      <section className="bg-[#07111F] text-[#F8FAFC] engineering-grid-dark pt-28 pb-16 border-b border-[#182B49]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-mono text-[#21D4FD]">
                About {siteConfig.name}
              </p>
              <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-tight leading-tight">
                {siteConfig.altTagline}
              </h1>
              <p className="text-base text-[#A9B7CC] leading-relaxed">
                MATLAB Expert is a specialized engineering development and
                research consultancy dedicated to mathematical modelling,
                Simulink physical system simulation, advanced controller design,
                and technical troubleshooting.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to="/consultation"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#287BFF] hover:bg-[#1E68E6] rounded-lg transition-colors"
                >
                  Discuss Your Project
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/projects"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#F8FAFC] bg-[#0B1728] border border-[#1E3354] hover:bg-[#11223B] rounded-lg transition-colors"
                >
                  View Demonstration Models
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-xl overflow-hidden border border-[#1E3354] bg-[#0B1728]">
                <img
                  src="/src/assets/images/about_research_studio_1796213774807.jpg"
                  alt="MATLAB Expert engineering simulation studio workspace with technical waveform displays"
                  referrerPolicy="no-referrer"
                  className="w-full h-auto object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#F5F8FC] text-[#0B1728] py-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-3 mb-12">
            <p className="text-xs font-mono font-semibold text-[#287BFF]">
              Operating Philosophy
            </p>
            <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight">
              Built for Technical Precision, Not Generic Templates
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {principles.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl bg-white border border-slate-200 p-6 space-y-3"
                >
                  <div className="w-10 h-10 rounded-lg bg-[#07111F] text-[#21D4FD] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display font-bold text-lg text-[#0B1728]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-white text-[#0B1728] py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <h2 className="font-display font-bold text-2xl sm:text-3xl">
            Who We Collaborate With
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Our technical engagements serve BTech/BE and MTech/ME engineering
            students, Master&apos;s and PhD researchers, university faculty, R&amp;D
            laboratories, and industrial control and power-electronics engineers
            requiring reliable simulation models across India, the USA, UK,
            Canada, Australia, Europe, and the Middle East.
          </p>
          <p className="text-xs text-slate-500 pt-2 border-t border-slate-200">
            {siteConfig.trademarkNotice}
          </p>
        </div>
      </section>
    </div>
  );
}
