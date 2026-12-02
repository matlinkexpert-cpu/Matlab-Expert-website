import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { SeoHead } from "../components/SeoHead";

export function NotFoundPage() {
  return (
    <section className="bg-[#07111F] text-[#F8FAFC] engineering-grid-dark min-h-[75vh] flex items-center justify-center px-4 pt-24 pb-20">
      <SeoHead
        title="Page Not Found – MATLAB Expert"
        description="The requested page could not be located on MATLAB Expert."
      />
      <div className="max-w-lg text-center space-y-5">
        <p className="font-mono text-sm text-[#21D4FD]">Error 404</p>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl">
          Simulation Route Not Found
        </h1>
        <p className="text-sm sm:text-base text-[#A9B7CC]">
          The requested page does not exist or may have moved. Return to our
          homepage or browse our services and demonstration models.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#287BFF] hover:bg-[#1E68E6] rounded-lg"
          >
            <ArrowLeft className="w-4 h-4" />
            Return Home
          </Link>
          <Link
            to="/services"
            className="px-5 py-2.5 text-sm font-semibold text-[#F8FAFC] bg-[#0B1728] border border-[#1E3354] hover:bg-[#11223B] rounded-lg"
          >
            Browse Services
          </Link>
        </div>
      </div>
    </section>
  );
}
