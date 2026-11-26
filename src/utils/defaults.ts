import { BrandingConfig, CardFontFamily, PrintConfig, StudentRecord } from '../types';

export const DEFAULT_LOGO_URL = '/src/assets/images/crest_brilliance_point_1795665600515.jpg';
export const PORTRAIT_KANHA = '/src/assets/images/student_portrait_kanha_1795665601540.jpg';
export const PORTRAIT_ANANYA = '/src/assets/images/student_portrait_ananya_1795665600590.jpg';
export const PORTRAIT_ROHAN = '/src/assets/images/student_portrait_rohan_1795665602253.jpg';

// Clean transparent handwritten-style SVG signature specimen
const SIGNATURE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 72" fill="none">
  <path d="M18 52 C24 34, 38 14, 42 18 C46 22, 26 48, 34 50 C42 52, 55 32, 61 36 C65 39, 54 49, 62 49 C70 49, 77 37, 83 39 C88 41, 80 49, 89 48 C97 47, 108 26, 115 24 C121 22, 108 46, 117 48 C126 50, 134 38, 141 40 C147 42, 140 48, 150 47 C161 46, 174 36, 185 38 C194 40, 198 44, 204 42" stroke="#0F172A" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M12 58 C64 53, 132 51, 206 54" stroke="#0F172A" stroke-width="1.6" stroke-linecap="round" opacity="0.85"/>
