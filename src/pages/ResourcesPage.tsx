import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { Search, FileCode2, ArrowRight } from "lucide-react";
import { SeoHead } from "../components/SeoHead";
import { resourcesData, resourceCategories } from "../data/resources";

export function ResourcesPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return resourcesData.filter((a) => {
      const catOk = selectedCategory === "All" || a.category === selectedCategory;
      const textOk =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [searchQuery, selectedCategory]);

  return (
    <div>
      <SeoHead
        title="Technical Resources & Knowledge Hub – MATLAB Expert"
        description="Explore MATLAB tutorials, Simulink solver guides, power electronics notes, control systems comparisons, and downloadable .m scripts."
      />

      <section className="bg-[#07111F] text-[#F8FAFC] engineering-grid-dark pt-28 pb-16 border-b border-[#182B49]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-mono text-[#21D4FD]">
              Technical Knowledge Hub
            </p>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-tight">
              MATLAB &amp; Simulink Engineering Guides
            </h1>
            <p className="text-base text-[#A9B7CC] max-w-2xl leading-relaxed">
              Practical articles on solver tuning, algebraic loop elimination,
              control architectures, power electronics simulation, and
              reproducible research workflows.
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="rounded-xl overflow-hidden border border-[#1E3354]">
              <img
                src="/src/assets/images/og_matlab_expert_card_1796213775559.jpg"
                alt="Harmonic waveform and interconnected simulation nodes illustration"
                referrerPolicy="no-referrer"
                className="w-full h-44 object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#F5F8FC] text-[#0B1728] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
            <div className="relative w-full md:w-96">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search articles, topics, solvers..."
                aria-label="Search Knowledge Hub articles"
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg bg-white border border-slate-200 text-[#0B1728] placeholder:text-slate-400 focus:outline-none focus:border-[#287BFF]"
              />
            </div>
            <span className="text-xs font-mono text-slate-500">
              Showing {filtered.length} of {resourcesData.length} technical guides
            </span>
          </div>

          <div
            className="flex flex-wrap gap-1.5"
            role="tablist"
            aria-label="Filter resources by category"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === "All"}
              onClick={() => setSelectedCategory("All")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors ${
                selectedCategory === "All"
                  ? "bg-[#07111F] border-[#07111F] text-white"
                  : "bg-white border-slate-200 text-slate-600 hover:text-[#0B1728]"
              }`}
            >
              All Categories
            </button>
            {resourceCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors ${
                  selectedCategory === cat
                    ? "bg-[#07111F] border-[#07111F] text-white"
                    : "bg-white border-slate-200 text-slate-600 hover:text-[#0B1728]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-600">
              No articles match your search criteria.{" "}
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("All");
                }}
                className="text-[#287BFF] font-semibold underline ml-1"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((article) => (
                <article
                  key={article.slug}
                  className="rounded-xl bg-white border border-slate-200 p-6 flex flex-col justify-between hover:border-[#287BFF]/60 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="text-xs text-slate-500 flex items-center gap-2">
                      <span>{article.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{article.readingTime}</span>
                    </div>
                    <h2 className="font-display font-bold text-lg text-[#0B1728] leading-snug">
                      {article.title}
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {article.summary}
                    </p>
                  </div>

                  <div className="pt-5 mt-5 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
                    <Link
                      to={`/resources/${article.slug}`}
                      className="text-[#287BFF] hover:underline inline-flex items-center gap-1"
                    >
                      Read Article
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    {article.downloadableResource && (
                      <span className="inline-flex items-center gap-1 font-mono text-slate-500">
                        <FileCode2 className="w-3.5 h-3.5" />
                        Script Included
                      </span>
                    )}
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
