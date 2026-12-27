import type { Metadata } from 'next';
import BrandCarousel from '@/components/BrandCarousel';
import ComparisonTable from '@/components/ComparisonTable';
import ContractOptions from '@/components/ContractOptions';
import FAQ from '@/components/FAQ';
import FeatureCards from '@/components/FeatureCards';
import FeaturedCarsSection from '@/components/FeaturedCarsSection';
import Footer from '@/components/Footer';
import HomeFacts from '@/components/HomeFacts';
import HomeHero from '@/components/HomeHero';
import HowItWorks from '@/components/HowItWorks';
import PageHero from '@/components/PageHero';
import TestimonialsSection from '@/components/TestimonialsSection';
import { cardData, carsFor } from '@/lib/cars/catalogue';
import { currentLocale } from '@/lib/i18n/current';
import { pageTexts } from '@/lib/pages/texts';
import { pageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await currentLocale();
  const { title, description } = pageTexts('home', locale);
  return pageMetadata({ path: '/', locale, title, description });
}

export default async function Home() {
  const locale = await currentLocale();
  const cars = carsFor('suscripcion')
    .filter((car) => car.featured)
    .map((car) => cardData(car, 'suscripcion', locale));

  return (
    <div className="min-h-screen bg-[#DFDBC8]">
      <PageHero phonePicture="/img/hero_mobile.png" desktopPicture="/img/Mask group.png" alt="Car showcase" position="object-top" />
      <main>
        {/* Car Logos - Desktop: Image, Mobile: Carousel */}
        <BrandCarousel />

        {/* Call to Action Section */}
        <HomeHero />

        {/* Featured cars, subscription only */}
        <FeaturedCarsSection cars={cars} sectionKey="featuredCars" />

        {/* The offer in short */}
        <HomeFacts texts={pageTexts('home', locale)} />

        {/* Feature Cards Section with Images */}
        <FeatureCards />
        <TestimonialsSection />
        <HowItWorks />
        <ComparisonTable />
        <ContractOptions />
        <FAQ />
      </main>
      <Footer />
    </div>
  );
}
