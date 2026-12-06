import React, { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { auth } from './lib/firebase';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  completeUserProfile,
  DEFAULT_APP_CONFIG,
  deleteRoleAssignment,
  ensureInitialFirestoreSeed,
  fetchAppConfig,
  fetchCategories,
  fetchOrganizations,
  fetchRoleAssignments,
  isDomainAllowed,
  resolveOrCreateUserProfile,
  saveAppConfig,
  updateUserPreferredLang,
  upsertRoleAssignment,
} from './services/firestoreService';
import {
  AppConfig,
  AppNotification,
  AppScreen,
  Booking,
  CartItem,
  CategoryDoc,
  EquipmentItem,
  EquipmentUnit,
  IncidentRecord,
  Lang,
  OrganizationDoc,
  OverdueRecord,
  Persona,
  PersonaRole,
  RoleAssignmentDoc,
  UserProfileDoc,
} from './types';
import {
  INITIAL_BOOKINGS,
  INITIAL_EQUIPMENT,
  INITIAL_INCIDENTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_OVERDUE,
  PERSONAS,
} from './data/mockData';
import { copy } from './i18n/translations';
import { LoginScreen } from './components/LoginScreen';
import { ProfileCompletionScreen } from './components/ProfileCompletionScreen';
import { CatalogueScreen } from './components/CatalogueScreen';
import { EquipmentDetailScreen } from './components/EquipmentDetailScreen';
import { BookingWizardScreen } from './components/BookingWizardScreen';
import { BookingsScreen } from './components/BookingsScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { OfficerDashboardScreen } from './components/OfficerDashboardScreen';

function getAllowedScreens(role: PersonaRole): AppScreen[] {
  switch (role) {
    case 'STUDENT':
      return ['catalogue', 'detail', 'wizard', 'bookings', 'profile', 'profileCompletion'];
    case 'ADVISOR':
      return ['bookings', 'catalogue', 'detail', 'profile', 'profileCompletion'];
    case 'OFFICER':
      return ['officer', 'profile', 'profileCompletion'];
    case 'ORG_ADMIN':
      return ['officer', 'catalogue', 'detail', 'bookings', 'profile', 'profileCompletion'];
  }
}

function getDefaultScreenForRole(role: PersonaRole): AppScreen {
  if (role === 'OFFICER' || role === 'ORG_ADMIN') return 'officer';
  if (role === 'ADVISOR') return 'bookings';
  return 'catalogue';
}

function roleLabels(role: PersonaRole): { bm: string; en: string; icon: string } {
  switch (role) {
    case 'ADVISOR':
      return { bm: 'Penasihat Program', en: 'Program Advisor', icon: 'school' };
    case 'OFFICER':
      return { bm: 'Pegawai Peralatan', en: 'Equipment Officer', icon: 'inventory_2' };
    case 'ORG_ADMIN':
      return { bm: 'Ketua Unit / ORG_ADMIN', en: 'Head of Unit / ORG_ADMIN', icon: 'admin_panel_settings' };
    default:
      return { bm: 'Pelajar / AJK Kelab', en: 'Student / Club Committee', icon: 'person' };
  }
}

