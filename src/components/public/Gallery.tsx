import React, { useState } from 'react';
import { Camera, X, Image as ImageIcon, MapPin, MessageCircle, ArrowRight } from 'lucide-react';
import { GalleryPhoto, ContactInfo } from '../../types';

interface GalleryProps {
  gallery: GalleryPhoto[];
  contact: ContactInfo;
}

export const Gallery: React.FC<GalleryProps> = ({ gallery, contact }) => {
  const [selectedPhoto, setSelectedPhoto] = useState<GalleryPhoto | null>(null);

  // Filter active photos and order them
  const activePhotos = [...gallery]
    .filter((photo) => photo.isActive)
    .sort((a, b) => a.order - b.order);

  const whatsappUrl = `https://wa.me/${contact.whatsappNumber}?text=${encodeURIComponent(
    'Olá! Gostaria de agendar uma visita para conhecer o espaço da Academia Evolution Fitness.'
  )}`;

  return (
    <section id="fotos" className="py-24 sm:py-28 md:py-32 bg-[#0B0B0E] border-t border-[#1A1A22]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="max-w-3xl mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#14141A] border border-[#22222D] text-[11px] sm:text-xs font-semibold text-[#D4D4D8] tracking-[0.08em] uppercase mb-4">
            <Camera className="w-3.5 h-3.5 text-[#C8102E]" />
            <span>Estrutura e Ambiente</span>
          </div>
          <h2 className="text-[1.875rem] sm:text-[2.25rem] lg:text-[2.625rem] font-bold text-white tracking-[-0.028em] font-display leading-[1.14] mb-4">
            Galeria da Nossa Academia
          </h2>
          <p className="text-base sm:text-[1.0625rem] text-[#A1A1AA] leading-[1.65] font-normal">
            Conheça a estrutura planejada para o seu conforto, segurança postural e evolução diária no Centro de Três Rios.
          </p>
        </div>

        {/* When photo archive is updating: Authentic Editorial Invitation (No AI placeholder box) */}
        {activePhotos.length === 0 ? (
          <div className="rounded-2xl bg-[#121217] border border-[#1E1E26] p-8 sm:p-10 lg:p-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-7">
                <span className="text-[11px] sm:text-xs font-semibold text-[#C8102E] tracking-[0.08em] uppercase block mb-2 font-sans">
                  Visita Presencial
                </span>
                <h3 className="text-[1.375rem] sm:text-[1.5rem] lg:text-[1.625rem] font-semibold text-white font-display tracking-[-0.02em] leading-[1.25] mb-4">
                  Conheça o nosso espaço no Centro de Três Rios
                </h3>
                <p className="text-base sm:text-[1.0625rem] text-[#CBD5E1] leading-[1.65] font-normal mb-4">
                  Nossas instalações foram preparadas para oferecer treinos seguros, boa circulação de ar e equipamentos selecionados para preservar sua biomecânica.
                </p>
                <p className="text-sm sm:text-[0.9375rem] text-[#94A3B8] leading-[1.65] font-normal">
                  Convidamos você a conhecer o salão presencialmente na <strong className="text-white font-semibold">Rua Doutor Valmir Peçanha, 50</strong>. Nossa equipe está sempre à disposição para apresentar os ambientes e tirar todas as suas dúvidas.
                </p>
              </div>

              <div className="lg:col-span-5 flex flex-col gap-3.5 pt-6 lg:pt-0 border-t lg:border-t-0 lg:border-l border-[#1C1C24] lg:pl-10">
                <div className="text-xs text-[#71717A] mb-1">
                  Atendimento presencial durante todo o expediente
                </div>

                <a
                  id="gallery-whatsapp-visit-btn"
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 bg-[#C8102E] hover:bg-[#A60D24] text-white px-7 py-3.5 sm:py-4 rounded-xl text-[14px] sm:text-[15px] font-semibold tracking-[0.01em] transition-all shadow-md active:scale-[0.98]"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Agendar Visita no WhatsApp</span>
                  <ArrowRight className="w-3.5 h-3.5 ml-0.5" />
                </a>

                <a
                  id="gallery-view-location-btn"
                  href={contact.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 bg-[#16161E] hover:bg-[#1C1C26] text-[#CBD5E1] hover:text-white border border-[#262634] px-6 py-3.5 rounded-xl text-xs sm:text-sm font-semibold tracking-[0.01em] transition-all"
                >
                  <MapPin className="w-4 h-4 text-[#C8102E]" />
                  <span>Ver Endereço no Mapa</span>
                </a>
              </div>
            </div>
          </div>
        ) : (
          /* Real Photos Grid */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
            {activePhotos.map((photo) => (
              <div
                key={photo.id}
                onClick={() => setSelectedPhoto(photo)}
                className="group relative rounded-2xl overflow-hidden bg-[#121217] border border-[#1E1E26] cursor-pointer aspect-4/3 transition-all hover:border-[#C8102E]/60"
              >
                <img
                  src={photo.imageUrl}
                  alt={photo.altText || photo.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-6">
                  <h4 className="text-white font-semibold text-[1.0625rem] font-display tracking-[-0.015em]">{photo.title}</h4>
                  {photo.description && (
                    <p className="text-xs sm:text-sm text-[#CBD5E1] line-clamp-2 mt-1 font-normal leading-[1.5]">{photo.description}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      {selectedPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 backdrop-blur-sm"
          onClick={() => setSelectedPhoto(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-[#14141B] rounded-2xl border border-[#2B2B38] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedPhoto(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-black/60 hover:bg-black text-white z-10 cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>

            <img
              src={selectedPhoto.imageUrl}
              alt={selectedPhoto.altText || selectedPhoto.title}
              className="w-full max-h-[75vh] object-contain bg-black"
            />

            <div className="p-6">
              <h3 className="text-lg sm:text-xl font-semibold text-white font-display tracking-tight">{selectedPhoto.title}</h3>
              {selectedPhoto.description && (
                <p className="text-sm text-[#94A3B8] mt-1 font-normal leading-relaxed">{selectedPhoto.description}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

