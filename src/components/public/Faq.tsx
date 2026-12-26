import React, { useState } from 'react';
import { HelpCircle, ChevronDown } from 'lucide-react';

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'Quais são os horários de funcionamento da Evolution Fitness?',
    answer:
      'Funcionamos de segunda a sexta-feira, das 06:00 às 22:00, e aos sábados, das 08:00 às 13:00. Aos domingos a academia permanece fechada.',
  },
  {
    question: 'A academia aceita Wellhub (Gympass) e TotalPass?',
    answer:
      'Sim, aceitamos planos Wellhub e TotalPass. Para confirmar os detalhes de elegibilidade da sua categoria e modalidades inclusas, entre em contato conosco pelo WhatsApp: +55 24 98143-3386.',
  },
  {
    question: 'Quais modalidades estão disponíveis na academia?',
    answer:
      'Oferecemos Musculação e aulas coletivas de GAP, Spinning, Circuito, Funcional e Jump, além de atendimento especializado em Reabilitação Cardíaca e Grupos Especiais.',
  },
  {
    question: 'A academia possui vestiários e chuveiros?',
    answer:
      'Sim, contamos com banheiros, vestiários com chuveiros e Wi-Fi gratuito para maior conforto dos nossos alunos antes e depois dos treinos.',
  },
  {
    question: 'Vocês oferecem acompanhamento para iniciantes, idosos ou reabilitação cardíaca?',
    answer:
      'Sim! Temos mais de 10 anos de tradição em Três Rios com acompanhamento humano e orientação profissional adaptada para diferentes idades, iniciantes, grupos especiais e reabilitação cardíaca.',
  },
  {
    question: 'Como faço para agendar uma visita ou tirar dúvidas sobre planos?',
    answer:
      'Você pode falar diretamente com nossa equipe pelo WhatsApp no número +55 24 98143-3386 ou visitar a academia na Rua Doutor Valmir Peçanha, 50, em Três Rios – RJ.',
  },
];

export const Faq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="perguntas-frequentes" className="py-24 sm:py-28 md:py-32 bg-[#0B0B0E] border-t border-[#1A1A22]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#14141A] border border-[#22222D] text-[11px] sm:text-xs font-semibold text-[#D4D4D8] tracking-[0.08em] uppercase mb-4">
            <HelpCircle className="w-3.5 h-3.5 text-[#C8102E]" />
            <span>Tire Suas Dúvidas</span>
          </div>
          <h2 className="text-[1.875rem] sm:text-[2.25rem] lg:text-[2.625rem] font-bold text-white tracking-[-0.028em] font-display leading-[1.14] mb-4">
            Perguntas frequentes
          </h2>
          <p className="text-base sm:text-[1.0625rem] text-[#A1A1AA] leading-[1.65] font-normal">
            Horários, planos parceiros, modalidades e estrutura da Evolution Fitness em Três Rios.
          </p>
        </div>

        <div className="max-w-4xl rounded-2xl bg-[#121217] border border-[#1E1E26] overflow-hidden divide-y divide-[#1A1A22]">
          {FAQ_ITEMS.map((item, index) => {
            const isOpen = openIndex === index;
            return (
              <div key={item.question}>
                <h3>
                  <button
                    type="button"
                    id={`faq-button-${index}`}
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${index}`}
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                    className="w-full flex items-center justify-between gap-4 text-left px-6 sm:px-8 py-5 sm:py-6 transition-colors hover:bg-[#16161E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C8102E] focus-visible:ring-inset"
                  >
                    <span
                      className={`text-[0.9375rem] sm:text-base font-semibold font-display tracking-tight ${
                        isOpen ? 'text-white' : 'text-[#E2E8F0]'
                      }`}
                    >
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`w-5 h-5 shrink-0 text-[#C8102E] transition-transform duration-300 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </h3>
                <div
                  id={`faq-panel-${index}`}
                  role="region"
                  aria-labelledby={`faq-button-${index}`}
                  hidden={!isOpen}
                  className="px-6 sm:px-8 pb-6 sm:pb-7"
                >
                  <p className="text-sm sm:text-[0.9375rem] text-[#A1A1AA] leading-[1.7] font-normal max-w-3xl">
                    {item.answer}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
