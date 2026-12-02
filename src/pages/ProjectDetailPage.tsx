import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { ArrowLeft, ArrowRight, Info, Check, Download, FileText } from "lucide-react";
import { SeoHead } from "../components/SeoHead";
import { WaveformPreview } from "../components/WaveformPreview";
import { LiveWaveformAnimator } from "../components/LiveWaveformAnimator";
import { SimulinkDiagramViewer } from "../components/SimulinkDiagramViewer";
import { MatlabCodeViewer } from "../components/MatlabCodeViewer";
import { ProjectVisualization } from "../components/ProjectVisualization";
import { db } from "../lib/firebase";
import { projectsData } from "../data/projects";
import type { PublishedProjectRecord } from "../types/project";
import { NotFoundPage } from "./NotFoundPage";

export function ProjectDetailPage() {
  const { slug } = useParams();
  const staticProject = projectsData.find((p) => p.slug === slug);

  const [liveProject, setLiveProject] = useState<PublishedProjectRecord | null>(
    null
  );
  const [loadingLive, setLoadingLive] = useState(!staticProject);

  useEffect(() => {
    if (staticProject || !slug) {
      setLoadingLive(false);
      return;
    }
    let cancelled = false;
    setLoadingLive(true);
    getDoc(doc(db, "published_projects", slug))
      .then((snap) => {
        if (!cancelled) {
          setLiveProject(
            snap.exists() ? (snap.data() as PublishedProjectRecord) : null
          );
          setLoadingLive(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLiveProject(null);
          setLoadingLive(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [slug, staticProject]);

  if (loadingLive) {
    return (
      <div className="min-h-[70vh] bg-[#07111F] text-[#F8FAFC] flex items-center justify-center pt-24">
        <p className="text-sm font-mono text-[#A9B7CC]">
          Loading project dossier...
        </p>
      </div>
    );
  }

  if (liveProject) {
    const hasWaveforms =
      Array.isArray(liveProject.waveformChannels) &&
      liveProject.waveformChannels.length > 0 &&
      Array.isArray(liveProject.waveformTimeAxis) &&
      liveProject.waveformTimeAxis.length > 1;

    return (
      <div>
        <SeoHead
          title={`${liveProject.title} – Engineering Project | MATLAB Expert`}
          description={liveProject.shortSummary}
        />

        <section className="bg-[#07111F] text-[#F8FAFC] engineering-grid-dark pt-28 pb-16 border-b border-[#182B49]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
            <Link
              to="/projects"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A9B7CC] hover:text-white"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              All Projects
            </Link>

            <div className="text-xs font-mono text-[#21D4FD] flex flex-wrap items-center gap-2">
              <span>{liveProject.category}</span>
              <span aria-hidden="true">·</span>
              <span>Published Simulation Project</span>
            </div>

            <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-tight">
              {liveProject.title}
            </h1>
            <p className="text-base sm:text-lg text-[#A9B7CC] max-w-3xl leading-relaxed">
              {liveProject.overview}
            </p>

            {(liveProject.matlabFileUrl || liveProject.slxFileUrl) && (
              <div className="flex flex-wrap gap-3 pt-2">
                {liveProject.slxFileUrl &&
                  (liveProject.slxFileUrl.startsWith("https://") ||
                    liveProject.slxFileUrl.startsWith("/uploads/")) && (
                    <a
                      href={liveProject.slxFileUrl}
                      download={liveProject.slxFilename || "model.slx"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B1728] hover:bg-[#11223B] border border-[#1E3354] rounded-lg"
                    >
                      <Download className="w-3.5 h-3.5 text-[#21D4FD]" />
                      Download Simulink ({liveProject.slxFilename || "model.slx"})
                    </a>
                  )}
                {liveProject.matlabFileUrl &&
                  (liveProject.matlabFileUrl.startsWith("https://") ||
                    liveProject.matlabFileUrl.startsWith("/uploads/")) && (
                    <a
                      href={liveProject.matlabFileUrl}
                      download={liveProject.matlabFilename || "script.m"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B1728] hover:bg-[#11223B] border border-[#1E3354] rounded-lg"
                    >
                      <Download className="w-3.5 h-3.5 text-[#21D4FD]" />
                      Download MATLAB ({liveProject.matlabFilename || "script.m"})
                    </a>
                  )}
              </div>
            )}
          </div>
        </section>

        <section className="bg-[#F5F8FC] text-[#0B1728] py-16 border-b border-slate-200">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            {/* Uploaded Images & Animated GIF Gallery */}
            {liveProject.mediaGallery && liveProject.mediaGallery.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {liveProject.mediaGallery.map((media, idx) => (
                  <figure
                    key={`${media.url}-${idx}`}
                    className="rounded-xl bg-white border border-slate-200 overflow-hidden"
                  >
                    <img
                      src={media.url}
                      alt={media.caption || liveProject.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-64 object-cover bg-[#07111F]"
                    />
                    {media.caption && (
                      <figcaption className="px-4 py-2.5 text-xs text-slate-600 border-t border-slate-100">
                        {media.caption}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            )}

            {/* Animated Raw Telemetry Oscilloscope */}
            {hasWaveforms && (
              <LiveWaveformAnimator
                title={liveProject.waveformTitle || "Simulation Telemetry"}
                timeAxis={liveProject.waveformTimeAxis!}
                channels={liveProject.waveformChannels!}
                autoAnimate={liveProject.isAnimatedWaveform ?? true}
              />
            )}

            {/* Extracted Simulink .slx Diagram */}
            {liveProject.slxTopology && (
              <SimulinkDiagramViewer
                topology={liveProject.slxTopology}
                filename={liveProject.slxFilename}
              />
            )}

            {/* Three.js & Framer Motion Simulation Results Visualization */}
            <ProjectVisualization
              projectTitle={liveProject.title}
              category={liveProject.category}
              waveformTitle={liveProject.waveformTitle}
              waveformTimeAxis={liveProject.waveformTimeAxis}
              waveformChannels={liveProject.waveformChannels}
              architectureBlocks={liveProject.architectureBlocks}
              slxTopology={liveProject.slxTopology}
              metrics={liveProject.performanceMetrics}
            />

            {/* Challenges, Solution & Mathematical Modelling */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-6 space-y-4">
                <div>
                  <h2 className="font-display font-bold text-xl">
                    Engineering Challenges
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed mt-2">
                    {liveProject.challenges || liveProject.engineeringProblem}
                  </p>
                </div>
                {liveProject.solution && (
                  <div className="pt-3 border-t border-slate-100">
                    <h3 className="font-display font-bold text-base text-[#0B1728]">
                      Engineered Solution
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed mt-1.5">
                      {liveProject.solution}
                    </p>
                  </div>
                )}
                {liveProject.toolsUsed && liveProject.toolsUsed.length > 0 && (
                  <div className="pt-3 border-t border-slate-100">
                    <p className="text-xs font-mono text-slate-500 mb-1.5">
                      Toolbox Stack
                    </p>
                    <p className="text-xs font-mono text-[#0B1728]">
                      {liveProject.toolsUsed.join(" · ")}
                    </p>
                  </div>
                )}
              </div>

              <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-6 space-y-4">
                <h2 className="font-display font-bold text-xl">
                  Mathematical Modelling
                </h2>
                {liveProject.mathematicalSummary && (
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {liveProject.mathematicalSummary}
                  </p>
                )}
                {liveProject.equations && liveProject.equations.length > 0 && (
                  <div className="space-y-2.5">
                    {liveProject.equations.map((eq, i) => (
                      <div
                        key={i}
                        className="rounded-lg bg-[#07111F] text-[#F8FAFC] px-4 py-3"
                      >
                        <span className="block text-[11px] font-mono text-[#21D4FD]">
                          {eq.label}
                        </span>
                        <code className="block text-xs sm:text-sm font-mono mt-1 overflow-x-auto">
                          {eq.expression}
                        </code>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Formatted Engineering Documentation */}
            {liveProject.engineeringDocumentation && (
              <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-3">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#287BFF]" />
                  <h2 className="font-display font-bold text-xl">
                    Technical Specification &amp; Engineering Documentation
                  </h2>
                </div>
                <div className="space-y-3 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {liveProject.engineeringDocumentation}
                </div>
              </div>
            )}

            {/* MATLAB (.m) Source Code Viewer */}
            {liveProject.matlabCode && (
              <MatlabCodeViewer
                code={liveProject.matlabCode}
                filename={liveProject.matlabFilename || "simulation.m"}
              />
            )}

            {/* Architecture & Implementation */}
            {(liveProject.architectureDescription ||
              (liveProject.simulinkImplementation &&
                liveProject.simulinkImplementation.length > 0)) && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
                  <h2 className="font-display font-bold text-xl">
                    System Architecture
                  </h2>
                  {liveProject.architectureDescription && (
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {liveProject.architectureDescription}
                    </p>
                  )}
                  {liveProject.architectureBlocks &&
                    liveProject.architectureBlocks.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {liveProject.architectureBlocks.map((b, idx) => (
                          <div
                            key={idx}
                            className="rounded-lg bg-[#F5F8FC] border border-slate-200 px-3.5 py-2.5 text-xs font-medium text-[#0B1728]"
                          >
                            {b}
                          </div>
                        ))}
                      </div>
                    )}
                </div>

                {liveProject.simulinkImplementation &&
                  liveProject.simulinkImplementation.length > 0 && (
                    <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-3">
                      <h2 className="font-display font-bold text-xl">
                        MATLAB &amp; Simulink Implementation
                      </h2>
                      <ul className="space-y-2.5 text-sm text-slate-600">
                        {liveProject.simulinkImplementation.map((s, idx) => (
                          <li key={idx} className="flex items-start gap-2.5">
                            <Check className="w-4 h-4 text-[#287BFF] shrink-0 mt-0.5" />
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
              </div>
            )}

            {/* Performance Metrics Table */}
            {liveProject.performanceMetrics &&
              liveProject.performanceMetrics.length > 0 && (
                <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
                  <h2 className="font-display font-bold text-xl">
                    Performance Analysis
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs font-mono text-slate-500">
                          <th className="py-2.5 pr-4">Parameter</th>
                          <th className="py-2.5 pr-4">Target Specification</th>
                          <th className="py-2.5">Observed Outcome</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono tabular-nums text-xs sm:text-sm">
                        {liveProject.performanceMetrics.map((m, idx) => (
                          <tr key={idx}>
                            <td className="py-3 pr-4 font-sans font-semibold text-[#0B1728]">
                              {m.parameter}
                            </td>
                            <td className="py-3 pr-4 text-slate-600">
                              {m.targetSpec}
                            </td>
                            <td className="py-3 text-[#287BFF]">{m.outcome}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

            {/* Simulation Results & Conclusions */}
            {((liveProject.simulationResults &&
              liveProject.simulationResults.length > 0) ||
              (liveProject.technicalConclusions &&
                liveProject.technicalConclusions.length > 0)) && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {liveProject.simulationResults &&
                  liveProject.simulationResults.length > 0 && (
                    <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-3">
                      <h2 className="font-display font-bold text-xl">
                        Simulation Results
                      </h2>
                      <ul className="space-y-2.5 text-sm text-slate-600">
                        {liveProject.simulationResults.map((r, idx) => (
                          <li key={idx} className="flex items-start gap-2.5">
                            <Check className="w-4 h-4 text-[#287BFF] shrink-0 mt-0.5" />
                            <span>{r}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                {liveProject.technicalConclusions &&
                  liveProject.technicalConclusions.length > 0 && (
                    <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-3">
                      <h2 className="font-display font-bold text-xl">
                        Technical Conclusions
                      </h2>
                      <ul className="space-y-2.5 text-sm text-slate-600">
                        {liveProject.technicalConclusions.map((c, idx) => (
                          <li key={idx} className="flex items-start gap-2.5">
                            <Check className="w-4 h-4 text-[#287BFF] shrink-0 mt-0.5" />
                            <span>{c}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
              </div>
            )}
          </div>
        </section>

        <section className="bg-[#07111F] text-[#F8FAFC] py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
            <h2 className="font-display font-bold text-2xl sm:text-3xl">
              Need a Custom {liveProject.category} Simulation?
            </h2>
            <p className="text-sm sm:text-base text-[#A9B7CC]">
              Discuss your project parameters and controller specifications with
              our engineering team.
            </p>
            <Link
              to={`/consultation?domain=${encodeURIComponent(liveProject.category)}`}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#287BFF] hover:bg-[#1E68E6] rounded-lg"
            >
              Discuss Your Project
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </div>
    );
  }

  if (!staticProject) {
    return <NotFoundPage />;
  }

  const project = staticProject;

  return (
    <div>
      <SeoHead
        title={`${project.title} – Engineering Demonstration | MATLAB Expert`}
        description={project.shortSummary}
      />

      <section className="bg-[#07111F] text-[#F8FAFC] engineering-grid-dark pt-28 pb-16 border-b border-[#182B49]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <Link
            to="/projects"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A9B7CC] hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All Projects
          </Link>

          <div className="text-xs font-mono text-[#21D4FD] flex flex-wrap items-center gap-2">
            <span>Project #{project.index}</span>
            <span aria-hidden="true">·</span>
            <span>{project.category}</span>
            <span aria-hidden="true">·</span>
            <span>Demonstration Reference Model</span>
          </div>

          <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-tight">
            {project.title}
          </h1>
          <p className="text-base sm:text-lg text-[#A9B7CC] max-w-3xl leading-relaxed">
            {project.overview}
          </p>

          <div className="rounded-lg bg-[#0B1728] border border-[#1E3354] p-4 flex items-start gap-3">
            <Info className="w-4 h-4 text-[#21D4FD] shrink-0 mt-0.5" />
            <p className="text-xs text-[#A9B7CC] leading-relaxed">
              Demonstration Content Notice: Equations, block schematics, and
              waveform illustrations on this page represent a reference
              engineering demonstration model rather than proprietary client
              telemetry.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-[#F5F8FC] text-[#0B1728] py-16 border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {project.imageSrc && (
              <div className="lg:col-span-5 rounded-xl overflow-hidden border border-slate-200 bg-[#07111F] aspect-[4/3] lg:aspect-auto min-h-[260px]">
                <img
                  src={project.imageSrc}
                  alt={project.imageAlt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div
              className={`${
                project.imageSrc ? "lg:col-span-7" : "lg:col-span-12"
              } rounded-xl bg-white border border-slate-200 p-6 flex flex-col justify-between space-y-4`}
            >
              <div>
                <p className="text-xs font-mono text-[#287BFF]">
                  Simulated Waveform Illustration
                </p>
                <h2 className="font-display font-bold text-lg mt-1">
                  {project.waveformTitle}
                </h2>
              </div>
              <WaveformPreview
                type={project.waveformType}
                channels={project.waveformChannels}
              />
            </div>
          </div>

          {/* Three.js & Framer Motion Simulation Results Visualization */}
          <ProjectVisualization
            projectTitle={project.title}
            category={project.category}
            waveformTitle={project.waveformTitle}
            waveformType={project.waveformType}
            waveformChannelLabels={project.waveformChannels}
            architectureBlocks={project.systemArchitecture.blocks}
            metrics={project.performanceAnalysis.map((r) => ({
              parameter: r.parameter,
              targetSpec: r.targetSpec,
              outcome: r.demonstrationOutcome,
            }))}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-6 space-y-3">
              <h2 className="font-display font-bold text-xl">
                Engineering Problem
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {project.engineeringProblem}
              </p>
              <div className="pt-3 border-t border-slate-100">
                <p className="text-xs font-mono text-slate-500 mb-2">
                  Toolbox Environment
                </p>
                <p className="text-xs font-mono text-[#0B1728]">
                  {project.toolsUsed.join(" · ")}
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-6 space-y-4">
              <h2 className="font-display font-bold text-xl">
                Mathematical Modelling
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {project.mathematicalModelling.summary}
              </p>
              <div className="space-y-2.5">
                {project.mathematicalModelling.equations.map((eq) => (
                  <div
                    key={eq.label}
                    className="rounded-lg bg-[#07111F] text-[#F8FAFC] px-4 py-3"
                  >
                    <span className="block text-[11px] font-mono text-[#21D4FD]">
                      {eq.label}
                    </span>
                    <code className="block text-xs sm:text-sm font-mono mt-1 overflow-x-auto">
                      {eq.expression}
                    </code>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
              <h2 className="font-display font-bold text-xl">
                System Architecture
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {project.systemArchitecture.description}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                {project.systemArchitecture.blocks.map((block, i) => (
                  <div
                    key={block}
                    className="rounded-lg bg-[#F5F8FC] border border-slate-200 px-3.5 py-2.5 text-xs font-medium text-[#0B1728]"
                  >
                    <span className="font-mono text-[#287BFF] mr-1.5">
                      0{i + 1}.
                    </span>
                    {block}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
              <h2 className="font-display font-bold text-xl">
                MATLAB &amp; Simulink Implementation
              </h2>
              <ul className="space-y-3 text-sm text-slate-600">
                {project.simulinkImplementation.map((step) => (
                  <li key={step} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#287BFF] shrink-0 mt-0.5" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
            <h2 className="font-display font-bold text-xl">
              Performance Analysis (Demonstration Reference)
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-mono text-slate-500">
                    <th className="py-2.5 pr-4">Engineering Metric</th>
                    <th className="py-2.5 pr-4">Design Specification</th>
                    <th className="py-2.5">Demonstration Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums text-xs sm:text-sm">
                  {project.performanceAnalysis.map((row) => (
                    <tr key={row.parameter}>
                      <td className="py-3 pr-4 font-sans font-semibold text-[#0B1728]">
                        {row.parameter}
                      </td>
                      <td className="py-3 pr-4 text-slate-600">
                        {row.targetSpec}
                      </td>
                      <td className="py-3 text-[#287BFF]">
                        {row.demonstrationOutcome}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-3">
              <h2 className="font-display font-bold text-xl">
                Simulation Results Observations
              </h2>
              <ul className="space-y-2.5 text-sm text-slate-600">
                {project.simulationResults.map((res) => (
                  <li key={res} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#287BFF] shrink-0 mt-0.5" />
                    <span>{res}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-3">
              <h2 className="font-display font-bold text-xl">
                Technical Conclusions
              </h2>
              <ul className="space-y-2.5 text-sm text-slate-600">
                {project.technicalConclusions.map((conc) => (
                  <li key={conc} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#287BFF] shrink-0 mt-0.5" />
                    <span>{conc}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#07111F] text-[#F8FAFC] py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
          <h2 className="font-display font-bold text-2xl sm:text-3xl">
            Building a Similar {project.category} Model?
          </h2>
          <p className="text-sm sm:text-base text-[#A9B7CC]">
            Request a customized MATLAB/Simulink implementation tailored to your
            exact plant parameters and research objectives.
          </p>
          <Link
            to={`/consultation?domain=${encodeURIComponent(project.category)}`}
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#287BFF] hover:bg-[#1E68E6] rounded-lg"
          >
            Discuss Your Custom Model
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
