import React, { useState } from 'react';
import { Lang, OrganizationDoc, UserProfileDoc } from '../types';

interface ProfileCompletionScreenProps {
  lang: Lang;
  profile: UserProfileDoc;
  organizations: OrganizationDoc[];
  onToggleLang: (lang: Lang) => void;
  onSubmitProfile: (data: {
    displayName: string;
    studentOrStaffId: string;
    phone: string;
    facultyOrClub: string;
    organizationId: string;
    preferredLang: Lang;
  }) => Promise<void>;
  onLogout: () => void;
}

export const ProfileCompletionScreen: React.FC<ProfileCompletionScreenProps> = ({
  lang,
  profile,
  organizations,
  onToggleLang,
  onSubmitProfile,
  onLogout,
}) => {
  const [displayName, setDisplayName] = useState(profile.displayName || '');
  const [studentOrStaffId, setStudentOrStaffId] = useState(profile.studentOrStaffId || '');
  const [phone, setPhone] = useState(profile.phone || '');
  const [facultyOrClub, setFacultyOrClub] = useState(profile.facultyOrClub || '');
  const [organizationId, setOrganizationId] = useState(
    profile.organizationId || organizations[0]?.code || 'FSKM'
  );
  const [preferredLang, setPreferredLang] = useState<Lang>(profile.preferredLang || lang);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() || !studentOrStaffId.trim() || !phone.trim()) return;
    setSaving(true);
    try {
      await onSubmitProfile({
        displayName,
        studentOrStaffId,
        phone,
        facultyOrClub: facultyOrClub || organizationId,
        organizationId,
        preferredLang,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen ambient-mesh flex flex-col">
      <header className="sticky top-0 z-40 flex justify-between items-center w-full px-4 sm:px-8 py-2.5 bg-surface-container-lowest/80 backdrop-blur-md shadow-md">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-primary-container text-on-primary flex items-center justify-center shadow-sm">
            <span className="material-symbols-outlined material-symbols-filled text-[22px]">school</span>
          </div>
          <span className="font-display text-lg font-extrabold text-primary">UiTM ePinjam</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleLang(lang === 'BM' ? 'EN' : 'BM')}
            className="min-h-[40px] px-3 rounded-xl bg-surface-container text-primary text-xs font-semibold"
          >
            {lang === 'BM' ? 'BM / EN' : 'EN / BM'}
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="min-h-[40px] px-3 rounded-xl text-danger hover:bg-error-container/40 text-xs font-semibold"
          >
            {lang === 'BM' ? 'Log Keluar' : 'Sign Out'}
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-lg mx-auto px-4 py-8">
        <section className="glass-card rounded-xl p-6 space-y-5">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-primary-container">
              {lang === 'BM' ? 'Pendaftaran Pertama Kali' : 'First-Time Onboarding'}
            </span>
            <h1 className="font-display text-xl font-bold text-primary">
              {lang === 'BM' ? 'Lengkapkan Profil UiTM Anda' : 'Complete Your UiTM Profile'}
            </h1>
            <p className="text-sm text-text-secondary">
              {lang === 'BM'
                ? 'Maklumat ini diperlukan untuk pengurusan tempahan dan pengesahan di kaunter.'
                : 'These details are required for equipment booking and counter verification.'}
            </p>
          </div>

          {/* Assigned Role Summary */}
          <div className="p-3.5 rounded-xl bg-primary-fixed/55 border border-primary-fixed-dim/50 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-text-secondary truncate">{profile.email}</p>
              <p className="text-sm font-bold text-primary mt-0.5">
                {lang === 'BM' ? 'Peranan Ditetapkan:' : 'Assigned Role:'} {profile.role}
              </p>
            </div>
            <span className="material-symbols-outlined text-primary">verified_user</span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1" htmlFor="pc-name">
                {lang === 'BM' ? 'Nama Penuh' : 'Full Name'}
              </label>
              <input
                id="pc-name"
                type="text"
                required
                maxLength={100}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Contoh: Muhammad Aiman Hakim"
                className="w-full min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant px-3 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1" htmlFor="pc-id">
                  {profile.role === 'STUDENT'
                    ? lang === 'BM'
                      ? 'No. Pelajar UiTM'
                      : 'UiTM Student ID'
                    : lang === 'BM'
                    ? 'No. Staf UiTM'
                    : 'UiTM Staff ID'}
                </label>
                <input
                  id="pc-id"
                  type="text"
                  required
                  maxLength={40}
                  value={studentOrStaffId}
                  onChange={(e) => setStudentOrStaffId(e.target.value)}
                  placeholder="2024891234"
                  className="w-full min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant px-3 text-sm font-mono text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1" htmlFor="pc-phone">
                  {lang === 'BM' ? 'No. Telefon (WhatsApp)' : 'Phone Number (WhatsApp)'}
                </label>
                <input
                  id="pc-phone"
                  type="tel"
                  required
                  maxLength={24}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="012-3456789"
                  className="w-full min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant px-3 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1" htmlFor="pc-org">
                {lang === 'BM' ? 'Unit / Fakulti Utama' : 'Primary Unit / Faculty'}
              </label>
              <select
                id="pc-org"
                value={organizationId}
                onChange={(e) => setOrganizationId(e.target.value)}
                className="w-full min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant px-3 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
              >
                {organizations.length > 0 ? (
                  organizations.map((org) => (
                    <option key={org.id} value={org.code}>
                      {org.code} — {org.name}
                    </option>
                  ))
                ) : (
                  <>
                    <option value="FSKM">FSKM — Fakulti Sains Komputer &amp; Matematik</option>
                    <option value="PTAR">PTAR — Perpustakaan Tun Abdul Razak</option>
                    <option value="HEP">HEP — Bahagian Hal Ehwal Pelajar</option>
                    <option value="PSUKAN">PSUKAN — Pusat Sukan UiTM</option>
                  </>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1" htmlFor="pc-club">
                {lang === 'BM' ? 'Kelab / Persatuan / Bahagian' : 'Club / Society / Department'}
              </label>
              <input
                id="pc-club"
                type="text"
                maxLength={100}
                value={facultyOrClub}
                onChange={(e) => setFacultyOrClub(e.target.value)}
                placeholder="Contoh: Kelab FSKM / Unit Audio Visual"
                className="w-full min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant px-3 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-text-secondary mb-1.5">
                {lang === 'BM' ? 'Bahasa Pilihan' : 'Preferred Language'}
              </span>
              <div className="flex gap-2">
                {(['BM', 'EN'] as Lang[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      setPreferredLang(code);
                      onToggleLang(code);
                    }}
                    className={`flex-1 min-h-[40px] rounded-lg text-xs font-semibold border transition-all ${
                      preferredLang === code
                        ? 'bg-primary-container text-on-primary border-primary-container'
                        : 'bg-surface-container-lowest border-outline-variant text-on-surface'
                    }`}
                  >
                    {code === 'BM' ? 'Bahasa Melayu (BM)' : 'English (EN)'}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[44px] mt-2 rounded-lg bg-primary-container hover:bg-primary-hover disabled:opacity-60 text-on-primary text-sm font-semibold shadow-md transition-all"
            >
              {saving
                ? lang === 'BM'
                  ? 'Menyimpan Profil...'
                  : 'Saving Profile...'
                : lang === 'BM'
                ? 'Simpan & Teruskan'
                : 'Save & Continue'}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
};
