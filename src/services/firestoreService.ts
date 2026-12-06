import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  AppConfig,
  CategoryDoc,
  Lang,
  OrganizationDoc,
  PersonaRole,
  RoleAssignmentDoc,
  UserProfileDoc,
} from '../types';

export const DEFAULT_APP_CONFIG: AppConfig = {
  demoMode: true,
  allowedDomains: ['student.uitm.edu.my', 'uitm.edu.my'],
  defaultLanguage: 'BM',
  fridayBreakStart: '12:15',
  fridayBreakEnd: '14:45',
  slaAmberHours: 48,
  slaRedHours: 72,
};

export const BOOTSTRAPPED_ADMIN_EMAIL = 'dnialhakeem@gmail.com';

export function isDomainAllowed(email: string, config: AppConfig): boolean {
  if (config.demoMode) return true;
  const normalized = email.trim().toLowerCase();
  const domain = normalized.split('@')[1] || '';
  return config.allowedDomains.some((allowed) => allowed.toLowerCase() === domain);
}

export async function fetchAppConfig(): Promise<{ config: AppConfig; exists: boolean }> {
  const path = 'config/app';
  try {
    const snap = await getDoc(doc(db, 'config', 'app'));
    if (!snap.exists()) {
      return { config: DEFAULT_APP_CONFIG, exists: false };
    }
    const data = snap.data();
    return {
      exists: true,
      config: {
        demoMode: typeof data.demoMode === 'boolean' ? data.demoMode : true,
        allowedDomains: Array.isArray(data.allowedDomains)
          ? data.allowedDomains
          : DEFAULT_APP_CONFIG.allowedDomains,
        defaultLanguage: data.defaultLanguage === 'EN' ? 'EN' : 'BM',
        fridayBreakStart: String(data.fridayBreakStart || '12:15'),
        fridayBreakEnd: String(data.fridayBreakEnd || '14:45'),
        slaAmberHours: Number(data.slaAmberHours || 48),
        slaRedHours: Number(data.slaRedHours || 72),
        updatedBy: data.updatedBy ? String(data.updatedBy) : undefined,
      },
    };
  } catch (error) {
    // Gracefully fall back if offline or not yet seeded, while logging structured error
    console.warn('Could not fetch config/app, using defaults:', error);
    return { config: DEFAULT_APP_CONFIG, exists: false };
  }
}

