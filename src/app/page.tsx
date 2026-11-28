import React from 'react';
import { Header } from '@/components/shared/Header';
import { OfflineBanner } from '@/components/shared/OfflineBanner';
import { HeroConstellation } from '@/components/marketing/HeroConstellation';
import { MiddlemanCards } from '@/components/marketing/MiddlemanCards';
import { HowItWorksSteps } from '@/components/marketing/HowItWorksSteps';
import { SpotCheckCalculator } from '@/components/marketing/SpotCheckCalculator';
import { TamperTestsExplainer } from '@/components/marketing/TamperTestsExplainer';
import { ThreatModelTable } from '@/components/marketing/ThreatModelTable';
import { ModesComparison } from '@/components/marketing/ModesComparison';
import { ComparisonTable } from '@/components/marketing/ComparisonTable';
import { PrivacySection } from '@/components/marketing/PrivacySection';
import { FaqSection } from '@/components/marketing/FaqSection';
import { Footer } from '@/components/shared/Footer';

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col bg-[#FAF7F2] dark:bg-[#0A0E1A] text-stone-900 dark:text-stone-100 transition-colors font-sans selection:bg-amber-400 selection:text-stone-950">
      <OfflineBanner />
      <Header />
      <HeroConstellation />
      <MiddlemanCards />
      <HowItWorksSteps />
      <SpotCheckCalculator />
      <TamperTestsExplainer />
      <ThreatModelTable />
      <ModesComparison />
      <ComparisonTable />
      <PrivacySection />
      <FaqSection />
      <Footer />
    </main>
  );
}
