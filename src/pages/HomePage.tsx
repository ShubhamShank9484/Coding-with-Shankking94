import React from 'react';
import { HeroSection } from '@/components/home/HeroSection';
import { PillarsOverview } from '@/components/home/PillarsOverview';
import { CategoryGrid } from '@/components/home/CategoryGrid';
import { RecentArticles } from '@/components/home/RecentArticles';
import { FeaturesSection } from '@/components/home/FeaturesSection';

export const HomePage: React.FC = () => {
  return (
    <div className="space-y-6">
      <HeroSection />
      <PillarsOverview />
      <CategoryGrid />
      <RecentArticles />
      <FeaturesSection />
    </div>
  );
};
