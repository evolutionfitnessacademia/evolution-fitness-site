import React from 'react';
import { MessageCircle, ArrowRight, MapPin } from 'lucide-react';
import { HeroContent, ContactInfo } from '../../types';

interface HeroProps {
  hero: HeroContent;
  contact: ContactInfo;
}

export const Hero: React.FC<HeroProps> = ({ hero, contact }) => {
  const whatsappUrl = `https://wa.me/${contact.whatsappNumber}`;

  const scrollToModalities = (e: React.MouseEvent) => {
    e.preventDefault();
    const elem = document.getElementById('modalidades');
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const heroImage =
    hero.imageUrl ||
    'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=2000&q=85';

  return (
    <section id="inicio" className="relative pt-28 pb-14 sm:pt-32 sm:pb-16 md:pt-36 md:pb-18 lg:pt-36 lg:pb-20 overflow-hidden bg-[#0B0B0E]">
      {/* Real Photography Background with Subtle Cinematic Slow Motion */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none select-none">
        {/* Photographic layer: natural brightness & depth with hardware-accelerated subtle drift */}
        <img
          src={heroImage}
          alt="Ambiente real de musculação e treinos da Academia Evolution Fitness em Três Rios"
          className="w-full h-full object-cover object-[center_30%] sm:object-[center_25%] md:object-center brightness-[0.78] contrast-[1.05] saturate-[0.95] max-sm:animate-none animate-hero-cinematic"
          loading="eager"
        />

        {/* Balanced Translucent Overlays: Ensures clear visibility of the gym while securing 100% text legibility */}
        {/* Left-to-right directional shade: supports headline readability on the left, clear view of the academy space on the center/right */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B0B0E]/92 via-[#0B0B0E]/65 to-[#0B0B0E]/25 sm:to-[#0B0B0E]/15"></div>

        {/* Top and bottom subtle structural blending */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B0B0E]/75 via-transparent via-50% to-[#0B0B0E]"></div>
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main Headline Section (Spanning wide for amplitude and prominence) */}
        <div className="max-w-5xl mb-6 sm:mb-8">
          {/* Location & Academy Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#14141A] border border-[#22222D] mb-5 sm:mb-6">
            <MapPin className="w-3.5 h-3.5 text-[#C8102E]" />
            <span className="text-[11px] sm:text-xs font-semibold text-[#D4D4D8] tracking-[0.08em] uppercase">
              Três Rios - RJ • {contact.address}
            </span>
          </div>

          {/* Main Headline (H1: dominant, editorial, elegant line-height) */}
          <h1
            id="hero-headline"
            className="text-[2.375rem] sm:text-[2.75rem] md:text-[3.25rem] lg:text-[3.5rem] xl:text-[3.75rem] font-bold tracking-[-0.035em] text-white font-display leading-[1.08] sm:leading-[1.06]"
          >
            {hero.headline || 'Cada treino é um passo na sua evolução.'}
          </h1>
        </div>

        {/* Content & Editorial Balance Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 xl:gap-14 items-start mb-10 sm:mb-12">
          {/* Left Column: Subtitle & Action CTAs */}
          <div className="lg:col-span-7 xl:col-span-8 flex flex-col justify-between">
            <p
              id="hero-subtitle"
              className="text-base sm:text-[1.0625rem] lg:text-[1.125rem] text-[#A1A1AA] leading-[1.65] font-normal max-w-2xl mb-7 sm:mb-8"
            >
              {hero.subtitle}
            </p>

            {/* Action CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <a
                id="hero-whatsapp-btn"
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2.5 bg-[#C8102E] hover:bg-[#A60D24] text-white px-7 py-3.5 sm:py-4 rounded-xl font-semibold text-[14px] sm:text-[15px] tracking-[0.01em] whitespace-nowrap transition-all shadow-md active:scale-[0.98]"
              >
                <MessageCircle className="w-5 h-5" />
                <span>{hero.primaryButtonText || 'Falar no WhatsApp'}</span>
              </a>

              <button
                id="hero-modalities-btn"
                onClick={scrollToModalities}
                className="inline-flex items-center justify-center gap-2 bg-[#14141B] hover:bg-[#1A1A24] text-[#E2E8F0] hover:text-white border border-[#242432] px-6 py-3.5 sm:py-4 rounded-xl font-semibold text-[14px] sm:text-[15px] whitespace-nowrap transition-all cursor-pointer"
              >
                <span>{hero.secondaryButtonText || 'Ver Modalidades'}</span>
                <ArrowRight className="w-4 h-4 text-[#C8102E]" />
              </button>
            </div>
          </div>

          {/* Right Column: Editorial Brand Highlight (Discreet, Institutional, Non-Dashboard) */}
          <div className="lg:col-span-5 xl:col-span-4">
            <div className="rounded-2xl bg-[#121217]/80 backdrop-blur-md border border-[#242432]/90 p-6 sm:p-7 relative shadow-2xl">
              <div className="mb-5">
                <span className="text-[11px] font-semibold text-[#C8102E] tracking-[0.08em] uppercase block mb-1 font-sans">
                  Institucional • Três Rios
                </span>
                <h2 className="text-base sm:text-lg font-bold text-white font-display tracking-tight">
                  Academia Evolution Fitness
                </h2>
              </div>

              <p className="text-xs sm:text-[13px] text-[#A1A1AA] leading-[1.65] mb-5 font-normal">
                Estrutura pensada para treinos consistentes, com professores disponíveis em sala para orientar a execução de cada exercício.
              </p>

              <div className="space-y-3 pt-4 border-t border-[#1C1C24] text-xs sm:text-[13px]">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[#71717A] font-normal">Segunda a Sexta</span>
                  <span className="text-[#E2E8F0] font-medium">06:00 às 22:00</span>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[#71717A] font-normal">Sábado</span>
                  <span className="text-[#E2E8F0] font-medium">08:00 às 13:00</span>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[#71717A] font-normal">Endereço</span>
                  <span className="text-[#E2E8F0] font-medium text-right">{contact.address}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Editorial Value Strip (Clean, authentic typographic rhythm without AI icon cards) */}
        <div className="pt-8 sm:pt-10 border-t border-[#1A1A22]">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 lg:gap-10">
            <div>
              <span className="text-[11px] font-semibold text-[#C8102E] tracking-[0.08em] uppercase block mb-1.5 font-sans">
                01 / Presença em Sala
              </span>
              <h3 className="text-[1.0625rem] font-semibold text-white tracking-[-0.015em] mb-1">
                Orientação atenta e próxima
              </h3>
              <p className="text-sm text-[#94A3B8] leading-[1.6] font-normal">
                Professores disponíveis no salão durante todo o horário para tirar dúvidas, ajustar cargas e corrigir a postura.
              </p>
            </div>

            <div>
              <span className="text-[11px] font-semibold text-[#C8102E] tracking-[0.08em] uppercase block mb-1.5 font-sans">
                02 / Treino no Seu Ritmo
              </span>
              <h3 className="text-[1.0625rem] font-semibold text-white tracking-[-0.015em] mb-1">
                Ambiente acolhedor e seguro
              </h3>
              <p className="text-sm text-[#94A3B8] leading-[1.6] font-normal">
                Estrutura pensada para você treinar com tranquilidade, seja dando os primeiros passos ou buscando alto rendimento.
              </p>
            </div>

            <div>
              <span className="text-[11px] font-semibold text-[#C8102E] tracking-[0.08em] uppercase block mb-1.5 font-sans">
                03 / Grade Semanal
              </span>
              <h3 className="text-[1.0625rem] font-semibold text-white tracking-[-0.015em] mb-1">
                Flexibilidade no Centro
              </h3>
              <p className="text-sm text-[#94A3B8] leading-[1.6] font-normal">
                Acesso livre das 06:00 às 22:00 de segunda a sexta e aos sábados das 08:00 às 13:00, na Rua Doutor Valmir Peçanha, 50.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};


