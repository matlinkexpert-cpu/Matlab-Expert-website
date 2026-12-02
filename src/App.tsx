import { useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { MotionConfig } from "motion/react";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { FirebaseProvider } from "./context/FirebaseContext";
import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { FloatingWhatsApp } from "./components/FloatingWhatsApp";
import { CookieConsent } from "./components/CookieConsent";
import { HomePage } from "./pages/HomePage";
import { AboutPage } from "./pages/AboutPage";
import { ServicesPage } from "./pages/ServicesPage";
import { ServiceDetailPage } from "./pages/ServiceDetailPage";
import { ResearchDomainsPage } from "./pages/ResearchDomainsPage";
import { ProjectsPage } from "./pages/ProjectsPage";
import { ProjectDetailPage } from "./pages/ProjectDetailPage";
import { ResourcesPage } from "./pages/ResourcesPage";
import { ArticleDetailPage } from "./pages/ArticleDetailPage";
import { ContactPage } from "./pages/ContactPage";
import { ConsultationPage } from "./pages/ConsultationPage";
import { PrivacyPolicyPage } from "./pages/PrivacyPolicyPage";
import { TermsPage } from "./pages/TermsPage";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";
import { GoogleDrivePage } from "./pages/GoogleDrivePage";
import { NotFoundPage } from "./pages/NotFoundPage";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <FirebaseProvider>
        <MotionConfig reducedMotion="user">
          <BrowserRouter>
            <ScrollToTop />
            <div className="min-h-screen flex flex-col bg-[#07111F] text-[#F8FAFC]">
              <Navbar />
              <main className="flex-1">
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/services" element={<ServicesPage />} />
                  <Route path="/services/:slug" element={<ServiceDetailPage />} />
                  <Route
                    path="/research-domains"
                    element={<ResearchDomainsPage />}
                  />
                  <Route path="/projects" element={<ProjectsPage />} />
                  <Route path="/projects/:slug" element={<ProjectDetailPage />} />
                  <Route path="/resources" element={<ResourcesPage />} />
                  <Route path="/resources/:slug" element={<ArticleDetailPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/consultation" element={<ConsultationPage />} />
                  <Route path="/drive" element={<GoogleDrivePage />} />
                  <Route path="/admin" element={<AdminDashboardPage />} />
                  <Route
                    path="/privacy-policy"
                    element={<PrivacyPolicyPage />}
                  />
                  <Route path="/terms" element={<TermsPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </main>
              <Footer />
              <FloatingWhatsApp />
              <CookieConsent />
            </div>
          </BrowserRouter>
        </MotionConfig>
      </FirebaseProvider>
    </ErrorBoundary>
  );
}
