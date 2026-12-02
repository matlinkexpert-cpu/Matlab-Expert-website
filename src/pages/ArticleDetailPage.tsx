import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Download, ArrowRight } from "lucide-react";
import { SeoHead } from "../components/SeoHead";
import { resourcesData } from "../data/resources";
import { NotFoundPage } from "./NotFoundPage";

export function ArticleDetailPage() {
  const { slug } = useParams();
  const article = resourcesData.find((a) => a.slug === slug);

  if (!article) {
    return <NotFoundPage />;
  }

  const related = resourcesData.filter((a) =>
    article.relatedSlugs.includes(a.slug)
  );

  const handleDownload = () => {
    if (!article.downloadableResource) return;
    const blob = new Blob([article.downloadableResource.content], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = article.downloadableResource.filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <SeoHead
        title={`${article.title} – MATLAB Expert Knowledge Hub`}
        description={article.summary}
      />

      <section className="bg-[#07111F] text-[#F8FAFC] engineering-grid-dark pt-28 pb-16 border-b border-[#182B49]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <Link
            to="/resources"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A9B7CC] hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Knowledge Hub
          </Link>

          <div className="text-xs font-mono text-[#21D4FD] flex flex-wrap items-center gap-2">
            <span>{article.category}</span>
            <span aria-hidden="true">·</span>
            <span>{article.readingTime}</span>
            <span aria-hidden="true">·</span>
            <span>Updated {article.publishedDate}</span>
          </div>

          <h1 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight leading-tight">
            {article.title}
          </h1>
          <p className="text-base text-[#A9B7CC] leading-relaxed">
            {article.summary}
          </p>

          {article.downloadableResource && (
            <div className="pt-2">
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#287BFF] hover:bg-[#1E68E6] rounded-lg transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                {article.downloadableResource.label}
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="bg-white text-[#0B1728] py-16 border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          {article.sections.map((sec) => (
            <div key={sec.heading} className="space-y-4">
              <h2 className="font-display font-bold text-2xl text-[#0B1728]">
                {sec.heading}
              </h2>
              {sec.body.map((p) => (
                <p
                  key={p}
                  className="text-base text-slate-700 leading-relaxed"
                >
                  {p}
                </p>
              ))}
              {sec.codeSnippet && (
                <pre className="rounded-xl bg-[#07111F] text-[#F8FAFC] p-5 overflow-x-auto text-xs sm:text-sm font-mono leading-relaxed border border-[#1E3354]">
                  <code>{sec.codeSnippet}</code>
                </pre>
              )}
            </div>
          ))}

          {related.length > 0 && (
            <div className="pt-10 border-t border-slate-200 space-y-5">
              <h3 className="font-display font-bold text-xl">
                Related Technical Guides
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {related.map((rel) => (
                  <Link
                    key={rel.slug}
                    to={`/resources/${rel.slug}`}
                    className="rounded-xl bg-[#F5F8FC] border border-slate-200 p-5 hover:border-[#287BFF]/60 transition-colors space-y-2"
                  >
                    <p className="text-xs text-slate-500">
                      {rel.category} · {rel.readingTime}
                    </p>
                    <p className="font-display font-bold text-base text-[#0B1728]">
                      {rel.title}
                    </p>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#287BFF]">
                      Read Guide
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
