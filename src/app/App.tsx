import { useState } from 'react';
import { MotionConfig } from 'motion/react';
import { Navigation } from '@/app/components/Navigation';
import { Hero } from '@/app/components/Hero';
import { Philosophy } from '@/app/components/Philosophy';
import { About } from '@/app/components/About';
import { VisualStory } from '@/app/components/VisualStory';
import { ColorPalette } from '@/app/components/ColorPalette';
import { Offerings } from '@/app/components/Offerings';
import { Connect } from '@/app/components/Connect';
import { Footer } from '@/app/components/Footer';
import { CustomCursor } from '@/app/components/CustomCursor';

export default function App() {
  const [selectedService, setSelectedService] = useState<string>('');

  const handleSelectOffering = (serviceName: string) => {
    setSelectedService(serviceName);
    document.getElementById('connect')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen overflow-x-clip">
        <CustomCursor />
        <Navigation />
        <main className="relative">
          <Hero />
          <Philosophy />
          <About />
          <VisualStory />
          <ColorPalette />
          <Offerings onSelectOffering={handleSelectOffering} />
          <Connect selectedService={selectedService} />
        </main>
        <Footer />
      </div>
    </MotionConfig>
  );
}
