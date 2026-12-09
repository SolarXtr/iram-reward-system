import { UserProfile } from '../types';

export const USER_PROFILE_STORAGE_KEY = 'med_nu_current_user_profile_v2';

/**
 * Strip deprecated National ID and Bank Account fields from any user profile object
 * to enforce PDPA Data Minimization across memory and browser localStorage.
 */
export function stripDeprecatedUserPii(user: UserProfile): UserProfile {
  const { bankName: _bn, bankAccountNo: _ba, idCardNo: _id, ...clean } = user;
  return {
    ...clean,
    bankName: '',
    bankAccountNo: '',
    idCardNo: '',
  };
}

/**
 * Default authenticated profile for the currently logged-in user
 * นายทินกรณ์ หาญณรงค์ (เจ้าหน้าที่วิจัย / ปฏิบัติหน้าที่ในตำแหน่งหัวหน้าหน่วยบริหารและจัดการงานวิจัย)
 * สถานะ: เจ้าหน้าที่วิจัย, ผู้ประสานงาน, และผู้ดูแลระบบ
 */
export const DEFAULT_LOGGED_IN_USER: UserProfile = {
  id: 'user-tinnakornh',
  name: 'นายทินกรณ์ หาญณรงค์',
  academicPosition: 'เจ้าหน้าที่วิจัย',
  administrativePosition: 'ปฏิบัติหน้าที่ในตำแหน่งหัวหน้าหน่วยบริหารและจัดการงานวิจัย',
  department: 'งานวิจัย คณะแพทยศาสตร์',
  phone: '5588',
  email: 'tinnakornh@nu.ac.th',
  role: 'admin',
  roles: ['researcher', 'coordinator', 'admin'],
  isNuAccount: true,
};

