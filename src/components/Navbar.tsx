import { useEffect, useState, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronDown, Menu, X, ArrowRight } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { servicesData, type ServiceCategory } from "../data/services";

const serviceCategories: ServiceCategory[] = [
  "Modelling & Programming",
  "Control & AI",
  "Power & Energy Systems",
  "Analysis & Documentation",
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [servicesDropdownOpen, setServicesDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setServicesDropdownOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setServicesDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const isHome = pathname === "/";
  const headerBg =
    scrolled || !isHome || mobileOpen
      ? "bg-[#07111F]/95 backdrop-blur-md border-b border-[#182B49]"
      : "bg-transparent border-b border-transparent";

  const navLinkClass = (path: string) => {
    const active =
      path === "/" ? pathname === "/" : pathname.startsWith(path);
    return `text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
      active
        ? "text-[#F8FAFC] border-[#287BFF]"
        : "text-[#A9B7CC] hover:text-[#F8FAFC] border-transparent hover:border-[#287BFF]/60"
    }`;
  };

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-colors duration-200 ${headerBg}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <Link
          to="/"
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287BFF] rounded-md shrink-0"
          aria-label="MATLAB Expert Home"
        >
          <BrandLogo variant="dark" size="md" />
        </Link>

        {/* Zone 2: Primary Desktop Navigation */}
        <nav
          className="hidden lg:flex items-center gap-6"
          aria-label="Main navigation"
        >
          <Link to="/" className={navLinkClass("/")}>
            Home
          </Link>

          <div
            ref={dropdownRef}
            className="relative"
            onMouseEnter={() => setServicesDropdownOpen(true)}
            onMouseLeave={() => setServicesDropdownOpen(false)}
          >
            <div className="flex items-center gap-1">
              <Link to="/services" className={navLinkClass("/services")}>
                Services
              </Link>
              <button
                type="button"
                aria-label="Toggle services menu"
                aria-expanded={servicesDropdownOpen}
                onClick={() => setServicesDropdownOpen((v) => !v)}
                className="p-1 text-[#A9B7CC] hover:text-white rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287BFF]"
              >
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    servicesDropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>

            {servicesDropdownOpen && (
              <div className="absolute left-0 top-full pt-2 w-[560px]">
                <div className="rounded-xl bg-[#0B1728] border border-[#1E3354] shadow-2xl p-5 grid grid-cols-2 gap-5">
                  {serviceCategories.map((category) => {
                    const items = servicesData
                      .filter((s) => s.category === category)
                      .slice(0, 4);
                    return (
                      <div key={category} className="space-y-2">
                        <p className="text-xs font-semibold text-[#21D4FD] tracking-wide">
                          {category}
                        </p>
                        <ul className="space-y-1.5">
                          {items.map((service) => (
                            <li key={service.slug}>
                              <Link
                                to={`/services/${service.slug}`}
                                className="block text-xs text-[#A9B7CC] hover:text-white transition-colors truncate"
                              >
                                {service.title}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                  <div className="col-span-2 pt-3 border-t border-[#182B49] flex items-center justify-between">
                    <span className="text-xs text-[#A9B7CC]">
                      20 specialized MATLAB &amp; Simulink capabilities
                    </span>
                    <Link
                      to="/services"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#287BFF] hover:text-[#21D4FD]"
                    >
                      Explore Our Services
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          <Link
            to="/research-domains"
            className={navLinkClass("/research-domains")}
          >
            Research Areas
          </Link>
          <Link to="/projects" className={navLinkClass("/projects")}>
            Projects
          </Link>
          <Link to="/resources" className={navLinkClass("/resources")}>
            Resources
          </Link>
          <Link to="/about" className={navLinkClass("/about")}>
            About Us
          </Link>
          <Link to="/contact" className={navLinkClass("/contact")}>
            Contact
          </Link>
        </nav>

        {/* Zone 3: Primary CTA + Mobile Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/consultation"
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#287BFF] hover:bg-[#1E68E6] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#21D4FD]"
          >
            Discuss Your Project
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#1E3354] text-[#F8FAFC] hover:bg-[#0B1728] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287BFF]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#07111F] border-b border-[#182B49] px-4 py-5 space-y-3">
          <nav className="flex flex-col space-y-2" aria-label="Mobile navigation">
            {[
              ["/", "Home"],
              ["/services", "Services"],
              ["/research-domains", "Research Areas"],
              ["/projects", "Projects"],
              ["/resources", "Resources"],
              ["/about", "About Us"],
              ["/contact", "Contact"],
            ].map(([to, label]) => (
              <Link
                key={to}
                to={to}
                className={`px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  pathname === to
                    ? "bg-[#0B1728] text-white border border-[#1E3354]"
                    : "text-[#A9B7CC] hover:text-white hover:bg-[#0B1728]/60"
                }`}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="pt-3 border-t border-[#182B49] flex flex-col gap-2.5">
            <Link
              to="/consultation"
              className="w-full text-center px-4 py-2.5 text-sm font-semibold text-white bg-[#287BFF] hover:bg-[#1E68E6] rounded-lg transition-colors"
            >
              Discuss Your Project
            </Link>
            <Link
              to="/services"
              className="w-full text-center px-4 py-2.5 text-sm font-medium text-[#F8FAFC] border border-[#1E3354] hover:bg-[#0B1728] rounded-lg transition-colors"
            >
              Explore Our Services
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