</svg>`;

export const DEFAULT_SIGNATURE_DATA_URL = `data:image/svg+xml;utf8,${encodeURIComponent(SIGNATURE_SVG)}`;

export const STORAGE_KEYS = {
  BRANDING: 'bp_id_studio_branding_v1',
  STUDENTS: 'bp_id_studio_students_v1',
  PRINT: 'bp_id_studio_print_v1',
} as const;

export const CARD_FONT_OPTIONS: { label: string; value: CardFontFamily }[] = [
  { label: 'Barlow Condensed', value: 'Barlow Condensed' },
  { label: 'Plus Jakarta Sans', value: 'Plus Jakarta Sans' },
  { label: 'Oswald', value: 'Oswald' },
  { label: 'Montserrat', value: 'Montserrat' },
  { label: 'Poppins', value: 'Poppins' },
  { label: 'DM Sans', value: 'DM Sans' },
  { label: 'Roboto Slab', value: 'Roboto Slab' },
  { label: 'Playfair Display', value: 'Playfair Display' },
  { label: 'JetBrains Mono', value: 'JetBrains Mono' },
];

export const DEFAULT_BRANDING: BrandingConfig = {
  branchPreset: 'BRILLIANCE POINT, GHESS',
  customBranchTitle: 'BRILLIANCE POINT, GHESS',
  logoDataUrl: DEFAULT_LOGO_URL,
  signatureDataUrl: DEFAULT_SIGNATURE_DATA_URL,
  headerColorStart: '#1C7C8C',
  headerColorEnd: '#2A92A3',
  pillColor: '#0D8A9E',
  teacherPillColor: '#B45309',
  idPrefix: '',
  nextIdSeed: 2167030,
  designTemplate: 'teal-wave',
  photoShape: 'circle',
  cardBgColor: '#F4F6F7',
  showCardPattern: true,
  headerTextColor: '#0B1320',
  bodyTextColor: '#0B1320',
  labelTextColor: '#475569',
  titleFont: 'Barlow Condensed',
  nameFont: 'Plus Jakarta Sans',
  detailsFont: 'Plus Jakarta Sans',
  titleSizeMm: 3.25,
  nameSizeMm: 3.4,
  detailsSizeMm: 2.25,
  uppercaseTitle: true,
  uppercaseName: true,
  showBarcode: true,
  defaultRole: 'STUDENT',
  fieldLabels: {
    idLabel: 'ID No',
    studentSecondaryLabel: "Father's Name",
    teacherSecondaryLabel: 'Designation',
    phoneLabel: 'Phone',
    signatureLabel: 'Principal’s Sign',
    subtitleText: '',
  },
};

export const DEFAULT_PRINT_CONFIG: PrintConfig = {
  cutGuideStyle: 'rounded-crop',
  showCropMarks: true,
  cardGapMm: 4,
};

export const DEFAULT_SAMPLE_STUDENTS: StudentRecord[] = [
  {
    id: 'stu-2167030',
    idNo: '2167030',
    studentName: 'KANHA BHUE',
    fatherName: 'Rameshwar Bhue',
    phone: '9861423105',
    role: 'STUDENT',
    photoDataUrl: PORTRAIT_KANHA,
    photoFilename: 'kanha_bhue.jpg',
    selectedForPrint: true,
    updatedAt: 1735600001000,
  },
  {
    id: 'stu-2167031',
    idNo: '2167031',
    studentName: 'ANANYA PATEL',
    fatherName: 'Suresh Chandra Patel',
    phone: '9437281940',
    role: 'STUDENT',
    photoDataUrl: PORTRAIT_ANANYA,
    photoFilename: 'ananya_patel.jpg',
    selectedForPrint: true,
    updatedAt: 1735600002000,
  },
  {
    id: 'stu-2167032',
    idNo: '2167032',
    studentName: 'ROHAN MISHRA',
    fatherName: 'Prakash Narayan Mishra',
    phone: '9937512084',
    role: 'STUDENT',
    photoDataUrl: PORTRAIT_ROHAN,
    photoFilename: 'rohan_mishra.jpg',
    selectedForPrint: true,
    updatedAt: 1735600003000,
  },
  {
    id: 'stu-2167033',
    idNo: '2167033',
    studentName: 'SUBHAM SAHU',
    fatherName: 'Bikram Keshari Sahu',
    phone: '9861774512',
    role: 'STUDENT',
    photoDataUrl: PORTRAIT_KANHA,
    photoFilename: 'subham_sahu.jpg',
    selectedForPrint: true,
    updatedAt: 1735600004000,
  },
  {
    id: 'stu-2167034',
    idNo: '2167034',
    studentName: 'PRIYANKA PRADHAN',
    fatherName: 'Debendra Pradhan',
    phone: '9438190422',
    role: 'STUDENT',
    photoDataUrl: PORTRAIT_ANANYA,
    photoFilename: 'priyanka_pradhan.jpg',
    selectedForPrint: true,
    updatedAt: 1735600005000,
  },
  {
    id: 'stu-2167035',
    idNo: '2167035',
    studentName: 'ADITYA BEHERA',
    fatherName: 'Mahendra Behera',
    phone: '9776432198',
    role: 'STUDENT',
    photoDataUrl: PORTRAIT_ROHAN,
    photoFilename: 'aditya_behera.jpg',
    selectedForPrint: true,
    updatedAt: 1735600006000,
  },
  {
    id: 'stu-2167036',
    idNo: '2167036',
    studentName: 'SNEHA BHOI',
    fatherName: 'Duryodhan Bhoi',
    phone: '9853214670',
    role: 'STUDENT',
    photoDataUrl: PORTRAIT_ANANYA,
    photoFilename: 'sneha_bhoi.jpg',
    selectedForPrint: true,
    updatedAt: 1735600007000,
  },
  {
    id: 'stu-2167037',
    idNo: '2167037',
    studentName: 'OMKAR NAIK',
    fatherName: 'Kishore Kumar Naik',
    phone: '9437905123',
    role: 'STUDENT',
    photoDataUrl: PORTRAIT_KANHA,
    photoFilename: 'omkar_naik.jpg',
    selectedForPrint: true,
    updatedAt: 1735600008000,
  },
  {
    id: 'stu-2167038',
    idNo: '2167038',
    studentName: 'RITESH PADHAN',
    fatherName: 'Senior Physics Faculty',
    phone: '9938112349',
    role: 'TEACHER',
    photoDataUrl: PORTRAIT_ROHAN,
    photoFilename: 'ritesh_padhan.jpg',
    selectedForPrint: true,
    updatedAt: 1735600009000,
  },
];

export function mergeBrandingWithDefaults(
  saved: Partial<BrandingConfig> | null | undefined
): BrandingConfig {
  if (!saved) return DEFAULT_BRANDING;
  return {
    ...DEFAULT_BRANDING,
    ...saved,
    fieldLabels: {
      ...DEFAULT_BRANDING.fieldLabels,
      ...(saved.fieldLabels || {}),
    },
  };
}

export function normalizeLoadedStudents(
  saved: StudentRecord[] | null | undefined
): StudentRecord[] {
  if (!Array.isArray(saved)) return DEFAULT_SAMPLE_STUDENTS;
  return saved.map((s) => ({
    ...s,
    role: (s.role || 'STUDENT').toUpperCase(),
  }));
}

export function getActiveBranchTitle(branding: BrandingConfig): string {
  const raw =
    branding.branchPreset === 'CUSTOM'
      ? branding.customBranchTitle || 'BRILLIANCE POINT'
      : branding.branchPreset;
  return branding.uppercaseTitle ? raw.trim().toUpperCase() : raw.trim();
}

export function getRolePillColor(role: string, branding: BrandingConfig): string {
  const upper = (role || 'STUDENT').trim().toUpperCase();
  if (upper === 'TEACHER' || upper === 'FACULTY' || upper === 'STAFF') {
    return branding.teacherPillColor || '#B45309';
  }
  return branding.pillColor || '#0D8A9E';
}

export function getSecondaryFieldLabel(role: string, branding: BrandingConfig): string {
  const upper = (role || 'STUDENT').trim().toUpperCase();
  if (upper === 'TEACHER' || upper === 'FACULTY' || upper === 'STAFF') {
    return branding.fieldLabels?.teacherSecondaryLabel || 'Designation';
  }
  return branding.fieldLabels?.studentSecondaryLabel || "Father's Name";
}

export function toTitleCase(input: string): string {
  return input
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export function sanitizePhoneInput(input: string): string {
  return input.replace(/\D/g, '').slice(0, 10);
}

export function isValidPhone(phone: string): boolean {
  return /^\d{10}$/.test(phone.trim());
}

export function generateNextIdNo(
  students: StudentRecord[],
  prefix: string,
  seed: number
): string {
  const cleanPrefix = prefix.trim();
  let maxNumeric = seed - 1;

  for (const s of students) {
    const raw = s.idNo.trim();
    if (cleanPrefix) {
      if (raw.startsWith(cleanPrefix)) {
        const suffix = raw.slice(cleanPrefix.length);
        const parsed = parseInt(suffix, 10);
        if (!Number.isNaN(parsed) && parsed > maxNumeric) {
          maxNumeric = parsed;
        }
      }
    } else {
      const digitsOnly = raw.replace(/\D/g, '');
      const parsed = parseInt(digitsOnly, 10);
      if (!Number.isNaN(parsed) && parsed > maxNumeric) {
        maxNumeric = parsed;
      }
    }
  }

  const nextVal = maxNumeric + 1;
  return cleanPrefix ? `${cleanPrefix}${nextVal}` : String(nextVal);
}

export function createUid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `stu-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveToStorage<T>(key: string, value: T): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