export const MOCK_NU_USERS: UserProfile[] = [
  DEFAULT_LOGGED_IN_USER,
  {
    id: 'user-iram',
    name: 'iRAM งานวิจัยและบริการวิชาการ',
    academicPosition: 'เจ้าหน้าที่การเงินและวิจัย',
    department: 'หน่วยบริหารและจัดการงานวิจัย งานวิจัย คณะแพทยศาสตร์',
    phone: '5511',
    email: 'research.med@nu.ac.th',
    role: 'finance',
    roles: ['finance', 'coordinator'],
    isNuAccount: true,
    status: 'active',
  },
  {
    id: 'user-finance',
    name: 'คุณวิลาสินี การคลังมั่นคง',
    academicPosition: 'นักวิชาการเงินและบัญชีชำนาญการ',
    department: 'งานคลัง สำนักงานเลขานุการ คณะแพทยศาสตร์',
    phone: '5522',
    email: 'finance_med@nu.ac.th',
    role: 'finance',
    roles: ['finance'],
    isNuAccount: true,
    status: 'active',
  },
  {
    id: 'user-pararthana',
    name: 'นางสาวปรารถนา เอนกปัญญากุล',
    academicPosition: 'เจ้าหน้าที่บริหารงานวิจัย',
    administrativePosition: 'รักษาการในตำแหน่งหัวหน้างานวิจัย',
    department: 'งานวิจัย คณะแพทยศาสตร์',
    phone: '5580',
    email: 'pararthanaa@nu.ac.th',
    role: 'coordinator',
    roles: ['coordinator'],
    isNuAccount: true,
    status: 'active',
  },
  {
    id: 'user-sec-surgery',
    name: 'คุณพัชราภรณ์ เลขาศัลย์',
    academicPosition: 'เจ้าหน้าที่บริหารงานทั่วไป / เลขานุการภาควิชา',
    department: 'ภาควิชาศัลยศาสตร์',
    phone: '5530',
    email: 'sec_surgery@nu.ac.th',
    role: 'dept_secretary',
    roles: ['dept_secretary'],
    isNuAccount: true,
    status: 'active',
  },
  {
    id: 'user-sommaiv',
    name: 'ผู้ช่วยศาสตราจารย์ ดร.สมหมาย วิจัยเจริญ',
    academicPosition: 'ผู้ช่วยศาสตราจารย์',
    department: 'ภาควิชาศัลยศาสตร์',
    phone: '5535',
    email: 'sommaiv@nu.ac.th',
    role: 'researcher',
    roles: ['researcher'],
    isNuAccount: true,
    status: 'active',
  },
  {
    id: 'user-supawadees',
    name: 'รองศาสตราจารย์ ดร.แพทย์หญิง สุภาวดี ศิริพงษ์',
    academicPosition: 'รองศาสตราจารย์',
    department: 'ภาควิชาอายุรศาสตร์',
    phone: '5540',
    email: 'supawadees@nu.ac.th',
    role: 'researcher',
    roles: ['researcher'],
    isNuAccount: true,
    status: 'active',
  },
  {
    id: 'user-pattarapholw',
    name: 'อาจารย์ นายแพทย์ ภัทรพล วงศ์สว่าง',
    academicPosition: 'อาจารย์',
    department: 'ภาควิชากุมารเวชศาสตร์',
    phone: '5562',
    email: 'pattarapholw@nu.ac.th',
    role: 'researcher',
    roles: ['researcher'],
    isNuAccount: true,
    status: 'active',
  },
  {
    id: 'user-napassawanr',
    name: 'ผู้ช่วยศาสตราจารย์ แพทย์หญิง นภัสวรรณ รัตนชัย',
    academicPosition: 'ผู้ช่วยศาสตราจารย์',
    department: 'ภาควิชาพยาธิวิทยา',
    phone: '5570',
    email: 'napassawanr@nu.ac.th',
    role: 'researcher',
    roles: ['researcher'],
    isNuAccount: true,
    status: 'active',
  },
  {
    id: 'user-vorapojt',
    name: 'ศาสตราจารย์ นายแพทย์ วรพจน์ ธนสารสมบัติ',
    academicPosition: 'ศาสตราจารย์',
    department: 'ภาควิชาออร์โธปิดิกส์',
    phone: '5520',
    email: 'vorapojt@nu.ac.th',
    role: 'researcher',
    roles: ['researcher'],
    isNuAccount: true,
    status: 'active',
  },
  {
    id: 'user-arthitl',
    name: 'รองศาสตราจารย์ นายแพทย์อาทิตย์ เหล่าเรืองธนา',
    academicPosition: 'รองศาสตราจารย์',
    administrativePosition: 'รองคณบดีฝ่ายวิจัยและถ่ายทอดเทคโนโลยี',
    department: 'ภาควิชาออร์โธปิดิกส์ / ฝ่ายวิจัย คณะแพทยศาสตร์',
    phone: '5502',
    email: 'arthitl@nu.ac.th',
    role: 'executive',
    roles: ['executive', 'researcher'],
    isNuAccount: true,
    status: 'active',
  },
  {
    id: 'user-dean',
    name: 'ศาสตราจารย์ ดร.แพทย์หญิง ศิรินันท์ สิทธิเกรียงไกร',
    academicPosition: 'ศาสตราจารย์',
    administrativePosition: 'คณบดีคณะแพทยศาสตร์ มหาวิทยาลัยนเรศวร',
    department: 'สำนักงานคณบดี คณะแพทยศาสตร์',
    phone: '5501',
    email: 'dean_med@nu.ac.th',
    role: 'executive',
    roles: ['executive'],
    isNuAccount: true,
    status: 'active',
  },
];

export function getStoredUserProfile(): UserProfile {
  try {
    const saved = localStorage.getItem(USER_PROFILE_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      const sanitized = stripDeprecatedUserPii({
        ...DEFAULT_LOGGED_IN_USER,
        ...parsed,
        email: parsed.email || DEFAULT_LOGGED_IN_USER.email,
      });
      if (parsed.bankAccountNo || parsed.idCardNo || parsed.bankName) {
        localStorage.setItem(USER_PROFILE_STORAGE_KEY, JSON.stringify(sanitized));
      }
      return sanitized;
    }
  } catch (e) {
    console.error('Error loading stored user profile:', e);
  }
  return DEFAULT_LOGGED_IN_USER;
}

