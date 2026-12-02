import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { SeoHead } from "../components/SeoHead";
import { servicesData } from "../data/services";
import { NotFoundPage } from "./NotFoundPage";

export function ServiceDetailPage() {
  const { slug } = useParams();
  const service = servicesData.find((s) => s.slug === slug);

  if (!service) {
    return <NotFoundPage />;
  }

  const related = servicesData
    .filter((s) => s.category === service.category && s.slug !== service.slug)
    .slice(0, 3);

  return (
    <div>
      <SeoHead
        title={`${service.title} – MATLAB Expert`}
        description={service.shortDescription}
      />

      <section className="bg-[#07111F] text-[#F8FAFC] engineering-grid-dark pt-28 pb-16 border-b border-[#182B49]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <Link
            to="/services"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A9B7CC] hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All Services
          </Link>
          <div className="text-xs font-mono text-[#21D4FD] flex items-center gap-2">
            <span>Service {service.index}</span>
            <span aria-hidden="true">·</span>
            <span>{service.category}</span>
          </div>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-tight">
            {service.title}
          </h1>
          <p className="text-base sm:text-lg text-[#A9B7CC] max-w-3xl leading-relaxed">
            {service.overview}
          </p>
          <div className="pt-2">
            <Link
              to={`/consultation?service=${encodeURIComponent(service.title)}`}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#287BFF] hover:bg-[#1E68E6] rounded-lg transition-colors"
            >
              Request Consultation for This Service
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-[#F5F8FC] text-[#0B1728] py-16 border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
            <h2 className="font-display font-bold text-lg">
              Technical Capabilities
            </h2>
            <ul className="space-y-2.5 text-sm text-slate-600">
              {service.technicalCapabilities.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#287BFF] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
            <h2 className="font-display font-bold text-lg">Applications</h2>
            <ul className="space-y-2.5 text-sm text-slate-600">
              {service.applications.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#287BFF] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
            <h2 className="font-display font-bold text-lg">Deliverables</h2>
            <ul className="space-y-2.5 text-sm text-slate-600">
              {service.deliverables.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#287BFF] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Service-specific FAQs */}
      <section className="bg-white text-[#0B1728] py-16 border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <h2 className="font-display font-bold text-2xl">
            Service-Specific Questions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {service.faqs.map((faq) => (
              <div
                key={faq.question}
                className="rounded-xl bg-[#F5F8FC] border border-slate-200 p-6 space-y-2"
              >
                <h3 className="font-display font-bold text-base">
                  {faq.question}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>

          {related.length > 0 && (
            <div className="pt-8 border-t border-slate-200 space-y-4">
              <h3 className="font-display font-bold text-lg">
                Related Engineering Services
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {related.map((rel) => (
                  <Link
                    key={rel.slug}
                    to={`/services/${rel.slug}`}
                    className="rounded-lg bg-[#F5F8FC] border border-slate-200 p-4 hover:border-[#287BFF]/60 transition-colors"
                  >
                    <p className="font-display font-semibold text-sm text-[#0B1728]">
                      {rel.title}
                    </p>
                    <span className="text-xs text-[#287BFF] font-medium mt-1 inline-block">
                      View Details &rarr;
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="bg-[#07111F] text-[#F8FAFC] py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
          <h2 className="font-display font-bold text-2xl sm:text-3xl">
            Need {service.title} Support?
          </h2>
          <p className="text-sm sm:text-base text-[#A9B7CC]">
            Share your system requirements and target MATLAB release for a
            structured technical scoping review.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              to={`/consultation?service=${encodeURIComponent(service.title)}`}
              className="px-6 py-3 text-sm font-semibold text-white bg-[#287BFF] hover:bg-[#1E68E6] rounded-lg"
            >
              Discuss Your Project
            </Link>
            <Link
              to="/contact"
              className="px-6 py-3 text-sm font-semibold text-[#F8FAFC] border border-[#1E3354] hover:bg-[#0B1728] rounded-lg"
            >
              Contact MATLAB Expert
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
