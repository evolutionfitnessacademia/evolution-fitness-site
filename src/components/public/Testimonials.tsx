import React from 'react';
import { Quote, MessageSquareQuote, User } from 'lucide-react';
import { Testimonial } from '../../types';

interface TestimonialsProps {
  testimonials: Testimonial[];
}

export const Testimonials: React.FC<TestimonialsProps> = ({ testimonials }) => {
  const activeTestimonials = [...testimonials]
    .filter((t) => t.isActive)
    .sort((a, b) => a.order - b.order);

  return (
    <section id="depoimentos" className="py-24 sm:py-28 md:py-32 bg-[#0B0B0E] border-t border-[#1A1A22]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#14141A] border border-[#22222D] text-xs sm:text-[13px] font-semibold text-[#D4D4D8] tracking-[0.06em] uppercase mb-4">
            <MessageSquareQuote className="w-3.5 h-3.5 text-[#C8102E]" />
            <span>Resultados e Histórias</span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-[2.625rem] font-bold text-white tracking-[-0.03em] font-display leading-[1.18] mb-4">
            Depoimentos de Quem Vive a Evolução
          </h2>
          <p className="text-base sm:text-lg text-[#A1A1AA] leading-[1.75] font-normal">
            A verdadeira transformação dos nossos alunos reflete o nosso compromisso com a saúde e o acompanhamento diário.
          </p>
        </div>

        {/* When awaiting student stories: Authentic Institutional Commitment (Never AI fake reviews) */}
        {activeTestimonials.length === 0 ? (
          <div className="py-10 sm:py-12 px-8 sm:px-12 rounded-2xl bg-[#101015] border border-[#1E1E26] max-w-4xl">
            <span className="text-xs font-semibold text-[#C8102E] tracking-[0.14em] uppercase block mb-3 font-sans">
              Compromisso com Resultados Reais
            </span>
            <p className="text-lg sm:text-xl md:text-2xl text-white font-normal leading-[1.4] mb-4 font-display italic">
              "A verdadeira evolução não é medida apenas por números, mas pela disposição reconquistada, pelas dores articulares que deixam de existir e pela saúde cultivada dia a dia."
            </p>
            <p className="text-sm sm:text-base text-[#94A3B8] leading-[1.75] font-normal">
              Na Academia Evolution Fitness, respeitamos a individualidade e a privacidade dos nossos alunos. Cada história de superação e constância é acompanhada de perto pelos nossos professores no Centro de Três Rios.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
            {activeTestimonials.map((t) => (
              <div
                key={t.id}
                className="p-7 sm:p-8 rounded-2xl bg-[#121217] border border-[#1E1E26] hover:border-[#2E2E3C] transition-colors flex flex-col justify-between"
              >
                <div>
                  <Quote className="w-7 h-7 text-[#C8102E] mb-4 opacity-75" />
                  <p className="text-sm sm:text-base text-[#D4D4D8] leading-[1.75] italic mb-8 font-normal">
                    "{t.text}"
                  </p>
                </div>

                <div className="flex items-center gap-3 pt-5 border-t border-[#1C1C24]">
                  {t.photoUrl ? (
                    <img
                      src={t.photoUrl}
                      alt={t.studentName}
                      className="w-10 h-10 rounded-full object-cover border border-[#262634]"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-[#181822] border border-[#262634] flex items-center justify-center text-[#94A3B8]">
                      <User className="w-5 h-5" />
                    </div>
                  )}
                  <div>
                    <h4 className="text-sm sm:text-base font-semibold text-white">{t.studentName}</h4>
                    {t.date && <span className="text-xs text-[#71717A] font-normal">{t.date}</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

