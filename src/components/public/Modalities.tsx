import React from 'react';
import { Clock, MessageCircle, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { Modality, ContactInfo } from '../../types';

interface ModalitiesProps {
  modalities: Modality[];
  contact: ContactInfo;
}

export const Modalities: React.FC<ModalitiesProps> = ({ modalities, contact }) => {
  // Sort by order and filter only active modalities
  const activeModalities = [...modalities]
    .filter((m) => m.isActive)
    .sort((a, b) => a.order - b.order);

  // Separate Musculação as flagship if present
  const musculacao = activeModalities.find((m) => m.name.toLowerCase().includes('musculação'));
  const otherModalities = activeModalities.filter((m) => m !== musculacao);

  const whatsappUrl = `https://wa.me/${contact.whatsappNumber}?text=${encodeURIComponent(
    'Olá! Gostaria de mais informações sobre as modalidades da Academia Evolution Fitness.'
  )}`;

  return (
    <section id="modalidades" className="py-24 sm:py-28 md:py-32 bg-[#0E0E12] border-t border-[#1A1A22]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 sm:mb-16">
          <div className="max-w-2xl">
            <span className="text-[11px] sm:text-xs font-semibold text-[#C8102E] tracking-[0.08em] uppercase block mb-3 font-sans">
              Modalidades e Treinos
            </span>
            <h2 className="text-[1.875rem] sm:text-[2.25rem] lg:text-[2.625rem] font-bold text-white tracking-[-0.028em] font-display leading-[1.14] mb-4">
              Encontre o treino ideal para a sua evolução
            </h2>
            <p className="text-base sm:text-[1.0625rem] text-[#A1A1AA] leading-[1.65] font-normal">
              Da musculação focada às aulas coletivas dinâmicas, cada modalidade conta com a orientação atenta dos nossos profissionais.
            </p>
          </div>

          <a
            id="modalities-whatsapp-top-btn"
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 bg-[#14141A] hover:bg-[#1A1A22] text-white border border-[#22222D] hover:border-[#2E2E3C] px-5 py-3 rounded-xl text-[14px] font-semibold tracking-[0.01em] transition-all self-start md:self-auto shrink-0"
          >
            <MessageCircle className="w-4 h-4 text-[#C8102E]" />
            <span>Consultar Turmas no WhatsApp</span>
          </a>
        </div>

        {/* Flagship Feature: Musculação */}
        {musculacao && (
          <div className="mb-10 rounded-2xl bg-[#121217] border border-[#262634] p-8 sm:p-10 lg:p-12 relative overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7">
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-[11px] font-semibold text-[#C8102E] uppercase tracking-[0.08em] font-sans">
                    Modalidade Principal
                  </span>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]"></span>
                  <span className="text-xs text-[#10B981] font-medium">Livre Acesso com Instrutores</span>
                </div>
                <h3 className="text-[1.5rem] sm:text-[1.75rem] lg:text-[2rem] font-bold text-white font-display tracking-[-0.025em] leading-[1.2] mb-4">
                  {musculacao.name}
                </h3>
                <p className="text-base sm:text-[1.0625rem] text-[#CBD5E1] leading-[1.65] font-normal mb-6 max-w-2xl">
                  {musculacao.description}
                </p>
                <div className="flex flex-wrap items-center gap-6 pt-6 border-t border-[#1C1C24] text-xs sm:text-sm text-[#A1A1AA]">
                  <div>
                    <strong className="text-white font-semibold text-sm block">Presença em Sala</strong>
                    Orientação contínua de postura
                  </div>
                  <div className="hidden sm:block w-[1px] h-8 bg-[#1F1F2A]"></div>
                  <div>
                    <strong className="text-white font-semibold text-sm block">Treino Personalizado</strong>
                    Ajustado para o seu objetivo
                  </div>
                  <div className="hidden sm:block w-[1px] h-8 bg-[#1F1F2A]"></div>
                  <div>
                    <strong className="text-white font-semibold text-sm block">Horário Livre</strong>
                    06:00 às 22:00 de seg a sex
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col justify-center items-start lg:items-end">
                <a
                  href={`https://wa.me/${contact.whatsappNumber}?text=${encodeURIComponent(
                    `Olá! Gostaria de saber mais sobre a Musculação e agendar um horário na Academia Evolution Fitness.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#C8102E] hover:bg-[#A60D24] text-white px-7 py-3.5 sm:py-4 rounded-xl text-[14px] sm:text-[15px] font-semibold tracking-[0.01em] transition-all shadow-md active:scale-[0.98]"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Começar na Musculação</span>
                  <ArrowUpRight className="w-4 h-4 ml-0.5" />
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Group Classes & Specialized Modalities Grid */}
        <div>
          <div className="mb-6">
            <span className="text-[11px] sm:text-xs font-semibold text-[#71717A] tracking-[0.08em] uppercase block font-sans">
              Aulas Coletivas & Específicas
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {otherModalities.map((item) => (
              <div
                key={item.id}
                className={`flex flex-col justify-between rounded-2xl p-7 sm:p-8 border transition-all ${
                  item.isReturningSoon
                    ? 'bg-[#101014] border-[#1E1E26] opacity-90'
                    : 'bg-[#121217] border-[#1E1E26] hover:border-[#2E2E3C]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <h4 className="text-[1.125rem] sm:text-[1.25rem] font-semibold text-white font-display tracking-[-0.02em]">
                      {item.name}
                    </h4>
                    {item.isReturningSoon ? (
                      <span className="inline-flex items-center gap-1 bg-[#D4AF37]/10 border border-[#D4AF37]/30 text-[#D4AF37] text-xs font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap">
                        <Clock className="w-3 h-3" />
                        <span>Em Breve</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#10B981] bg-[#10B981]/10 border border-[#10B981]/20 px-2.5 py-0.5 rounded-full">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Ativa</span>
                      </span>
                    )}
                  </div>

                  <p className="text-sm sm:text-[0.9375rem] text-[#A1A1AA] leading-[1.6] mb-6 font-normal">
                    {item.description}
                  </p>
                </div>

                {item.isReturningSoon ? (
                  <div className="pt-4 border-t border-[#1C1C24] text-xs text-[#71717A] flex items-center justify-between">
                    <span>Grade em planejamento</span>
                    <span className="text-[#D4AF37] font-semibold">Aguarde novidades</span>
                  </div>
                ) : (
                  <div className="pt-4 border-t border-[#1C1C24] flex items-center justify-between text-xs sm:text-[13px] text-[#71717A]">
                    <span>Aulas em grupo</span>
                    <a
                      href={`https://wa.me/${contact.whatsappNumber}?text=${encodeURIComponent(
                        `Olá! Gostaria de saber os horários e vagas da modalidade ${item.name}.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#C8102E] hover:text-[#E6193C] font-semibold inline-flex items-center gap-1 transition-colors text-[13px]"
                    >
                      <span>Consultar turmas</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

