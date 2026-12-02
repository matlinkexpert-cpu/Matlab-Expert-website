import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Mail, MessageSquare, Globe, ArrowRight, CheckCircle2 } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import {
  siteConfig,
  isConfiguredEmail,
  isConfiguredWhatsapp,
  buildMailtoUrl,
  buildWhatsAppUrl,
} from "../config/siteConfig";

export function Footer() {
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterState, setNewsletterState] = useState<
    "idle" | "submitting" | "success" | "error"
  >("idle");
  const [newsletterMsg, setNewsletterMsg] = useState("");

  const mailtoUrl = buildMailtoUrl(
    "Engineering Project Enquiry — MATLAB Expert"
  );
  const whatsappUrl = buildWhatsAppUrl();

  const handleNewsletter = async (e: FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterState("submitting");
    setNewsletterMsg("");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: newsletterEmail.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNewsletterState("error");
        setNewsletterMsg(data.error || "Unable to subscribe right now.");
        return;
      }
      setNewsletterState("success");
      setNewsletterMsg(data.message || "Subscribed to technical updates.");
      setNewsletterEmail("");
    } catch {
      setNewsletterState("error");
      setNewsletterMsg("Network error. Please try again.");
    }
  };

  return (
    <footer className="bg-[#07111F] text-[#A9B7CC] border-t border-[#182B49]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Brand & Newsletter Column */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="inline-block">
              <BrandLogo variant="dark" size="md" />
            </Link>
            <p className="text-sm leading-relaxed text-[#A9B7CC] max-w-sm">
              {siteConfig.tagline} Specialized MATLAB and Simulink modelling,
              control architecture design, and research-grade simulation
              consultancy serving engineers and scholars worldwide.
            </p>

            {/* Backend-connected Technical Updates Subscription */}
            <form onSubmit={handleNewsletter} className="pt-2 space-y-2 max-w-sm">
              <label
                htmlFor="footer-newsletter-email"
                className="block text-xs font-semibold text-[#F8FAFC]"
              >
                Technical Notes &amp; Resource Updates
              </label>
              <div className="flex gap-2">
                <input
                  id="footer-newsletter-email"
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="engineer@domain.com"
                  className="flex-1 min-w-0 px-3 py-2 text-xs rounded-lg bg-[#0B1728] border border-[#1E3354] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#287BFF]"
                />
                <button
                  type="submit"
                  disabled={newsletterState === "submitting"}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-[#287BFF] hover:bg-[#1E68E6] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  {newsletterState === "submitting" ? "Saving..." : "Subscribe"}
                </button>
              </div>
              {newsletterMsg && (
                <p
                  className={`text-xs flex items-center gap-1.5 ${
                    newsletterState === "error"
                      ? "text-rose-400"
                      : "text-[#21D4FD]"
                  }`}
                >
                  {newsletterState === "success" && (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{newsletterMsg}</span>
                </p>
              )}
            </form>
          </div>

          {/* Navigation */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold tracking-wide text-[#F8FAFC]">
              Navigation
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/services" className="hover:text-white transition-colors">
                  Services
                </Link>
              </li>
              <li>
                <Link to="/projects" className="hover:text-white transition-colors">
                  Projects Portfolio
                </Link>
              </li>
              <li>
                <Link to="/resources" className="hover:text-white transition-colors">
                  Knowledge Hub
                </Link>
              </li>
              <li>
                <Link to="/consultation" className="hover:text-white transition-colors">
                  Request Consultation
                </Link>
              </li>
              <li>
                <Link to="/drive" className="hover:text-white transition-colors">
                  Google Drive Workspace
                </Link>
              </li>
            </ul>
          </div>

          {/* Services & Domains */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold tracking-wide text-[#F8FAFC]">
              Core Capabilities
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  to="/services/simulink-system-modelling"
                  className="hover:text-white transition-colors"
                >
                  Simulink Model Development
                </Link>
              </li>
              <li>
                <Link
                  to="/services/power-electronics-modelling"
                  className="hover:text-white transition-colors"
                >
                  Power Electronics Modelling
                </Link>
              </li>
              <li>
                <Link
                  to="/services/control-system-design"
                  className="hover:text-white transition-colors"
                >
                  Control System Design
                </Link>
              </li>
              <li>
                <Link
                  to="/services/renewable-energy-systems"
                  className="hover:text-white transition-colors"
                >
                  Solar PV &amp; Microgrids
                </Link>
              </li>
              <li>
                <Link
                  to="/services/electric-vehicle-powertrain-bms"
                  className="hover:text-white transition-colors"
                >
                  EV Charging &amp; BMS Systems
                </Link>
              </li>
              <li>
                <Link
                  to="/research-domains"
                  className="hover:text-white transition-colors inline-flex items-center gap-1 text-[#21D4FD]"
                >
                  All Research Domains
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Details */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold tracking-wide text-[#F8FAFC]">
              Contact &amp; Enquiries
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#287BFF] mt-0.5 shrink-0" />
                {mailtoUrl ? (
                  <a
                    href={mailtoUrl}
                    className="hover:text-white transition-colors break-all"
                  >
                    {siteConfig.email}
                  </a>
                ) : (
                  <Link
                    to="/contact"
                    className="hover:text-white transition-colors"
                  >
                    {isConfiguredEmail(siteConfig.email)
                      ? siteConfig.email
                      : "Configure business email via Contact page"}
                  </Link>
                )}
              </li>

              <li className="flex items-start gap-2.5">
                <MessageSquare className="w-4 h-4 text-[#21D4FD] mt-0.5 shrink-0" />
                {whatsappUrl ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white transition-colors"
                  >
                    WhatsApp Consultation ({siteConfig.whatsapp})
                  </a>
                ) : (
                  <Link
                    to="/consultation"
                    className="hover:text-white transition-colors"
                  >
                    {isConfiguredWhatsapp(siteConfig.whatsapp)
                      ? siteConfig.whatsapp
                      : "WhatsApp click-to-chat (pending number setup)"}
                  </Link>
                )}
              </li>

              <li className="flex items-start gap-2.5">
                <Globe className="w-4 h-4 text-[#8B9FFF] mt-0.5 shrink-0" />
                <span>
                  Serving India, USA, UK, Canada, Australia, Europe &amp; Middle
                  East
                </span>
              </li>

              {siteConfig.socialLinks.linkedin && (
                <li>
                  <a
                    href={siteConfig.socialLinks.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#21D4FD] hover:underline"
                  >
                    LinkedIn Profile
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        {/* Bottom Legal & Trademark Row */}
        <div className="mt-12 pt-8 border-t border-[#182B49] flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs text-[#8A9BB5]">
          <div className="space-y-1 max-w-3xl">
            <p>
              &copy; {new Date().getFullYear()} {siteConfig.name}. All rights
              reserved.
            </p>
            <p className="text-[#72849E]">{siteConfig.trademarkNotice}</p>
          </div>
          <div className="flex flex-wrap items-center gap-6 shrink-0">
            <Link to="/admin" className="hover:text-white transition-colors">
              Admin Studio
            </Link>
            <Link to="/privacy-policy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-white transition-colors">
              Terms &amp; Conditions
            </Link>
            <a href="/sitemap.xml" className="hover:text-white transition-colors">
              Sitemap
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
