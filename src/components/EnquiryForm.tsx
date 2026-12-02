import { useState, type FormEvent } from "react";
import { CheckCircle2, AlertCircle, Send, Mail, MessageCircle } from "lucide-react";
import {
  buildMailtoUrl,
  buildWhatsAppUrl,
  isConfiguredEmail,
  siteConfig,
} from "../config/siteConfig";

interface EnquiryFormProps {
  mode: "contact" | "consultation";
  preselectedDomain?: string;
  preselectedService?: string;
  darkSurface?: boolean;
}

const academicLevels = [
  "BTech / BE Undergraduate",
  "MTech / ME / Master's Student",
  "PhD Scholar / Doctoral Researcher",
  "University Faculty / Professor",
  "Industry Engineer / R&D Professional",
  "Research Laboratory / Technical Organization",
];

const domainOptions = [
  "MATLAB & Simulink General Modelling",
  "Power Electronics & Converters",
  "Renewable Energy & Microgrids",
  "Electric Vehicles, BMS & V2G",
  "Control Systems (PID, MPC, Adaptive)",
  "Artificial Intelligence, Fuzzy, ANFIS & RL",
  "Motor Drives & Electrical Machines",
  "Signal & Image Processing",
  "Optimization Algorithms",
  "Model Debugging & Validation",
];

const projectTypes = [
  "Custom Simulink Model Development",
  "MATLAB Algorithm / Script Development",
  "Controller Design & Benchmarking",
  "Research Simulation & Technical Support",
  "Model Troubleshooting & Debugging",
  "Technical Report & Documentation",
];

