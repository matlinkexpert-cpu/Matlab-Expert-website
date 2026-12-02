import { SeoHead } from "../components/SeoHead";
import { siteConfig } from "../config/siteConfig";

export function TermsPage() {
  return (
    <div>
      <SeoHead
        title="Terms and Conditions – MATLAB Expert"
        description="Terms and conditions governing engineering simulation consultancy, deliverables, academic ethics, and intellectual property."
      />

      <section className="bg-[#07111F] text-[#F8FAFC] pt-28 pb-12 border-b border-[#182B49]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <p className="text-xs font-mono text-[#21D4FD]">Legal Notice</p>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl">
            Terms and Conditions
          </h1>
        </div>
      </section>

      <section className="bg-white text-[#0B1728] py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 text-sm sm:text-base text-slate-700 leading-relaxed">
          <h2 className="font-display font-bold text-xl text-[#0B1728]">
            1. Scope of Engineering Consultancy
          </h2>
          <p>
            {siteConfig.name} provides custom MATLAB programming, Simulink
            modelling, simulation analysis, controller development, and
            technical troubleshooting services governed by mutually agreed
            project scopes and milestone deliverables.
          </p>

          <h2 className="font-display font-bold text-xl text-[#0B1728] pt-2">
            2. Ethical Academic Support Policy
          </h2>
          <p>
            All academic and research assistance is provided strictly as
            ethical technical collaboration, simulation guidance, and learning
            support. Students and researchers remain solely responsible for
            original academic authorship, verification, and adherence to their
            institution&apos;s academic integrity guidelines.
          </p>

          <h2 className="font-display font-bold text-xl text-[#0B1728] pt-2">
            3. Demonstration Portfolio Content
          </h2>
          <p>
            Reference engineering projects presented on this website are
            clearly labelled demonstration models intended to illustrate
            technical methodology and modelling structure. Final client
            deliverables are scoped individually.
          </p>

          <h2 className="font-display font-bold text-xl text-[#0B1728] pt-2">
            4. Third-Party Trademarks
          </h2>
          <p>{siteConfig.trademarkNotice}</p>
        </div>
      </section>
    </div>
  );
}