export async function saveAppConfig(
  nextConfig: AppConfig,
  updatedBy: string
): Promise<AppConfig> {
  const path = 'config/app';
  const sanitized: AppConfig = {
    demoMode: Boolean(nextConfig.demoMode),
    allowedDomains: nextConfig.allowedDomains.slice(0, 10).map((d) => d.trim().toLowerCase()),
    defaultLanguage: nextConfig.defaultLanguage === 'EN' ? 'EN' : 'BM',
    fridayBreakStart: nextConfig.fridayBreakStart.slice(0, 5),
    fridayBreakEnd: nextConfig.fridayBreakEnd.slice(0, 5),
    slaAmberHours: Math.max(1, Math.min(240, Number(nextConfig.slaAmberHours) || 48)),
    slaRedHours: Math.max(1, Math.min(480, Number(nextConfig.slaRedHours) || 72)),
    updatedBy: updatedBy.slice(0, 128),
  };

  try {
    await setDoc(doc(db, 'config', 'app'), {
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
    return sanitized;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function ensureInitialFirestoreSeed(adminEmail: string): Promise<void> {
  const normalized = adminEmail.trim().toLowerCase();
  const configSnap = await getDoc(doc(db, 'config', 'app'));
  if (configSnap.exists()) return;

  // Seed config/app
  await saveAppConfig(DEFAULT_APP_CONFIG, normalized);

  // Seed core organizations (4 docs)
  const orgSeeds: Array<OrganizationDoc> = [
    {
      id: 'PTAR',
      code: 'PTAR',
      name: 'Perpustakaan Tun Abdul Razak (PTAR)',
      type: 'UNIT',
      counterLocation: 'Kaunter Serahan Aras 1, PTAR Utama',
      active: true,
    },
    {
      id: 'HEP',
      code: 'HEP',
      name: 'Bahagian Hal Ehwal Pelajar (HEP)',
      type: 'UNIT',
      counterLocation: 'Stor Logistik HEP, Kompleks Budisiswa',
      active: true,
    },
    {
      id: 'PSUKAN',
      code: 'PSUKAN',
      name: 'Pusat Sukan UiTM',
      type: 'UNIT',
      counterLocation: 'Kaunter Peralatan Kompleks Sukan',
      active: true,
    },
    {
      id: 'FSKM',
      code: 'FSKM',
      name: 'Fakulti Sains Komputer & Matematik',
      type: 'FACULTY',
      counterLocation: 'Blok FSKM',
      active: true,
    },
  ];

  for (const org of orgSeeds) {
    try {
      await setDoc(doc(db, 'organizations', org.id), {
        code: org.code,
        name: org.name,
        type: org.type,
        counterLocation: org.counterLocation || '',
        active: org.active,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `organizations/${org.id}`);
    }
  }

  // Seed equipment categories (4 docs)
  const catSeeds: CategoryDoc[] = [
    {
      id: 'av',
      code: 'AV',
      nameBM: 'Audio Visual (AV)',
      nameEN: 'Audio Visual (AV)',
      requiresAdvisor: true,
      requiresSpecialApproval: false,
      active: true,
      sortOrder: 1,
    },
    {
      id: 'it',
      code: 'IT',
      nameBM: 'Teknologi Maklumat (IT)',
      nameEN: 'Information Technology (IT)',
      requiresAdvisor: true,
      requiresSpecialApproval: true,
      active: true,
      sortOrder: 2,
    },
    {
      id: 'sukan',
      code: 'SUKAN',
      nameBM: 'Sukan & Rekreasi',
      nameEN: 'Sports & Recreation',
      requiresAdvisor: false,
      requiresSpecialApproval: false,
      active: true,
      sortOrder: 3,
    },
    {
      id: 'luar-acara',
      code: 'LUAR_ACARA',
      nameBM: 'Luar & Acara',
      nameEN: 'Outdoor & Events',
      requiresAdvisor: false,
      requiresSpecialApproval: false,
      active: true,
      sortOrder: 4,
    },
  ];

  for (const cat of catSeeds) {
    try {
      await setDoc(doc(db, 'categories', cat.id), {
        code: cat.code,
        nameBM: cat.nameBM,
        nameEN: cat.nameEN,
        requiresAdvisor: cat.requiresAdvisor,
        requiresSpecialApproval: cat.requiresSpecialApproval,
        active: cat.active,
        sortOrder: cat.sortOrder,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `categories/${cat.id}`);
    }
  }

  // Seed initial roleAssignments (3 docs)
  const roleSeeds: RoleAssignmentDoc[] = [
    {
      email: BOOTSTRAPPED_ADMIN_EMAIL,
      role: 'ORG_ADMIN',
      organizationId: 'PTAR',
      active: true,
      assignedBy: normalized,
    },
    {
      email: 'norliza.ptar@uitm.edu.my',
      role: 'OFFICER',
      organizationId: 'PTAR',
      active: true,
      assignedBy: normalized,
    },
    {
      email: 'hazwani@uitm.edu.my',
      role: 'ADVISOR',
      organizationId: 'FSKM',
      active: true,
      assignedBy: normalized,
    },
  ];

  for (const ra of roleSeeds) {
    try {
      await setDoc(doc(db, 'roleAssignments', ra.email), {
        email: ra.email,
        role: ra.role,
        organizationId: ra.organizationId,
        active: ra.active,
        assignedBy: ra.assignedBy || normalized,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `roleAssignments/${ra.email}`);
    }
  }
}

export async function resolveOrCreateUserProfile(
  firebaseUser: User,
  preferredLang: Lang
): Promise<UserProfileDoc> {
  const uid = firebaseUser.uid;
  const email = (firebaseUser.email || '').trim().toLowerCase();
  const userPath = `users/${uid}`;

  try {
    const existingSnap = await getDoc(doc(db, 'users', uid));
    if (existingSnap.exists()) {
      const data = existingSnap.data();
      return {
        uid: String(data.uid),
        email: String(data.email),
        displayName: String(data.displayName || firebaseUser.displayName || email.split('@')[0]),
        role: (data.role as PersonaRole) || 'STUDENT',
        organizationId: data.organizationId ? String(data.organizationId) : undefined,
        studentOrStaffId: data.studentOrStaffId ? String(data.studentOrStaffId) : undefined,
        phone: data.phone ? String(data.phone) : undefined,
        facultyOrClub: data.facultyOrClub ? String(data.facultyOrClub) : undefined,
        preferredLang: data.preferredLang === 'EN' ? 'EN' : 'BM',
        profileCompleted: Boolean(data.profileCompleted),
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  // First login: resolve role from roleAssignments/{email}, default STUDENT
  let assignedRole: PersonaRole = 'STUDENT';
  let assignedOrgId = 'FSKM';

  if (email === BOOTSTRAPPED_ADMIN_EMAIL) {
    assignedRole = 'ORG_ADMIN';
    assignedOrgId = 'PTAR';
  }

  if (email) {
    try {
      const raSnap = await getDoc(doc(db, 'roleAssignments', email));
      if (raSnap.exists()) {
        const raData = raSnap.data();
        if (raData.active === true && raData.role) {
          assignedRole = raData.role as PersonaRole;
          assignedOrgId = String(raData.organizationId || assignedOrgId);
        }
      }
    } catch {
      // If no assignment or rule denies non-existent lookup, keep default STUDENT
    }
  }

  const newProfile: UserProfileDoc = {
    uid,
    email,
    displayName: (firebaseUser.displayName || email.split('@')[0] || 'Pengguna UiTM').slice(0, 100),
    role: assignedRole,
    organizationId: assignedOrgId,
    preferredLang,
    profileCompleted: false,
  };

  try {
    await setDoc(doc(db, 'users', uid), {
      ...newProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, userPath);
  }

  return newProfile;
}

export async function completeUserProfile(
  uid: string,
  updates: {
    displayName: string;
    studentOrStaffId: string;
    phone: string;
    facultyOrClub: string;
    organizationId: string;
    preferredLang: Lang;
  }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: updates.displayName.trim().slice(0, 100),
      studentOrStaffId: updates.studentOrStaffId.trim().slice(0, 40),
      phone: updates.phone.trim().slice(0, 24),
      facultyOrClub: updates.facultyOrClub.trim().slice(0, 100),
      organizationId: updates.organizationId.trim().slice(0, 64),
      preferredLang: updates.preferredLang,
      profileCompleted: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserPreferredLang(uid: string, preferredLang: Lang): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      preferredLang,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchOrganizations(): Promise<OrganizationDoc[]> {
  const path = 'organizations';
  try {
    const q = query(collection(db, 'organizations'), where('active', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        code: String(data.code || d.id),
        name: String(data.name || d.id),
        type: (data.type as OrganizationDoc['type']) || 'UNIT',
        counterLocation: data.counterLocation ? String(data.counterLocation) : undefined,
        active: Boolean(data.active),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchCategories(): Promise<CategoryDoc[]> {
  const path = 'categories';
  try {
    const q = query(collection(db, 'categories'), where('active', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          code: String(data.code || d.id),
          nameBM: String(data.nameBM || d.id),
          nameEN: String(data.nameEN || d.id),
          requiresAdvisor: Boolean(data.requiresAdvisor),
          requiresSpecialApproval: Boolean(data.requiresSpecialApproval),
          active: Boolean(data.active),
          sortOrder: Number(data.sortOrder || 0),
        };
      })
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchRoleAssignments(): Promise<RoleAssignmentDoc[]> {
  const path = 'roleAssignments';
  try {
    const q = query(collection(db, 'roleAssignments'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        email: String(data.email || d.id),
        role: (data.role as PersonaRole) || 'STUDENT',
        organizationId: String(data.organizationId || 'PTAR'),
        active: Boolean(data.active),
        assignedBy: data.assignedBy ? String(data.assignedBy) : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertRoleAssignment(
  assignment: RoleAssignmentDoc,
  assignedByEmail: string
): Promise<void> {
  const emailKey = assignment.email.trim().toLowerCase();
  const path = `roleAssignments/${emailKey}`;
  try {
    const ref = doc(db, 'roleAssignments', emailKey);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        role: assignment.role,
        organizationId: assignment.organizationId.trim().slice(0, 64),
        active: Boolean(assignment.active),
        assignedBy: assignedByEmail.slice(0, 128),
      });
    } else {
      await setDoc(ref, {
        email: emailKey,
        role: assignment.role,
        organizationId: assignment.organizationId.trim().slice(0, 64),
        active: Boolean(assignment.active),
        assignedBy: assignedByEmail.slice(0, 128),
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteRoleAssignment(email: string): Promise<void> {
  const emailKey = email.trim().toLowerCase();
  const path = `roleAssignments/${emailKey}`;
  try {
    await deleteDoc(doc(db, 'roleAssignments', emailKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
