import { useState } from "react";
import { Link } from "react-router-dom";
import { MessageCircle, X, Copy, Check, ArrowRight } from "lucide-react";
import {
  siteConfig,
  buildWhatsAppUrl,
  isConfiguredWhatsapp,
} from "../config/siteConfig";

export function FloatingWhatsApp() {
  const [modalOpen, setModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const whatsappUrl = buildWhatsAppUrl();
  const configured = isConfiguredWhatsapp(siteConfig.whatsapp);

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(siteConfig.whatsappMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in restricted frames; user can read/select message
    }
  };

  if (configured && whatsappUrl) {
    return (
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contact MATLAB Expert on WhatsApp"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#10B981] hover:bg-[#059669] text-white text-xs font-semibold shadow-lg transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <MessageCircle className="w-4 h-4 shrink-0" />
        <span className="hidden sm:inline whitespace-nowrap">WhatsApp</span>
      </a>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        aria-label="Open WhatsApp project enquiry helper"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#10B981] hover:bg-[#059669] text-white text-xs font-semibold shadow-lg transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <MessageCircle className="w-4 h-4 shrink-0" />
        <span className="hidden sm:inline whitespace-nowrap">WhatsApp</span>
      </button>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#07111F]/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="whatsapp-setup-title"
        >
          <div className="w-full max-w-md rounded-xl bg-[#0B1728] border border-[#1E3354] p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="whatsapp-setup-title"
                  className="text-lg font-display font-bold text-[#F8FAFC]"
                >
                  WhatsApp Direct Consultation
                </h2>
                <p className="text-xs text-[#A9B7CC] mt-1">
                  Click-to-chat integration is ready for your business WhatsApp
                  number in <code className="font-mono text-[#21D4FD]">siteConfig.ts</code>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close WhatsApp dialog"
                className="p-1.5 rounded-lg text-[#A9B7CC] hover:text-white hover:bg-[#11223B]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-lg bg-[#07111F] border border-[#182B49] p-3.5 space-y-2">
              <p className="text-xs font-medium text-[#A9B7CC]">
                Prefilled enquiry message:
              </p>
              <p className="text-xs font-mono text-[#F8FAFC] leading-relaxed">
                &ldquo;{siteConfig.whatsappMessage}&rdquo;
              </p>
              <button
                type="button"
                onClick={handleCopyMessage}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#21D4FD] hover:underline pt-1"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Copied message
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy message
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <Link
                to="/consultation"
                onClick={() => setModalOpen(false)}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#287BFF] hover:bg-[#1E68E6] rounded-lg transition-colors"
              >
                Submit Project Form
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2.5 text-xs font-medium text-[#A9B7CC] border border-[#1E3354] rounded-lg hover:text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
