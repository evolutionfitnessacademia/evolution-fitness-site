import React from 'react';
import { Clock, CalendarCheck2, CheckCircle2, XCircle } from 'lucide-react';
import { OperatingHours } from '../../types';

interface ScheduleProps {
  hours: OperatingHours[];
}

export const Schedule: React.FC<ScheduleProps> = ({ hours }) => {
  // Sort by order
  const sortedHours = [...hours].sort((a, b) => a.order - b.order);

  // Helper to get current day index in Portuguese
  const getTodayKey = () => {
    const day = new Date().getDay(); // 0 = Sunday, 1 = Monday, etc.
    const map = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
    return map[day];
  };

  const todayKey = getTodayKey();

  return (
    <section id="horarios" className="py-24 sm:py-28 md:py-32 bg-[#0E0E12] border-t border-[#1A1A22]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#14141A] border border-[#22222D] text-[11px] sm:text-xs font-semibold text-[#D4D4D8] tracking-[0.08em] uppercase mb-4">
            <Clock className="w-3.5 h-3.5 text-[#C8102E]" />
            <span>Planeje Seus Treinos</span>
          </div>
          <h2 className="text-[1.875rem] sm:text-[2.25rem] lg:text-[2.625rem] font-bold text-white tracking-[-0.028em] font-display leading-[1.14] mb-4">
            Horários de Funcionamento
          </h2>
          <p className="text-base sm:text-[1.0625rem] text-[#A1A1AA] leading-[1.65] font-normal">
            Ampla flexibilidade de horários para você treinar com tranquilidade e constância no Centro de Três Rios.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Hours Table */}
          <div className="lg:col-span-8 rounded-2xl bg-[#121217] border border-[#1E1E26] overflow-hidden">
            <div className="p-6 sm:p-7 border-b border-[#1C1C24] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <CalendarCheck2 className="w-5 h-5 text-[#C8102E]" />
                <span className="font-semibold text-white font-display tracking-tight text-base sm:text-[1.125rem]">
                  Grade Semanal Completa
                </span>
              </div>
              <span className="text-xs text-[#71717A] font-normal">Horário oficial</span>
            </div>

            <div className="divide-y divide-[#1A1A22]">
              {sortedHours.map((item) => {
                const isToday = item.dayKey.toLowerCase() === todayKey;

                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between px-6 sm:px-8 py-4.5 transition-colors ${
                      isToday ? 'bg-[#181824]' : 'hover:bg-[#16161E]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className={`text-sm sm:text-[0.9375rem] font-medium ${isToday ? 'text-white font-semibold' : 'text-[#E2E8F0]'}`}>
                        {item.dayLabel}
                      </span>
                      {isToday && (
                        <span className="text-[10px] sm:text-[11px] uppercase font-semibold tracking-[0.06em] px-2.5 py-0.5 rounded-full bg-[#C8102E] text-white shadow-sm">
                          Hoje
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`text-sm sm:text-[0.9375rem] font-medium ${
                          item.isOpen ? 'text-[#CBD5E1]' : 'text-[#F87171]'
                        }`}
                      >
                        {item.hours}
                      </span>
                      {item.isOpen ? (
                        <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
                      ) : (
                        <XCircle className="w-4 h-4 text-[#F87171]" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Editorial Access Notice (No nested cards) */}
          <div className="lg:col-span-4 rounded-2xl bg-[#121217] border border-[#1E1E26] p-7 sm:p-9">
            <span className="text-[11px] sm:text-xs font-semibold text-[#C8102E] tracking-[0.08em] uppercase block mb-2 font-sans">
              Rotina & Flexibilidade
            </span>
            <h3 className="text-[1.25rem] sm:text-[1.375rem] font-semibold text-white font-display tracking-[-0.02em] mb-3">
              Acesso Livre aos Alunos
            </h3>
            <p className="text-sm sm:text-[0.9375rem] text-[#A1A1AA] leading-[1.6] mb-6 font-normal">
              Como aluno matriculado, você tem liberdade total para treinar no momento mais conveniente do seu dia, sem necessidade de agendamento prévio.
            </p>

            <div className="space-y-4 pt-5 border-t border-[#1C1C24]">
              <div>
                <strong className="text-sm text-white font-semibold block mb-0.5">Segunda a Sexta</strong>
                <p className="text-xs sm:text-[13px] text-[#A1A1AA] leading-[1.6]">
                  16 horas ininterruptas de atendimento (06:00 às 22:00), sempre com professores em sala.
                </p>
              </div>

              <div className="pt-3 border-t border-[#1A1A22]">
                <strong className="text-sm text-white font-semibold block mb-0.5">Sábados</strong>
                <p className="text-xs sm:text-[13px] text-[#A1A1AA] leading-[1.6]">
                  Das 08:00 às 13:00 para você não perder o ritmo no fim de semana.
                </p>
              </div>

              <div className="pt-3 border-t border-[#1A1A22]">
                <strong className="text-sm text-[#71717A] font-semibold block mb-0.5">Feriados</strong>
                <p className="text-xs text-[#71717A] leading-[1.6]">
                  Avisos e programações especiais são comunicados previamente no Instagram e recepção.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

