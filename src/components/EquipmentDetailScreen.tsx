import React, { useState } from 'react';
import { EquipmentItem, Lang } from '../types';
import { copy } from '../i18n/translations';
import { EquipmentImage } from './EquipmentImage';

interface EquipmentDetailScreenProps {
  lang: Lang;
  item: EquipmentItem;
  onBack: () => void;
  onAddToCart: (item: EquipmentItem, quantity: number) => void;
}

export const EquipmentDetailScreen: React.FC<EquipmentDetailScreenProps> = ({
  lang,
  item,
  onBack,
  onAddToCart,
}) => {
  const t = copy[lang];
  const [selectedDay, setSelectedDay] = useState<number | null>(12);
  const [qty, setQty] = useState(1);

  const maxAllowed = Math.max(1, Math.min(item.available, item.rules.maxPerBooking));
  const weekdays =
    lang === 'BM'
      ? ['Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab', 'Aha']
      : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const days = Array.from({ length: 31 }, (_, i) => i + 1);
  const selectedDayQty = selectedDay ? item.decemberAvailability[selectedDay] ?? 0 : null;

  const highThreshold = Math.ceil(item.total * 0.5);

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-4 pb-28 space-y-5">
      {/* Sub-header back bar */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          aria-label={t.backBtn}
          className="flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl text-primary hover:bg-surface-container active:scale-[0.98] transition-all"
        >
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <h1 className="font-display text-xl text-primary font-bold tracking-tight">
          {t.detailTitle}
        </h1>
      </div>

      {/* Responsive 2-column split on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Hero + Specs + Loan Rules */}
        <div className="lg:col-span-6 space-y-5">
          {/* Hero Frosted Glass Card */}
          <section className="glass-card rounded-xl p-4 flex flex-col gap-4">
            <div className="relative overflow-hidden rounded-xl">
              <EquipmentImage
                src={item.imageUrl}
                alt={item.imageAlt}
                icon={item.icon}
                className="w-full h-52 sm:h-60 rounded-xl"
              />
              <div className="absolute top-3 right-3 bg-surface-container-lowest/90 backdrop-blur-md text-success px-3 py-1.5 rounded-lg shadow-sm flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px]">check_circle</span>
                <span className="text-xs font-semibold tabular-nums">
                  {t.availableLabel}: {item.available} / {item.total} unit
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-1.5 text-text-secondary text-sm font-medium">
                <span className="material-symbols-outlined text-[18px] text-primary">location_on</span>
                <span>
                  {item.unit} · {lang === 'BM' ? `Kategori ${item.category}` : `Category ${item.category}`}
                </span>
              </div>
              <h2 className="font-display text-2xl font-bold text-on-surface">
                {lang === 'BM' ? item.nameBM : item.nameEN}
              </h2>
            </div>
          </section>

          {/* Spesifikasi */}
          <section className="glass-card rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">tune</span>
              <h3 className="font-display text-lg font-semibold text-on-surface">{t.specsTitle}</h3>
            </div>
            <ul className="space-y-2">
              {item.specs.map((spec, idx) => (
                <li
                  key={idx}
                  className="flex items-center gap-3 p-3 rounded-lg bg-surface-container-low/75"
                >
                  <div className="w-9 h-9 rounded-lg bg-primary-fixed flex items-center justify-center text-primary shrink-0">
                    <span className="material-symbols-outlined text-[20px]">{spec.icon}</span>
                  </div>
                  <span className="text-sm sm:text-base text-on-surface font-medium">
                    {lang === 'BM' ? spec.labelBM : spec.labelEN}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {/* Peraturan Pinjaman */}
          <section className="glass-card rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">gavel</span>
              <h3 className="font-display text-lg font-semibold text-on-surface">{t.rulesTitle}</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="flex items-start gap-3 p-3 rounded-lg bg-surface-container-low/75">
                <span className="material-symbols-outlined text-[20px] text-primary mt-0.5">schedule</span>
                <div className="flex flex-col">
                  <span className="text-xs font-semibold text-text-secondary">{t.durationLimit}</span>
                  <span className="text-sm text-on-surface font-medium tabular-nums">
                    {lang === 'BM' ? `Maksimum ${item.rules.maxDays}` : `Max ${item.rules.maxDays}`}{' '}
                    {t.daysUnit}
                  </span>
                </div>
              </div>

              <div
                className={`flex items-start gap-3 p-3 rounded-lg ${
                  item.rules.requiresAdvisor ? 'bg-warning/10' : 'bg-surface-container-low/75'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[20px] mt-0.5 ${
                    item.rules.requiresAdvisor ? 'text-warning' : 'text-success'
                  }`}
                >
                  verified_user
                </span>
                <div className="flex flex-col">
                  <span
                    className={`text-xs font-semibold ${
                      item.rules.requiresAdvisor ? 'text-warning' : 'text-text-secondary'
                    }`}
                  >
                    {t.advisorEndorsement}
                  </span>
                  <span className="text-sm text-on-surface font-medium">
                    {item.rules.requiresAdvisor
                      ? `${t.requiredLabel} (${item.category})`
                      : t.notRequiredLabel}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-lg bg-surface-container-low/75">
                <span
                  className={`material-symbols-outlined text-[20px] mt-0.5 ${
                    item.rules.requiresSpecialApproval ? 'text-warning' : 'text-success'
                  }`}
                >
                  {item.rules.requiresSpecialApproval ? 'policy' : 'check_circle'}
                </span>
                <div className="flex flex-col">
                  <span className="text-xs font-semibold text-text-secondary">
                    {t.specialApprovalRule}
                  </span>
                  <span className="text-sm text-on-surface font-medium">
                    {item.rules.requiresSpecialApproval ? t.requiredLabel : t.notRequiredLabel}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-lg bg-surface-container-low/75">
                <span className="material-symbols-outlined text-[20px] text-primary mt-0.5">
                  hourglass_top
                </span>
                <div className="flex flex-col">
                  <span className="text-xs font-semibold text-text-secondary">{t.leadTime}</span>
                  <span className="text-sm text-on-surface font-medium tabular-nums">
                    {t.hoursMinPrefix} {item.rules.leadTimeHours} {t.hoursUnit}
                  </span>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Interactive December 2026 Availability Calendar */}
        <section className="lg:col-span-6 glass-card rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">calendar_month</span>
            <h3 className="font-display text-lg font-semibold text-on-surface">{t.calendarTitle}</h3>
          </div>

          {/* Explicit Legend */}
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-on-surface-variant">
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-3 h-3 rounded bg-success/25 border border-success" />
              {lang === 'BM' ? `≥${highThreshold} unit (Banyak)` : `≥${highThreshold} units (Good)`}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-3 h-3 rounded bg-warning/25 border border-warning" />
              {lang === 'BM' ? `1–${highThreshold - 1} unit (Terhad)` : `1–${highThreshold - 1} units (Low)`}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-3 h-3 rounded bg-danger/25 border border-danger" />
              {lang === 'BM' ? '0 unit (Penuh)' : '0 units (Full)'}
            </span>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-semibold text-text-secondary">
            {weekdays.map((w) => (
              <div key={w}>{w}</div>
            ))}
          </div>

          {/* Dec 2026 starts on Tuesday -> 1 empty Monday cell */}
          <div className="grid grid-cols-7 gap-1.5 tabular-nums">
            <div className="min-h-[46px]" />
            {days.map((day) => {
              const dayQty = item.decemberAvailability[day] ?? 0;
              const isSelected = selectedDay === day;

              let colorClasses = '';
              if (dayQty >= highThreshold) {
                colorClasses = 'bg-success/15 text-success hover:bg-success/25';
              } else if (dayQty >= 1) {
                colorClasses = 'bg-warning/15 text-warning hover:bg-warning/25';
              } else {
                colorClasses = 'bg-danger/15 text-danger opacity-80';
              }

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`min-h-[46px] rounded-lg flex flex-col items-center justify-center p-1 transition-all duration-150 ${colorClasses} ${
                    isSelected ? 'ring-2 ring-primary shadow-sm' : ''
                  }`}
                >
                  <span className="text-sm font-semibold leading-none">{day}</span>
                  <span className="text-[11px] font-medium leading-none mt-1">{dayQty}</span>
                </button>
              );
            })}
          </div>

          {/* Selected Date Info */}
          <div className="flex items-center justify-between p-3.5 rounded-lg bg-primary-fixed/55 text-primary text-sm font-medium">
            {selectedDay !== null ? (
              <span>
                {selectedDay} {lang === 'BM' ? 'Disember' : 'December'} 2026:{' '}
                <strong className="tabular-nums">
                  {selectedDayQty} {t.unitsAvailable}
                </strong>
              </span>
            ) : (
              <span>{t.selectDatePrompt}</span>
            )}
            <span className="material-symbols-outlined text-[18px]">
              {selectedDay !== null ? 'event_available' : 'touch_app'}
            </span>
          </div>
        </section>
      </div>

      {/* Sticky Bottom Glass Action Bar */}
      <div className="glass-bar fixed bottom-0 left-0 right-0 z-40 bg-surface-container-lowest/90 backdrop-blur-md px-4 py-3 border-t border-outline-variant/30">
        <div className="max-w-xl mx-auto flex items-center justify-between gap-3">
          {/* Quantity Selector */}
          <div className="flex items-center gap-1 bg-surface-container rounded-lg p-1 min-h-[44px]">
            <button
              type="button"
              aria-label={lang === 'BM' ? 'Kurangkan kuantiti' : 'Decrease quantity'}
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-primary hover:bg-surface-container-high active:scale-[0.95] transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">remove</span>
            </button>
            <span className="px-2.5 text-sm font-semibold text-on-surface whitespace-nowrap tabular-nums">
              {t.quantityLabel}: {qty}
            </span>
            <button
              type="button"
              aria-label={lang === 'BM' ? 'Tambah kuantiti' : 'Increase quantity'}
              onClick={() => setQty((q) => Math.min(maxAllowed, q + 1))}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-primary hover:bg-surface-container-high active:scale-[0.95] transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
            </button>
          </div>

          {/* Primary Action Button */}
          <button
            type="button"
            onClick={() => onAddToCart(item, qty)}
            className="flex-1 min-h-[44px] bg-primary-container hover:bg-primary-hover text-on-primary rounded-lg px-4 py-2.5 text-sm sm:text-base font-medium flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all shadow-md whitespace-nowrap"
          >
            <span>+ {lang === 'BM' ? 'Tambah ke Senarai' : 'Add to List'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
