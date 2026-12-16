import { HeroSection } from '../components/landing/HeroSection';
import { HowItWorksSection } from '../components/landing/HowItWorksSection';
import { OptimizationLeversSection } from '../components/landing/OptimizationLeversSection';
import { PageLayout } from '../components/layout/PageLayout';

export function LandingPage() {
  return (
    <PageLayout>
      <HeroSection />
      <HowItWorksSection />
      <OptimizationLeversSection />
    </PageLayout>
  );
}
