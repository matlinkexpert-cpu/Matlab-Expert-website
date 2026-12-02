import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const CONSENT_KEY = "matlab_expert_privacy_consent_v1";

export function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CONSENT_KEY);
      if (!saved) {
        const timer = setTimeout(() => setVisible(true), 1200);
        return () => clearTimeout(timer);
      }
    } catch {
      // Ignore storage access errors in private sandboxes
    }
  }, []);

  const accept = (choice: "essential" | "all") => {
    try {
      window.localStorage.setItem(
        CONSENT_KEY,
        JSON.stringify({ choice, updatedAt: new Date().toISOString() })
      );
    } catch {
      // Ignore storage errors
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      className="fixed bottom-4 left-4 right-20 sm:right-auto sm:max-w-md z-40 rounded-xl bg-[#0B1728]/95 backdrop-blur-md border border-[#1E3354] p-4 shadow-xl"
      role="region"
      aria-label="Privacy and cookie preferences"
    >
      <p className="text-xs text-[#A9B7CC] leading-relaxed">
        We use essential browser storage solely to remember form preferences and
        site settings. Review our{" "}
        <Link to="/privacy-policy" className="text-[#21D4FD] underline">
          Privacy Policy
        </Link>
        .
      </p>
      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={() => accept("all")}
          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#287BFF] hover:bg-[#1E68E6] rounded-md transition-colors"
        >
          Accept
        </button>
        <button
          type="button"
          onClick={() => accept("essential")}
          className="px-3 py-1.5 text-xs font-medium text-[#A9B7CC] hover:text-white border border-[#1E3354] rounded-md transition-colors"
        >
          Essential Only
        </button>
      </div>
    </div>
  );
}
