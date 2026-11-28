import MainLayout from "../../layouts/MainLayout";

import HeroSection from "../../components/home/HeroSection";
import StatsSection from "../../components/home/StatsSection";
import FeaturedBooks from "../../components/home/FeaturedBooks";
import FeaturesSection from "../../components/home/FeaturesSection";
import HowItWorks from "../../components/home/HowItWorks";
import CTASection from "../../components/home/CTASection";




function Landing() {
  return (
    <MainLayout>

      <HeroSection />

      <StatsSection />

      <FeaturedBooks />

      <FeaturesSection />

      <HowItWorks />

      <CTASection />

    </MainLayout>
  );
}

export default Landing;