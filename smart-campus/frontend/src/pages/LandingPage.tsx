import React from 'react';
import { NavbarSection } from '../components/landing/NavbarSection';
import { HeroSection } from '../components/landing/HeroSection';
import { EcosystemSection } from '../components/landing/EcosystemSection';
import { InstitutionSection } from '../components/landing/InstitutionSection';
import { AcademicsSection } from '../components/landing/AcademicsSection';
import { ModulesBentoGrid } from '../components/landing/ModulesBentoGrid';
import { AiAssistantSection } from '../components/landing/AiAssistantSection';
import { AttendanceFlowSection } from '../components/landing/AttendanceFlowSection';
import { FacilitiesSection } from '../components/landing/FacilitiesSection';
import { FooterSection } from '../components/landing/FooterSection';
import { useSiteConfig } from '../context/SiteConfigContext';
import './LandingPage.css';

export default function LandingPage() {
  const { siteConfig } = useSiteConfig();

  const isModuleActive = (id: string) => {
    const found = siteConfig.modules.find((m) => m.id === id);
    return Boolean(found && found.enabled !== false);
  };

  return (
    <div className="cc-root">
      <NavbarSection />
      <HeroSection />
      <EcosystemSection />
      <InstitutionSection />
      {isModuleActive('academics') && <AcademicsSection />}
      <ModulesBentoGrid />
      {isModuleActive('ai') && <AiAssistantSection />}
      {isModuleActive('attendance') && <AttendanceFlowSection />}
      <FacilitiesSection />
      <FooterSection />
    </div>
  );
}