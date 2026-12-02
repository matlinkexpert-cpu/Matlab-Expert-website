import { Mail, MessageSquare, Globe, Clock } from "lucide-react";
import { SeoHead } from "../components/SeoHead";
import { EnquiryForm } from "../components/EnquiryForm";
import {
  siteConfig,
  buildMailtoUrl,
  buildWhatsAppUrl,
  isConfiguredEmail,
  isConfiguredWhatsapp,
} from "../config/siteConfig";

export function ContactPage() {
  const mailtoUrl = buildMailtoUrl("General Enquiry – MATLAB Expert");
  const whatsappUrl = buildWhatsAppUrl();

  return (
    <div>
      <SeoHead
        title="Contact MATLAB Expert – Engineering & Research Enquiries"
        description="Contact MATLAB Expert for custom MATLAB programming, Simulink modelling, controller design, and technical consultation worldwide."
      />

      <section className="bg-[#07111F] text-[#F8FAFC] engineering-grid-dark pt-28 pb-16 border-b border-[#182B49]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <p className="text-xs font-mono text-[#21D4FD]">
            Contact &amp; Technical Desk
          </p>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-tight max-w-2xl">
            Contact MATLAB Expert
          </h1>
          <p className="text-base text-[#A9B7CC] max-w-2xl leading-relaxed">
            Reach our engineering team for custom model development, solver
            troubleshooting, or academic research collaboration.
          </p>
        </div>
      </section>

      <section className="bg-[#F5F8FC] text-[#0B1728] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-5">
              <h2 className="font-display font-bold text-xl">
                Direct Communication Channels
              </h2>

              <div className="space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-[#287BFF] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#0B1728]">Business Email</p>
                    {mailtoUrl ? (
                      <a
                        href={mailtoUrl}
                        className="text-[#287BFF] hover:underline break-all"
                      >
                        {siteConfig.email}
                      </a>
                    ) : (
                      <p className="text-xs text-slate-500">
                        Placeholder active ({siteConfig.email}). Configure in{" "}
                        <code className="font-mono">siteConfig.ts</code> or{" "}
                        <code className="font-mono">VITE_BUSINESS_EMAIL</code>.
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MessageSquare className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#0B1728]">WhatsApp Consultation</p>
                    {whatsappUrl && isConfiguredWhatsapp(siteConfig.whatsapp) ? (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#10B981] font-medium hover:underline"
                      >
                        Open WhatsApp Chat ({siteConfig.whatsapp})
                      </a>
                    ) : (
                      <p className="text-xs text-slate-500">
                        Placeholder active ({siteConfig.whatsapp}). Configure in{" "}
                        <code className="font-mono">siteConfig.ts</code> or{" "}
                        <code className="font-mono">VITE_WHATSAPP_NUMBER</code>.
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Globe className="w-5 h-5 text-[#287BFF] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#0B1728]">Geographic Coverage</p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Based in {siteConfig.location}. Supporting clients across{" "}
                      {siteConfig.servingRegions.join(", ")}.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-[#287BFF] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#0B1728]">Structured Review</p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Please include your target MATLAB/Simulink version and a
                      clear summary of your system equations or specifications.
                    </p>
                  </div>
                </div>
              </div>

              {!isConfiguredEmail(siteConfig.email) && (
                <div className="rounded-lg bg-[#F5F8FC] border border-slate-200 p-3.5 text-xs text-slate-600">
                  Tip: Enquiries submitted through the form on the right are
                  validated and logged immediately on the backend with a
                  reference ID.
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-6 sm:p-8">
            <h2 className="font-display font-bold text-xl mb-5">
              Send an Engineering Enquiry
            </h2>
            <EnquiryForm mode="contact" />
          </div>
        </div>
      </section>
    </div>
  );
}