export function saveStoredUserProfile(profile: Partial<UserProfile>): UserProfile {
  try {
    const current = getStoredUserProfile();
    const isDifferentUser = Boolean(
      (profile.id && current.id && profile.id !== current.id) ||
        (profile.email && current.email && profile.email.toLowerCase() !== current.email.toLowerCase())
    );
    const base = isDifferentUser ? (profile as UserProfile) : current;
    const updated = stripDeprecatedUserPii({
      ...base,
      ...profile,
    });
    localStorage.setItem(USER_PROFILE_STORAGE_KEY, JSON.stringify(updated));

    if (updated.id && updated.email) {
      upsertRegisteredUser(updated);
    }

    return updated;
  } catch (e) {
    console.error('Error saving stored user profile:', e);
    return DEFAULT_LOGGED_IN_USER;
  }
}

export const USERS_REGISTRY_STORAGE_KEY = 'med_nu_users_registry_v1';

export function getStoredUsersRegistry(): UserProfile[] {
  try {
    const saved = localStorage.getItem(USERS_REGISTRY_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const hadLegacyPii = parsed.some((u: any) => u?.bankAccountNo || u?.idCardNo || u?.bankName);
        const sanitized = parsed.map((u: UserProfile) => stripDeprecatedUserPii(u));
        if (hadLegacyPii) {
          localStorage.setItem(USERS_REGISTRY_STORAGE_KEY, JSON.stringify(sanitized));
        }
        return sanitized;
      }
    }
  } catch (e) {
    console.error('Error loading stored users registry:', e);
  }
  try {
    localStorage.setItem(USERS_REGISTRY_STORAGE_KEY, JSON.stringify(MOCK_NU_USERS));
  } catch (e) {
    console.error('Error initializing users registry:', e);
  }
  return MOCK_NU_USERS;
}

export function saveStoredUsersRegistry(users: UserProfile[]): void {
  try {
    const sanitized = users.map((u) => stripDeprecatedUserPii(u));
    localStorage.setItem(USERS_REGISTRY_STORAGE_KEY, JSON.stringify(sanitized));
  } catch (e) {
    console.error('Error persisting users registry:', e);
  }
}

export function upsertRegisteredUser(user: UserProfile): UserProfile[] {
  const currentUsers = getStoredUsersRegistry();
  const cleanUser = stripDeprecatedUserPii(user);
  const index = currentUsers.findIndex(
    (u) =>
      (cleanUser.id && u.id === cleanUser.id) ||
      (u.email && cleanUser.email && u.email.toLowerCase() === cleanUser.email.toLowerCase())
  );
  let updatedUsers: UserProfile[];
  if (index >= 0) {
    updatedUsers = [...currentUsers];
    updatedUsers[index] = stripDeprecatedUserPii({
      ...updatedUsers[index],
      ...cleanUser,
      id: updatedUsers[index].id,
    });
  } else {
    updatedUsers = [
      stripDeprecatedUserPii({
        ...cleanUser,
        id: cleanUser.id || `user-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        createdAt: cleanUser.createdAt || new Date().toISOString().split('T')[0],
        status: cleanUser.status || 'active',
      }),
      ...currentUsers,
    ];
  }
  saveStoredUsersRegistry(updatedUsers);
  return updatedUsers;
}

export function deleteRegisteredUser(userId: string): UserProfile[] {
  const currentUsers = getStoredUsersRegistry();
  const updatedUsers = currentUsers.filter((u) => u.id !== userId);
  saveStoredUsersRegistry(updatedUsers);
  return updatedUsers;
}
