import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import {
  ArrowRight,
  Cpu,
  Layers,
  Sliders,
  Zap,
  Brain,
  Sun,
  ChevronDown,
  Search,
  FileCode2,
  ShieldCheck,
  BookOpen,
  Check,
} from "lucide-react";
import { SeoHead } from "../components/SeoHead";
import { HeroSimulationDashboard } from "../components/HeroSimulationDashboard";
import { WaveformPreview } from "../components/WaveformPreview";
import { LiveWaveformAnimator } from "../components/LiveWaveformAnimator";
import { usePublishedProjects } from "../hooks/usePublishedProjects";
import { servicesData, type ServiceCategory } from "../data/services";
import { researchDomainCategories } from "../data/domains";
import {
  projectsData,
  domainCatalogMeta,
  type ProjectCategory,
  type ProjectDomain,
} from "../data/projects";
import { resourcesData, resourceCategories } from "../data/resources";
import { homepageFaqs } from "../data/faqs";

function mapLegacyCategoryToDomain(category: ProjectCategory): ProjectDomain {
  switch (category) {
    case "Electric Vehicles & BMS":
      return "EV, Power Electronics & Energy Systems";
    case "Motor Drives & Control":
      return "Motor Drives, Control & Electrical Machines";
    case "Power Electronics":
      return "Power Converters & Inverters";
    case "Renewable Energy & Microgrids":
      return "Renewable Energy & Smart Grid";
    case "AI & Intelligent Control":
      return "Control, Optimization & Advanced Methods";
    default:
      return category;
  }
}

const expertisePillars = [
  {
    title: "MATLAB & Simulink",
    description:
      "Vectorized numerical pipelines, custom App Designer tools, Stateflow supervisory logic, and modular masked Simulink subsystems.",
    icon: Cpu,
    link: "/services/matlab-programming-development",
  },
  {
    title: "Engineering Modelling",
    description:
      "First-principles ODE/DAE derivations, linearized state-space formulations, and multi-domain Simscape physical networks.",
    icon: Layers,
    link: "/services/mathematical-modelling",
  },
  {
    title: "Control Systems",
    description:
      "Classical PID, gain scheduling, LQR/LQG observers, Sliding Mode Control, and constrained Model Predictive Control (MPC).",
    icon: Sliders,
    link: "/services/control-system-design",
  },
  {
    title: "Power Electronics",
    description:
      "Switching and averaged converter topologies, Dual Active Bridge ZVS stages, multilevel inverters, and harmonic THD validation.",
    icon: Zap,
    link: "/services/power-electronics-modelling",
  },
  {
    title: "AI & Intelligent Control",
    description:
      "Mamdani/Sugeno Fuzzy Logic, ANFIS neuro-fuzzy tuning, deep learning diagnostics, and DDPG/TD3 Reinforcement Learning agents.",
    icon: Brain,
    link: "/services/reinforcement-learning",
  },
  {
    title: "Renewable Energy Systems",
    description:
      "Solar PV global MPPT, DFIG/PMSG wind drives, AC/DC hybrid microgrid droop control, BESS dispatch, and V2G EV chargers.",
    icon: Sun,
    link: "/services/renewable-energy-systems",
  },
];

const workingProcessSteps = [
  {
    step: "01",
    title: "Initial Consultation",
    detail:
      "Discuss your technical objectives, target MATLAB/Simulink release, and governing system boundaries.",
  },
  {
    step: "02",
    title: "Requirement Analysis",
    detail:
      "Review reference equations, component datasheets, constraints, and verification metrics.",
  },
  {
    step: "03",
    title: "Technical Planning",
    detail:
      "Define subsystem hierarchy, solver architecture, controller structure, and milestone deliverables.",
  },
  {
    step: "04",
    title: "Modelling and Development",
    detail:
      "Build clean, commented MATLAB scripts and masked Simulink/Simscape models from first principles.",
  },
  {
    step: "05",
    title: "Simulation and Testing",
    detail:
      "Execute steady-state, transient, fault, and disturbance test scenarios with logged telemetry.",
  },
  {
    step: "06",
    title: "Validation and Optimization",
    detail:
      "Benchmark response overshoot, settling time, THD, and efficiency across parameter sweeps.",
  },
  {
    step: "07",
    title: "Final Delivery and Technical Support",
    detail:
      "Deliver structured models, parameter scripts, documentation, and post-delivery walkthrough support.",
  },
];

