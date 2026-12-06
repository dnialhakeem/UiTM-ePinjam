import React, { useState } from 'react';
import { Booking, BookingStatus, Lang, Persona } from '../types';
import { copy } from '../i18n/translations';
import { QrCodeSvg } from './QrCodeSvg';

interface BookingsScreenProps {
  lang: Lang;
  persona: Persona;
  bookings: Booking[];
  selectedBookingId: string;
  onSelectBooking: (id: string) => void;
  onEndorseBooking: (id: string, approve: boolean) => void;
  onCancelBooking: (id: string) => void;
  onToast: (msg: string) => void;
}

export const BookingsScreen: React.FC<BookingsScreenProps> = ({
  lang,
  persona,
  bookings,
  selectedBookingId,
  onSelectBooking,
  onEndorseBooking,
  onCancelBooking,
  onToast,
}) => {
  const t = copy[lang];
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  const visibleBookings =
    persona.role === 'ADVISOR'
      ? bookings
      : bookings.filter((b) => b.applicantName === persona.name || b.id === 'BK-2026-000012');

  const activeBooking =
    visibleBookings.find((b) => b.id === selectedBookingId) || visibleBookings[0] || bookings[0];

  const getStatusMeta = (status: BookingStatus) => {
    switch (status) {
      case 'DILULUSKAN':
        return {
          label: lang === 'BM' ? 'DILULUSKAN (APPROVED)' : 'APPROVED',
          cls: 'bg-primary-fixed text-on-primary-fixed-variant',
          icon: 'verified',
        };
      case 'DIAMBIL':
        return {
          label: lang === 'BM' ? 'SEDANG DIPINJAM' : 'CHECKED OUT',
          cls: 'bg-secondary-fixed text-on-secondary-fixed',
          icon: 'inventory_2',
        };
      case 'DIPULANGKAN':
        return {
          label: lang === 'BM' ? 'SELESAI DIPULANGKAN' : 'RETURNED',
          cls: 'bg-success/15 text-success',
          icon: 'task_alt',
        };
      case 'MENUNGGU_PENASIHAT':
        return {
          label: lang === 'BM' ? 'MENUNGGU PENASIHAT' : 'PENDING ADVISOR',
          cls: 'bg-warning/15 text-warning',
          icon: 'school',
        };
      case 'MENUNGGU_PEGAWAI':
        return {
          label: lang === 'BM' ? 'MENUNGGU KELULUSAN' : 'PENDING OFFICER',
          cls: 'bg-secondary-fixed/80 text-on-secondary-fixed-variant',
          icon: 'pending_actions',
        };
      case 'DITOLAK':
        return {
          label: lang === 'BM' ? 'DITOLAK' : 'REJECTED',
          cls: 'bg-error-container text-danger',
          icon: 'cancel',
        };
      case 'DIBATALKAN':
        return {
          label: lang === 'BM' ? 'DIBATALKAN' : 'CANCELLED',
          cls: 'bg-surface-container-highest text-text-secondary',
          icon: 'block',
        };
    }
  };

  const handleShareWhatsApp = async (booking: Booking) => {
    const shareText = `UiTM ePinjam · ${booking.id}\n${booking.programName}\n${t.pickupCodeLabel}: ${booking.pickupCode}\nUnit: ${booking.unit}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(shareText);
      } catch {
        // Ignore clipboard errors in sandboxed iframes
      }
    }
    onToast(
      lang === 'BM'
        ? `Maklumat tempahan ${booking.id} sedia untuk dikongsi ke WhatsApp.`
        : `Booking ${booking.id} details copied for WhatsApp sharing.`
    );
  };

  if (!activeBooking) {
    return (
      <div className="max-w-3xl mx-auto px-4 pt-8 pb-28 text-center">
        <p className="text-text-secondary">
          {lang === 'BM' ? 'Tiada rekod tempahan ditemui.' : 'No booking records found.'}
        </p>
      </div>
    );
  }

  const statusMeta = getStatusMeta(activeBooking.status);

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-28 lg:pb-12 space-y-5">
      {/* Page Header + Booking Switcher Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-primary">
            {persona.role === 'ADVISOR'
              ? lang === 'BM'
                ? 'Semakan Penasihat & Tempahan'
                : 'Advisor Endorsement & Bookings'
              : t.myBookingsTitle}
          </h1>
          <p className="text-sm text-text-secondary">
            {lang === 'BM'
              ? 'Pilih rujukan tempahan untuk melihat pas QR dan garis masa kelulusan.'
              : 'Select a booking reference to view its digital QR pass and approval timeline.'}
          </p>
        </div>
      </div>

      {/* Horizontal Booking Selector Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {visibleBookings.map((b) => {
          const isSelected = b.id === activeBooking.id;
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => onSelectBooking(b.id)}
              className={`shrink-0 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap ${
                isSelected
                  ? 'bg-primary-container text-on-primary shadow-sm'
                  : 'bg-surface-container-lowest/80 border border-outline-variant/50 text-on-surface hover:bg-surface-container'
              }`}
            >
              <span className="font-mono tabular-nums">{b.id}</span>
              <span className="opacity-80">·</span>
              <span className="max-w-[140px] truncate">{b.programName}</span>
            </button>
          );
        })}
      </div>

      {/* Advisor Endorsement Banner when Dr. Hazwani inspects a MENUNGGU_PENASIHAT booking */}
      {persona.role === 'ADVISOR' && activeBooking.status === 'MENUNGGU_PENASIHAT' && (
        <section className="rounded-xl bg-secondary-fixed/85 border border-secondary-container p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-container text-on-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined">verified_user</span>
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-on-secondary-fixed">
                {lang === 'BM'
                  ? 'Tindakan Penasihat Program Diperlukan'
                  : 'Program Advisor Endorsement Required'}
              </h2>
              <p className="text-sm text-on-secondary-fixed/90 mt-0.5">
                {lang === 'BM'
                  ? `${activeBooking.applicantName} memohon kelulusan anda untuk program ${activeBooking.programName}.`
                  : `${activeBooking.applicantName} requests your endorsement for ${activeBooking.programName}.`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onEndorseBooking(activeBooking.id, false)}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-surface-container-lowest border border-danger/40 text-danger text-sm font-semibold hover:bg-error-container/50 transition-colors"
            >
              {lang === 'BM' ? 'Tolak' : 'Decline'}
            </button>
            <button
              type="button"
              onClick={() => onEndorseBooking(activeBooking.id, true)}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-primary-container hover:bg-primary-hover text-on-primary text-sm font-semibold shadow-sm transition-colors"
            >
              {lang === 'BM' ? 'Endors Permohonan' : 'Endorse Application'}
            </button>
          </div>
        </section>
      )}

      {/* Main 2-Column Layout (Mobile stacks cleanly; Desktop splits QR + Timeline) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Summary + Digital QR Pass */}
        <div className="lg:col-span-6 space-y-4">
          {/* Top Summary Card */}
          <section className="glass-card rounded-xl p-4 sm:p-5 space-y-3">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div>
                <p className="text-xs font-semibold text-text-secondary">{t.bookingRefLabel}</p>
                <h2 className="font-display text-xl font-bold text-primary tracking-tight font-mono tabular-nums">
                  {activeBooking.id}
                </h2>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold shrink-0 ${statusMeta.cls}`}
              >
                <span className="material-symbols-outlined text-[15px]">{statusMeta.icon}</span>
                {statusMeta.label}
              </span>
            </div>

            <div className="h-px bg-outline-variant/40" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex items-start gap-2.5">
                <span className="material-symbols-outlined text-primary-container text-[20px] mt-0.5">
                  apartment
                </span>
                <div>
                  <p className="text-xs font-semibold text-text-secondary">{t.unitFieldLabel}</p>
                  <p className="text-sm font-medium text-on-surface">{activeBooking.unitFullName}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="material-symbols-outlined text-primary-container text-[20px] mt-0.5">
                  celebration
                </span>
                <div>
                  <p className="text-xs font-semibold text-text-secondary">{t.programFieldLabel}</p>
                  <p className="text-sm font-medium text-on-surface">{activeBooking.programName}</p>
                </div>
              </div>
            </div>
          </section>

          {/* Prominent Frosted Glass QR & Pickup Code Card */}
          <section className="glass-card rounded-xl p-5 flex flex-col items-center text-center relative overflow-hidden">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-surface-container-low text-primary text-xs font-semibold mb-3">
              <span className="material-symbols-outlined text-[16px]">qr_code_scanner</span>
              {t.digitalPassLabel}
            </div>

            {/* Crisp QR Code Container */}
            <div className="bg-surface-container-lowest p-3.5 rounded-xl shadow-sm border border-outline-variant/30 mb-4">
              <QrCodeSvg value={`${activeBooking.id}-${activeBooking.pickupCode}`} />
            </div>

            <div className="bg-primary-fixed/65 border border-primary-fixed-dim/50 rounded-xl px-4 py-2.5 mb-2 w-full">
              <p className="font-display text-lg font-bold text-primary tracking-wide font-mono tabular-nums">
                {t.pickupCodeLabel}: {activeBooking.pickupCode}
              </p>
            </div>
            <p className="text-sm text-text-secondary">
              {t.qrCounterInstruction} {activeBooking.unit}
            </p>
          </section>
        </div>

        {/* Right Column: Approval Timeline + Equipment List + Actions */}
        <div className="lg:col-span-6 space-y-4">
          {/* Garis Masa Kelulusan */}
          <section className="glass-card rounded-xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">timeline</span>
              <h3 className="font-display text-lg font-semibold text-on-surface">{t.timelineTitle}</h3>
            </div>
            <ol className="relative space-y-3 pl-1">
              {activeBooking.timeline.map((stepItem, index) => {
                const isLast = index === activeBooking.timeline.length - 1;
                return (
                  <li key={stepItem.key} className="relative flex items-start gap-3">
                    <div className="flex flex-col items-center">
                      <span
                        className={`flex items-center justify-center w-6 h-6 rounded-full text-xs font-semibold shrink-0 ${
                          stepItem.completed
                            ? 'bg-success/15 text-success'
                            : 'bg-surface-container-high text-primary'
                        }`}
                      >
                        {stepItem.completed ? '✓' : '○'}
                      </span>
                      {!isLast && (
                        <div
                          className={`w-0.5 h-6 mt-1 ${
                            stepItem.completed ? 'bg-success/30' : 'bg-outline-variant'
                          }`}
                        />
                      )}
                    </div>
                    <p className="text-sm text-on-surface pt-0.5">
                      <span className="font-semibold">
                        {lang === 'BM' ? stepItem.labelBM : stepItem.labelEN}
                      </span>
                      {stepItem.timestamp && (
                        <span className="text-text-secondary tabular-nums">
                          {' '}
                          — {stepItem.timestamp}
                        </span>
                      )}
                      {stepItem.actor && (
                        <span className="text-text-secondary"> ({stepItem.actor})</span>
                      )}
                    </p>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Senarai Peralatan */}
          <section className="glass-card rounded-xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]">speaker</span>
                <h3 className="font-display text-lg font-semibold text-on-surface">
                  {t.equipmentListTitle}
                </h3>
              </div>
              <span className="text-xs font-semibold text-text-secondary tabular-nums">
                {activeBooking.items.length} {t.itemsCountSuffix}
              </span>
            </div>

            <div className="space-y-2">
              {activeBooking.items.map((line) => (
                <div
                  key={line.equipmentId}
                  className="flex items-center justify-between p-3 rounded-lg bg-surface-container-lowest/85 border border-outline-variant/30"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-primary-fixed flex items-center justify-center text-primary shrink-0">
                      <span className="material-symbols-outlined">{line.icon}</span>
                    </div>
                    <p className="text-sm sm:text-base font-medium text-on-surface truncate tabular-nums">
                      {lang === 'BM' ? line.nameBM : line.nameEN} ×{line.quantity}
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-success text-[20px] shrink-0">
                    check_circle
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Bottom Actions */}
          <section className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={() => handleShareWhatsApp(activeBooking)}
              className="w-full min-h-[44px] px-4 py-3 rounded-lg bg-primary-container hover:bg-primary-hover text-on-primary text-sm sm:text-base font-medium flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all"
            >
              <span className="material-symbols-outlined text-[20px]">share</span>
              {t.shareWhatsApp}
            </button>

            {activeBooking.status !== 'DIBATALKAN' &&
              activeBooking.status !== 'DIPULANGKAN' &&
              activeBooking.status !== 'DITOLAK' && (
                <button
                  type="button"
                  onClick={() => setConfirmCancelId(activeBooking.id)}
                  className="w-full min-h-[44px] px-4 py-3 rounded-lg bg-surface-container-lowest/80 hover:bg-error-container/40 border border-danger/40 text-danger text-sm sm:text-base font-medium flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
                >
                  <span className="material-symbols-outlined text-[20px]">cancel</span>
                  {t.cancelBooking}
                </button>
              )}
          </section>
        </div>
      </div>

      {/* Confirm Cancel Dialog */}
      {confirmCancelId && (
        <div className="fixed inset-0 z-50 bg-inverse-surface/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-xl p-5 max-w-sm w-full shadow-xl space-y-4">
            <h3 className="font-display text-lg font-bold text-on-surface">
              {lang === 'BM' ? 'Sahkan Pembatalan?' : 'Confirm Cancellation?'}
            </h3>
            <p className="text-sm text-text-secondary">
              {lang === 'BM'
                ? `Adakah anda pasti mahu membatalkan tempahan ${confirmCancelId}?`
                : `Are you sure you want to cancel booking ${confirmCancelId}?`}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmCancelId(null)}
                className="flex-1 min-h-[44px] rounded-lg border border-outline-variant text-on-surface text-sm font-medium hover:bg-surface-container"
              >
                {lang === 'BM' ? 'Tidak' : 'Keep'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onCancelBooking(confirmCancelId);
                  setConfirmCancelId(null);
                }}
                className="flex-1 min-h-[44px] rounded-lg bg-danger text-on-error text-sm font-semibold hover:opacity-90"
              >
                {lang === 'BM' ? 'Ya, Batal' : 'Yes, Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
