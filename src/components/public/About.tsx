import React from 'react';
import { AboutContent } from '../../types';

interface AboutProps {
  about: AboutContent;
}

export const About: React.FC<AboutProps> = ({ about }) => {
  return (
    <section id="sobre" className="py-24 sm:py-28 md:py-32 bg-[#0E0E12] border-t border-[#1A1A22]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-3xl mb-12 sm:mb-16">
          <span className="text-[11px] sm:text-xs font-semibold text-[#C8102E] tracking-[0.08em] uppercase block mb-3 font-sans">
            Sobre a Academia • Três Rios - RJ
          </span>
          <h2 className="text-[1.875rem] sm:text-[2.25rem] lg:text-[2.625rem] font-bold text-white tracking-[-0.028em] font-display leading-[1.14]">
            {about.title}
          </h2>
        </div>

        {/* Expansive Editorial Philosophy Quote */}
        <div className="py-10 sm:py-14 border-y border-[#1A1A22] mb-16 sm:mb-20">
          <p className="text-xl sm:text-2xl md:text-[1.75rem] lg:text-[2rem] text-white font-normal leading-[1.3] italic font-display max-w-5xl">
            "{about.philosophy}"
          </p>
          <div className="mt-6 flex items-center gap-3 text-[11px] tracking-[0.1em] text-[#71717A] uppercase font-sans">
            <span className="w-6 h-[1px] bg-[#C8102E]"></span>
            <span>Princípio Institucional da Academia Evolution Fitness</span>
          </div>
        </div>

        {/* Asymmetric Content Composition: Story (Left) & 4 Numbered Pillars (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Column: Authentic Local Story */}
          <div className="lg:col-span-5">
            <span className="text-[11px] sm:text-xs font-semibold text-[#71717A] tracking-[0.08em] uppercase block mb-2 font-sans">
              Nossa História
            </span>
            <h3 className="text-[1.375rem] sm:text-[1.5rem] lg:text-[1.625rem] font-semibold text-white font-display tracking-[-0.02em] leading-[1.25] mb-5">
              Mais do que aparelhos: uma casa de saúde em Três Rios
            </h3>
            <p className="text-base sm:text-[1.0625rem] text-[#CBD5E1] leading-[1.65] font-normal mb-4">
              {about.story}
            </p>
            <p className="text-[0.9375rem] sm:text-base text-[#94A3B8] leading-[1.65] font-normal">
              Acreditamos que a constância vem de se sentir respeitado e orientado. Por isso, mantemos uma equipe de professores no salão, prontos para auxiliar em cada repetição e comemorar cada vitória.
            </p>
          </div>

          {/* Right Column: 4 Numbered Pillars (Editorial Index, No AI Cards) */}
          <div className="lg:col-span-7">
            <span className="text-[11px] sm:text-xs font-semibold text-[#71717A] tracking-[0.08em] uppercase block mb-2 font-sans">
              Nossos Pilares
            </span>
            <h3 className="text-[1.25rem] sm:text-[1.375rem] font-semibold text-white font-display tracking-[-0.02em] leading-[1.25] mb-6">
              O que orienta o nosso trabalho todos os dias
            </h3>

            <div className="divide-y divide-[#1A1A22] border-y border-[#1A1A22]">
              {about.pillars.map((pillar, index) => (
                <div key={index} className="py-6 sm:py-7 flex flex-col sm:flex-row sm:items-baseline gap-3 sm:gap-6">
                  <span className="text-xs sm:text-sm font-bold text-[#C8102E] font-sans tracking-widest shrink-0">
                    0{index + 1}
                  </span>
                  <div>
                    <h4 className="text-[1.0625rem] sm:text-[1.125rem] font-semibold text-white font-display tracking-[-0.015em] leading-[1.3] mb-1.5">
                      {pillar.title}
                    </h4>
                    <p className="text-sm sm:text-[0.9375rem] text-[#A1A1AA] leading-[1.6] font-normal max-w-xl">
                      {pillar.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

