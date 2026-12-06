import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  reload,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { isDomainAllowed } from '../services/firestoreService';
import { AppConfig, Lang, Persona } from '../types';
import { copy } from '../i18n/translations';
import { PERSONAS } from '../data/mockData';

interface LoginScreenProps {
  lang: Lang;
  appConfig: AppConfig;
  pendingVerificationUser: User | null;
  onVerificationCleared: (user: User) => void;
  onCancelVerification: () => void;
  onToggleLang: (lang: Lang) => void;
  onSelectDemoPersona: (persona: Persona) => void;
  onToast: (msg: string) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  lang,
  appConfig,
  pendingVerificationUser,
  onVerificationCleared,
  onCancelVerification,
  onToggleLang,
  onSelectDemoPersona,
  onToast,
}) => {
  const t = copy[lang];
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [loadingAuth, setLoadingAuth] = useState(false);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setLoadingAuth(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const userEmail = (cred.user.email || '').toLowerCase();
      if (!isDomainAllowed(userEmail, appConfig)) {
        await signOut(auth);
        setAuthError(
          lang === 'BM'
            ? `Domain emel (${userEmail}) tidak dibenarkan. Sila guna @student.uitm.edu.my atau @uitm.edu.my.`
            : `Email domain (${userEmail}) is not allowed. Please use @student.uitm.edu.my or @uitm.edu.my.`
        );
      } else {
        onToast(
          lang === 'BM'
            ? `Berjaya log masuk sebagai ${cred.user.displayName || userEmail}`
            : `Signed in as ${cred.user.displayName || userEmail}`
        );
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError(
          lang === 'BM'
            ? 'Tetingkap log masuk Google ditutup sebelum selesai.'
            : 'Google sign-in popup was closed before completion.'
        );
      } else {
        setAuthError(
          lang === 'BM'
            ? 'Log masuk Google gagal. Sila cuba lagi.'
            : 'Google sign-in failed. Please try again.'
        );
      }
    } finally {
      setLoadingAuth(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const normalized = email.trim().toLowerCase();

    if (!isDomainAllowed(normalized, appConfig)) {
      setAuthError(
        lang === 'BM'
          ? 'Hanya emel rasmi @student.uitm.edu.my atau @uitm.edu.my dibenarkan apabila Mod Demo dimatikan.'
          : 'Only @student.uitm.edu.my or @uitm.edu.my emails are allowed when Demo Mode is off.'
      );
      return;
    }

    setLoadingAuth(true);
    try {
      if (isRegisterMode) {
        const cred = await createUserWithEmailAndPassword(auth, normalized, password);
        await sendEmailVerification(cred.user);
        onToast(
          lang === 'BM'
            ? 'Akaun didaftarkan! Sila semak emel anda untuk pautan pengesahan.'
            : 'Account created! Please check your inbox for the verification link.'
        );
      } else {
        await signInWithEmailAndPassword(auth, normalized, password);
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setAuthError(
          lang === 'BM'
            ? 'Penyedia Emel/Kata Laluan belum diaktifkan di Firebase Console (Authentication → Sign-in method → Email/Password).'
            : 'Email/Password provider is not enabled yet in Firebase Console (Authentication → Sign-in method → Email/Password).'
        );
      } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        setAuthError(
          lang === 'BM'
            ? 'Emel atau kata laluan tidak sah.'
            : 'Invalid email or password.'
        );
      } else if (code === 'auth/email-already-in-use') {
        setAuthError(
          lang === 'BM'
            ? 'Emel ini sudah berdaftar. Sila tukar ke mod Log Masuk.'
            : 'This email is already registered. Please switch to Sign In.'
        );
      } else if (code === 'auth/weak-password') {
        setAuthError(
          lang === 'BM'
            ? 'Kata laluan mestilah sekurang-kurangnya 6 aksara.'
            : 'Password must be at least 6 characters.'
        );
      } else {
        setAuthError(
          lang === 'BM'
            ? 'Ralat pengesahan emel. Sila cuba lagi.'
            : 'Email authentication error. Please try again.'
        );
      }
    } finally {
      setLoadingAuth(false);
    }
  };

  const handleCheckVerification = async () => {
    if (!pendingVerificationUser) return;
    setLoadingAuth(true);
    try {
      await reload(pendingVerificationUser);
      if (pendingVerificationUser.emailVerified) {
        onVerificationCleared(pendingVerificationUser);
      } else {
        onToast(
          lang === 'BM'
            ? 'Emel belum disahkan lagi. Sila klik pautan di peti masuk anda.'
            : 'Email is not verified yet. Please click the link in your inbox.'
        );
      }
    } finally {
      setLoadingAuth(false);
    }
  };

  const handleResendVerification = async () => {
    if (!pendingVerificationUser) return;
    try {
      await sendEmailVerification(pendingVerificationUser);
      onToast(
        lang === 'BM'
          ? 'Emel pengesahan telah dihantar semula.'
          : 'Verification email re-sent.'
      );
    } catch {
      onToast(
        lang === 'BM'
          ? 'Sila tunggu sebentar sebelum menghantar semula.'
          : 'Please wait a moment before resending.'
      );
    }
  };

  return (
    <div className="min-h-screen ambient-mesh flex flex-col">
      {/* Top Status Ribbon (Demo Mode vs Official Domain Mode) */}
      {appConfig.demoMode ? (
        <div className="w-full bg-secondary-container text-on-secondary-fixed py-1.5 px-4 flex items-center justify-center gap-2 shadow-sm relative z-50">
          <span className="material-symbols-outlined material-symbols-filled text-[16px]">science</span>
          <span className="text-xs font-semibold tracking-wide">{t.demoRibbon}</span>
        </div>
      ) : (
        <div className="w-full bg-primary-container text-on-primary py-1.5 px-4 flex items-center justify-center gap-2 shadow-sm relative z-50">
          <span className="material-symbols-outlined text-[16px]">verified_user</span>
          <span className="text-xs font-semibold tracking-wide">
            {lang === 'BM'
              ? 'MOD RASMI UiTM — Domain @student.uitm.edu.my & @uitm.edu.my sahaja'
              : 'OFFICIAL UiTM MODE — @student.uitm.edu.my & @uitm.edu.my domains only'}
          </span>
        </div>
      )}

      {/* TopAppBar */}
      <header className="sticky top-0 z-40 flex justify-between items-center w-full px-4 sm:px-8 py-2.5 bg-surface-container-lowest/75 backdrop-blur-md shadow-md">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-primary-container text-on-primary flex items-center justify-center shadow-sm shrink-0">
            <span className="material-symbols-outlined material-symbols-filled text-[22px]">school</span>
          </div>
          <div className="flex flex-col">
            <span className="font-display text-lg font-extrabold tracking-tight text-primary leading-none whitespace-nowrap">
              {t.appTitle}
            </span>
            <span className="text-xs font-semibold text-text-secondary mt-0.5 whitespace-nowrap">
              {t.appSubtitle}
            </span>
          </div>
        </div>

        {/* BM | EN Language Toggle */}
        <div
          aria-label={lang === 'BM' ? 'Pilih Bahasa' : 'Choose Language'}
          className="flex items-center bg-surface-container-high/80 p-1 rounded-full shadow-inner shrink-0"
          role="group"
        >
          <button
            type="button"
            onClick={() => onToggleLang('BM')}
            className={`min-h-[36px] px-3 rounded-full text-xs font-semibold transition-all duration-200 whitespace-nowrap ${
              lang === 'BM'
                ? 'bg-primary-container text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:text-primary'
            }`}
          >
            BM
          </button>
          <button
            type="button"
            onClick={() => onToggleLang('EN')}
            className={`min-h-[36px] px-3 rounded-full text-xs font-semibold transition-all duration-200 whitespace-nowrap ${
              lang === 'EN'
                ? 'bg-primary-container text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:text-primary'
            }`}
          >
            EN
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10 pb-12 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Firebase Auth Card + PDPA */}
        <div
          className={`${
            appConfig.demoMode ? 'lg:col-span-6' : 'lg:col-span-12'
          } flex flex-col gap-5 max-w-md w-full mx-auto`}
        >
          {pendingVerificationUser ? (
            <section className="bg-surface-container-lowest/85 backdrop-blur-xl rounded-xl p-6 shadow-lg border border-surface-container-lowest/70 space-y-4">
              <div className="w-12 h-12 rounded-xl bg-secondary-fixed text-on-secondary-fixed flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]">mark_email_unread</span>
              </div>
              <h1 className="font-display text-xl font-bold text-primary">
                {lang === 'BM' ? 'Sahkan Emel Anda' : 'Verify Your Email'}
              </h1>
              <p className="text-sm text-text-secondary">
                {lang === 'BM'
                  ? `Pautan pengesahan telah dihantar ke ${pendingVerificationUser.email}. Sila sahkan sebelum meneruskan.`
                  : `A verification link has been sent to ${pendingVerificationUser.email}. Please verify before continuing.`}
              </p>
              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  disabled={loadingAuth}
                  onClick={handleCheckVerification}
                  className="w-full min-h-[44px] rounded-lg bg-primary-container hover:bg-primary-hover text-on-primary text-sm font-semibold"
                >
                  {lang === 'BM' ? 'Saya Sudah Sahkan Emel' : 'I Have Verified My Email'}
                </button>
                <button
                  type="button"
                  onClick={handleResendVerification}
                  className="w-full min-h-[44px] rounded-lg bg-surface-container hover:bg-surface-container-high text-primary text-sm font-medium"
                >
                  {lang === 'BM' ? 'Hantar Semula Emel' : 'Resend Verification Email'}
                </button>
                <button
                  type="button"
                  onClick={onCancelVerification}
                  className="w-full min-h-[40px] text-xs font-medium text-text-secondary hover:text-danger"
                >
                  {t.logout}
                </button>
              </div>
            </section>
          ) : (
            <section className="bg-surface-container-lowest/80 backdrop-blur-xl rounded-xl p-6 shadow-lg border border-surface-container-lowest/70">
              <div className="flex flex-col gap-1.5 mb-6">
                <h1 className="font-display text-xl text-primary font-bold">{t.loginTitle}</h1>
                <p className="text-sm text-text-secondary leading-relaxed">
                  {t.loginSubtitlePrefix}{' '}
                  <span className="font-semibold text-primary">@student.uitm.edu.my</span>{' '}
                  {t.loginSubtitleOr}{' '}
                  <span className="font-semibold text-primary">@uitm.edu.my</span>
                </p>
              </div>

              {/* Google Sign-In Button (Firebase Popup) */}
              <button
                type="button"
                disabled={loadingAuth}
                onClick={handleGoogleSignIn}
                className="w-full min-h-[44px] bg-primary-container hover:bg-primary-hover disabled:opacity-60 active:scale-[0.98] text-on-primary rounded-lg px-4 py-3 flex items-center justify-center gap-3 text-base font-medium shadow-md transition-all duration-200"
              >
                <span className="w-6 h-6 rounded-full bg-surface-container-lowest flex items-center justify-center text-primary shrink-0">
                  <span className="material-symbols-outlined text-[18px]">passkey</span>
                </span>
                <span className="whitespace-nowrap">
                  {loadingAuth
                    ? lang === 'BM'
                      ? 'Sedang Memproses...'
                      : 'Signing in...'
                    : t.loginGoogleBtn}
                </span>
              </button>

              {/* Divider */}
              <div className="flex items-center gap-3 my-5">
                <div className="h-px flex-1 bg-outline-variant/60" />
                <span className="text-xs font-semibold text-text-secondary">{t.orDivider}</span>
                <div className="h-px flex-1 bg-outline-variant/60" />
              </div>

              {/* Email / Password Fallback Link & Toggleable Form */}
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setShowEmailForm((prev) => !prev);
                    setAuthError('');
                  }}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 text-primary hover:text-primary-hover text-sm font-medium underline underline-offset-4 transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">mail</span>
                  <span>{t.loginEmailToggle}</span>
                </button>
              </div>

              {showEmailForm && (
                <form
                  onSubmit={handleEmailAuth}
                  className="mt-4 pt-4 border-t border-outline-variant/40 flex flex-col gap-3"
                >
                  <div className="flex rounded-lg bg-surface-container p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsRegisterMode(false);
                        setAuthError('');
                      }}
                      className={`flex-1 min-h-[36px] rounded-md text-xs font-semibold transition-all ${
                        !isRegisterMode
                          ? 'bg-surface-container-lowest text-primary shadow-sm'
                          : 'text-on-surface-variant'
                      }`}
                    >
                      {lang === 'BM' ? 'Log Masuk' : 'Sign In'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsRegisterMode(true);
                        setAuthError('');
                      }}
                      className={`flex-1 min-h-[36px] rounded-md text-xs font-semibold transition-all ${
                        isRegisterMode
                          ? 'bg-surface-container-lowest text-primary shadow-sm'
                          : 'text-on-surface-variant'
                      }`}
                    >
                      {lang === 'BM' ? 'Daftar Akaun' : 'Register'}
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-on-surface mb-1" htmlFor="email-input">
                      {t.emailLabel}
                    </label>
                    <input
                      id="email-input"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="aiman.hakim@student.uitm.edu.my"
                      className="w-full min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-on-surface mb-1" htmlFor="password-input">
                      {t.passwordLabel}
                    </label>
                    <input
                      id="password-input"
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loadingAuth}
                    className="w-full min-h-[44px] bg-surface-container-lowest hover:bg-surface-container border border-primary-container/30 text-primary rounded-lg px-4 py-2.5 text-sm font-semibold transition-all active:scale-[0.98]"
                  >
                    {isRegisterMode
                      ? lang === 'BM'
                        ? 'Daftar & Sahkan Emel'
                        : 'Register & Verify Email'
                      : t.loginContinue}
                  </button>
                </form>
              )}

              {authError && (
                <div className="mt-4 p-3 rounded-lg bg-error-container/70 border border-danger/25 text-xs font-medium text-danger">
                  {authError}
                </div>
              )}
            </section>
          )}

          {/* Notis Privasi (PDPA) */}
          <section className="bg-surface-container-lowest/65 backdrop-blur-md rounded-xl p-4 border border-surface-container-lowest/60 shadow-sm flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary-fixed text-primary flex items-center justify-center shrink-0 mt-0.5">
              <span className="material-symbols-outlined text-[20px]">verified_user</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <h2 className="text-sm text-on-surface font-semibold">{t.pdpaTitle}</h2>
              <p className="text-sm text-text-secondary leading-relaxed">{t.pdpaBody}</p>
            </div>
          </section>
        </div>

        {/* Right Column: Mod Demo — Pilih Persona Pantas (Visible when config/app.demoMode is true) */}
        {appConfig.demoMode && (
          <section className="lg:col-span-6 max-w-md w-full mx-auto lg:pt-1">
            <div className="flex items-center justify-between mb-3 px-1">
              <h2 className="font-display text-lg text-primary font-bold">{t.quickPersonaTitle}</h2>
              <span className="text-xs font-semibold text-on-secondary-fixed-variant">
                {t.oneTap}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {PERSONAS.map((persona) => {
                const badgeColor =
                  persona.role === 'ADVISOR'
                    ? 'bg-secondary-fixed text-on-secondary-fixed'
                    : persona.role === 'ORG_ADMIN'
                    ? 'bg-tertiary-fixed text-on-tertiary-fixed'
                    : 'bg-primary-fixed text-primary';

                return (
                  <button
                    key={persona.id}
                    type="button"
                    onClick={() => onSelectDemoPersona(persona)}
                    className="w-full min-h-[56px] text-left bg-surface-container-lowest/80 hover:bg-surface-container-lowest backdrop-blur-md rounded-xl p-3.5 border border-surface-container-lowest/70 shadow-sm hover:shadow-md active:scale-[0.98] transition-all duration-200 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-11 h-11 rounded-xl ${badgeColor} flex items-center justify-center shrink-0`}>
                        <span className="material-symbols-outlined text-[22px]">{persona.icon}</span>
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-base text-on-surface font-semibold truncate">
                          {persona.name}
                        </span>
                        <span className="text-sm text-text-secondary truncate">
                          {lang === 'BM' ? persona.roleLabelBM : persona.roleLabelEN}
                        </span>
                      </div>
                    </div>
                    <span className="material-symbols-outlined text-primary text-[20px] shrink-0">
                      arrow_forward_ios
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
};
