export const siteConfig = {
  name: "MATLAB Expert",
  tagline: "Engineering Intelligence. Simulation Excellence.",
  altTagline: "From Engineering Concepts to Intelligent Simulations.",
  email: import.meta.env.VITE_BUSINESS_EMAIL || "YOUR_BUSINESS_EMAIL",
  whatsapp: import.meta.env.VITE_WHATSAPP_NUMBER || "YOUR_WHATSAPP_NUMBER",
  whatsappMessage:
    "Hello MATLAB Expert, I would like to discuss an engineering project.",
  website: import.meta.env.VITE_SITE_DOMAIN || "YOUR_DOMAIN",
  location: "India",
  servingRegions: [
    "India",
    "United States",
    "United Kingdom",
    "Canada",
    "Australia",
    "Europe",
    "Middle East",
  ],
  socialLinks: {
    linkedin: "",
    youtube: "",
    instagram: "",
  },
  trademarkNotice:
    "MATLAB and Simulink are registered trademarks of The MathWorks, Inc. MATLAB Expert is an independent engineering consultancy and is not affiliated with, endorsed by, or sponsored by The MathWorks, Inc.",
} as const;

export function isConfiguredEmail(email: string): boolean {
  return Boolean(
    email &&
      email !== "YOUR_BUSINESS_EMAIL" &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  );
}

export function isConfiguredWhatsapp(whatsapp: string): boolean {
  const digits = whatsapp.replace(/[^\d]/g, "");
  return Boolean(
    whatsapp && whatsapp !== "YOUR_WHATSAPP_NUMBER" && digits.length >= 8
  );
}

export function buildWhatsAppUrl(customMessage?: string): string | null {
  if (!isConfiguredWhatsapp(siteConfig.whatsapp)) return null;
  const digits = siteConfig.whatsapp.replace(/[^\d]/g, "");
  const text = encodeURIComponent(customMessage || siteConfig.whatsappMessage);
  return `https://wa.me/${digits}?text=${text}`;
}

export function buildMailtoUrl(subject?: string, body?: string): string | null {
  if (!isConfiguredEmail(siteConfig.email)) return null;
  const params = new URLSearchParams();
  if (subject) params.set("subject", subject);
  if (body) params.set("body", body);
  const query = params.toString();
  return `mailto:${siteConfig.email}${query ? `?${query}` : ""}`;
}
