import React, { useState } from 'react';
import { MapPin, Navigation, Copy, Check, ExternalLink } from 'lucide-react';
import { ContactInfo } from '../../types';

interface LocationProps {
  contact: ContactInfo;
}

export const Location: React.FC<LocationProps> = ({ contact }) => {
  const [copied, setCopied] = useState(false);

  const fullAddress = `${contact.address}, ${contact.cityState}, CEP: ${contact.zipCode}`;

  const handleCopyAddress = () => {
    navigator.clipboard.writeText(fullAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const mapEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(
    `${contact.address}, ${contact.cityState}`
  )}&t=&z=16&ie=UTF8&iwloc=&output=embed`;

  return (
    <section id="localizacao" className="py-24 sm:py-28 md:py-32 bg-[#0B0B0E] border-t border-[#1A1A22]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#14141A] border border-[#22222D] text-[11px] sm:text-xs font-semibold text-[#D4D4D8] tracking-[0.08em] uppercase mb-4">
            <MapPin className="w-3.5 h-3.5 text-[#C8102E]" />
            <span>Fácil Acesso</span>
          </div>
          <h2 className="text-[1.875rem] sm:text-[2.25rem] lg:text-[2.625rem] font-bold text-white tracking-[-0.028em] font-display leading-[1.14] mb-4">
            Nossa Localização em Três Rios
          </h2>
          <p className="text-base sm:text-[1.0625rem] text-[#A1A1AA] leading-[1.65] font-normal">
            Localizada em ponto estratégico e central para sua comodidade e segurança na rotina diária.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Address & Navigation Action Card */}
          <div className="lg:col-span-5 rounded-2xl bg-[#121217] border border-[#1E1E26] p-7 sm:p-9 flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-[#181822] border border-[#242432] flex items-center justify-center mb-6 text-[#C8102E]">
                <MapPin className="w-6 h-6" />
              </div>

              <h3 className="text-[1.25rem] sm:text-[1.375rem] font-semibold text-white font-display tracking-[-0.02em] mb-3">
                {contact.studioName}
              </h3>

              <div className="space-y-1.5 text-sm text-[#CBD5E1] mb-6 font-normal">
                <p className="font-semibold text-white text-base sm:text-[1.0625rem]">{contact.address}</p>
                <p className="text-sm text-[#A1A1AA]">{contact.cityState}</p>
                <p className="text-xs text-[#71717A]">CEP: {contact.zipCode}</p>
              </div>

              <button
                id="location-copy-address-btn"
                onClick={handleCopyAddress}
                className="inline-flex items-center gap-2 text-xs font-semibold text-[#CBD5E1] hover:text-white bg-[#16161D] border border-[#22222D] hover:border-[#2E2E3C] px-4 py-2.5 rounded-lg transition-colors cursor-pointer mb-8"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-[#10B981]" />
                    <span className="text-[#10B981]">Endereço copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-[#71717A]" />
                    <span>Copiar endereço completo</span>
                  </>
                )}
              </button>
            </div>

            <div className="space-y-3 pt-6 border-t border-[#1C1C24]">
              <a
                id="location-how-to-arrive-btn"
                href={contact.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2.5 bg-[#C8102E] hover:bg-[#A60D24] text-white px-7 py-3.5 sm:py-4 rounded-xl font-semibold text-[14px] sm:text-[15px] tracking-[0.01em] transition-all shadow-md active:scale-[0.98]"
              >
                <Navigation className="w-4 h-4" />
                <span>Como Chegar</span>
              </a>

              <a
                id="location-open-maps-btn"
                href={contact.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 bg-[#14141A] hover:bg-[#1A1A22] text-[#CBD5E1] hover:text-white border border-[#22222D] hover:border-[#2E2E3C] px-5 py-3 rounded-xl text-xs sm:text-sm font-semibold transition-all"
              >
                <span>Abrir no Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#71717A]" />
              </a>
            </div>
          </div>

          {/* Interactive Map Embed */}
          <div className="lg:col-span-7 rounded-2xl bg-[#121217] border border-[#1E1E26] overflow-hidden min-h-[360px] relative">
            <iframe
              title="Mapa Academia Evolution Fitness"
              src={mapEmbedUrl}
              className="w-full h-full min-h-[380px] border-0 grayscale-[25%] contrast-[1.05]"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </div>
    </section>
  );
};