export default function App() {
  const [lang, setLang] = useState<Lang>('BM');
  const [screen, setScreen] = useState<AppScreen>('login');
  const [persona, setPersona] = useState<Persona>(PERSONAS[0]);

  // Firebase Auth & Firestore Config/Reference State
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [pendingVerificationUser, setPendingVerificationUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfileDoc | null>(null);
  const [appConfig, setAppConfig] = useState<AppConfig>(DEFAULT_APP_CONFIG);
  const [organizations, setOrganizations] = useState<OrganizationDoc[]>([]);
  const [categories, setCategories] = useState<CategoryDoc[]>([]);
  const [roleAssignments, setRoleAssignments] = useState<RoleAssignmentDoc[]>([]);

  const [equipment, setEquipment] = useState<EquipmentItem[]>(INITIAL_EQUIPMENT);
  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string>(INITIAL_EQUIPMENT[1].id);
  const [dateRangeLabel, setDateRangeLabel] = useState<string>('12–13 Dis 2026');

  const [cart, setCart] = useState<CartItem[]>([
    { equipmentId: 'kanopi-10x10', quantity: 6 },
    { equipmentId: 'sistem-pa', quantity: 1 },
  ]);

  const [bookings, setBookings] = useState<Booking[]>(INITIAL_BOOKINGS);
  const [selectedBookingId, setSelectedBookingId] = useState<string>('BK-2026-000012');
  const [overdue, setOverdue] = useState<OverdueRecord[]>(INITIAL_OVERDUE);
  const [incidents, setIncidents] = useState<IncidentRecord[]>(INITIAL_INCIDENTS);
  const [notifications, setNotifications] = useState<AppNotification[]>(INITIAL_NOTIFICATIONS);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const seededRef = useRef(false);

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
    if (toastTimer.current) {
      window.clearTimeout(toastTimer.current);
    }
    toastTimer.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 3200);
  }, []);

  const hydrateAuthenticatedUser = useCallback(
    async (user: User, activeConfig: AppConfig, configExists: boolean) => {
      const email = (user.email || '').toLowerCase();

      // Domain Check unless config/app.demoMode is true
      if (!isDomainAllowed(email, activeConfig)) {
        await signOut(auth);
        setFirebaseUser(null);
        setUserProfile(null);
        setScreen('login');
        showToast(
          lang === 'BM'
            ? `Domain ${email} tidak dibenarkan. Hanya @student.uitm.edu.my & @uitm.edu.my.`
            : `Domain ${email} is not permitted. Only @student.uitm.edu.my & @uitm.edu.my allowed.`
        );
        return;
      }

      if (!user.emailVerified) {
        setPendingVerificationUser(user);
        setScreen('login');
        return;
      }
      setPendingVerificationUser(null);

      // Seed config/app, organizations, categories, and initial roleAssignments once for admin
      if (!configExists && !seededRef.current && email === BOOTSTRAPPED_ADMIN_EMAIL) {
        seededRef.current = true;
        await ensureInitialFirestoreSeed(email);
      }

      const profile = await resolveOrCreateUserProfile(user, lang);
      setUserProfile(profile);
      setLang(profile.preferredLang);

      const labels = roleLabels(profile.role);
      setPersona({
        id: profile.uid,
        name: profile.displayName,
        email: profile.email,
        role: profile.role,
        roleLabelBM: labels.bm,
        roleLabelEN: labels.en,
        unit: profile.facultyOrClub || profile.organizationId || 'UiTM',
        phone: profile.phone || '',
        studentOrStaffId: profile.studentOrStaffId || '',
        icon: labels.icon,
      });

      const [orgs, cats] = await Promise.all([
        fetchOrganizations().catch(() => []),
        fetchCategories().catch(() => []),
      ]);
      setOrganizations(orgs);
      setCategories(cats);

      if (profile.role === 'ORG_ADMIN') {
        const assignments = await fetchRoleAssignments().catch(() => []);
        setRoleAssignments(assignments);
      }

      if (!profile.profileCompleted) {
        setScreen('profileCompletion');
      } else {
        setScreen(getDefaultScreenForRole(profile.role));
      }
    },
    [lang, showToast]
  );

  // Boot: read config/app + attach Firebase Auth listener
  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      const { config, exists } = await fetchAppConfig();
      if (!active) return;
      setAppConfig(config);
      setFirebaseUser(user);

      if (user) {
        try {
          await hydrateAuthenticatedUser(user, config, exists);
        } catch (err) {
          console.error('Auth hydration failed:', err);
          showToast(
            err instanceof Error
              ? err.message
              : 'Ralat memuatkan profil Firestore.'
          );
        }
      } else {
        setUserProfile(null);
        setPendingVerificationUser(null);
      }
      if (active) setAuthReady(true);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [hydrateAuthenticatedUser, showToast]);

  const navigateWithGuard = useCallback(
    (target: AppScreen) => {
      if (target === 'login') {
        setScreen('login');
        return;
      }
      const allowed = getAllowedScreens(persona.role);
      if (!allowed.includes(target)) {
        showToast(
          lang === 'BM'
            ? `Akses ditolak: Peranan ${persona.role} tidak mempunyai kebenaran ke halaman tersebut.`
            : `Access denied: Role ${persona.role} cannot access that view.`
        );
        setScreen(getDefaultScreenForRole(persona.role));
        return;
      }
      setScreen(target);
    },
    [lang, persona.role, showToast]
  );

  const t = copy[lang];
  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const unreadNotifs = notifications.filter((n) => !n.read).length;

  const handleToggleLang = (nextLang: Lang) => {
    setLang(nextLang);
    if (nextLang === 'BM' && dateRangeLabel.includes('Dec')) {
      setDateRangeLabel(dateRangeLabel.replace('Dec', 'Dis'));
    } else if (nextLang === 'EN' && dateRangeLabel.includes('Dis')) {
      setDateRangeLabel(dateRangeLabel.replace('Dis', 'Dec'));
    }
    if (firebaseUser && userProfile) {
      void updateUserPreferredLang(firebaseUser.uid, nextLang).catch(() => {});
    }
    showToast(nextLang === 'BM' ? 'Bahasa Melayu diaktifkan.' : 'English language enabled.');
  };

  const handleSelectDemoPersona = (nextPersona: Persona) => {
    if (!appConfig.demoMode) {
      showToast(
        lang === 'BM'
          ? 'Mod Demo dimatikan dalam config/app.'
          : 'Demo Mode is disabled in config/app.'
      );
      return;
    }
    setPersona(nextPersona);
    showToast(
      lang === 'BM'
        ? `Log masuk pantas: ${nextPersona.name}`
        : `Quick sign in: ${nextPersona.name}`
    );
    if (nextPersona.role === 'ADVISOR') {
      setSelectedBookingId('BK-2026-000024');
    }
    setScreen(getDefaultScreenForRole(nextPersona.role));
  };

  const handleLogout = async () => {
    if (firebaseUser) {
      await signOut(auth);
    }
    setFirebaseUser(null);
    setUserProfile(null);
    setPendingVerificationUser(null);
    setScreen('login');
  };

  const handleCompleteProfileSubmit = async (updates: {
    displayName: string;
    studentOrStaffId: string;
    phone: string;
    facultyOrClub: string;
    organizationId: string;
    preferredLang: Lang;
  }) => {
    if (!firebaseUser || !userProfile) return;
    await completeUserProfile(firebaseUser.uid, updates);
    const updatedProfile: UserProfileDoc = {
      ...userProfile,
      ...updates,
      profileCompleted: true,
    };
    setUserProfile(updatedProfile);
    setLang(updates.preferredLang);
    setPersona((prev) => ({
      ...prev,
      name: updates.displayName,
      studentOrStaffId: updates.studentOrStaffId,
      phone: updates.phone,
      unit: updates.facultyOrClub || updates.organizationId,
    }));
    showToast(
      updates.preferredLang === 'BM'
        ? 'Profil UiTM anda berjaya disimpan!'
        : 'Your UiTM profile has been saved!'
    );
    setScreen(getDefaultScreenForRole(updatedProfile.role));
  };

  const handleSaveAppConfig = async (nextConfig: AppConfig) => {
    const saved = await saveAppConfig(nextConfig, persona.email);
    setAppConfig(saved);
    showToast(
      lang === 'BM'
        ? 'Tetapan config/app berjaya disimpan ke Firestore.'
        : 'config/app settings saved to Firestore.'
    );
  };

  const handleUpsertRoleAssignment = async (assignment: RoleAssignmentDoc) => {
    await upsertRoleAssignment(assignment, persona.email);
    const updated = await fetchRoleAssignments();
    setRoleAssignments(updated);
    showToast(
      lang === 'BM'
        ? `Peranan ${assignment.role} ditetapkan untuk ${assignment.email}`
        : `Assigned ${assignment.role} role to ${assignment.email}`
    );
  };

  const handleDeleteRoleAssignment = async (email: string) => {
    await deleteRoleAssignment(email);
    const updated = await fetchRoleAssignments();
    setRoleAssignments(updated);
    showToast(
      lang === 'BM'
        ? `Agihan peranan untuk ${email} dipadam.`
        : `Removed role assignment for ${email}.`
    );
  };

  const handleAddToCart = (item: EquipmentItem, quantity = 1) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.equipmentId === item.id);
      if (existing) {
        const nextQty = Math.min(item.available, existing.quantity + quantity);
        return prev.map((c) => (c.equipmentId === item.id ? { ...c, quantity: nextQty } : c));
      }
      return [...prev, { equipmentId: item.id, quantity: Math.min(item.available, quantity) }];
    });
    showToast(
      lang === 'BM'
        ? `${quantity} unit ${item.nameBM} ditambah ke senarai`
        : `${quantity} unit(s) of ${item.nameEN} added to list`
    );
  };

  const handleUpdateCartQty = (equipmentId: string, delta: number) => {
    const item = equipment.find((e) => e.id === equipmentId);
    const maxAvail = item ? item.available : 10;
    setCart((prev) =>
      prev
        .map((c) =>
          c.equipmentId === equipmentId
            ? { ...c, quantity: Math.max(0, Math.min(maxAvail, c.quantity + delta)) }
            : c
        )
        .filter((c) => c.quantity > 0)
    );
  };

  const handleRemoveFromCart = (equipmentId: string) => {
    setCart((prev) => prev.filter((c) => c.equipmentId !== equipmentId));
  };

  const handleSubmitWizard = (payload: {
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
  }) => {
    const grouped = new Map<EquipmentUnit, CartItem[]>();
    cart.forEach((c) => {
      const eq = equipment.find((e) => e.id === c.equipmentId);
      if (!eq) return;
      const list = grouped.get(eq.unit) || [];
      list.push(c);
      grouped.set(eq.unit, list);
    });

    const newBookings: Booking[] = [];
    let indexOffset = 0;

    grouped.forEach((lines, unit) => {
      indexOffset += 1;
      const seqNum = 25 + bookings.length + indexOffset;
      const bookingId = `BK-2026-0000${seqNum}`;
      const pickupCode = String(100000 + ((seqNum * 7919) % 899999));

      const eqLines = lines.map((l) => {
        const eq = equipment.find((e) => e.id === l.equipmentId)!;
        return {
          equipmentId: eq.id,
          nameBM: eq.nameBM,
          nameEN: eq.nameEN,
          quantity: l.quantity,
          icon: eq.icon,
        };
      });

      const requiresAdvisor = lines.some((l) => {
        const eq = equipment.find((e) => e.id === l.equipmentId);
        return eq?.rules.requiresAdvisor;
      });

      const unitFullName = equipment.find((e) => e.unit === unit)?.unitFullName || unit;

      newBookings.push({
        id: bookingId,
        pickupCode,
        applicantName: persona.name,
        applicantPhone: payload.phone,
        applicantId: persona.studentOrStaffId,
        programName: payload.programName,
        programType: payload.programType,
        organizer: payload.organizer,
        location: payload.location,
        participants: payload.participants,
        advisorName: payload.advisorName,
        supportingDocUrl: payload.supportingDocUrl,
        unit,
        unitFullName,
        pickupDate: payload.pickupDate,
        returnDate: payload.returnDate,
        status: requiresAdvisor ? 'MENUNGGU_PENASIHAT' : 'MENUNGGU_PEGAWAI',
        slaLevel: 'GREEN',
        slaHoursLabelBM: 'Hijau <24j',
        slaHoursLabelEN: 'Green <24h',
        items: eqLines,
        timeline: [
          {
            key: 'submitted',
            labelBM: 'Dihantar',
            labelEN: 'Submitted',
            timestamp: '05 Dis, 18:15',
            actor: persona.name,
            completed: true,
          },
          {
            key: 'endorsed',
            labelBM: requiresAdvisor ? 'Menunggu Penasihat' : 'Tiada Endorsan Diperlukan',
            labelEN: requiresAdvisor ? 'Pending Advisor' : 'No Endorsement Needed',
            completed: !requiresAdvisor,
          },
          {
            key: 'approved',
            labelBM: 'Menunggu Pegawai',
            labelEN: 'Pending Officer',
            completed: false,
          },
          {
            key: 'pickup',
            labelBM: 'Ambil Peralatan',
            labelEN: 'Pickup Equipment',
            timestamp: payload.pickupDate,
            completed: false,
          },
          {
            key: 'return',
            labelBM: 'Pulang Sebelum',
            labelEN: 'Return Before',
            timestamp: payload.returnDate,
            completed: false,
          },
        ],
      });
    });

    if (newBookings.length > 0) {
      setBookings((prev) => [...newBookings, ...prev]);
      setSelectedBookingId(newBookings[0].id);
      setCart([]);
      setNotifications((prev) => [
        {
          id: `n-${Date.now()}`,
          titleBM: `Permohonan ${newBookings.map((b) => b.id).join(', ')} Dihantar`,
          titleEN: `Application ${newBookings.map((b) => b.id).join(', ')} Submitted`,
          bodyBM:
            newBookings.length > 1
              ? `Dipecahkan automatik kepada ${newBookings.length} unit.`
              : `Dihantar untuk semakan unit ${newBookings[0].unit}.`,
          bodyEN:
            newBookings.length > 1
              ? `Automatically split into ${newBookings.length} unit bookings.`
              : `Routed to ${newBookings[0].unit} for review.`,
          time: 'Baru sahaja',
          read: false,
          bookingId: newBookings[0].id,
        },
        ...prev,
      ]);
      showToast(
        lang === 'BM'
          ? `Permohonan berjaya dihantar (${newBookings.map((b) => b.id).join(' & ')})!`
          : `Application submitted (${newBookings.map((b) => b.id).join(' & ')})!`
      );
      navigateWithGuard('bookings');
    }
  };

  const handleEndorseBooking = (id: string, approve: boolean) => {
    setBookings((prev) =>
      prev.map((b) => {
        if (b.id !== id) return b;
        if (!approve) {
          return { ...b, status: 'DITOLAK', rejectionReason: 'Ditolak oleh Penasihat Program' };
        }
        return {
          ...b,
          status: 'MENUNGGU_PEGAWAI',
          timeline: b.timeline.map((step) =>
            step.key === 'endorsed'
              ? {
                  ...step,
                  labelBM: 'Diendors',
                  labelEN: 'Endorsed',
                  timestamp: '05 Dis, 18:20',
                  actor: persona.name,
                  completed: true,
                }
              : step
          ),
        };
      })
    );
    showToast(
      approve
        ? lang === 'BM'
          ? `Permohonan ${id} telah diendors dan dihantar ke Pegawai Unit.`
          : `Application ${id} endorsed and forwarded to Unit Officer.`
        : lang === 'BM'
        ? `Permohonan ${id} telah ditolak.`
        : `Application ${id} declined.`
    );
  };

  const handleApproveBooking = (id: string) => {
    setBookings((prev) =>
      prev.map((b) => {
        if (b.id !== id) return b;
        return {
          ...b,
          status: 'DILULUSKAN',
          timeline: b.timeline.map((step) => {
            if (step.key === 'endorsed' && !step.completed) {
              return { ...step, completed: true, actor: b.advisorName };
            }
            if (step.key === 'approved') {
              return {
                ...step,
                labelBM: 'Diluluskan',
                labelEN: 'Approved',
                timestamp: '05 Dis, 18:22',
                actor: persona.name,
                completed: true,
              };
            }
            return step;
          }),
        };
      })
    );
    showToast(
      lang === 'BM' ? `Permohonan ${id} telah diluluskan.` : `Application ${id} approved.`
    );
  };

  const handleRejectBooking = (id: string, reason: string) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, status: 'DITOLAK', rejectionReason: reason } : b))
    );
    showToast(lang === 'BM' ? `Permohonan ${id} telah ditolak.` : `Application ${id} rejected.`);
  };

  const handleHandoverBooking = (id: string) => {
    const target = bookings.find((b) => b.id === id);
    if (!target) return;

    setBookings((prev) =>
      prev.map((b) =>
        b.id === id
          ? {
              ...b,
              status: 'DIAMBIL',
              handedOverAt: '05 Dis, 18:25',
              timeline: b.timeline.map((step) =>
                step.key === 'pickup'
                  ? { ...step, timestamp: '05 Dis, 18:25', actor: persona.name, completed: true }
                  : step
              ),
            }
          : b
      )
    );

    setEquipment((prev) =>
      prev.map((eq) => {
        const line = target.items.find((l) => l.equipmentId === eq.id);
        if (!line) return eq;
        return { ...eq, available: Math.max(0, eq.available - line.quantity) };
      })
    );

    showToast(
      lang === 'BM'
        ? `Serahan ${id} berjaya disahkan dan direkodkan!`
        : `Handover for ${id} confirmed and recorded!`
    );
  };

  const handleReturnBooking = (id: string) => {
    const target = bookings.find((b) => b.id === id);
    if (!target) return;

    setBookings((prev) =>
      prev.map((b) =>
        b.id === id
          ? {
              ...b,
              status: 'DIPULANGKAN',
              returnedAt: '05 Dis, 18:30',
              timeline: b.timeline.map((step) =>
                step.key === 'return'
                  ? { ...step, timestamp: '05 Dis, 18:30', actor: persona.name, completed: true }
                  : step
              ),
            }
          : b
      )
    );

    setEquipment((prev) =>
      prev.map((eq) => {
        const line = target.items.find((l) => l.equipmentId === eq.id);
        if (!line) return eq;
        return { ...eq, available: Math.min(eq.total, eq.available + line.quantity) };
      })
    );

    showToast(lang === 'BM' ? `Pemulangan ${id} berjaya disahkan!` : `Return for ${id} confirmed!`);
  };

  const handleCancelBooking = (id: string) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, status: 'DIBATALKAN' } : b))
    );
    showToast(lang === 'BM' ? `Tempahan ${id} telah dibatalkan.` : `Booking ${id} cancelled.`);
  };

  const handleSendOverdueReminder = (id: string) => {
    const target = overdue.find((o) => o.id === id);
    setOverdue((prev) =>
      prev.map((o) => (o.id === id ? { ...o, remindedAt: 'Baru sahaja' } : o))
    );
    if (target) {
      showToast(
        lang === 'BM'
          ? `Peringatan SMS dihantar kepada ${target.borrowerName} (${target.phone})`
          : `SMS reminder sent to ${target.borrowerName} (${target.phone})`
      );
    }
  };

  const handleAddIncident = (payload: Omit<IncidentRecord, 'id' | 'reportedAt' | 'status'>) => {
    const newInc: IncidentRecord = {
      ...payload,
      id: `INC-2026-00${incidents.length + 4}`,
      reportedAt: '05 Dis 2026, 18:30',
      status: 'TERBUKA',
    };
    setIncidents((prev) => [newInc, ...prev]);
    showToast(
      lang === 'BM' ? `Insiden ${newInc.id} telah direkodkan.` : `Incident ${newInc.id} logged.`
    );
  };

  const handleResolveIncident = (id: string) => {
    setIncidents((prev) =>
      prev.map((inc) => (inc.id === id ? { ...inc, status: 'SELESAI' } : inc))
    );
    showToast(lang === 'BM' ? `Insiden ${id} ditandakan selesai.` : `Incident ${id} resolved.`);
  };

  const selectedEquipment = equipment.find((e) => e.id === selectedEquipmentId) || equipment[0];

  if (!authReady) {
    return (
      <div className="min-h-screen ambient-mesh flex items-center justify-center p-4">
        <div className="glass-card rounded-xl px-6 py-5 flex items-center gap-3">
          <span className="material-symbols-outlined text-primary animate-spin">progress_activity</span>
          <span className="font-display text-sm font-semibold text-primary">
            {lang === 'BM' ? 'Menghubungkan UiTM ePinjam...' : 'Connecting UiTM ePinjam...'}
          </span>
        </div>
      </div>
    );
  }

  // Login Screen
  if (screen === 'login') {
    return (
      <>
        <LoginScreen
          lang={lang}
          appConfig={appConfig}
          pendingVerificationUser={pendingVerificationUser}
          onVerificationCleared={(verifiedUser) => {
            void hydrateAuthenticatedUser(verifiedUser, appConfig, true);
          }}
          onCancelVerification={() => {
            void handleLogout();
          }}
          onToggleLang={handleToggleLang}
          onSelectDemoPersona={handleSelectDemoPersona}
          onToast={showToast}
        />
        {toastMsg && <ToastBanner message={toastMsg} />}
      </>
    );
  }

  // First-Login Profile Completion Screen
  if (screen === 'profileCompletion' && userProfile) {
    return (
      <>
        <ProfileCompletionScreen
          lang={lang}
          profile={userProfile}
          organizations={organizations}
          onToggleLang={handleToggleLang}
          onSubmitProfile={handleCompleteProfileSubmit}
          onLogout={() => {
            void handleLogout();
          }}
        />
        {toastMsg && <ToastBanner message={toastMsg} />}
      </>
    );
  }

  // Officer / Org Admin Dashboard (Route Guarded)
  if (screen === 'officer' && (persona.role === 'OFFICER' || persona.role === 'ORG_ADMIN')) {
    return (
      <>
        <OfficerDashboardScreen
          lang={lang}
          persona={persona}
          appConfig={appConfig}
          isFirebaseAuthenticated={Boolean(firebaseUser)}
          organizations={organizations}
          categories={categories}
          roleAssignments={roleAssignments}
          bookings={bookings}
          overdue={overdue}
          incidents={incidents}
          notifications={notifications}
          onToggleLang={handleToggleLang}
          onApproveBooking={handleApproveBooking}
          onRejectBooking={handleRejectBooking}
          onHandoverBooking={handleHandoverBooking}
          onReturnBooking={handleReturnBooking}
          onSendOverdueReminder={handleSendOverdueReminder}
          onAddIncident={handleAddIncident}
          onResolveIncident={handleResolveIncident}
          onSaveAppConfig={handleSaveAppConfig}
          onUpsertRoleAssignment={handleUpsertRoleAssignment}
          onDeleteRoleAssignment={handleDeleteRoleAssignment}
          onMarkNotificationsRead={() =>
            setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
          }
          onSwitchPersona={handleSelectDemoPersona}
          onLogout={() => {
            void handleLogout();
          }}
          onToast={showToast}
        />
        {toastMsg && <ToastBanner message={toastMsg} />}
      </>
    );
  }

  // Role-Specific Navigation Items for Student & Advisor Shells
  const isAdvisor = persona.role === 'ADVISOR';
  const isStudent = persona.role === 'STUDENT';

  return (
    <div className="min-h-screen ambient-mesh text-on-surface flex flex-col">
      {/* TopAppBar */}
      <header className="sticky top-0 z-40 flex justify-between items-center gap-4 lg:gap-8 w-full px-4 sm:px-6 lg:px-8 py-2 bg-surface-container-lowest/80 backdrop-blur-md shadow-md">
        <button
          type="button"
          onClick={() => navigateWithGuard(getDefaultScreenForRole(persona.role))}
          className="flex items-center gap-2.5 text-left shrink-0 focus:outline-none"
        >
          <span className="flex items-center justify-center min-h-[40px] min-w-[40px] rounded-xl bg-primary-fixed text-primary">
            <span className="material-symbols-outlined material-symbols-filled">school</span>
          </span>
          <span className="font-display text-lg font-extrabold tracking-tight text-primary whitespace-nowrap">
            {t.appTitle}
          </span>
        </button>

        {/* Role-Specific Desktop Nav Links */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-on-surface-variant">
          {isAdvisor ? (
            <>
              <button
                type="button"
                onClick={() => navigateWithGuard('bookings')}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-primary ${
                  screen === 'bookings'
                    ? 'text-primary font-bold underline underline-offset-8 decoration-2'
                    : ''
                }`}
              >
                {lang === 'BM' ? 'Semakan Penasihat' : 'Advisor Endorsements'}
              </button>
              <button
                type="button"
                onClick={() => navigateWithGuard('catalogue')}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-primary ${
                  screen === 'catalogue' || screen === 'detail'
                    ? 'text-primary font-bold underline underline-offset-8 decoration-2'
                    : ''
                }`}
              >
                {t.navCatalogue}
              </button>
              <button
                type="button"
                onClick={() => navigateWithGuard('profile')}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-primary ${
                  screen === 'profile'
                    ? 'text-primary font-bold underline underline-offset-8 decoration-2'
                    : ''
                }`}
              >
                {t.navProfile}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => navigateWithGuard('catalogue')}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-primary ${
                  screen === 'catalogue' || screen === 'detail'
                    ? 'text-primary font-bold underline underline-offset-8 decoration-2'
                    : ''
                }`}
              >
                {t.navCatalogue}
              </button>
              {isStudent && (
                <button
                  type="button"
                  onClick={() => navigateWithGuard('wizard')}
                  className={`whitespace-nowrap shrink-0 transition-colors hover:text-primary flex items-center gap-1.5 ${
                    screen === 'wizard'
                      ? 'text-primary font-bold underline underline-offset-8 decoration-2'
                      : ''
                  }`}
                >
                  <span>{t.navList}</span>
                  {cartCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-fixed text-[11px] font-bold tabular-nums">
                      {cartCount}
                    </span>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => navigateWithGuard('bookings')}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-primary ${
                  screen === 'bookings'
                    ? 'text-primary font-bold underline underline-offset-8 decoration-2'
                    : ''
                }`}
              >
                {t.navBookings}
              </button>
              <button
                type="button"
                onClick={() => navigateWithGuard('profile')}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-primary ${
                  screen === 'profile'
                    ? 'text-primary font-bold underline underline-offset-8 decoration-2'
                    : ''
                }`}
              >
                {t.navProfile}
              </button>
            </>
          )}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleToggleLang(lang === 'BM' ? 'EN' : 'BM')}
            className="flex items-center gap-1 px-2.5 min-h-[40px] rounded-xl bg-surface-container/80 text-primary text-xs font-semibold hover:bg-surface-container-high active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <span className={lang === 'BM' ? 'font-bold text-primary' : 'text-on-surface-variant'}>
              BM
            </span>
            <span className="text-outline">/</span>
            <span className={lang === 'EN' ? 'font-bold text-primary' : 'text-on-surface-variant'}>
              EN
            </span>
          </button>

          <div className="relative">
            <button
              type="button"
              aria-label="Notifikasi"
              onClick={() => {
                setShowNotifDropdown((prev) => !prev);
                setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
              }}
              className="relative flex items-center justify-center min-h-[40px] min-w-[40px] rounded-xl text-primary hover:bg-surface-container active:scale-[0.98] transition-all"
            >
              <span className="material-symbols-outlined">notifications</span>
              {unreadNotifs > 0 && (
                <span className="absolute top-2 right-2.5 w-2.5 h-2.5 rounded-full bg-danger ring-2 ring-surface-container-lowest" />
              )}
            </button>

            {showNotifDropdown && (
              <div className="absolute right-0 mt-2 w-72 sm:w-80 z-50 glass-card rounded-xl p-3 shadow-xl border border-outline-variant/40 space-y-2">
                <div className="flex items-center justify-between px-1">
                  <span className="font-display text-sm font-bold text-primary">
                    {lang === 'BM' ? 'Notifikasi' : 'Notifications'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowNotifDropdown(false)}
                    className="text-xs text-text-secondary hover:text-primary"
                  >
                    {lang === 'BM' ? 'Tutup' : 'Close'}
                  </button>
                </div>
                {notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      if (n.bookingId) {
                        setSelectedBookingId(n.bookingId);
                        navigateWithGuard('bookings');
                      }
                      setShowNotifDropdown(false);
                    }}
                    className="w-full text-left p-2.5 rounded-lg bg-surface-container-low/80 hover:bg-surface-container text-xs transition-colors"
                  >
                    <div className="flex justify-between font-semibold text-on-surface">
                      <span>{lang === 'BM' ? n.titleBM : n.titleEN}</span>
                      <span className="text-text-secondary">{n.time}</span>
                    </div>
                    <p className="text-text-secondary mt-0.5">
                      {lang === 'BM' ? n.bodyBM : n.bodyEN}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main View Router with Role Guards */}
      <main className="flex-1">
        {screen === 'catalogue' && (
          <CatalogueScreen
            lang={lang}
            equipment={equipment}
            dateRangeLabel={dateRangeLabel}
            onUpdateDateRange={setDateRangeLabel}
            onSelectEquipment={(item) => {
              setSelectedEquipmentId(item.id);
              navigateWithGuard('detail');
            }}
            onAddToCart={(item) => handleAddToCart(item, 1)}
          />
        )}

        {screen === 'detail' && (
          <EquipmentDetailScreen
            lang={lang}
            item={selectedEquipment}
            onBack={() => navigateWithGuard('catalogue')}
            onAddToCart={(item, qty) => {
              handleAddToCart(item, qty);
            }}
          />
        )}

        {screen === 'wizard' && isStudent && (
          <BookingWizardScreen
            lang={lang}
            persona={persona}
            equipment={equipment}
            cart={cart}
            onUpdateCartQty={handleUpdateCartQty}
            onRemoveFromCart={handleRemoveFromCart}
            onGoToCatalogue={() => navigateWithGuard('catalogue')}
            onSubmitBooking={handleSubmitWizard}
          />
        )}

        {screen === 'bookings' && (
          <BookingsScreen
            lang={lang}
            persona={persona}
            bookings={bookings}
            selectedBookingId={selectedBookingId}
            onSelectBooking={setSelectedBookingId}
            onEndorseBooking={handleEndorseBooking}
            onCancelBooking={handleCancelBooking}
            onToast={showToast}
          />
        )}

        {screen === 'profile' && (
          <ProfileScreen
            lang={lang}
            persona={persona}
            appConfig={appConfig}
            isFirebaseAuthenticated={Boolean(firebaseUser)}
            bookings={bookings}
            onEditProfile={
              firebaseUser && userProfile
                ? () => setScreen('profileCompletion')
                : undefined
            }
            onSwitchPersona={handleSelectDemoPersona}
            onToggleLang={handleToggleLang}
            onLogout={() => {
              void handleLogout();
            }}
          />
        )}
      </main>

      {/* Role-Specific BottomNavBar on Mobile */}
      {screen !== 'detail' && screen !== 'wizard' && (
        <nav
          aria-label="Navigasi Utama"
          className="lg:hidden fixed bottom-0 left-0 w-full z-40 flex justify-around items-center px-2 py-2 bg-surface-container-lowest/85 backdrop-blur-md shadow-lg border-t border-outline-variant/25"
        >
          {isAdvisor ? (
            <>
              <button
                type="button"
                onClick={() => navigateWithGuard('bookings')}
                className={`flex flex-col items-center justify-center rounded-xl px-3 py-1.5 min-h-[44px] min-w-[56px] active:scale-[0.98] transition-all ${
                  screen === 'bookings'
                    ? 'bg-primary-fixed text-primary'
                    : 'text-on-surface-variant hover:bg-surface-container hover:text-primary'
                }`}
              >
                <span
                  className={`material-symbols-outlined ${
                    screen === 'bookings' ? 'material-symbols-filled' : ''
                  }`}
                >
                  verified_user
                </span>
                <span className="text-[11px] font-semibold mt-0.5">
                  {lang === 'BM' ? 'Endorsan' : 'Endorse'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => navigateWithGuard('catalogue')}
                className={`flex flex-col items-center justify-center rounded-xl px-3 py-1.5 min-h-[44px] min-w-[56px] active:scale-[0.98] transition-all ${
                  screen === 'catalogue'
                    ? 'bg-primary-fixed text-primary'
                    : 'text-on-surface-variant hover:bg-surface-container hover:text-primary'
                }`}
              >
                <span
                  className={`material-symbols-outlined ${
                    screen === 'catalogue' ? 'material-symbols-filled' : ''
                  }`}
                >
                  inventory_2
                </span>
                <span className="text-[11px] font-semibold mt-0.5">{t.navCatalogue}</span>
              </button>
              <button
                type="button"
                onClick={() => navigateWithGuard('profile')}
                className={`flex flex-col items-center justify-center rounded-xl px-3 py-1.5 min-h-[44px] min-w-[56px] active:scale-[0.98] transition-all ${
                  screen === 'profile'
                    ? 'bg-primary-fixed text-primary'
                    : 'text-on-surface-variant hover:bg-surface-container hover:text-primary'
                }`}
              >
                <span
                  className={`material-symbols-outlined ${
                    screen === 'profile' ? 'material-symbols-filled' : ''
                  }`}
                >
                  person
                </span>
                <span className="text-[11px] font-semibold mt-0.5">{t.navProfile}</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => navigateWithGuard('catalogue')}
                className={`flex flex-col items-center justify-center rounded-xl px-3 py-1.5 min-h-[44px] min-w-[56px] active:scale-[0.98] transition-all ${
                  screen === 'catalogue'
                    ? 'bg-primary-fixed text-primary'
                    : 'text-on-surface-variant hover:bg-surface-container hover:text-primary'
                }`}
              >
                <span
                  className={`material-symbols-outlined ${
                    screen === 'catalogue' ? 'material-symbols-filled' : ''
                  }`}
                >
                  inventory_2
                </span>
                <span className="text-[11px] font-semibold mt-0.5">{t.navCatalogue}</span>
              </button>

              <button
                type="button"
                onClick={() => navigateWithGuard('wizard')}
                className="relative flex flex-col items-center justify-center rounded-xl px-3 py-1.5 min-h-[44px] min-w-[56px] text-on-surface-variant hover:bg-surface-container hover:text-primary active:scale-[0.98] transition-all"
              >
                <span className="material-symbols-outlined">shopping_cart</span>
                {cartCount > 0 && (
                  <span className="absolute top-1 right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-secondary-container text-on-secondary-fixed font-bold text-[10px] leading-[18px] text-center tabular-nums">
                    {cartCount}
                  </span>
                )}
                <span className="text-[11px] font-semibold mt-0.5">{t.navList}</span>
              </button>

              <button
                type="button"
                onClick={() => navigateWithGuard('bookings')}
                className={`flex flex-col items-center justify-center rounded-xl px-3 py-1.5 min-h-[44px] min-w-[56px] active:scale-[0.98] transition-all ${
                  screen === 'bookings'
                    ? 'bg-primary-fixed text-primary'
                    : 'text-on-surface-variant hover:bg-surface-container hover:text-primary'
                }`}
              >
                <span
                  className={`material-symbols-outlined ${
                    screen === 'bookings' ? 'material-symbols-filled' : ''
                  }`}
                >
                  event_note
                </span>
                <span className="text-[11px] font-semibold mt-0.5">{t.navBookings}</span>
              </button>

              <button
                type="button"
                onClick={() => navigateWithGuard('profile')}
                className={`flex flex-col items-center justify-center rounded-xl px-3 py-1.5 min-h-[44px] min-w-[56px] active:scale-[0.98] transition-all ${
                  screen === 'profile'
                    ? 'bg-primary-fixed text-primary'
                    : 'text-on-surface-variant hover:bg-surface-container hover:text-primary'
                }`}
              >
                <span
                  className={`material-symbols-outlined ${
                    screen === 'profile' ? 'material-symbols-filled' : ''
                  }`}
                >
                  person
                </span>
                <span className="text-[11px] font-semibold mt-0.5">{t.navProfile}</span>
              </button>
            </>
          )}
        </nav>
      )}

      {toastMsg && <ToastBanner message={toastMsg} />}
    </div>
  );
}

const ToastBanner: React.FC<{ message: string }> = ({ message }) => (
  <div
    role="status"
    aria-live="polite"
    className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-inverse-surface text-inverse-on-surface px-4 py-3 rounded-xl shadow-lg text-sm flex items-center gap-2.5 max-w-[90vw]"
  >
    <span className="material-symbols-outlined text-secondary-container text-[20px] shrink-0">
      check_circle
    </span>
    <span>{message}</span>
  </div>
);
