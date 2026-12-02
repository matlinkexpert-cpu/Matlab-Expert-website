import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Info, Layers } from "lucide-react";
import { SeoHead } from "../components/SeoHead";
import { WaveformPreview } from "../components/WaveformPreview";
import { LiveWaveformAnimator } from "../components/LiveWaveformAnimator";
import { usePublishedProjects } from "../hooks/usePublishedProjects";
import {
  projectsData,
  domainCatalogMeta,
  type ProjectCategory,
  type ProjectDomain,
  type EngineeringProject,
} from "../data/projects";
import type { PublishedProjectRecord } from "../types/project";

function mapCategoryToDomain(category: ProjectCategory): ProjectDomain {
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

function ProjectImageFrame({
  src,
  alt,
  title,
  category,
}: {
  src: string;
  alt: string;
  title: string;
  category: string;
}) {
  const [errored, setErrored] = useState(false);

  if (errored) {
    return (
      <div className="aspect-[4/3] bg-gradient-to-br from-[#07111F] via-[#0B1728] to-[#13294B] border-b border-slate-200 p-6 flex flex-col justify-between text-[#F8FAFC]">
        <span className="text-[11px] font-mono text-[#21D4FD]">{category}</span>
        <div className="flex items-center gap-2.5 text-sm font-display font-bold">
          <Layers className="w-5 h-5 text-[#287BFF] shrink-0" />
          <span className="line-clamp-2">{title}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="aspect-[4/3] bg-[#07111F] overflow-hidden border-b border-slate-200">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setErrored(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}

function LiveProjectCard({ proj }: { proj: PublishedProjectRecord }) {
  const primaryMedia = proj.mediaGallery?.[0];
  const hasWaveform =
    Array.isArray(proj.waveformChannels) &&
    proj.waveformChannels.length > 0 &&
    Array.isArray(proj.waveformTimeAxis) &&
    proj.waveformTimeAxis.length > 1;

  return (
    <article className="rounded-xl bg-white border border-slate-200 overflow-hidden flex flex-col justify-between hover:border-[#287BFF]/60 transition-colors">
      <div>
        {primaryMedia ? (
          <ProjectImageFrame
            src={primaryMedia.url}
            alt={primaryMedia.caption || proj.title}
            title={proj.title}
            category={proj.category}
          />
        ) : hasWaveform ? (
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

        <div className="p-6 space-y-2.5">
          <div className="text-xs font-mono text-[#287BFF] flex flex-wrap items-center gap-2">
            <span>{proj.category}</span>
            <span aria-hidden="true">·</span>
            <span>Published Model</span>
            {proj.slxTopology && (
              <>
                <span aria-hidden="true">·</span>
                <span>.slx</span>
              </>
            )}
            {proj.matlabCode && (
              <>
                <span aria-hidden="true">·</span>
                <span>.m</span>
              </>
            )}
          </div>
          <h3 className="font-display font-bold text-lg text-[#0B1728] leading-snug">
            {proj.title}
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            {proj.shortSummary}
          </p>
        </div>
      </div>

      <div className="px-6 pb-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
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
}

function DemoProjectCard({ project }: { project: EngineeringProject }) {
  return (
    <article className="rounded-xl bg-white border border-slate-200 overflow-hidden flex flex-col justify-between hover:border-[#287BFF]/60 transition-colors">
      <div>
        {project.imageSrc ? (
          <ProjectImageFrame
            src={project.imageSrc}
            alt={project.imageAlt}
            title={project.title}
            category={project.category}
          />
        ) : (
          <div className="p-4 bg-[#0B1728] border-b border-slate-200">
            <WaveformPreview
              type={project.waveformType}
              channels={project.waveformChannels}
              compact
            />
          </div>
        )}

        <div className="p-6 space-y-2.5">
          <div className="text-xs font-mono text-slate-500 flex flex-wrap items-center gap-2">
            <span>{project.category}</span>
            <span aria-hidden="true">·</span>
            <span>Reference Simulation</span>
          </div>
          <h3 className="font-display font-bold text-lg text-[#0B1728] leading-snug">
            {project.title}
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            {project.shortSummary}
          </p>
        </div>
      </div>

      <div className="px-6 pb-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
        <Link
          to={`/projects/${project.slug}`}
          className="text-[#287BFF] hover:underline inline-flex items-center gap-1.5"
        >
          View Technical Dossier
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
        <span className="font-mono text-slate-400">#{project.index}</span>
      </div>
    </article>
  );
}

export function ProjectsPage() {
  const [selected, setSelected] = useState<"All" | ProjectDomain>("All");
  const { projects: liveProjects } = usePublishedProjects();

  const totalCount = liveProjects.length + projectsData.length;

  const groupedDomains = useMemo(() => {
    const targetDomains =
      selected === "All"
        ? domainCatalogMeta
        : domainCatalogMeta.filter((d) => d.domain === selected);

    return targetDomains.map((meta) => {
      const domainLive = liveProjects.filter(
        (p) => mapCategoryToDomain(p.category) === meta.domain
      );
      const domainDemos = projectsData.filter(
        (p) => p.category === meta.domain
      );
      return {
        meta,
        live: domainLive,
        demos: domainDemos,
      };
    });
  }, [liveProjects, selected]);

  return (
    <div>
      <SeoHead
        title="Engineering Projects Portfolio Across 9 Domains – MATLAB Expert"
        description="Explore 27 domain-organized MATLAB & Simulink portfolio projects spanning EV energy systems, motor drives, converters, smart grids, transmission, control optimization, thermal-mechanical systems, biomedical pumps, and aerospace."
      />

      <section className="bg-[#07111F] text-[#F8FAFC] engineering-grid-dark pt-28 pb-16 border-b border-[#182B49]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <p className="text-xs font-mono text-[#21D4FD]">
            Domain-Organized Engineering Portfolio
          </p>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-tight max-w-3xl">
            Engineering Simulation Projects Across 9 Domains
          </h1>
          <div className="rounded-lg bg-[#0B1728] border border-[#1E3354] p-4 flex items-start gap-3 max-w-3xl">
            <Info className="w-4 h-4 text-[#21D4FD] shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-[#A9B7CC] leading-relaxed">
              Browse{" "}
              <strong className="text-white">
                {totalCount} structured simulation models
              </strong>{" "}
              distributed evenly across nine engineering disciplines, complete
              with mathematical formulations, interactive 3D telemetry scopes,
              Simulink architecture diagrams, and verified benchmark tables.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-[#F5F8FC] text-[#0B1728] py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Domain Filter Bar */}
          <div
            className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white border border-slate-200 rounded-xl mb-12"
            role="tablist"
            aria-label="Filter projects by engineering domain"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selected === "All"}
              onClick={() => setSelected("All")}
              className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                selected === "All"
                  ? "bg-[#287BFF] text-white"
                  : "text-slate-600 hover:text-[#0B1728] hover:bg-slate-50"
              }`}
            >
              All Domains ({totalCount})
            </button>
            {domainCatalogMeta.map((meta) => (
              <button
                key={meta.domain}
                type="button"
                role="tab"
                aria-selected={selected === meta.domain}
                onClick={() => setSelected(meta.domain)}
                className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  selected === meta.domain
                    ? "bg-[#287BFF] text-white"
                    : "text-slate-600 hover:text-[#0B1728] hover:bg-slate-50"
                }`}
              >
                {meta.index}. {meta.shortLabel}
              </button>
            ))}
          </div>

          {/* Domain-Wise Grouped Sections */}
          <div className="space-y-16">
            {groupedDomains.map(({ meta, live, demos }) => {
              const sectionCount = live.length + demos.length;
              if (sectionCount === 0) return null;

              return (
                <section
                  key={meta.domain}
                  aria-labelledby={`domain-${meta.index}`}
                  className="space-y-6"
                >
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-slate-200">
                    <div className="space-y-1.5 max-w-3xl">
                      <p className="text-xs font-mono font-semibold text-[#287BFF]">
                        Domain {meta.index} · {sectionCount} Projects
                      </p>
                      <h2
                        id={`domain-${meta.index}`}
                        className="font-display font-bold text-2xl sm:text-3xl text-[#0B1728] tracking-tight"
                      >
                        {meta.domain}
                      </h2>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {meta.description}
                      </p>
                    </div>
                    <Link
                      to={`/consultation?domain=${encodeURIComponent(meta.domain)}`}
                      className="text-xs font-semibold text-[#287BFF] hover:underline inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      Request Custom {meta.shortLabel} Model
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {live.map((proj) => (
                      <LiveProjectCard key={proj.id} proj={proj} />
                    ))}
                    {demos.map((project) => (
                      <DemoProjectCard key={project.slug} project={project} />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