const whyChooseReasons = [
  {
    title: "Specialized MATLAB and Simulink Focus",
    detail:
      "Dedicated depth in Simscape Electrical, Battery, Control System, Optimization, and Reinforcement Learning toolboxes rather than generalist scripting.",
  },
  {
    title: "Engineering-Oriented Approach",
    detail:
      "Every model begins with physical conservation laws, realistic switching or actuator constraints, and dimensional consistency.",
  },
  {
    title: "Research-Level Technical Understanding",
    detail:
      "Fluent in translating peer-reviewed formulations, Lyapunov/state-space derivations, and comparative ablation studies into executable models.",
  },
  {
    title: "Customized Solutions",
    detail:
      "Bespoke subsystem architectures parameterized via central .m initialization scripts rather than rigid black-box templates.",
  },
  {
    title: "Clear Technical Documentation",
    detail:
      "Walkthrough notes, equation-to-block traceability, and high-resolution waveform interpretations accompanying deliverables.",
  },
  {
    title: "Structured Project Execution",
    detail:
      "Seven-stage engineering workflow with milestone checkpoints, solver verification, and transparent scope tracking.",
  },
  {
    title: "International Client Communication",
    detail:
      "Clear technical English and timezone-flexible online collaboration across India, USA, UK, Canada, Australia, Europe, and the Middle East.",
  },
  {
    title: "Professional Technical Support",
    detail:
      "Post-delivery guidance to ensure models run cleanly on your local MATLAB release and parameters are easy to adapt.",
  },
];

const academicSupportItems = [
  "Undergraduate projects",
  "Master's projects",
  "MTech dissertations",
  "PhD research",
  "Thesis modelling",
  "Research paper simulation",
  "Mathematical derivations",
  "Controller development",
  "Results analysis",
  "Technical documentation",
];

