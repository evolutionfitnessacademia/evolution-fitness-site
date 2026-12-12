import React from 'react';
import { MessageCircle, Instagram, MapPin, Phone, Send, Clock } from 'lucide-react';
import { ContactInfo } from '../../types';

interface ContactProps {
  contact: ContactInfo;
}

export const Contact: React.FC<ContactProps> = ({ contact }) => {
  const whatsappUrl = `https://wa.me/${contact.whatsappNumber}`;

  return (
    <section id="contato" className="py-24 sm:py-28 md:py-32 bg-[#0E0E12] border-t border-[#1A1A22]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#14141A] border border-[#22222D] text-[11px] sm:text-xs font-semibold text-[#D4D4D8] tracking-[0.08em] uppercase mb-4">
            <Phone className="w-3.5 h-3.5 text-[#C8102E]" />
            <span>Canais Oficiais</span>
          </div>
          <h2 className="text-[1.875rem] sm:text-[2.25rem] lg:text-[2.625rem] font-bold text-white tracking-[-0.028em] font-display leading-[1.14] mb-4">
            Fale com a Evolution Fitness
          </h2>
          <p className="text-base sm:text-[1.0625rem] text-[#A1A1AA] leading-[1.65] font-normal">
            Estamos prontos para tirar suas dúvidas, apresentar nossos planos e agendar sua visita presencial à academia.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Primary Channel: WhatsApp Direct Communication (Editorial Lead) */}
          <div className="lg:col-span-7 rounded-2xl bg-[#121217] border border-[#242432] p-8 sm:p-10 lg:p-12 flex flex-col justify-between">
            <div>
              <span className="text-[11px] font-semibold text-[#C8102E] tracking-[0.08em] uppercase block mb-3 font-sans">
                Canal Principal
              </span>
              <h3 className="text-[1.5rem] sm:text-[1.75rem] lg:text-[2rem] font-bold text-white font-display tracking-[-0.025em] leading-[1.2] mb-3">
                Atendimento Direto & Informações
              </h3>
              <p className="text-sm sm:text-[0.9375rem] text-[#CBD5E1] leading-[1.65] font-normal mb-8">
                Tire suas dúvidas sobre mensalidades, planos, turmas de aulas coletivas ou agende um horário para conhecer os aparelhos e a equipe no Centro de Três Rios.
              </p>

              <div className="mb-8">
                <span className="text-[11px] text-[#71717A] uppercase tracking-[0.08em] block mb-1 font-sans">
                  Telefone / WhatsApp
                </span>
                <p className="text-2xl sm:text-3xl lg:text-[2.25rem] font-bold text-white tracking-tight font-display">
                  {contact.phoneDisplay}
                </p>
              </div>
            </div>

            <div className="pt-6 border-t border-[#1C1C24] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <a
                id="contact-card-whatsapp"
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-[#C8102E] hover:bg-[#A60D24] text-white px-7 py-3.5 sm:py-4 rounded-xl font-semibold text-[14px] sm:text-[15px] tracking-[0.01em] transition-all shadow-md active:scale-[0.98]"
              >
                <MessageCircle className="w-5 h-5" />
                <span>Conversar no WhatsApp</span>
                <Send className="w-3.5 h-3.5 ml-1" />
              </a>
              <span className="text-xs text-[#71717A]">Resposta rápida pela recepção</span>
            </div>
          </div>

          {/* Complementary Channels: Instagram & In-Person Reception */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            {/* Instagram Profile */}
            <a
              id="contact-card-instagram"
              href={contact.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-7 sm:p-8 rounded-2xl bg-[#121217] border border-[#1E1E26] hover:border-[#2E2E3C] transition-all group flex-1 flex flex-col justify-between"
            >
              <div>
                <span className="text-[11px] font-semibold text-[#71717A] tracking-[0.08em] uppercase block mb-1 font-sans">
                  Rede Social Oficial
                </span>
                <h4 className="text-[1.125rem] sm:text-[1.25rem] font-semibold text-white font-display tracking-[-0.02em] mb-2">
                  Instagram
                </h4>
                <p className="text-xs sm:text-sm text-[#A1A1AA] leading-[1.6] mb-4">
                  Acompanhe os bastidores dos treinos, dicas de execução e comunicados oficiais.
                </p>
                <p className="text-base sm:text-lg font-bold text-white font-display">
                  {contact.instagramHandle}
                </p>
              </div>
              <div className="pt-4 mt-4 border-t border-[#1C1C24] flex items-center justify-between text-xs sm:text-sm font-semibold text-[#C8102E]">
                <span>Acessar perfil</span>
                <Send className="w-3.5 h-3.5" />
              </div>
            </a>

            {/* In-Person Reception & Location */}
            <div className="p-7 sm:p-8 rounded-2xl bg-[#121217] border border-[#1E1E26] flex-1 flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-semibold text-[#71717A] tracking-[0.08em] uppercase block mb-1 font-sans">
                  Atendimento Presencial
                </span>
                <h4 className="text-[1.125rem] sm:text-[1.25rem] font-semibold text-white font-display tracking-[-0.02em] mb-2">
                  Recepção da Academia
                </h4>
                <p className="text-xs sm:text-sm text-[#CBD5E1] leading-[1.6] mb-1 font-medium">
                  {contact.address}
                </p>
                <p className="text-xs text-[#71717A] mb-4 font-normal">
                  {contact.cityState} • CEP {contact.zipCode}
                </p>
              </div>
              <div className="pt-4 border-t border-[#1C1C24] flex items-center gap-2 text-xs text-[#A1A1AA]">
                <Clock className="w-3.5 h-3.5 text-[#C8102E] shrink-0" />
                <span>Seg–Sex: 06h às 22h | Sáb: 08h às 13h</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

