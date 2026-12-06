import React, { useMemo, useState } from 'react';
import {
  AppConfig,
  AppNotification,
  Booking,
  CategoryDoc,
  IncidentRecord,
  Lang,
  OrganizationDoc,
  OverdueRecord,
  Persona,
  PersonaRole,
  RoleAssignmentDoc,
} from '../types';
import { copy } from '../i18n/translations';
import { PERSONAS } from '../data/mockData';
import { EquipmentImage } from './EquipmentImage';

type OfficerTab = 'dashboard' | 'queue' | 'qr' | 'overdue' | 'incidents' | 'settings';

interface OfficerDashboardScreenProps {
  lang: Lang;
  persona: Persona;
  appConfig: AppConfig;
  isFirebaseAuthenticated: boolean;
  organizations: OrganizationDoc[];
  categories: CategoryDoc[];
  roleAssignments: RoleAssignmentDoc[];
  bookings: Booking[];
  overdue: OverdueRecord[];
  incidents: IncidentRecord[];
  notifications: AppNotification[];
  onToggleLang: (lang: Lang) => void;
  onApproveBooking: (id: string) => void;
  onRejectBooking: (id: string, reason: string) => void;
  onHandoverBooking: (id: string) => void;
  onReturnBooking: (id: string) => void;
  onSendOverdueReminder: (id: string) => void;
  onAddIncident: (incident: Omit<IncidentRecord, 'id' | 'reportedAt' | 'status'>) => void;
  onResolveIncident: (id: string) => void;
  onSaveAppConfig: (nextConfig: AppConfig) => Promise<void>;
  onUpsertRoleAssignment: (assignment: RoleAssignmentDoc) => Promise<void>;
  onDeleteRoleAssignment: (email: string) => Promise<void>;
  onMarkNotificationsRead: () => void;
  onSwitchPersona: (persona: Persona) => void;
  onLogout: () => void;
  onToast: (msg: string) => void;
}