export function HomePage() {
  const [serviceFilter, setServiceFilter] = useState<"All" | ServiceCategory>(
    "All"
  );
  const [showAllServices, setShowAllServices] = useState(false);
  const [projectFilter, setProjectFilter] = useState<"All" | ProjectDomain>(
    "All"
  );
  const [activeProcessStep, setActiveProcessStep] = useState(0);
  const [resourceSearch, setResourceSearch] = useState("");
  const [resourceCatFilter, setResourceCatFilter] = useState<string>("All");
  const [openFaqId, setOpenFaqId] = useState<string | null>(homepageFaqs[0].id);
  const { projects: liveProjects } = usePublishedProjects();

  const filteredLiveProjects = useMemo(() => {
    if (projectFilter === "All") return liveProjects;
    return liveProjects.filter(
      (p) => mapLegacyCategoryToDomain(p.category) === projectFilter
    );
  }, [liveProjects, projectFilter]);

  const filteredServices = useMemo(() => {
    const base =
      serviceFilter === "All"
        ? servicesData
        : servicesData.filter((s) => s.category === serviceFilter);
    return showAllServices || serviceFilter !== "All" ? base : base.slice(0, 8);
  }, [serviceFilter, showAllServices]);

  const filteredProjects = useMemo(() => {
    if (projectFilter === "All") {
      return projectsData.filter((p) => p.featuredOnHome);
    }
    return projectsData.filter((p) => p.category === projectFilter);
  }, [projectFilter]);

  const filteredResources = useMemo(() => {
    const q = resourceSearch.trim().toLowerCase();
    return resourcesData.filter((item) => {
      const catMatch =
        resourceCatFilter === "All" || item.category === resourceCatFilter;
      const textMatch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [resourceSearch, resourceCatFilter]);

  return (
    <div>
      <SeoHead
        title="MATLAB Expert – Engineering Simulation & Simulink Consultancy"
        description="Transform engineering concepts into intelligent MATLAB and Simulink simulations. Specialized consultancy for control systems, power electronics, EVs, and research."
      />

      {/* SECTION 2: PREMIUM HERO SECTION */}
      <section className="relative bg-[#07111F] text-[#F8FAFC] engineering-grid-dark pt-28 pb-20 lg:pt-32 lg:pb-24 overflow-hidden border-b border-[#182B49]">
        <div
          className="pointer-events-none absolute -top-32 right-0 w-[620px] h-[620px] rounded-full bg-[#287BFF]/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6 space-y-6"
            >
              <p className="text-xs font-mono tracking-wide text-[#21D4FD]">
                MATLAB &amp; Simulink Engineering Consultancy · Global Remote Delivery
              </p>
              <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-[50px] leading-[1.12] tracking-tight text-[#F8FAFC] max-w-2xl">
                Transform Your Engineering Ideas Into Intelligent Simulations.
              </h1>
              <p className="text-base sm:text-lg text-[#A9B7CC] leading-relaxed max-w-xl">
                Professional MATLAB and Simulink development, advanced engineering
                modelling and research-oriented technical solutions for students,
                researchers and engineering professionals worldwide.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/consultation"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#287BFF] hover:bg-[#1E68E6] rounded-lg transition-colors whitespace-nowrap"
                >
                  Start Your Project
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/services"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#F8FAFC] bg-[#0B1728] hover:bg-[#11223B] border border-[#1E3354] rounded-lg transition-colors whitespace-nowrap"
                >
                  Explore Our Expertise
                </Link>
              </div>

              <div className="pt-4 border-t border-[#182B49] grid grid-cols-3 gap-4 max-w-lg text-xs">
                <div>
                  <span className="block font-mono font-semibold text-[#F8FAFC] tabular-nums">
                    20 Capabilities
                  </span>
                  <span className="text-[#A9B7CC]">Specialized MATLAB &amp; Simulink</span>
                </div>
                <div>
                  <span className="block font-mono font-semibold text-[#F8FAFC] tabular-nums">
                    12 Demo Models
                  </span>
                  <span className="text-[#A9B7CC]">Open Technical Blueprints</span>
                </div>
                <div>
                  <span className="block font-mono font-semibold text-[#F8FAFC] tabular-nums">
                    6 Core Domains
                  </span>
                  <span className="text-[#A9B7CC]">Power, EV, Control &amp; AI</span>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08 }}
              className="lg:col-span-6"
            >
              <HeroSimulationDashboard />
            </motion.div>
          </div>
        </div>
      </section>

      {/* SECTION 3: TRUST AND EXPERTISE */}
      <section className="bg-[#F5F8FC] text-[#0B1728] py-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-3 mb-12">
            <p className="text-xs font-mono font-semibold text-[#287BFF]">
              Core Technical Disciplines
            </p>
            <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl tracking-tight text-[#0B1728]">
              Engineering Expertise Across Multiple Domains
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Every engagement is grounded in mathematical rigor, reproducible
              Simulink architecture, and verifiable portfolio demonstration models
              across six primary disciplines.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {expertisePillars.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <motion.div
                  key={pillar.title}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.35, delay: idx * 0.04 }}
                  className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between hover:border-[#287BFF]/50 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="w-10 h-10 rounded-lg bg-[#07111F] text-[#21D4FD] flex items-center justify-center">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <h3 className="font-display font-bold text-lg text-[#0B1728]">
                      {pillar.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                  <div className="pt-5">
                    <Link
                      to={pillar.link}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#287BFF] hover:underline"
                    >
                      Inspect Technical Capability
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 4: OUR SERVICES */}
      <section className="bg-white text-[#0B1728] py-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-mono font-semibold text-[#287BFF]">
                Specialized Consultancy Catalog
              </p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl tracking-tight">
                Engineering Services Built for Simulation Precision
              </h2>
              <p className="text-sm sm:text-base text-slate-600">
                Explore all 20 dedicated MATLAB and Simulink services, each backed
                by structured deliverables and customized verification.
              </p>
            </div>
            <Link
              to="/services"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#287BFF] hover:underline whitespace-nowrap shrink-0"
            >
              View Full Services Directory
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Interactive Service Category Filter */}
          <div
            className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F5F8FC] border border-slate-200 rounded-lg mb-8 w-fit"
            role="tablist"
            aria-label="Filter engineering services"
          >
            {(
              [
                "All",
                "Modelling & Programming",
                "Control & AI",
                "Power & Energy Systems",
                "Analysis & Documentation",
              ] as const
            ).map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={serviceFilter === cat}
                onClick={() => setServiceFilter(cat)}
                className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  serviceFilter === cat
                    ? "bg-[#07111F] text-white"
                    : "text-slate-600 hover:text-[#0B1728]"
                }`}
              >
                {cat === "All" ? "All Services (20)" : cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredServices.map((service) => (
              <div
                key={service.slug}
                className="rounded-xl bg-[#F5F8FC] border border-slate-200 p-5 flex flex-col justify-between hover:border-[#287BFF]/50 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-slate-500 font-mono">
                    <span>{service.index}</span>
                    <span className="truncate max-w-[170px]">{service.category}</span>
                  </div>
                  <h3 className="font-display font-bold text-base text-[#0B1728] leading-snug">
                    {service.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {service.shortDescription}
                  </p>
                </div>

                <div className="pt-5 mt-4 border-t border-slate-200/80 flex items-center justify-between gap-2 text-xs font-semibold">
                  <Link
                    to={`/services/${service.slug}`}
                    className="text-[#0B1728] hover:text-[#287BFF] inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    Learn More
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                  <Link
                    to={`/consultation?service=${encodeURIComponent(service.title)}`}
                    className="text-[#287BFF] hover:underline whitespace-nowrap"
                  >
                    Consult
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {serviceFilter === "All" && !showAllServices && (
            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={() => setShowAllServices(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-[#0B1728] bg-[#F5F8FC] hover:bg-slate-200/70 border border-slate-300 rounded-lg transition-colors"
              >
                Show All 20 Services
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 5: RESEARCH AND ENGINEERING DOMAINS */}
      <section className="bg-[#07111F] text-[#F8FAFC] engineering-grid-dark py-20 border-b border-[#182B49]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-mono text-[#21D4FD]">
                Domain Coverage Matrix
              </p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl tracking-tight">
                Research and Engineering Domains
              </h2>
              <p className="text-sm sm:text-base text-[#A9B7CC]">
                Deep interdisciplinary coverage spanning power electronics,
                clean energy grids, e-mobility, nonlinear control, and applied AI.
              </p>
            </div>
            <Link
              to="/research-domains"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#21D4FD] hover:underline whitespace-nowrap shrink-0"
            >
              Explore Detailed Domain Matrix
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {researchDomainCategories.map((domain) => (
              <div
                key={domain.id}
                className="rounded-xl bg-[#0B1728] border border-[#1E3354] p-6 space-y-4"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-display font-bold text-lg text-[#F8FAFC]">
                    {domain.index}. {domain.title}
                  </h3>
                </div>
                <p className="text-xs text-[#A9B7CC] leading-relaxed">
                  {domain.summary}
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 pt-2 border-t border-[#172A45]">
                  {domain.subdomains.map((sub) => (
                    <li
                      key={sub}
                      className="text-xs text-[#F8FAFC]/90 flex items-center gap-2"
                    >
                      <span
                        className="w-1 h-1 rounded-full bg-[#21D4FD] shrink-0"
                        aria-hidden="true"
                      />
                      <span>{sub}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 6: FEATURED ENGINEERING PROJECTS */}
      <section className="bg-[#F5F8FC] text-[#0B1728] py-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-mono font-semibold text-[#287BFF]">
                Demonstration Engineering Portfolio
              </p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl tracking-tight">
                Featured Engineering Projects
              </h2>
              <p className="text-sm sm:text-base text-slate-600">
                Reference demonstration models showcasing our mathematical
                modelling, Simulink architecture, and waveform analysis workflow.
                Clearly marked as demonstration blueprints until client-approved
                screenshots are published.
              </p>
            </div>
            <Link
              to="/projects"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#287BFF] hover:underline whitespace-nowrap shrink-0"
            >
              Open Full Portfolio ({projectsData.length})
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Project Category Filters */}
          <div
            className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white border border-slate-200 rounded-xl mb-8"
            role="tablist"
            aria-label="Filter portfolio projects by domain"
          >
            <button
              type="button"
              role="tab"
              aria-selected={projectFilter === "All"}
              onClick={() => setProjectFilter("All")}
              className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                projectFilter === "All"
                  ? "bg-[#287BFF] text-white"
                  : "text-slate-600 hover:text-[#0B1728]"
              }`}
            >
              Featured (9 Domains)
            </button>
            {domainCatalogMeta.map((meta) => (
              <button
                key={meta.domain}
                type="button"
                role="tab"
                aria-selected={projectFilter === meta.domain}
                onClick={() => setProjectFilter(meta.domain)}
                className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  projectFilter === meta.domain
                    ? "bg-[#287BFF] text-white"
                    : "text-slate-600 hover:text-[#0B1728]"
                }`}
              >
                {meta.shortLabel}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredLiveProjects.map((proj) => {
              const primaryMedia = proj.mediaGallery?.[0];
              const hasWave =
                Array.isArray(proj.waveformChannels) &&
                proj.waveformChannels.length > 0 &&
                Array.isArray(proj.waveformTimeAxis) &&
                proj.waveformTimeAxis.length > 1;
              return (
                <article
                  key={proj.id}
                  className="rounded-xl bg-white border border-slate-200 overflow-hidden flex flex-col justify-between hover:border-[#287BFF]/60 transition-colors"
                >
                  <div>
                    {primaryMedia ? (
                      <div className="aspect-[4/3] bg-[#07111F] overflow-hidden border-b border-slate-200">
                        <img
                          src={primaryMedia.url}
                          alt={primaryMedia.caption || proj.title}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : hasWave ? (
                      <div className="p-4 bg-[#0B1728] border-b border-slate-200">
                        <LiveWaveformAnimator
                          title={proj.waveformTitle || proj.title}
                          timeAxis={proj.waveformTimeAxis!}
                          channels={proj.waveformChannels!}
                          autoAnimate={proj.isAnimatedWaveform ?? true}
                          compact
                        />
                      </div>
                    ) : null}

                    <div className="p-5 space-y-2.5">
                      <div className="text-xs text-[#287BFF] font-mono flex items-center gap-2">
                        <span>{proj.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>Published Model</span>
                      </div>
                      <h3 className="font-display font-bold text-lg text-[#0B1728]">
                        {proj.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {proj.shortSummary}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
                    <Link
                      to={`/projects/${proj.id}`}
                      className="text-[#287BFF] hover:underline inline-flex items-center gap-1.5"
                    >
                      Inspect Live Model
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <span className="font-mono text-emerald-600">Live</span>
                  </div>
                </article>
              );
            })}

            {filteredProjects.map((project) => (
              <article
                key={project.slug}
                className="rounded-xl bg-white border border-slate-200 overflow-hidden flex flex-col justify-between hover:border-[#287BFF]/60 transition-colors"
              >
                <div>
                  {project.imageSrc ? (
                    <div className="aspect-[4/3] bg-[#07111F] overflow-hidden border-b border-slate-200">
                      <img
                        src={project.imageSrc}
                        alt={project.imageAlt}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="p-4 bg-[#0B1728] border-b border-slate-200">
                      <WaveformPreview
                        type={project.waveformType}
                        channels={project.waveformChannels}
                        compact
                      />
                    </div>
                  )}

                  <div className="p-5 space-y-2.5">
                    <div className="text-xs text-slate-500 font-mono flex items-center gap-2">
                      <span>{project.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>Demonstration Model</span>
                    </div>
                    <h3 className="font-display font-bold text-lg text-[#0B1728]">
                      {project.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {project.shortSummary}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
                  <Link
                    to={`/projects/${project.slug}`}
                    className="text-[#287BFF] hover:underline inline-flex items-center gap-1.5"
                  >
                    Inspect Model &amp; Waveforms
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <span className="font-mono text-slate-400">#{project.index}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 7: OUR WORKING PROCESS */}
      <section className="bg-[#0B1728] text-[#F8FAFC] py-20 border-b border-[#182B49]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-3 mb-12">
            <p className="text-xs font-mono text-[#21D4FD]">
              Structured Engineering Delivery
            </p>
            <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl tracking-tight">
              Our Seven-Stage Working Process
            </h2>
            <p className="text-sm sm:text-base text-[#A9B7CC]">
              A disciplined, transparent workflow from initial mathematical
              specification to solver-verified Simulink handover.
            </p>
          </div>

          {/* Interactive Stepper Bar */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-2">
              {workingProcessSteps.map((item, idx) => {
                const active = activeProcessStep === idx;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => setActiveProcessStep(idx)}
                    className={`w-full text-left rounded-lg px-4 py-3.5 border transition-colors flex items-center justify-between gap-4 ${
                      active
                        ? "bg-[#07111F] border-[#287BFF] text-white"
                        : "bg-[#07111F]/40 border-[#182B49] text-[#A9B7CC] hover:text-white hover:border-[#223B61]"
                    }`}
                  >
                    <span className="flex items-center gap-3.5">
                      <span
                        className={`font-mono text-xs font-semibold tabular-nums ${
                          active ? "text-[#21D4FD]" : "text-[#64748B]"
                        }`}
                      >
                        {item.step}
                      </span>
                      <span className="font-display font-semibold text-sm sm:text-base">
                        {item.step} — {item.title}
                      </span>
                    </span>
                    <ArrowRight
                      className={`w-4 h-4 shrink-0 transition-transform ${
                        active ? "text-[#287BFF] translate-x-0.5" : "opacity-40"
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-5 rounded-xl bg-[#07111F] border border-[#1E3354] p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between text-xs font-mono text-[#21D4FD]">
                <span>Stage {workingProcessSteps[activeProcessStep].step} of 07</span>
                <span>Verification Gate</span>
              </div>
              <h3 className="font-display font-bold text-2xl text-[#F8FAFC]">
                {workingProcessSteps[activeProcessStep].title}
              </h3>
              <p className="text-sm text-[#A9B7CC] leading-relaxed">
                {workingProcessSteps[activeProcessStep].detail}
              </p>

              {/* Progress Rail */}
              <div className="pt-4 space-y-2">
                <div className="h-1.5 w-full bg-[#11223B] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#287BFF] transition-all duration-200"
                    style={{
                      width: `${((activeProcessStep + 1) / 7) * 100}%`,
                    }}
                  />
                </div>
                <div className="flex justify-between text-[11px] font-mono text-[#8A9BB5] tabular-nums">
                  <span>Discovery</span>
                  <span>Modelling</span>
                  <span>Handover</span>
                </div>
              </div>

              <div className="pt-2">
                <Link
                  to="/consultation"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#287BFF] hover:bg-[#1E68E6] rounded-lg transition-colors"
                >
                  Begin Stage 01 Consultation
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 8: WHY CHOOSE MATLAB EXPERT */}
      <section className="bg-white text-[#0B1728] py-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-3 mb-12">
            <p className="text-xs font-mono font-semibold text-[#287BFF]">
              Consultancy Standards
            </p>
            <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl tracking-tight">
              Why Choose MATLAB Expert
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Engineered for serious researchers, graduate scholars, and R&amp;D
              teams who require verified simulation models rather than ad-hoc
              scripts.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {whyChooseReasons.map((reason, idx) => (
              <div
                key={reason.title}
                className="rounded-xl bg-[#F5F8FC] border border-slate-200 p-5 space-y-2.5"
              >
                <span className="block font-mono text-xs font-semibold text-[#287BFF] tabular-nums">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <h3 className="font-display font-bold text-base text-[#0B1728]">
                  {reason.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {reason.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 9: ACADEMIC AND RESEARCH SUPPORT */}
      <section className="bg-[#F5F8FC] text-[#0B1728] py-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-mono font-semibold text-[#287BFF]">
                Ethical Technical Collaboration
              </p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl tracking-tight">
                Academic and Research Simulation Support
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                We partner with BTech/BE, MTech/ME, Master&apos;s, and PhD
                researchers as an ethical engineering simulation consultancy—helping
                translate mathematical formulations into working Simulink models,
                debug solver issues, and verify experimental benchmarks.
              </p>

              <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0B1728]">
                  <ShieldCheck className="w-4 h-4 text-[#287BFF]" />
                  <span>Academic Integrity Charter</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  MATLAB Expert provides technical collaboration, model
                  implementation guidance, and learning support. Scholars and
                  students remain fully responsible for their own academic
                  authorship, interpretation, submissions, and institutional
                  compliance policies.
                </p>
              </div>
            </div>

            <div className="lg:col-span-6 rounded-xl bg-white border border-slate-200 p-6 sm:p-8">
              <h3 className="font-display font-bold text-lg text-[#0B1728] mb-4">
                Supported Research &amp; Academic Scope
              </h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {academicSupportItems.map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2.5 text-sm text-slate-700"
                  >
                    <Check className="w-4 h-4 text-[#287BFF] shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6 pt-5 border-t border-slate-200 flex flex-wrap gap-3">
                <Link
                  to="/consultation"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#07111F] hover:bg-[#11223B] rounded-lg transition-colors"
                >
                  Discuss Research Requirements
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-[#0B1728] border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
                >
                  Read Our Methodology
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 10: TECHNICAL RESOURCES AND KNOWLEDGE HUB */}
      <section className="bg-white text-[#0B1728] py-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-mono font-semibold text-[#287BFF]">
                Engineering Knowledge Hub
              </p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl tracking-tight">
                Technical Resources and Guides
              </h2>
              <p className="text-sm sm:text-base text-slate-600">
                Practical engineering articles, solver troubleshooting notes,
                control theory benchmarks, and downloadable MATLAB initialization
                scripts.
              </p>
            </div>
            <Link
              to="/resources"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#287BFF] hover:underline whitespace-nowrap shrink-0"
            >
              Browse Full Knowledge Hub
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Search and Category Filter Controls */}
          <div className="flex flex-col md:flex-row gap-4 mb-8">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={resourceSearch}
                onChange={(e) => setResourceSearch(e.target.value)}
                placeholder="Search tutorials, solvers, MPC, MPPT..."
                aria-label="Search technical articles"
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg bg-[#F5F8FC] border border-slate-200 text-[#0B1728] placeholder:text-slate-400 focus:outline-none focus:border-[#287BFF]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setResourceCatFilter("All")}
                className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors ${
                  resourceCatFilter === "All"
                    ? "bg-[#07111F] text-white"
                    : "bg-[#F5F8FC] text-slate-600 hover:text-[#0B1728]"
                }`}
              >
                All Categories
              </button>
              {resourceCategories.slice(0, 5).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setResourceCatFilter(cat)}
                  className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors ${
                    resourceCatFilter === cat
                      ? "bg-[#07111F] text-white"
                      : "bg-[#F5F8FC] text-slate-600 hover:text-[#0B1728]"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {filteredResources.length === 0 ? (
            <div className="rounded-xl bg-[#F5F8FC] border border-slate-200 p-8 text-center text-sm text-slate-600">
              No technical articles match &ldquo;{resourceSearch}&rdquo;.{" "}
              <button
                type="button"
                onClick={() => {
                  setResourceSearch("");
                  setResourceCatFilter("All");
                }}
                className="text-[#287BFF] font-semibold underline ml-1"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredResources.slice(0, 6).map((article) => (
                <article
                  key={article.slug}
                  className="rounded-xl bg-[#F5F8FC] border border-slate-200 p-6 flex flex-col justify-between hover:border-[#287BFF]/50 transition-colors"
                >
                  <div className="space-y-2.5">
                    <div className="text-xs text-slate-500 flex items-center gap-2">
                      <span>{article.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{article.readingTime}</span>
                    </div>
                    <h3 className="font-display font-bold text-base sm:text-lg text-[#0B1728] leading-snug">
                      {article.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {article.summary}
                    </p>
                  </div>

                  <div className="pt-5 mt-4 border-t border-slate-200/80 flex items-center justify-between text-xs font-semibold">
                    <Link
                      to={`/resources/${article.slug}`}
                      className="text-[#287BFF] hover:underline inline-flex items-center gap-1"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      Read Guide
                    </Link>
                    {article.downloadableResource && (
                      <span className="inline-flex items-center gap-1 text-slate-500 font-mono">
                        <FileCode2 className="w-3.5 h-3.5" />
                        .m Script
                      </span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 11: VERIFIED TESTIMONIALS PLACEHOLDER STATE */}
      <section className="bg-[#0B1728] text-[#F8FAFC] py-16 border-b border-[#182B49]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-xl bg-[#07111F] border border-[#1E3354] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-mono text-[#21D4FD]">
                Verified Client Feedback Policy
              </p>
              <h2 className="font-display font-bold text-xl sm:text-2xl">
                Client Testimonials Published Only Upon Explicit Verification
              </h2>
              <p className="text-sm text-[#A9B7CC] leading-relaxed">
                We never fabricate customer identities, institutional affiliations,
                or review ratings. Verified client endorsements will be published
                here once written release permissions are finalized; in the
                meantime, evaluate our technical rigor through our 12 interactive
                demonstration models.
              </p>
            </div>
            <Link
              to="/projects"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 text-xs font-semibold text-white bg-[#287BFF] hover:bg-[#1E68E6] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Review Demonstration Portfolio
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 12: FREQUENTLY ASKED QUESTIONS */}
      <section className="bg-[#F5F8FC] text-[#0B1728] py-20 border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="space-y-3 mb-10">
            <p className="text-xs font-mono font-semibold text-[#287BFF]">
              Technical &amp; Engagement Clarity
            </p>
            <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl tracking-tight">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3">
            {homepageFaqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div
                  key={faq.id}
                  className="rounded-xl bg-white border border-slate-200 overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                  >
                    <span className="font-display font-semibold text-sm sm:text-base text-[#0B1728]">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-150 ${
                        isOpen ? "rotate-180 text-[#287BFF]" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 pt-1 text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 13: STRONG FINAL CTA */}
      <section className="bg-[#07111F] text-[#F8FAFC] engineering-grid-dark py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <p className="text-xs font-mono text-[#21D4FD]">
            Start a Technical Dialogue
          </p>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-tight">
            Have an Engineering Challenge?
          </h2>
          <p className="text-base sm:text-lg text-[#A9B7CC] max-w-2xl mx-auto">
            Let&apos;s turn your technical requirements into a structured
            engineering solution.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              to="/consultation"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#287BFF] hover:bg-[#1E68E6] rounded-lg transition-colors"
            >
              Discuss Your Project
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#F8FAFC] bg-[#0B1728] hover:bg-[#11223B] border border-[#1E3354] rounded-lg transition-colors"
            >
              Contact MATLAB Expert
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
