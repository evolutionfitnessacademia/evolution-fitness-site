import React from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { ContactInfo } from '../../types';

interface PhilosophyProps {
  contact: ContactInfo;
}

export const Philosophy: React.FC<PhilosophyProps> = ({ contact }) => {
  const whatsappUrl = `https://wa.me/${contact.whatsappNumber}?text=${encodeURIComponent(
    'Olá! Gostaria de agendar uma visita e conhecer o acompanhamento da Academia Evolution Fitness.'
  )}`;

  return (
    <section id="acompanhamento" className="py-24 sm:py-28 md:py-32 bg-[#0B0B0E] border-t border-[#1A1A22]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Column: Core Message & Human Philosophy */}
          <div className="lg:col-span-6">
            <span className="text-[11px] sm:text-xs font-semibold text-[#C8102E] tracking-[0.08em] uppercase block mb-3 font-sans">
              Acompanhamento Próximo • Três Rios
            </span>

            <h2 className="text-[1.875rem] sm:text-[2.25rem] lg:text-[2.625rem] font-bold text-white tracking-[-0.028em] font-display leading-[1.14] mb-6">
              Aqui, você é chamado pelo nome e nunca treina desamparado
            </h2>

            <p className="text-base sm:text-[1.0625rem] text-[#CBD5E1] leading-[1.65] mb-5 font-normal">
              A maioria das pessoas desiste da academia não por falta de vontade, mas pela sensação de estar perdida ou invisível em salões lotados. Na Evolution Fitness, entendemos que o maior incentivo para a constância é saber exatamente o que fazer e ter com quem contar.
            </p>

            <p className="text-[0.9375rem] sm:text-base text-[#94A3B8] leading-[1.65] mb-8 font-normal">
              Nossos professores circulam ativamente pelo salão de musculação. Se a postura estiver desalinhada ou a carga inadequada, nós orientamos com gentileza e respeito à sua integridade física.
            </p>

            <a
              id="philosophy-whatsapp-cta"
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2.5 bg-[#C8102E] hover:bg-[#A60D24] text-white px-7 py-3.5 sm:py-4 rounded-xl font-semibold text-[14px] sm:text-[15px] tracking-[0.01em] transition-all shadow-md active:scale-[0.98]"
            >
              <MessageCircle className="w-5 h-5" />
              <span>Conhecer o Acompanhamento</span>
              <ArrowRight className="w-4 h-4 ml-0.5" />
            </a>
          </div>

          {/* Right Column: How it happens in practice (Editorial Stages, No AI Cards) */}
          <div className="lg:col-span-6">
            <div className="border border-[#1E1E26] rounded-2xl p-7 sm:p-9 bg-[#101015]">
              <div className="pb-5 mb-6 border-b border-[#1A1A22]">
                <span className="text-[11px] sm:text-xs font-semibold text-[#71717A] tracking-[0.08em] uppercase block mb-1 font-sans">
                  Na Prática
                </span>
                <h3 className="text-[1.25rem] sm:text-[1.375rem] font-semibold text-white font-display tracking-[-0.02em]">
                  Como funciona o seu acompanhamento
                </h3>
              </div>

              <div className="space-y-6 sm:space-y-7">
                <div className="flex items-start gap-4">
                  <span className="text-xs font-bold text-[#C8102E] font-sans tracking-widest pt-1">
                    01
                  </span>
                  <div>
                    <h4 className="text-[1.0625rem] font-semibold text-white font-display tracking-[-0.015em] mb-1">
                      Chegada e Boas-Vindas
                    </h4>
                    <p className="text-sm sm:text-[0.9375rem] text-[#A1A1AA] leading-[1.6] font-normal">
                      Conversamos sobre seu histórico de saúde, lesões prévias e objetivos reais, apresentando os espaços da academia com calma.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <span className="text-xs font-bold text-[#C8102E] font-sans tracking-widest pt-1">
                    02
                  </span>
                  <div>
                    <h4 className="text-[1.0625rem] font-semibold text-white font-display tracking-[-0.015em] mb-1">
                      Prescrição Sob Medida
                    </h4>
                    <p className="text-sm sm:text-[0.9375rem] text-[#A1A1AA] leading-[1.6] font-normal">
                      Seu programa de treino é estruturado para a sua rotina e dias disponíveis, evitando excessos e respeitando a biomecânica.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <span className="text-xs font-bold text-[#C8102E] font-sans tracking-widest pt-1">
                    03
                  </span>
                  <div>
                    <h4 className="text-[1.0625rem] font-semibold text-white font-display tracking-[-0.015em] mb-1">
                      Correção Postural em Sala
                    </h4>
                    <p className="text-sm sm:text-[0.9375rem] text-[#A1A1AA] leading-[1.6] font-normal">
                      Durante todo o seu treino, instrutores estão por perto para ajustar aparelhos, demonstrar pegadas e prevenir lesões.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <span className="text-xs font-bold text-[#C8102E] font-sans tracking-widest pt-1">
                    04
                  </span>
                  <div>
                    <h4 className="text-[1.0625rem] font-semibold text-white font-display tracking-[-0.015em] mb-1">
                      Progressão Saudável
                    </h4>
                    <p className="text-sm sm:text-[0.9375rem] text-[#A1A1AA] leading-[1.6] font-normal">
                      Conforme você ganha força e condicionamento, os exercícios são atualizados para manter o estímulo constante e seguro.
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-6 mt-6 border-t border-[#1A1A22] flex items-center justify-between text-xs sm:text-[13px] text-[#71717A]">
                <span>Salão de musculação com professores</span>
                <span className="text-[#A1A1AA]">Segunda a Sexta • 06h às 22h</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

