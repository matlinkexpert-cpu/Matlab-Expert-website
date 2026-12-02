import { SeoHead } from "../components/SeoHead";
import { siteConfig } from "../config/siteConfig";

export function PrivacyPolicyPage() {
  return (
    <div>
      <SeoHead
        title="Privacy Policy – MATLAB Expert"
        description="Privacy policy detailing how MATLAB Expert handles enquiry information, technical briefs, and browser preferences."
      />

      <section className="bg-[#07111F] text-[#F8FAFC] pt-28 pb-12 border-b border-[#182B49]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <p className="text-xs font-mono text-[#21D4FD]">Legal Notice</p>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl">
            Privacy Policy
          </h1>
        </div>
      </section>

      <section className="bg-white text-[#0B1728] py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 text-sm sm:text-base text-slate-700 leading-relaxed">
          <p>
            {siteConfig.name} respects the confidentiality of every engineering
            enquiry, technical specification, and academic research brief
            shared with us.
          </p>

          <h2 className="font-display font-bold text-xl text-[#0B1728] pt-2">
            1. Information We Collect
          </h2>
          <p>
            When you submit our Contact or Request Consultation form, we
            collect your full name, email address, country/region, academic or
            professional role, engineering domain, project description, and
            preferred contact method strictly to review and respond to your
            technical enquiry.
          </p>

          <h2 className="font-display font-bold text-xl text-[#0B1728] pt-2">
            2. Confidentiality of Technical Materials
          </h2>
          <p>
            Project specifications, mathematical formulations, and MATLAB/Simulink
            models shared during consultations are treated as confidential and
            are never published, resold, or disclosed to third parties without
            explicit written permission.
          </p>

          <h2 className="font-display font-bold text-xl text-[#0B1728] pt-2">
            3. Browser Storage &amp; Cookies
          </h2>
          <p>
            We use minimal local browser storage solely to remember your
            privacy preference banner selection. We do not deploy invasive
            cross-site advertising trackers.
          </p>

          <h2 className="font-display font-bold text-xl text-[#0B1728] pt-2">
            4. Data Retention &amp; Contact
          </h2>
          <p>
            To request deletion or correction of any submitted enquiry details,
            contact us through our Contact page or business email configured in{" "}
            <code className="font-mono text-xs">siteConfig.ts</code>.
          </p>
        </div>
      </section>
    </div>
  );
}
