import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Search } from "lucide-react";
import { SeoHead } from "../components/SeoHead";
import { servicesData, type ServiceCategory } from "../data/services";

const categories: ("All" | ServiceCategory)[] = [
  "All",
  "Modelling & Programming",
  "Control & AI",
  "Power & Energy Systems",
  "Analysis & Documentation",
];

export function ServicesPage() {
  const [selectedCategory, setSelectedCategory] = useState<"All" | ServiceCategory>("All");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return servicesData.filter((s) => {
      const catOk = selectedCategory === "All" || s.category === selectedCategory;
      const textOk =
        !q ||
        s.title.toLowerCase().includes(q) ||
        s.shortDescription.toLowerCase().includes(q) ||
        s.overview.toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [selectedCategory, query]);

  return (
    <div>
      <SeoHead
        title="MATLAB & Simulink Services – MATLAB Expert"
        description="Explore 20 specialized MATLAB and Simulink engineering services including mathematical modelling, power electronics, control systems, AI, and troubleshooting."
      />

      <section className="bg-[#07111F] text-[#F8FAFC] engineering-grid-dark pt-28 pb-16 border-b border-[#182B49]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <p className="text-xs font-mono text-[#21D4FD]">
            Engineering Services Directory
          </p>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-tight max-w-3xl">
            Specialized MATLAB &amp; Simulink Development Services
          </h1>
          <p className="text-base text-[#A9B7CC] max-w-2xl leading-relaxed">
            Every capability below is delivered with clean subsystem modularity,
            reproducible initialization scripts, and verified simulation results.
          </p>
        </div>
      </section>

      <section className="bg-[#F5F8FC] text-[#0B1728] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-10">
            <div
              className="flex flex-wrap items-center gap-1.5 p-1 bg-white border border-slate-200 rounded-lg"
              role="tablist"
              aria-label="Filter services by discipline"
            >
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    selectedCategory === cat
                      ? "bg-[#07111F] text-white"
                      : "text-slate-600 hover:text-[#0B1728]"
                  }`}
                >
                  {cat === "All" ? "All (20)" : cat}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter services..."
                aria-label="Filter services by keyword"
                className="w-full pl-10 pr-4 py-2 text-sm rounded-lg bg-white border border-slate-200 text-[#0B1728] placeholder:text-slate-400 focus:outline-none focus:border-[#287BFF]"
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-600">
              No matching services found.{" "}
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("All");
                  setQuery("");
                }}
                className="text-[#287BFF] font-semibold underline ml-1"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((service) => (
                <article
                  key={service.slug}
                  className="rounded-xl bg-white border border-slate-200 p-6 flex flex-col justify-between hover:border-[#287BFF]/60 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs font-mono text-slate-500">
                      <span>{service.index}</span>
                      <span>{service.category}</span>
                    </div>
                    <h2 className="font-display font-bold text-lg text-[#0B1728]">
                      {service.title}
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {service.shortDescription}
                    </p>
                  </div>

                  <div className="pt-5 mt-5 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
                    <Link
                      to={`/services/${service.slug}`}
                      className="text-[#0B1728] hover:text-[#287BFF] inline-flex items-center gap-1.5"
                    >
                      Learn More
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <Link
                      to={`/consultation?service=${encodeURIComponent(service.title)}`}
                      className="text-[#287BFF] hover:underline"
                    >
                      Request Consultation
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
