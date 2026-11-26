export type WorkspaceTab = 'studio' | 'bulk' | 'sheet' | 'branding';

export type BranchPreset =
  | 'BRILLIANCE POINT, GHESS'
  | 'BRILLIANCE POINT, CHHURIAPALI'
  | 'CUSTOM';

export type CutGuideStyle = 'rounded-crop' | 'square-bleed' | 'border-outline';

export type CardDesignTemplate =
  | 'teal-wave'
  | 'diagonal-split'
  | 'full-crown'
  | 'minimal-frame'
  | 'geometric-shield';

export type CardPhotoShape = 'circle' | 'rounded-square';

export type CardFontFamily =
  | 'Barlow Condensed'
  | 'Plus Jakarta Sans'
  | 'Oswald'
  | 'Montserrat'
  | 'Poppins'
  | 'DM Sans'
  | 'Roboto Slab'
  | 'Playfair Display'
  | 'JetBrains Mono';

export interface CardFieldLabels {
  idLabel: string;
  studentSecondaryLabel: string;
  teacherSecondaryLabel: string;
  phoneLabel: string;
  signatureLabel: string;
  subtitleText: string;
}

export interface StudentRecord {
  id: string;
  idNo: string;
  studentName: string;
  fatherName: string;
  phone: string;
  role: string;
  photoDataUrl: string;
  photoFilename: string;
  selectedForPrint: boolean;
  updatedAt: number;
}

export interface BrandingConfig {
  branchPreset: BranchPreset;
  customBranchTitle: string;
  logoDataUrl: string;
  signatureDataUrl: string;
  headerColorStart: string;
  headerColorEnd: string;
  pillColor: string;
  teacherPillColor: string;
  idPrefix: string;
  nextIdSeed: number;
  // Design & Typography extensions
  designTemplate: CardDesignTemplate;
  photoShape: CardPhotoShape;
  cardBgColor: string;
  showCardPattern: boolean;
  headerTextColor: string;
  bodyTextColor: string;
  labelTextColor: string;
  titleFont: CardFontFamily;
  nameFont: CardFontFamily;
  detailsFont: CardFontFamily;
  titleSizeMm: number;
  nameSizeMm: number;
  detailsSizeMm: number;
  uppercaseTitle: boolean;
  uppercaseName: boolean;
  showBarcode: boolean;
  defaultRole: string;
  fieldLabels: CardFieldLabels;
}

export interface PrintConfig {
  cutGuideStyle: CutGuideStyle;
  showCropMarks: boolean;
  cardGapMm: number;
}

export interface StagedCsvRow {
  rowKey: string;
  idNo: string;
  studentName: string;
  fatherName: string;
  phone: string;
  role: string;
  photoFilename: string;
  matchedPhotoDataUrl: string;
  errors: string[];
}
