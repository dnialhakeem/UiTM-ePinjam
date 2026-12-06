import React from 'react';
import { AppConfig, Booking, Lang, Persona } from '../types';
import { PERSONAS } from '../data/mockData';
import { copy } from '../i18n/translations';

interface ProfileScreenProps {
  lang: Lang;
  persona: Persona;
  appConfig: AppConfig;
  isFirebaseAuthenticated: boolean;
  bookings: Booking[];
  onEditProfile?: () => void;
  onSwitchPersona: (persona: Persona) => void;
  onToggleLang: (lang: Lang) => void;
  onLogout: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  lang,
  persona,
  appConfig,
  isFirebaseAuthenticated,
  bookings,
  onEditProfile,
  onSwitchPersona,
  onToggleLang,
  onLogout,
}) => {
  const t = copy[lang];
  const activeCount = bookings.filter(
    (b) => b.status === 'DILULUSKAN' || b.status === 'DIAMBIL' || b.status === 'MENUNGGU_PEGAWAI'
  ).length;

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-28 space-y-5">
      <h1 className="font-display text-xl sm:text-2xl font-bold text-primary">
        {t.navProfile}
      </h1>

      {/* Active Account Card */}
      <section className="glass-card rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-primary-fixed text-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[28px]">{persona.icon}</span>
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-on-surface">{persona.name}</h2>
            <p className="text-sm font-medium text-primary">
              {lang === 'BM' ? persona.roleLabelBM : persona.roleLabelEN}
            </p>
            <p className="text-xs text-text-secondary mt-0.5">
              {persona.email} · {persona.studentOrStaffId} · {persona.unit}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4 sm:text-right">
          <div>
            <p className="text-xs font-semibold text-text-secondary">
              {lang === 'BM' ? 'Tempahan Aktif' : 'Active Bookings'}
            </p>
            <p className="font-display text-2xl font-bold text-primary tabular-nums">{activeCount}</p>
          </div>
          {isFirebaseAuthenticated && onEditProfile && (
            <button
              type="button"
              onClick={onEditProfile}
              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-surface-container text-primary text-xs font-semibold hover:bg-primary-fixed transition-colors"
            >
              {lang === 'BM' ? 'Kemaskini Profil' : 'Edit Profile'}
            </button>
          )}
        </div>
      </section>

      {/* Quick Demo Persona Switcher (Visible when config/app.demoMode is true) */}
      {appConfig.demoMode && (
        <section className="glass-card rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-primary">{t.quickPersonaTitle}</h2>
            <span className="text-xs font-semibold text-text-secondary">{t.oneTap}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {PERSONAS.map((p) => {
              const isCurrent = p.id === persona.id && !isFirebaseAuthenticated;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSwitchPersona(p)}
                  className={`min-h-[54px] text-left rounded-xl p-3 border transition-all flex items-center justify-between gap-3 ${
                    isCurrent
                      ? 'bg-primary-fixed/70 border-primary-container text-primary shadow-sm'
                      : 'bg-surface-container-lowest/80 border-outline-variant/40 hover:bg-surface-container'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-primary-fixed text-primary flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[20px]">{p.icon}</span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-on-surface truncate">{p.name}</p>
                      <p className="text-xs text-text-secondary truncate">
                        {lang === 'BM' ? p.roleLabelBM : p.roleLabelEN}
                      </p>
                    </div>
                  </div>
                  {isCurrent && (
                    <span className="material-symbols-outlined text-primary text-[20px] shrink-0">
                      check_circle
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Language & Sign Out */}
      <section className="glass-card rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="material-symbols-outlined text-primary">translate</span>
          <div>
            <p className="text-sm font-semibold text-on-surface">
              {lang === 'BM' ? 'Bahasa Antaramuka' : 'Interface Language'}
            </p>
            <p className="text-xs text-text-secondary">Bahasa Melayu / English</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleLang('BM')}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-all ${
              lang === 'BM'
                ? 'bg-primary-container text-on-primary'
                : 'bg-surface-container text-on-surface-variant'
            }`}
          >
            BM
          </button>
          <button
            type="button"
            onClick={() => onToggleLang('EN')}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-all ${
              lang === 'EN'
                ? 'bg-primary-container text-on-primary'
                : 'bg-surface-container text-on-surface-variant'
            }`}
          >
            EN
          </button>
        </div>
      </section>

      <button
        type="button"
        onClick={onLogout}
        className="w-full min-h-[44px] rounded-xl bg-surface-container-lowest/85 border border-danger/40 text-danger font-semibold text-sm flex items-center justify-center gap-2 hover:bg-error-container/40 transition-colors"
      >
        <span className="material-symbols-outlined text-[20px]">logout</span>
        <span>{t.logout}</span>
      </button>
    </div>
  );
};