export function EnquiryForm({
  mode,
  preselectedDomain,
  preselectedService,
  darkSurface = false,
}: EnquiryFormProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [country, setCountry] = useState("");
  const [academicLevel, setAcademicLevel] = useState(academicLevels[1]);
  const [engineeringDomain, setEngineeringDomain] = useState(
    preselectedDomain || domainOptions[0]
  );
  const [projectType, setProjectType] = useState(
    preselectedService
      ? `Service: ${preselectedService}`
      : projectTypes[0]
  );
  const [description, setDescription] = useState("");
  const [preferredContact, setPreferredContact] = useState<
    "Email" | "WhatsApp" | "Online Meeting"
  >("Email");

  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">(
    "idle"
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [submissionResult, setSubmissionResult] = useState<{
    referenceId: string;
    message: string;
  } | null>(null);

  const labelClass = darkSurface
    ? "block text-xs font-semibold text-[#F8FAFC] mb-1.5"
    : "block text-xs font-semibold text-[#0B1728] mb-1.5";

  const inputClass = darkSurface
    ? "w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#07111F] border border-[#1E3354] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#287BFF]"
    : "w-full px-3.5 py-2.5 text-sm rounded-lg bg-white border border-slate-300 text-[#0B1728] placeholder:text-slate-400 focus:outline-none focus:border-[#287BFF]";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!fullName.trim() || fullName.trim().length < 2) {
      setErrorMessage("Please enter your full name.");
      setStatus("error");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMessage("Please provide a valid email address.");
      setStatus("error");
      return;
    }
    if (!country.trim()) {
      setErrorMessage("Please specify your country or region.");
      setStatus("error");
      return;
    }
    if (!description.trim() || description.trim().length < 20) {
      setErrorMessage(
        "Please provide at least 20 characters describing your technical objectives, target MATLAB version, or model specifications."
      );
      setStatus("error");
      return;
    }

    setStatus("submitting");
    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          fullName: fullName.trim(),
          email: email.trim(),
          country: country.trim(),
          academicLevel,
          engineeringDomain,
          projectType,
          description: description.trim(),
          preferredContact,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setStatus("error");
        setErrorMessage(
          data.error || "Unable to submit your enquiry. Please check all fields."
        );
        return;
      }

      setStatus("success");
      setSubmissionResult({
        referenceId: data.referenceId,
        message: data.message,
      });
    } catch {
      setStatus("error");
      setErrorMessage(
        "Network error while sending your enquiry. Please retry or use direct email/WhatsApp."
      );
    }
  };

  const summaryBody = `Name: ${fullName}\nCountry: ${country}\nRole: ${academicLevel}\nDomain: ${engineeringDomain}\nType: ${projectType}\n\nDetails:\n${description}`;
  const directMailto = buildMailtoUrl(
    `MATLAB Expert Enquiry (${engineeringDomain})`,
    summaryBody
  );
  const directWhatsapp = buildWhatsAppUrl(
    `Hello MATLAB Expert, I submitted an enquiry (${
      submissionResult?.referenceId || "Project Discussion"
    }) regarding ${engineeringDomain}.`
  );

  if (status === "success" && submissionResult) {
    return (
      <div
        className={`rounded-xl p-6 sm:p-8 border space-y-4 ${
          darkSurface
            ? "bg-[#0B1728] border-[#1E3354] text-[#F8FAFC]"
            : "bg-white border-slate-200 text-[#0B1728]"
        }`}
      >
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-lg font-display font-bold">
              Technical Enquiry Logged
            </h3>
            <p
              className={`text-sm ${
                darkSurface ? "text-[#A9B7CC]" : "text-slate-600"
              }`}
            >
              {submissionResult.message}
            </p>
            <p className="text-xs font-mono text-[#287BFF] pt-1">
              Reference ID: {submissionResult.referenceId}
            </p>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-200/20 flex flex-wrap gap-3">
          {directMailto && (
            <a
              href={directMailto}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[#287BFF] text-white hover:bg-[#1E68E6]"
            >
              <Mail className="w-3.5 h-3.5" />
              Also Send via Email Client
            </a>
          )}
          {directWhatsapp && (
            <a
              href={directWhatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[#10B981] text-white hover:bg-[#059669]"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Continue on WhatsApp
            </a>
          )}
          <button
            type="button"
            onClick={() => {
              setStatus("idle");
              setSubmissionResult(null);
              setDescription("");
            }}
            className={`px-4 py-2 text-xs font-medium rounded-lg border ${
              darkSurface
                ? "border-[#1E3354] text-[#A9B7CC] hover:text-white"
                : "border-slate-300 text-slate-700 hover:bg-slate-50"
            }`}
          >
            Submit Another Enquiry
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {status === "error" && errorMessage && (
        <div
          role="alert"
          className="rounded-lg bg-rose-500/10 border border-rose-500/30 px-4 py-3 flex items-start gap-2.5 text-sm text-rose-400"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="enquiry-full-name" className={labelClass}>
            Full Name *
          </label>
          <input
            id="enquiry-full-name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Dr. / Eng. Full Name"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="enquiry-email" className={labelClass}>
            Email Address *
          </label>
          <input
            id="enquiry-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@university-or-company.com"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="enquiry-country" className={labelClass}>
            Country / Region *
          </label>
          <input
            id="enquiry-country"
            type="text"
            required
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            placeholder="e.g., India, UK, USA, Germany, UAE"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="enquiry-academic-level" className={labelClass}>
            Academic Level / Professional Role *
          </label>
          <select
            id="enquiry-academic-level"
            value={academicLevel}
            onChange={(e) => setAcademicLevel(e.target.value)}
            className={inputClass}
          >
            {academicLevels.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="enquiry-domain" className={labelClass}>
            Engineering Domain *
          </label>
          <select
            id="enquiry-domain"
            value={engineeringDomain}
            onChange={(e) => setEngineeringDomain(e.target.value)}
            className={inputClass}
          >
            {domainOptions.map((dom) => (
              <option key={dom} value={dom}>
                {dom}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="enquiry-project-type" className={labelClass}>
            Project Type *
          </label>
          <select
            id="enquiry-project-type"
            value={projectType}
            onChange={(e) => setProjectType(e.target.value)}
            className={inputClass}
          >
            {preselectedService && (
              <option value={`Service: ${preselectedService}`}>
                Service: {preselectedService}
              </option>
            )}
            {projectTypes.map((pt) => (
              <option key={pt} value={pt}>
                {pt}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="enquiry-description" className={labelClass}>
          Project Description &amp; Technical Requirements *
        </label>
        <textarea
          id="enquiry-description"
          rows={5}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Outline your plant/system topology, target MATLAB & Simulink release, control objectives, key constraints, and expected timeline..."
          className={inputClass}
        />
      </div>

      <div>
        <span className={labelClass}>Preferred Contact Method *</span>
        <div className="grid grid-cols-3 gap-2.5">
          {(["Email", "WhatsApp", "Online Meeting"] as const).map((method) => (
            <button
              key={method}
              type="button"
              onClick={() => setPreferredContact(method)}
              className={`px-3 py-2.5 text-xs font-semibold rounded-lg border transition-colors ${
                preferredContact === method
                  ? "bg-[#287BFF] border-[#287BFF] text-white"
                  : darkSurface
                  ? "bg-[#07111F] border-[#1E3354] text-[#A9B7CC] hover:text-white"
                  : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
              }`}
            >
              {method}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
        <button
          type="submit"
          disabled={status === "submitting"}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#287BFF] hover:bg-[#1E68E6] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
        >
          <Send className="w-4 h-4" />
          {status === "submitting"
            ? "Submitting Technical Brief..."
            : mode === "consultation"
            ? "Request Technical Consultation"
            : "Send Project Enquiry"}
        </button>

        {isConfiguredEmail(siteConfig.email) && directMailto && (
          <a
            href={directMailto}
            className={`text-xs font-medium underline ${
              darkSurface ? "text-[#21D4FD]" : "text-[#287BFF]"
            }`}
          >
            Or email {siteConfig.email} directly
          </a>
        )}
      </div>
    </form>
  );
}
