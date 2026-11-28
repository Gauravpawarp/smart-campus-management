import React from 'react';
import { NavbarSection } from '../components/landing/NavbarSection';
import { HeroSection } from '../components/landing/HeroSection';
import { EcosystemSection } from '../components/landing/EcosystemSection';
import { InstitutionSection } from '../components/landing/InstitutionSection';
import { AcademicsSection } from '../components/landing/AcademicsSection';
import { ModulesBentoGrid } from '../components/landing/ModulesBentoGrid';
import { CampusChooser } from './LoginPage';
import { AttendanceFlowSection } from '../components/landing/AttendanceFlowSection';
import { FacilitiesSection } from '../components/landing/FacilitiesSection';
import { FooterSection } from '../components/landing/FooterSection';
import { useSiteConfig } from '../context/SiteConfigContext';
import './LandingPage.css';

export default function LandingPage() {
  const { siteConfig, loading, error, reload } = useSiteConfig();

  const isModuleActive = (id: string) => {
    const found = siteConfig.modules.find((m) => m.id === id);
    return Boolean(found && found.enabled !== false);
  };

  return (
    <div className="cc-root">
      <NavbarSection />
      <HeroSection />
      <section id="overview" className="portal-campus" aria-label="Institution selection">
        <CampusChooser path="/landing" />
        {siteConfig.systemTagline && <p>{siteConfig.systemTagline}</p>}
        {loading && <p role="status">Loading campus...</p>}
        {error && <p role="alert">{error} <button onClick={() => void reload()}>Retry</button></p>}
      </section>
      <EcosystemSection />
      <InstitutionSection />
      {isModuleActive('academics') && <AcademicsSection />}
      <ModulesBentoGrid />
      {isModuleActive('attendance') && <AttendanceFlowSection />}
      {(isModuleActive('library') || isModuleActive('hostel')) && <FacilitiesSection />}
      <FooterSection />
    </div>
  );
}