import React, { useMemo, useState } from 'react';
import { CartItem, EquipmentItem, EquipmentUnit, Lang, Persona } from '../types';
import { copy } from '../i18n/translations';
import { EquipmentImage } from './EquipmentImage';

interface WizardSubmitPayload {
  pickupDate: string;
  returnDate: string;
  programName: string;
  programType: string;
  organizer: string;
  location: string;
  participants: number;
  phone: string;
  advisorName: string;
  supportingDocUrl: string;
}

interface BookingWizardScreenProps {
  lang: Lang;
  persona: Persona;
  equipment: EquipmentItem[];
  cart: CartItem[];
  onUpdateCartQty: (equipmentId: string, delta: number) => void;
  onRemoveFromCart: (equipmentId: string) => void;
  onGoToCatalogue: () => void;
  onSubmitBooking: (payload: WizardSubmitPayload) => void;
}

export const BookingWizardScreen: React.FC<BookingWizardScreenProps> = ({
  lang,
  persona,
  equipment,
  cart,
  onUpdateCartQty,
  onRemoveFromCart,
  onGoToCatalogue,
  onSubmitBooking,
}) => {
  const t = copy[lang];
  const [step, setStep] = useState<1 | 2 | 3 | 4>(cart.length > 0 ? 2 : 1);

  const [pickupDate, setPickupDate] = useState('12 Dis 2026, 09:00');
  const [returnDate, setReturnDate] = useState('13 Dis 2026, 16:30');
  const [programName, setProgramName] = useState('Hari Keluarga FSKM');
  const [programType, setProgramType] = useState('Kebudayaan / Sukan / Akademik');
  const [organizer, setOrganizer] = useState('Kelab FSKM');
  const [location, setLocation] = useState('Dataran Cendekia');
  const [participants, setParticipants] = useState(120);
  const [phone, setPhone] = useState(persona.phone || '012-3456789');
  const [advisorName, setAdvisorName] = useState('Dr. Hazwani (FSKM)');
  const [supportingDocUrl, setSupportingDocUrl] = useState('https://drive.google.com/file/d/uitm-fskm-2026');

  const cartDetails = useMemo(() => {
    return cart
      .map((entry) => {
        const item = equipment.find((e) => e.id === entry.equipmentId);
        if (!item) return null;
        return { ...entry, item };
      })
      .filter((x): x is { equipmentId: string; quantity: number; item: EquipmentItem } => x !== null);
  }, [cart, equipment]);

  const distinctUnits = useMemo(() => {
    const set = new Set<EquipmentUnit>();
    cartDetails.forEach((c) => set.add(c.item.unit));
    return Array.from(set);
  }, [cartDetails]);

  const hasStockConflict = cartDetails.some((c) => c.quantity > c.item.available);
  const needsAdvisor = cartDetails.some((c) => c.item.rules.requiresAdvisor);

  const stepsMeta = [
    { num: 1 as const, label: t.step1Label },
    { num: 2 as const, label: t.step2Label },
    { num: 3 as const, label: t.step3Label },
    { num: 4 as const, label: t.step4Label },
  ];

  const handleNext = () => {
    if (step === 1) {
      if (cartDetails.length === 0) return;
      setStep(2);
    } else if (step === 2) {
      if (hasStockConflict) return;
      setStep(3);
    } else if (step === 3) {
      if (!programName.trim() || !organizer.trim() || !location.trim()) return;
      setStep(4);
    } else {
      onSubmitBooking({
        pickupDate,
        returnDate,
        programName,
        programType,
        organizer,
        location,
        participants,
        phone,
        advisorName,
        supportingDocUrl,
      });
    }
  };

  const handleBack = () => {
    if (step === 1) {
      onGoToCatalogue();
    } else {
      setStep((s) => (s - 1) as 1 | 2 | 3 | 4);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-28 space-y-4">
      {/* Header Title */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleBack}
            aria-label={t.backBtn}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-primary hover:bg-surface-container active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <h1 className="font-display text-xl font-bold tracking-tight text-primary">
            {t.wizardTitle}
          </h1>
        </div>
        <span className="text-xs font-semibold text-text-secondary tabular-nums">
          {t.stepLabel} {step} / 4
        </span>
      </div>

      {/* 4-Step Progress Stepper */}
      <section aria-label="Langkah Tempahan" className="glass-card rounded-xl p-3 sm:p-4">
        <div className="flex items-center justify-between">
          {stepsMeta.map((s, idx) => {
            const isCompleted = s.num < step;
            const isActive = s.num === step;
            return (
              <React.Fragment key={s.num}>
                <button
                  type="button"
                  onClick={() => {
                    if (s.num <= step || (cartDetails.length > 0 && !hasStockConflict)) {
                      setStep(s.num);
                    }
                  }}
                  className="flex flex-col items-center gap-1 flex-1 min-h-[44px] justify-center focus:outline-none"
                >
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold transition-all tabular-nums ${
                      isCompleted
                        ? 'bg-success/15 text-success'
                        : isActive
                        ? 'bg-primary-container text-on-primary shadow-sm ring-4 ring-primary-fixed'
                        : 'bg-surface-container-highest text-on-surface-variant'
                    }`}
                  >
                    {isCompleted ? (
                      <span className="material-symbols-outlined text-[16px]">check</span>
                    ) : (
                      s.num
                    )}
                  </div>
                  <span
                    className={`text-xs font-semibold whitespace-nowrap ${
                      isCompleted
                        ? 'text-success'
                        : isActive
                        ? 'text-primary font-bold'
                        : 'text-on-surface-variant'
                    }`}
                  >
                    {s.label}
                  </span>
                </button>
                {idx < stepsMeta.length - 1 && (
                  <div
                    className={`h-[2px] flex-1 -mt-4 transition-colors ${
                      s.num < step ? 'bg-primary-container' : 'bg-outline-variant/60'
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </section>

      {/* Step 1: Item Review */}
      {step === 1 && (
        <section className="glass-card rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">shopping_cart</span>
              <h2 className="font-display text-lg font-semibold text-on-surface">
                {lang === 'BM' ? 'Senarai Peralatan Dipilih' : 'Selected Equipment List'}
              </h2>
            </div>
            <span className="text-xs font-semibold text-primary tabular-nums">
              {cartDetails.length} {t.itemsCountSuffix}
            </span>
          </div>

          {cartDetails.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <span className="material-symbols-outlined text-[42px] text-text-secondary">
                add_shopping_cart
              </span>
              <p className="text-sm text-text-secondary">
                {lang === 'BM'
                  ? 'Senarai peralatan anda masih kosong. Pilih peralatan dari katalog terlebih dahulu.'
                  : 'Your booking list is currently empty. Select equipment from the catalogue first.'}
              </p>
              <button
                type="button"
                onClick={onGoToCatalogue}
                className="min-h-[44px] px-5 py-2.5 rounded-lg bg-primary-container text-on-primary text-sm font-medium hover:bg-primary-hover transition-colors"
              >
                {lang === 'BM' ? 'Buka Katalog Peralatan' : 'Browse Equipment Catalogue'}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {cartDetails.map(({ item, quantity }) => {
                const overStock = quantity > item.available;
                return (
                  <div
                    key={item.id}
                    className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 p-3 rounded-xl bg-surface-container-lowest/85 border ${
                      overStock ? 'border-danger/40' : 'border-outline-variant/40'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <EquipmentImage
                        src={item.imageUrl}
                        alt={item.imageAlt}
                        icon={item.icon}
                        className="w-14 h-14 rounded-lg"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-primary-container">
                          {item.unit} · {item.category}
                        </p>
                        <p className="text-sm sm:text-base font-semibold text-on-surface truncate">
                          {lang === 'BM' ? item.nameBM : item.nameEN}
                        </p>
                        <p
                          className={`text-xs font-medium tabular-nums ${
                            overStock ? 'text-danger' : 'text-success'
                          }`}
                        >
                          {t.availableLabel}: {item.available} unit
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center gap-1 bg-surface-container rounded-lg p-1 min-h-[40px]">
                        <button
                          type="button"
                          onClick={() => onUpdateCartQty(item.id, -1)}
                          aria-label="Kurang"
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-md text-primary hover:bg-surface-container-high"
                        >
                          <span className="material-symbols-outlined text-[18px]">remove</span>
                        </button>
                        <span className="px-2 text-sm font-semibold tabular-nums text-on-surface">
                          ×{quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateCartQty(item.id, 1)}
                          aria-label="Tambah"
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-md text-primary hover:bg-surface-container-high"
                        >
                          <span className="material-symbols-outlined text-[18px]">add</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveFromCart(item.id)}
                        aria-label={lang === 'BM' ? 'Buang item' : 'Remove item'}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-danger hover:bg-error-container/40 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[20px]">delete_outline</span>
                      </button>
                    </div>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={onGoToCatalogue}
                className="w-full min-h-[44px] rounded-lg border border-dashed border-primary/40 text-primary text-sm font-medium hover:bg-surface-container/60 transition-colors flex items-center justify-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[18px]">add</span>
                <span>{lang === 'BM' ? 'Tambah Peralatan Lain' : 'Add More Equipment'}</span>
              </button>
            </div>
          )}
        </section>
      )}

      {/* Step 2: Date Selection & Real-Time Validation */}
      {step === 2 && (
        <section className="glass-card rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">calendar_month</span>
              <h2 className="font-display text-lg font-semibold text-on-surface">
                {t.loanDateTimeTitle}
              </h2>
            </div>
            <span className="text-xs font-semibold text-primary">
              {t.stepLabel} 2
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-surface-container-lowest/90 rounded-lg p-3 border border-outline-variant/60 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary transition-all">
              <label className="block text-xs font-semibold text-text-secondary mb-1" htmlFor="tarikh-ambil">
                {t.pickupDateLabel}
              </label>
              <div className="flex items-center justify-between gap-2">
                <input
                  id="tarikh-ambil"
                  type="text"
                  value={pickupDate}
                  onChange={(e) => setPickupDate(e.target.value)}
                  className="w-full bg-transparent border-0 p-0 text-sm sm:text-base font-medium text-on-surface focus:ring-0 focus:outline-none"
                />
                <span className="material-symbols-outlined text-primary text-[20px]">event</span>
              </div>
            </div>

            <div className="bg-surface-container-lowest/90 rounded-lg p-3 border border-outline-variant/60 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary transition-all">
              <label className="block text-xs font-semibold text-text-secondary mb-1" htmlFor="tarikh-pulang">
                {t.returnDateLabel}
              </label>
              <div className="flex items-center justify-between gap-2">
                <input
                  id="tarikh-pulang"
                  type="text"
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="w-full bg-transparent border-0 p-0 text-sm sm:text-base font-medium text-on-surface focus:ring-0 focus:outline-none"
                />
                <span className="material-symbols-outlined text-primary text-[20px]">event_available</span>
              </div>
            </div>
          </div>

          {/* Real-time Validation Badges */}
          <div className="space-y-2 pt-1">
            {cartDetails.map(({ item, quantity }) => {
              const ok = quantity <= item.available;
              const itemName = lang === 'BM' ? item.nameBM : item.nameEN;
              return (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border ${
                    ok
                      ? 'bg-success/10 text-success border-success/20'
                      : 'bg-danger/10 text-danger border-danger/20'
                  }`}
                >
                  <span className="text-sm font-semibold tabular-nums">
                    {ok
                      ? `✓ ${itemName} (×${quantity}) ${lang === 'BM' ? 'tersedia' : 'available'}`
                      : `✗ ${itemName} ×${quantity}: ${
                          lang === 'BM'
                            ? `hanya ${item.available} tinggal pada tarikh dipilih`
                            : `only ${item.available} remaining on selected date`
                        }`}
                  </span>
                  {!ok && (
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="text-xs underline font-semibold shrink-0"
                    >
                      {lang === 'BM' ? 'Ubah' : 'Edit'}
                    </button>
                  )}
                </div>
              );
            })}

            <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-surface-container text-on-surface-variant">
              <span className="material-symbols-outlined text-[18px] text-primary">schedule</span>
              <span className="text-sm">{t.fridayBreakNote}</span>
            </div>
          </div>
        </section>
      )}

      {/* Step 3: Program Details */}
      {step === 3 && (
        <section className="glass-card rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">assignment</span>
              <h2 className="font-display text-lg font-semibold text-on-surface">
                {t.programInfoTitle}
              </h2>
            </div>
            <span className="text-xs font-semibold text-primary">
              {t.stepLabel} 3
            </span>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1" htmlFor="nama-program">
                {t.programNameLabel}
              </label>
              <input
                id="nama-program"
                type="text"
                value={programName}
                onChange={(e) => setProgramName(e.target.value)}
                className="w-full min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant px-3 text-sm sm:text-base text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1" htmlFor="jenis-program">
                {t.programTypeLabel}
              </label>
              <select
                id="jenis-program"
                value={programType}
                onChange={(e) => setProgramType(e.target.value)}
                className="w-full min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant px-3 text-sm sm:text-base text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
              >
                <option value="Kebudayaan / Sukan / Akademik">Kebudayaan / Sukan / Akademik</option>
                <option value="Kebudayaan">Kebudayaan</option>
                <option value="Sukan">Sukan</option>
                <option value="Akademik">Akademik</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1" htmlFor="penganjur">
                  {t.organizerLabel}
                </label>
                <input
                  id="penganjur"
                  type="text"
                  value={organizer}
                  onChange={(e) => setOrganizer(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant px-3 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1" htmlFor="lokasi">
                  {t.locationLabel}
                </label>
                <input
                  id="lokasi"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant px-3 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1" htmlFor="peserta">
                  {t.participantsLabel}
                </label>
                <input
                  id="peserta"
                  type="number"
                  min={1}
                  value={participants}
                  onChange={(e) => setParticipants(Number(e.target.value) || 1)}
                  className="w-full min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant px-3 text-sm text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary-container"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1" htmlFor="telefon">
                  {t.phoneLabel}
                </label>
                <input
                  id="telefon"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant px-3 text-sm text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary-container"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1" htmlFor="penasihat">
                {t.advisorSelectLabel}
              </label>
              <select
                id="penasihat"
                value={advisorName}
                onChange={(e) => setAdvisorName(e.target.value)}
                className="w-full min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant px-3 text-sm sm:text-base text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
              >
                <option value="Dr. Hazwani (FSKM)">Dr. Hazwani (FSKM)</option>
                <option value="Prof. Madya Dr. Azman (FSKM)">Prof. Madya Dr. Azman (FSKM)</option>
                <option value="Encik Hafizuddin (HEP)">Encik Hafizuddin (HEP)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1" htmlFor="surat-sokongan">
                {t.supportLetterLabel}
              </label>
              <div className="relative">
                <input
                  id="surat-sokongan"
                  type="url"
                  value={supportingDocUrl}
                  onChange={(e) => setSupportingDocUrl(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant pl-3 pr-10 text-sm text-primary focus:outline-none focus:ring-2 focus:ring-primary-container"
                />
                <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">
                  link
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Step 4: Final Review */}
      {step === 4 && (
        <section className="glass-card rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">fact_check</span>
              <h2 className="font-display text-lg font-semibold text-on-surface">
                {lang === 'BM' ? 'Semakan Akhir Permohonan' : 'Final Application Review'}
              </h2>
            </div>
            <span className="text-xs font-semibold text-primary">
              {t.stepLabel} 4
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="p-3 rounded-lg bg-surface-container-low/80">
              <p className="text-xs font-semibold text-text-secondary">{t.programNameLabel}</p>
              <p className="font-semibold text-on-surface mt-0.5">{programName}</p>
              <p className="text-xs text-text-secondary mt-1">
                {organizer} · {location} ({participants} {lang === 'BM' ? 'peserta' : 'participants'})
              </p>
            </div>
            <div className="p-3 rounded-lg bg-surface-container-low/80">
              <p className="text-xs font-semibold text-text-secondary">{t.loanDateTimeTitle}</p>
              <p className="font-semibold text-on-surface mt-0.5">{pickupDate}</p>
              <p className="text-xs text-text-secondary mt-1">→ {returnDate}</p>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-text-secondary">
              {lang === 'BM' ? 'Peralatan Mengikut Unit' : 'Equipment by Unit'}
            </p>
            {cartDetails.map(({ item, quantity }) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-3 rounded-lg bg-surface-container-lowest/85 border border-outline-variant/30"
              >
                <div>
                  <span className="text-xs font-semibold text-primary-container">{item.unit}</span>
                  <p className="text-sm font-semibold text-on-surface">
                    {lang === 'BM' ? item.nameBM : item.nameEN}
                  </p>
                </div>
                <span className="font-mono text-sm font-bold text-primary tabular-nums">×{quantity}</span>
              </div>
            ))}
          </div>

          <div className="p-3 rounded-lg bg-primary-fixed/50 text-primary text-xs sm:text-sm flex items-start gap-2.5">
            <span className="material-symbols-outlined text-[18px] mt-0.5 shrink-0">verified_user</span>
            <span>
              {needsAdvisor
                ? lang === 'BM'
                  ? `Permohonan akan dihantar kepada ${advisorName} untuk endorsan sebelum semakan pegawai unit.`
                  : `Application will be routed to ${advisorName} for endorsement prior to unit officer approval.`
                : lang === 'BM'
                ? 'Tiada endorsan penasihat diperlukan. Permohonan terus ke giliran kelulusan pegawai unit.'
                : 'No advisor endorsement needed. Application routes directly to unit officer approval queue.'}
            </span>
          </div>
        </section>
      )}

      {/* Multi-unit Auto-Split Info Banner */}
      {distinctUnits.length > 1 && (
        <div className="rounded-xl bg-secondary-fixed/75 backdrop-blur-md border border-secondary-container/50 p-3.5 flex items-start gap-3">
          <span className="material-symbols-outlined text-on-secondary-fixed-variant shrink-0 mt-0.5">
            info
          </span>
          <p className="text-sm text-on-secondary-fixed font-medium">
            {lang === 'BM'
              ? `Permohonan melibatkan ${distinctUnits.length} unit (${distinctUnits.join(' & ')}) akan dipecahkan secara automatik.`
              : `Application involving ${distinctUnits.length} units (${distinctUnits.join(' & ')}) will be split automatically.`}
          </p>
        </div>
      )}

      {/* Sticky Bottom Action Bar */}
      <footer className="fixed bottom-0 left-0 right-0 z-40 bg-surface-container-lowest/90 backdrop-blur-md shadow-lg border-t border-outline-variant/30">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="flex-1 min-h-[44px] rounded-lg bg-surface-container-lowest border border-primary/25 text-primary text-sm sm:text-base font-medium hover:bg-surface-container active:scale-[0.98] transition-all"
          >
            {t.backBtn}
          </button>
          <button
            type="button"
            disabled={(step === 1 && cartDetails.length === 0) || (step === 2 && hasStockConflict)}
            onClick={handleNext}
            className="flex-1 min-h-[44px] rounded-lg bg-primary-container disabled:opacity-50 disabled:cursor-not-allowed text-on-primary text-sm sm:text-base font-medium hover:bg-primary-hover active:scale-[0.98] transition-all shadow-md"
          >
            {step === 4 ? t.submitBtn : t.nextBtn}
          </button>
        </div>
      </footer>
    </div>
  );
};