export const OfficerDashboardScreen: React.FC<OfficerDashboardScreenProps> = ({
  lang,
  persona,
  appConfig,
  isFirebaseAuthenticated,
  organizations,
  categories,
  roleAssignments,
  bookings,
  overdue,
  incidents,
  notifications,
  onToggleLang,
  onApproveBooking,
  onRejectBooking,
  onHandoverBooking,
  onReturnBooking,
  onSendOverdueReminder,
  onAddIncident,
  onResolveIncident,
  onSaveAppConfig,
  onUpsertRoleAssignment,
  onDeleteRoleAssignment,
  onMarkNotificationsRead,
  onSwitchPersona,
  onLogout,
  onToast,
}) => {
  const t = copy[lang];
  const isAdmin = persona.role === 'ORG_ADMIN';

  const [activeTab, setActiveTab] = useState<OfficerTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);

  // Counter QR Lookup state
  const [manualCode, setManualCode] = useState('BK-2026-000012');
  const [matchedBookingId, setMatchedBookingId] = useState<string>('BK-2026-000012');
  const [checkStudentId, setCheckStudentId] = useState(true);
  const [checkQty, setCheckQty] = useState(true);
  const [checkCondition, setCheckCondition] = useState(false);

  // Reject Modal state
  const [rejectModalId, setRejectModalId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Incident Form state
  const [incBookingRef, setIncBookingRef] = useState('BK-2026-000012');
  const [incEquip, setIncEquip] = useState('');
  const [incBorrower, setIncBorrower] = useState('');
  const [incSeverity, setIncSeverity] = useState<'RINGAN' | 'SEDERHANA' | 'KRITIKAL'>('SEDERHANA');
  const [incDesc, setIncDesc] = useState('');

  // Admin Config Form state
  const [draftDemoMode, setDraftDemoMode] = useState(appConfig.demoMode);
  const [draftBreakStart, setDraftBreakStart] = useState(appConfig.fridayBreakStart);
  const [draftBreakEnd, setDraftBreakEnd] = useState(appConfig.fridayBreakEnd);
  const [draftAmberHours, setDraftAmberHours] = useState(appConfig.slaAmberHours);
  const [draftRedHours, setDraftRedHours] = useState(appConfig.slaRedHours);
  const [savingConfig, setSavingConfig] = useState(false);

  // Admin Role Assignment Form state
  const [raEmail, setRaEmail] = useState('');
  const [raRole, setRaRole] = useState<PersonaRole>('OFFICER');
  const [raOrg, setRaOrg] = useState('PTAR');
  const [savingRole, setSavingRole] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const pendingQueue = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings.filter((b) => {
      const isPending = b.status === 'MENUNGGU_PEGAWAI' || b.status === 'MENUNGGU_PENASIHAT';
      if (!isPending) return false;
      if (!q) return true;
      return (
        b.id.toLowerCase().includes(q) ||
        b.applicantName.toLowerCase().includes(q) ||
        b.programName.toLowerCase().includes(q) ||
        b.items.some(
          (i) => i.nameBM.toLowerCase().includes(q) || i.nameEN.toLowerCase().includes(q)
        )
      );
    });
  }, [bookings, searchQuery]);

  const filteredOverdue = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return overdue.filter((o) => {
      if (!q) return true;
      return (
        o.borrowerName.toLowerCase().includes(q) ||
        o.bookingRef.toLowerCase().includes(q) ||
        o.equipmentNameBM.toLowerCase().includes(q) ||
        o.equipmentNameEN.toLowerCase().includes(q)
      );
    });
  }, [overdue, searchQuery]);

  const pickupTodayCount =
    4 + bookings.filter((b) => b.status === 'DILULUSKAN' || b.status === 'DIAMBIL').length;
  const returnTodayCount = 2 + bookings.filter((b) => b.status === 'DIPULANGKAN').length;
  const pendingApprovalCount = pendingQueue.length;
  const overdueCount = overdue.length;

  const scannedBooking = bookings.find((b) => b.id === matchedBookingId) || bookings[0];

  const handleLookupCode = (codeToFind?: string) => {
    const query = (codeToFind ?? manualCode).trim().toLowerCase();
    if (!query) return;
    const found = bookings.find(
      (b) => b.id.toLowerCase() === query || b.pickupCode.toLowerCase() === query
    );
    if (found) {
      setMatchedBookingId(found.id);
      setManualCode(found.id);
      setCheckStudentId(true);
      setCheckQty(true);
      setCheckCondition(false);
      onToast(
        lang === 'BM'
          ? `Rekod ${found.id} (${found.applicantName}) dimuatkan untuk semakan.`
          : `Record ${found.id} (${found.applicantName}) loaded for verification.`
      );
    } else {
      onToast(
        lang === 'BM' ? 'Tiada rekod tempahan sepadan ditemui.' : 'No matching booking record found.'
      );
    }
  };

  const handleCounterConfirm = () => {
    if (!scannedBooking) return;
    if (!checkStudentId || !checkQty || !checkCondition) {
      onToast(
        lang === 'BM'
          ? 'Sila tandakan semua semakan kaunter sebelum mengesahkan.'
          : 'Please check all counter verification items before confirming.'
      );
      return;
    }

    if (scannedBooking.status === 'DILULUSKAN') {
      onHandoverBooking(scannedBooking.id);
    } else if (scannedBooking.status === 'DIAMBIL') {
      onReturnBooking(scannedBooking.id);
    } else if (scannedBooking.status === 'MENUNGGU_PEGAWAI') {
      onApproveBooking(scannedBooking.id);
    } else {
      onToast(
        lang === 'BM'
          ? `Tempahan ${scannedBooking.id} berada dalam status ${scannedBooking.status}.`
          : `Booking ${scannedBooking.id} is currently ${scannedBooking.status}.`
      );
    }
  };

  const handleSaveConfigSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      await onSaveAppConfig({
        ...appConfig,
        demoMode: draftDemoMode,
        fridayBreakStart: draftBreakStart,
        fridayBreakEnd: draftBreakEnd,
        slaAmberHours: Number(draftAmberHours) || 48,
        slaRedHours: Number(draftRedHours) || 72,
      });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleAddRoleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedEmail = raEmail.trim().toLowerCase();
    if (!cleanedEmail || !cleanedEmail.includes('@')) return;
    setSavingRole(true);
    try {
      await onUpsertRoleAssignment({
        email: cleanedEmail,
        role: raRole,
        organizationId: raOrg,
        active: true,
        assignedBy: persona.email,
      });
      setRaEmail('');
    } finally {
      setSavingRole(false);
    }
  };

  const navItems: Array<{ id: OfficerTab; icon: string; labelBM: string; labelEN: string }> = [
    { id: 'dashboard', icon: 'dashboard', labelBM: 'Papan Pemuka', labelEN: 'Dashboard' },
    { id: 'queue', icon: 'fact_check', labelBM: 'Giliran Kelulusan', labelEN: 'Approval Queue' },
    { id: 'qr', icon: 'qr_code_scanner', labelBM: 'Imbasan QR Kaunter', labelEN: 'Counter QR Scan' },
    { id: 'overdue', icon: 'schedule', labelBM: 'Senarai Lewat', labelEN: 'Overdue List' },
    { id: 'incidents', icon: 'report_problem', labelBM: 'Insiden', labelEN: 'Incidents' },
  ];

  const getSlaBadgeClass = (level: Booking['slaLevel']) => {
    if (level === 'RED') return 'bg-error-container text-danger';
    if (level === 'AMBER') return 'bg-secondary-fixed text-warning';
    return 'bg-success/15 text-success';
  };

  const showQueueSection = activeTab === 'dashboard' || activeTab === 'queue';
  const showOverdueSection = activeTab === 'dashboard' || activeTab === 'overdue';
  const showQrSection = activeTab === 'dashboard' || activeTab === 'qr';

  return (
    <div className="min-h-screen ambient-mesh text-on-surface flex">
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-inverse-surface/40 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* SideNavBar */}
      <aside
        className={`fixed left-0 top-0 h-screen rounded-r-xl w-64 p-4 z-50 flex flex-col justify-between bg-surface-container-lowest/90 lg:bg-surface-container-lowest/80 backdrop-blur-md shadow-md transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          <div className="flex items-center justify-between px-2 py-3 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-container flex items-center justify-center text-on-primary shadow-sm shrink-0">
                <span className="material-symbols-outlined">qr_code_2</span>
              </div>
              <div>
                <div className="font-display text-lg font-bold text-primary tracking-tight leading-tight">
                  {t.appTitle}
                </div>
                <div className="text-xs font-semibold text-on-surface-variant">
                  {isAdmin
                    ? lang === 'BM'
                      ? 'Pentadbir Organisasi'
                      : 'Org Admin Console'
                    : t.officerSubtitle}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Tutup menu"
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-on-surface-variant"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          <nav aria-label="Navigasi Utama" className="space-y-1.5">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg min-h-[44px] text-left transition-all duration-200 ${
                    active
                      ? 'bg-primary-fixed/70 text-primary font-bold'
                      : 'text-on-surface-variant font-medium hover:bg-surface-container-high hover:text-primary'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined ${
                      active ? 'material-symbols-filled' : ''
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span className="text-sm whitespace-nowrap">
                    {lang === 'BM' ? item.labelBM : item.labelEN}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-1.5 pt-4 border-t border-outline-variant/30">
          <button
            type="button"
            onClick={() => {
              setActiveTab('settings');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg min-h-[44px] text-left transition-all ${
              activeTab === 'settings'
                ? 'bg-primary-fixed/70 text-primary font-bold'
                : 'text-on-surface-variant font-medium hover:bg-surface-container-high hover:text-primary'
            }`}
          >
            <span className="material-symbols-outlined">settings</span>
            <span className="text-sm">
              {isAdmin ? (lang === 'BM' ? 'Tetapan & Peranan' : 'Config & Roles') : t.settings}
            </span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg min-h-[44px] text-left text-danger font-medium hover:bg-error-container/40 transition-all"
          >
            <span className="material-symbols-outlined">logout</span>
            <span className="text-sm">{t.logout}</span>
          </button>
        </div>
      </aside>

      {/* Main Wrapper */}
      <div className="lg:pl-64 flex-1 min-w-0 flex flex-col">
        {/* TopNavBar */}
        <header className="sticky top-0 z-30 w-full px-4 sm:px-6 py-3 flex justify-between items-center gap-3 bg-surface-container-lowest/80 backdrop-blur-md shadow-md">
          <div className="flex items-center gap-3 flex-1 max-w-md min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Menu"
              className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-primary hover:bg-surface-container"
            >
              <span className="material-symbols-outlined">menu</span>
            </button>
            <div className="relative w-full min-w-0">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">
                search
              </span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  lang === 'BM'
                    ? 'Cari no. rujukan, pelajar, atau peralatan...'
                    : 'Search reference, student, or equipment...'
                }
                className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/60 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary-container"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
              <span className="material-symbols-outlined text-[16px]">apartment</span>
              {persona.role === 'ORG_ADMIN' ? 'ORG_ADMIN · PTAR / HEP' : 'PTAR / HEP'}
            </span>

            {appConfig.demoMode && (
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary-container text-on-secondary-fixed text-xs font-semibold min-h-[36px] whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[16px]">science</span>
                MOD DEMO
              </button>
            )}

            <button
              type="button"
              onClick={() => onToggleLang(lang === 'BM' ? 'EN' : 'BM')}
              className="px-3 py-2 rounded-lg min-h-[44px] bg-surface-container-lowest/80 border border-outline-variant/50 text-primary text-xs font-semibold hover:bg-surface-container-high active:scale-95 transition-all whitespace-nowrap"
            >
              {lang === 'BM' ? 'BM / EN' : 'EN / BM'}
            </button>

            <div className="relative">
              <button
                type="button"
                aria-label="Notifikasi"
                onClick={() => {
                  setShowNotifications((prev) => !prev);
                  onMarkNotificationsRead();
                }}
                className="relative p-2.5 rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high hover:text-primary active:scale-95 transition-all"
              >
                <span className="material-symbols-outlined">notifications_active</span>
                {unreadCount > 0 && (
                  <span className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-danger" />
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 z-50 glass-card rounded-xl p-3 shadow-xl border border-outline-variant/40 space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <span className="font-display text-sm font-bold text-primary">
                      {lang === 'BM' ? 'Notifikasi Kaunter' : 'Counter Notifications'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowNotifications(false)}
                      className="text-xs text-text-secondary hover:text-primary"
                    >
                      {lang === 'BM' ? 'Tutup' : 'Close'}
                    </button>
                  </div>
                  {notifications.map((n) => (
                    <div key={n.id} className="p-2.5 rounded-lg bg-surface-container-low/80 text-xs">
                      <div className="flex justify-between font-semibold text-on-surface">
                        <span>{lang === 'BM' ? n.titleBM : n.titleEN}</span>
                        <span className="text-text-secondary">{n.time}</span>
                      </div>
                      <p className="text-text-secondary mt-0.5">
                        {lang === 'BM' ? n.bodyBM : n.bodyEN}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              title={persona.name}
              className="rounded-full focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <EquipmentImage
                src={persona.avatarUrl || ''}
                alt={persona.name}
                icon={persona.icon}
                className="w-10 h-10 rounded-full border-2 border-primary-fixed shadow-sm"
              />
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-on-surface">
                {t.officerPageTitle}
              </h1>
              <p className="text-sm text-on-surface-variant mt-0.5">{t.officerPageDesc}</p>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant bg-surface-container-lowest/80 px-3 py-2 rounded-lg border border-outline-variant/40">
              <span className="material-symbols-outlined text-[18px] text-success">check_circle</span>
              <span>{t.counterActiveBanner}</span>
            </div>
          </div>

          {/* KPI Row */}
          {activeTab !== 'incidents' && activeTab !== 'settings' && (
            <section
              aria-label="Ringkasan Operasi Hari Ini"
              className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
            >
              <div className="glass-card rounded-xl p-5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-on-surface-variant">{t.kpiPickupToday}</p>
                  <p className="font-display text-3xl font-bold text-primary mt-1 tabular-nums">
                    {pickupTodayCount}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-primary-fixed/80 text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined">inventory_2</span>
                </div>
              </div>

              <div className="glass-card rounded-xl p-5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-on-surface-variant">{t.kpiReturnToday}</p>
                  <p className="font-display text-3xl font-bold text-primary mt-1 tabular-nums">
                    {returnTodayCount}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-primary-fixed/80 text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined">assignment_return</span>
                </div>
              </div>

              <div className="glass-card rounded-xl p-5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-on-surface-variant">
                    {t.kpiPendingApproval}
                  </p>
                  <p className="font-display text-3xl font-bold text-warning mt-1 tabular-nums">
                    {pendingApprovalCount}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-secondary-fixed/80 text-warning flex items-center justify-center">
                  <span className="material-symbols-outlined">pending_actions</span>
                </div>
              </div>

              <div className="glass-card rounded-xl p-5 flex items-center justify-between border-danger/30">
                <div>
                  <p className="text-sm font-medium text-danger">{t.kpiOverdue}</p>
                  <p className="font-display text-3xl font-bold text-danger mt-1 tabular-nums">
                    {overdueCount}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-error-container text-danger flex items-center justify-center">
                  <span className="material-symbols-outlined">warning</span>
                </div>
              </div>
            </section>
          )}

          {/* Incidents Tab */}
          {activeTab === 'incidents' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <section className="lg:col-span-7 glass-card rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-on-surface">
                    {lang === 'BM' ? 'Rekod Insiden & Kerosakan' : 'Incident & Damage Log'}
                  </h2>
                  <span className="text-xs font-semibold text-text-secondary tabular-nums">
                    {incidents.length} {lang === 'BM' ? 'Rekod' : 'Records'}
                  </span>
                </div>
                <div className="space-y-3">
                  {incidents.map((inc) => (
                    <div
                      key={inc.id}
                      className="p-4 rounded-xl bg-surface-container-lowest/85 border border-outline-variant/40 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-primary">{inc.id}</span>
                          <span className="text-xs text-text-secondary">· {inc.bookingRef}</span>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold ${
                            inc.status === 'TERBUKA'
                              ? 'bg-error-container text-danger'
                              : 'bg-success/15 text-success'
                          }`}
                        >
                          {inc.status} · {inc.severity}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-on-surface">
                        {inc.equipmentName} — {inc.borrowerName}
                      </p>
                      <p className="text-sm text-text-secondary">{inc.description}</p>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs text-text-secondary">{inc.reportedAt}</span>
                        {inc.status === 'TERBUKA' && (
                          <button
                            type="button"
                            onClick={() => onResolveIncident(inc.id)}
                            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-primary-container text-on-primary text-xs font-semibold hover:bg-primary-hover"
                          >
                            {lang === 'BM' ? 'Tandakan Selesai' : 'Mark Resolved'}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="lg:col-span-5 glass-card rounded-xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-on-surface">
                  {lang === 'BM' ? 'Lapor Insiden Baru' : 'Log New Incident'}
                </h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!incEquip.trim() || !incDesc.trim()) return;
                    onAddIncident({
                      bookingRef: incBookingRef,
                      equipmentName: incEquip,
                      borrowerName: incBorrower || 'Pelajar UiTM',
                      severity: incSeverity,
                      description: incDesc,
                    });
                    setIncEquip('');
                    setIncBorrower('');
                    setIncDesc('');
                  }}
                  className="space-y-3"
                >
                  <div>
                    <label className="block text-xs font-semibold text-text-secondary mb-1">
                      {t.colRef}
                    </label>
                    <input
                      type="text"
                      value={incBookingRef}
                      onChange={(e) => setIncBookingRef(e.target.value)}
                      className="w-full min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-text-secondary mb-1">
                      {t.colEquipment}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: Mikrofon Tanpa Wayar #2"
                      value={incEquip}
                      onChange={(e) => setIncEquip(e.target.value)}
                      className="w-full min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-text-secondary mb-1">
                      {t.colApplicant}
                    </label>
                    <input
                      type="text"
                      placeholder="Nama Peminjam"
                      value={incBorrower}
                      onChange={(e) => setIncBorrower(e.target.value)}
                      className="w-full min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-text-secondary mb-1">
                      {lang === 'BM' ? 'Tahap Kesan' : 'Severity'}
                    </label>
                    <select
                      value={incSeverity}
                      onChange={(e) =>
                        setIncSeverity(e.target.value as 'RINGAN' | 'SEDERHANA' | 'KRITIKAL')
                      }
                      className="w-full min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant px-3 text-sm"
                    >
                      <option value="RINGAN">RINGAN</option>
                      <option value="SEDERHANA">SEDERHANA</option>
                      <option value="KRITIKAL">KRITIKAL</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-text-secondary mb-1">
                      {lang === 'BM' ? 'Butiran Kerosakan / Kehilangan' : 'Incident Description'}
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={incDesc}
                      onChange={(e) => setIncDesc(e.target.value)}
                      className="w-full rounded-lg bg-surface-container-lowest border border-outline-variant p-3 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full min-h-[44px] rounded-lg bg-primary-container hover:bg-primary-hover text-on-primary text-sm font-semibold transition-colors"
                  >
                    {lang === 'BM' ? 'Rekodkan Insiden' : 'Submit Incident Report'}
                  </button>
                </form>
              </section>
            </div>
          )}

          {/* Settings, config/app & roleAssignments Tab */}
          {activeTab === 'settings' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Firestore config/app Management */}
              <section className="lg:col-span-6 glass-card rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-on-surface">
                    {lang === 'BM' ? 'Konfigurasi Sistem (config/app)' : 'System Config (config/app)'}
                  </h2>
                  <span className="text-xs font-mono font-semibold text-primary">
                    {isAdmin ? 'ORG_ADMIN' : 'READ-ONLY'}
                  </span>
                </div>

                <form onSubmit={handleSaveConfigSubmit} className="space-y-3.5 text-sm">
                  <label className="flex items-center justify-between p-3.5 rounded-xl bg-surface-container-low/80 border border-outline-variant/40 cursor-pointer">
                    <div>
                      <p className="font-semibold text-on-surface">
                        {lang === 'BM' ? 'Mod Demo (config/app.demoMode)' : 'Demo Mode (config/app.demoMode)'}
                      </p>
                      <p className="text-xs text-text-secondary">
                        {lang === 'BM'
                          ? 'Jika dimatikan, hanya domain @student.uitm.edu.my dan @uitm.edu.my dibenarkan.'
                          : 'When off, only @student.uitm.edu.my and @uitm.edu.my emails are allowed.'}
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      disabled={!isAdmin}
                      checked={draftDemoMode}
                      onChange={(e) => setDraftDemoMode(e.target.checked)}
                      className="w-5 h-5 rounded text-primary-container focus:ring-primary-container"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-text-secondary mb-1">
                        {lang === 'BM' ? 'Mula Rehat Jumaat' : 'Friday Break Start'}
                      </label>
                      <input
                        type="text"
                        disabled={!isAdmin}
                        value={draftBreakStart}
                        onChange={(e) => setDraftBreakStart(e.target.value)}
                        className="w-full min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant px-3 font-mono text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-text-secondary mb-1">
                        {lang === 'BM' ? 'Tamat Rehat Jumaat' : 'Friday Break End'}
                      </label>
                      <input
                        type="text"
                        disabled={!isAdmin}
                        value={draftBreakEnd}
                        onChange={(e) => setDraftBreakEnd(e.target.value)}
                        className="w-full min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant px-3 font-mono text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-text-secondary mb-1">
                        {lang === 'BM' ? 'SLA Amaran (Jam)' : 'Amber SLA (Hours)'}
                      </label>
                      <input
                        type="number"
                        disabled={!isAdmin}
                        value={draftAmberHours}
                        onChange={(e) => setDraftAmberHours(Number(e.target.value))}
                        className="w-full min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant px-3 font-mono text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-text-secondary mb-1">
                        {lang === 'BM' ? 'SLA Merah (Jam)' : 'Red SLA (Hours)'}
                      </label>
                      <input
                        type="number"
                        disabled={!isAdmin}
                        value={draftRedHours}
                        onChange={(e) => setDraftRedHours(Number(e.target.value))}
                        className="w-full min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant px-3 font-mono text-sm tabular-nums"
                      />
                    </div>
                  </div>

                  {isAdmin && isFirebaseAuthenticated && (
                    <button
                      type="submit"
                      disabled={savingConfig}
                      className="w-full min-h-[44px] rounded-lg bg-primary-container hover:bg-primary-hover text-on-primary text-sm font-semibold transition-colors"
                    >
                      {savingConfig
                        ? lang === 'BM'
                          ? 'Menyimpan...'
                          : 'Saving...'
                        : lang === 'BM'
                        ? 'Simpan ke Firestore (config/app)'
                        : 'Save to Firestore (config/app)'}
                    </button>
                  )}

                  {!isFirebaseAuthenticated && isAdmin && (
                    <p className="text-xs text-warning font-medium">
                      {lang === 'BM'
                        ? 'Log masuk melalui Firebase Auth (Google/Emel) untuk menulis perubahan ke Firestore.'
                        : 'Sign in with Firebase Auth (Google/Email) to persist changes to Firestore.'}
                    </p>
                  )}
                </form>

                {/* Organizations & Categories loaded from Firestore */}
                <div className="pt-3 border-t border-outline-variant/30 space-y-2">
                  <p className="text-xs font-semibold text-text-secondary">
                    {lang === 'BM' ? 'Organisasi & Kategori Aktif' : 'Active Organizations & Categories'}
                  </p>
                  <div className="text-xs text-on-surface space-y-1">
                    <p>
                      <span className="font-semibold">Units:</span>{' '}
                      {organizations.length > 0
                        ? organizations.map((o) => o.code).join(' · ')
                        : 'PTAR · HEP · PSUKAN · FSKM'}
                    </p>
                    <p>
                      <span className="font-semibold">Categories:</span>{' '}
                      {categories.length > 0
                        ? categories.map((c) => (lang === 'BM' ? c.nameBM : c.nameEN)).join(' · ')
                        : 'AV · IT · Sukan · Luar & Acara'}
                    </p>
                  </div>
                </div>
              </section>

              {/* Right Settings Column: Role Assignments (ORG_ADMIN) + Demo Switcher */}
              <div className="lg:col-span-6 space-y-6">
                {isAdmin && (
                  <section className="glass-card rounded-xl p-6 space-y-4">
                    <h2 className="font-display text-lg font-bold text-on-surface">
                      {lang === 'BM'
                        ? 'Agihan Peranan (roleAssignments)'
                        : 'Role Assignments (roleAssignments)'}
                    </h2>
                    <p className="text-xs text-text-secondary">
                      {lang === 'BM'
                        ? 'Pengguna baharu akan menerima peranan ini secara automatik pada log masuk pertama.'
                        : 'New users automatically receive this assigned role upon first sign-in.'}
                    </p>

                    {isFirebaseAuthenticated && (
                      <form onSubmit={handleAddRoleSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                        <input
                          type="email"
                          required
                          value={raEmail}
                          onChange={(e) => setRaEmail(e.target.value)}
                          placeholder="staff@uitm.edu.my"
                          className="sm:col-span-5 min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant px-3 text-sm"
                        />
                        <select
                          value={raRole}
                          onChange={(e) => setRaRole(e.target.value as PersonaRole)}
                          className="sm:col-span-4 min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant px-2 text-sm"
                        >
                          <option value="STUDENT">STUDENT</option>
                          <option value="ADVISOR">ADVISOR</option>
                          <option value="OFFICER">OFFICER</option>
                          <option value="ORG_ADMIN">ORG_ADMIN</option>
                        </select>
                        <select
                          value={raOrg}
                          onChange={(e) => setRaOrg(e.target.value)}
                          className="sm:col-span-3 min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant px-2 text-sm"
                        >
                          <option value="PTAR">PTAR</option>
                          <option value="HEP">HEP</option>
                          <option value="PSUKAN">PSUKAN</option>
                          <option value="FSKM">FSKM</option>
                        </select>
                        <button
                          type="submit"
                          disabled={savingRole}
                          className="sm:col-span-12 min-h-[44px] rounded-lg bg-primary-container hover:bg-primary-hover text-on-primary text-sm font-semibold"
                        >
                          {savingRole
                            ? lang === 'BM'
                              ? 'Menyimpan...'
                              : 'Saving...'
                            : lang === 'BM'
                            ? 'Tetapkan Peranan Pengguna'
                            : 'Assign User Role'}
                        </button>
                      </form>
                    )}

                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {roleAssignments.length === 0 ? (
                        <p className="text-xs text-text-secondary py-2">
                          {lang === 'BM'
                            ? 'Tiada rekod agihan peranan dimuatkan.'
                            : 'No role assignment records loaded yet.'}
                        </p>
                      ) : (
                        roleAssignments.map((ra) => (
                          <div
                            key={ra.email}
                            className="flex items-center justify-between gap-2 p-3 rounded-lg bg-surface-container-lowest/85 border border-outline-variant/40 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-mono font-semibold text-on-surface truncate">
                                {ra.email}
                              </p>
                              <p className="text-text-secondary">
                                {ra.role} · {ra.organizationId}
                              </p>
                            </div>
                            {isFirebaseAuthenticated && (
                              <button
                                type="button"
                                onClick={() => onDeleteRoleAssignment(ra.email)}
                                className="min-h-[36px] px-2.5 rounded-lg text-danger hover:bg-error-container/50 font-semibold shrink-0"
                              >
                                {lang === 'BM' ? 'Padam' : 'Remove'}
                              </button>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </section>
                )}

                {appConfig.demoMode && (
                  <section className="glass-card rounded-xl p-6 space-y-4">
                    <h2 className="font-display text-lg font-bold text-on-surface">
                      {t.quickPersonaTitle}
                    </h2>
                    <div className="space-y-2.5">
                      {PERSONAS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => onSwitchPersona(p)}
                          className={`w-full min-h-[54px] p-3 rounded-xl border text-left flex items-center justify-between transition-all ${
                            p.id === persona.id
                              ? 'bg-primary-fixed/70 border-primary-container text-primary'
                              : 'bg-surface-container-lowest/80 border-outline-variant/40 hover:bg-surface-container'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span className="material-symbols-outlined">{p.icon}</span>
                            <div>
                              <p className="text-sm font-semibold text-on-surface">{p.name}</p>
                              <p className="text-xs text-text-secondary">
                                {lang === 'BM' ? p.roleLabelBM : p.roleLabelEN}
                              </p>
                            </div>
                          </div>
                          {p.id === persona.id && (
                            <span className="material-symbols-outlined text-primary">check_circle</span>
                          )}
                        </button>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            </div>
          )}

          {/* Main 2-Column Dashboard Layout */}
          {activeTab !== 'incidents' && activeTab !== 'settings' && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {(showQueueSection || showOverdueSection) && (
                <div
                  className={`${
                    showQrSection ? 'lg:col-span-8' : 'lg:col-span-12'
                  } space-y-6`}
                >
                  {showQueueSection && (
                    <div className="glass-card rounded-xl p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                        <div>
                          <h2 className="font-display text-lg sm:text-xl font-bold text-on-surface">
                            {t.approvalQueueTitle}
                          </h2>
                          <p className="text-sm text-on-surface-variant">{t.approvalQueueDesc}</p>
                        </div>
                        <span className="text-xs font-semibold text-primary tabular-nums">
                          {pendingQueue.length} {t.applicationsCountSuffix}
                        </span>
                      </div>

                      {pendingQueue.length === 0 ? (
                        <div className="py-8 text-center text-sm text-text-secondary">
                          {lang === 'BM'
                            ? 'Semua permohonan telah diproses.'
                            : 'All applications have been processed.'}
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="border-b border-outline-variant/50 text-xs font-semibold text-on-surface-variant">
                                <th className="py-3 pr-4">{t.colRef}</th>
                                <th className="py-3 pr-4">{t.colApplicant}</th>
                                <th className="py-3 pr-4">{t.colEquipment}</th>
                                <th className="py-3 pr-4">{t.colDate}</th>
                                <th className="py-3 pr-4">{t.colSla}</th>
                                <th className="py-3 text-right">{t.colAction}</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-outline-variant/30 text-sm">
                              {pendingQueue.map((row) => {
                                const firstItem = row.items[0];
                                const itemLabel = firstItem
                                  ? lang === 'BM'
                                    ? firstItem.nameBM
                                    : firstItem.nameEN
                                  : '-';
                                const dateShort = row.pickupDate.split(',')[0];

                                return (
                                  <tr
                                    key={row.id}
                                    className="hover:bg-surface-container-low/60 transition-colors"
                                  >
                                    <td className="py-3.5 pr-4 font-mono font-semibold text-primary whitespace-nowrap tabular-nums">
                                      {row.id}
                                    </td>
                                    <td className="py-3.5 pr-4 whitespace-nowrap">
                                      {row.applicantName}
                                    </td>
                                    <td className="py-3.5 pr-4 whitespace-nowrap">{itemLabel}</td>
                                    <td className="py-3.5 pr-4 whitespace-nowrap tabular-nums">
                                      {dateShort}
                                    </td>
                                    <td className="py-3.5 pr-4 whitespace-nowrap">
                                      <span
                                        className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold ${getSlaBadgeClass(
                                          row.slaLevel
                                        )}`}
                                      >
                                        {lang === 'BM' ? row.slaHoursLabelBM : row.slaHoursLabelEN}
                                      </span>
                                    </td>
                                    <td className="py-3.5 text-right whitespace-nowrap">
                                      <div className="inline-flex items-center gap-2">
                                        <button
                                          type="button"
                                          onClick={() => onApproveBooking(row.id)}
                                          className="px-3 py-2 min-h-[40px] rounded-lg bg-primary-container hover:bg-primary-hover text-on-primary text-xs font-semibold active:scale-95 transition-all"
                                        >
                                          {t.approveBtn}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setRejectModalId(row.id);
                                            setRejectReason('');
                                          }}
                                          className="px-3 py-2 min-h-[40px] rounded-lg bg-surface-container-lowest border border-danger/40 text-danger hover:bg-error-container/40 text-xs font-semibold active:scale-95 transition-all"
                                        >
                                          {t.rejectBtn}
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {showOverdueSection && (
                    <div className="glass-card rounded-xl p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                        <div>
                          <h2 className="font-display text-lg sm:text-xl font-bold text-on-surface">
                            {t.overdueListTitle}
                          </h2>
                          <p className="text-sm text-on-surface-variant">{t.overdueListDesc}</p>
                        </div>
                        <span className="px-3 py-1 rounded-lg bg-error-container text-danger text-xs font-semibold tabular-nums">
                          {filteredOverdue.length} {t.overdueCasesSuffix}
                        </span>
                      </div>

                      <div className="space-y-3">
                        {filteredOverdue.map((ov) => (
                          <div
                            key={ov.id}
                            className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-surface-container-lowest/85 border border-danger/20"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-10 h-10 rounded-lg bg-error-container text-danger flex items-center justify-center shrink-0">
                                <span className="material-symbols-outlined">schedule</span>
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-on-surface truncate">
                                  {ov.borrowerName} ·{' '}
                                  {lang === 'BM' ? ov.equipmentNameBM : ov.equipmentNameEN}
                                </p>
                                <p className="text-xs sm:text-sm text-on-surface-variant tabular-nums">
                                  {t.phoneLabel}: {ov.phone}
                                  {ov.remindedAt && (
                                    <span className="text-success font-medium ml-2">
                                      · {lang === 'BM' ? 'Peringatan dihantar' : 'Reminded'} (
                                      {ov.remindedAt})
                                    </span>
                                  )}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              <span className="px-3 py-1 rounded-lg bg-error-container text-danger text-xs font-semibold tabular-nums">
                                {ov.daysOverdue} {t.daysLateSuffix}
                              </span>
                              <button
                                type="button"
                                onClick={() => onSendOverdueReminder(ov.id)}
                                className="px-3 py-2 min-h-[40px] rounded-lg bg-surface-container-lowest border border-outline-variant text-primary hover:bg-surface-container-high text-xs font-semibold active:scale-95 transition-all whitespace-nowrap"
                              >
                                {t.sendReminder}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {showQrSection && (
                <aside
                  className={`${
                    activeTab === 'qr' ? 'lg:col-span-12 max-w-xl mx-auto w-full' : 'lg:col-span-4'
                  } glass-card rounded-xl p-5 sm:p-6 space-y-5`}
                >
                  <div>
                    <h2 className="font-display text-lg sm:text-xl font-bold text-on-surface">
                      {t.qrCounterTitle}
                    </h2>
                    <p className="text-sm text-on-surface-variant mt-0.5">{t.qrCounterDesc}</p>
                  </div>

                  <div className="relative rounded-xl overflow-hidden bg-inverse-surface h-52 flex flex-col items-center justify-center border border-primary/30">
                    <div className="absolute inset-x-6 top-3 h-0.5 bg-secondary-container shadow-[0_0_12px_#fdbf40] animate-scanline" />
                    <div className="w-36 h-36 border-2 border-secondary-container/80 rounded-xl flex items-center justify-center">
                      <span className="material-symbols-outlined text-inverse-primary text-[48px]">
                        qr_code_scanner
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-inverse-on-surface/85 mt-3">
                      {t.qrAimInstruction}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {bookings.slice(0, 3).map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => handleLookupCode(b.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-surface-container hover:bg-primary-fixed text-primary text-xs font-mono font-semibold transition-colors"
                      >
                        {lang === 'BM' ? 'Imbas' : 'Scan'} {b.pickupCode}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2">
                    <label
                      className="block text-sm font-medium text-on-surface"
                      htmlFor="manual-code"
                    >
                      {t.manualCodeLabel}
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="manual-code"
                        type="text"
                        value={manualCode}
                        onChange={(e) => setManualCode(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleLookupCode();
                        }}
                        placeholder="BK-2026-000012 / 482915"
                        className="flex-1 min-w-0 min-h-[44px] px-3.5 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant text-sm font-mono text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
                      />
                      <button
                        type="button"
                        onClick={() => handleLookupCode()}
                        className="px-4 min-h-[44px] rounded-lg bg-surface-container-high text-primary text-sm font-semibold hover:bg-primary-fixed active:scale-95 transition-all shrink-0"
                      >
                        {t.searchBtn}
                      </button>
                    </div>
                  </div>

                  {scannedBooking && (
                    <div className="p-4 rounded-xl bg-surface-container-lowest/90 border border-outline-variant/50 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant/30">
                        <div>
                          <p className="font-mono text-xs font-bold text-primary">
                            {scannedBooking.id} · {scannedBooking.pickupCode}
                          </p>
                          <p className="text-sm font-semibold text-on-surface">
                            {scannedBooking.applicantName} ({scannedBooking.applicantId})
                          </p>
                        </div>
                        <span className="text-xs font-semibold px-2 py-1 rounded-lg bg-primary-fixed text-primary">
                          {scannedBooking.status}
                        </span>
                      </div>

                      <p className="text-sm font-semibold text-primary pt-1">
                        {t.counterCheckTitle}
                      </p>

                      <label className="flex items-center gap-3 min-h-[40px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checkStudentId}
                          onChange={(e) => setCheckStudentId(e.target.checked)}
                          className="w-5 h-5 rounded text-primary-container focus:ring-primary-container border-outline"
                        />
                        <span className="text-sm text-on-surface">{t.checkStudentId}</span>
                      </label>

                      <label className="flex items-center gap-3 min-h-[40px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checkQty}
                          onChange={(e) => setCheckQty(e.target.checked)}
                          className="w-5 h-5 rounded text-primary-container focus:ring-primary-container border-outline"
                        />
                        <span className="text-sm text-on-surface tabular-nums">
                          {t.quantityLabel} ×
                          {scannedBooking.items.reduce((acc, i) => acc + i.quantity, 0)} (
                          {scannedBooking.items
                            .map((i) => (lang === 'BM' ? i.nameBM : i.nameEN))
                            .join(', ')}
                          )
                        </span>
                      </label>

                      <label className="flex items-center gap-3 min-h-[40px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checkCondition}
                          onChange={(e) => setCheckCondition(e.target.checked)}
                          className="w-5 h-5 rounded text-primary-container focus:ring-primary-container border-outline"
                        />
                        <span className="text-sm text-on-surface">{t.checkCondition}</span>
                      </label>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleCounterConfirm}
                    className="w-full min-h-[44px] py-3 px-4 rounded-lg bg-primary-container hover:bg-primary-hover text-on-primary text-sm sm:text-base font-medium flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-all"
                  >
                    <span className="material-symbols-outlined text-[20px]">check_circle</span>
                    <span>
                      {scannedBooking?.status === 'DIAMBIL'
                        ? t.confirmReturn
                        : t.confirmHandover}
                    </span>
                  </button>
                </aside>
              )}
            </section>
          )}
        </main>
      </div>

      {rejectModalId && (
        <div className="fixed inset-0 z-50 bg-inverse-surface/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-xl p-5 max-w-md w-full shadow-xl space-y-4">
            <h3 className="font-display text-lg font-bold text-on-surface">
              {lang === 'BM' ? `Tolak Permohonan ${rejectModalId}` : `Reject ${rejectModalId}`}
            </h3>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">
                {lang === 'BM' ? 'Sebab Penolakan' : 'Rejection Reason'}
              </label>
              <textarea
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder={
                  lang === 'BM'
                    ? 'Contoh: Surat sokongan tidak lengkap atau peralatan dalam penyelenggaraan.'
                    : 'e.g. Incomplete supporting document or equipment under maintenance.'
                }
                className="w-full rounded-lg border border-outline-variant p-3 text-sm"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRejectModalId(null)}
                className="flex-1 min-h-[44px] rounded-lg border border-outline-variant text-sm font-medium"
              >
                {lang === 'BM' ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onRejectBooking(
                    rejectModalId,
                    rejectReason.trim() ||
                      (lang === 'BM' ? 'Tiada kelulusan pegawai' : 'Declined by officer')
                  );
                  setRejectModalId(null);
                }}
                className="flex-1 min-h-[44px] rounded-lg bg-danger text-on-error text-sm font-semibold"
              >
                {t.rejectBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
