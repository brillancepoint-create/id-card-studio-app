import React, { useRef, useState } from 'react';
import {
  Check,
  Eraser,
  LayoutTemplate,
  Palette,
  RotateCcw,
  Type,
  Upload,
} from 'lucide-react';
import {
  BranchPreset,
  BrandingConfig,
  CardDesignTemplate,
  CardFontFamily,
  CardPhotoShape,
  StudentRecord,
} from '../types';
import {
  CARD_FONT_OPTIONS,
  DEFAULT_BRANDING,
  DEFAULT_LOGO_URL,
  DEFAULT_SIGNATURE_DATA_URL,
  getActiveBranchTitle,
  PORTRAIT_KANHA,
  PORTRAIT_ROHAN,
} from '../utils/defaults';
import {
  downscaleImageDataUrl,
  readFileAsDataUrl,
  removeWhiteBackgroundFromSignature,
} from '../utils/imageProcessing';
import { StudentIdCard } from './StudentIdCard';

interface BrandSettingsViewProps {
  branding: BrandingConfig;
  onUpdateBranding: (patch: Partial<BrandingConfig>) => void;
  onResetAllBranding: () => void;
}

const DESIGN_TEMPLATES: {
  id: CardDesignTemplate;
  name: string;
  desc: string;
}[] = [
  { id: 'teal-wave', name: 'Teal Wave', desc: 'Classic slanted wave + ribbon' },
  { id: 'diagonal-split', name: 'Diagonal Split', desc: 'Angled architectural header' },
  { id: 'full-crown', name: 'Full Crown', desc: 'Bold curved banner crown' },
  { id: 'minimal-frame', name: 'Minimal Frame', desc: 'Clean executive top bar' },
  { id: 'geometric-shield', name: 'Geometric Shield', desc: 'Symmetric crest arch' },
];

const THEME_PRESETS = [
  {
    name: 'Brilliance Teal',
    start: '#1C7C8C',
    end: '#2A92A3',
    pill: '#0D8A9E',
    teacherPill: '#B45309',
  },
  {
    name: 'Deep Ocean',
    start: '#135D66',
    end: '#1E7A85',
    pill: '#0E7490',
    teacherPill: '#9A3412',
  },
  {
    name: 'Academic Navy',
    start: '#1E3A5F',
    end: '#2C5282',
    pill: '#1D4ED8',
    teacherPill: '#B45309',
  },
  {
    name: 'Forest Emerald',
    start: '#146C53',
    end: '#1E8A6A',
    pill: '#0F766E',
    teacherPill: '#7C2D12',
  },
  {
    name: 'Royal Maroon',
    start: '#7F1D1D',
    end: '#991B1B',
    pill: '#B91C1C',
    teacherPill: '#1E293B',
  },
  {
    name: 'Slate Graphite',
    start: '#1E293B',
    end: '#334155',
    pill: '#0D8A9E',
    teacherPill: '#B45309',
  },
];

const CARD_BG_SWATCHES = [
  { label: 'Classic Grey', hex: '#F4F6F7' },
  { label: 'Pure White', hex: '#FFFFFF' },
  { label: 'Warm Ivory', hex: '#FAF9F6' },
  { label: 'Soft Mint', hex: '#F0F9FA' },
];

export const BrandSettingsView: React.FC<BrandSettingsViewProps> = ({
  branding,
  onUpdateBranding,
  onResetAllBranding,
}) => {
  const [previewRole, setPreviewRole] = useState<'STUDENT' | 'TEACHER'>('STUDENT');
  const [rawSignatureSrc, setRawSignatureSrc] = useState<string>('');
  const [autoRemoveWhite, setAutoRemoveWhite] = useState<boolean>(true);
  const [whiteThreshold, setWhiteThreshold] = useState<number>(210);
  const [sigProcessing, setSigProcessing] = useState<boolean>(false);

  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const sigInputRef = useRef<HTMLInputElement | null>(null);

  const handleLogoUpload = async (file: File) => {
    const raw = await readFileAsDataUrl(file);
    const optimized = await downscaleImageDataUrl(raw, 400, 'image/png', 0.95);
    onUpdateBranding({ logoDataUrl: optimized });
  };

  const applySignatureProcessing = async (
    source: string,
    removeBg: boolean,
    threshold: number
  ) => {
    setSigProcessing(true);
    try {
      if (removeBg) {
        const cleaned = await removeWhiteBackgroundFromSignature(source, threshold);
        onUpdateBranding({ signatureDataUrl: cleaned });
      } else {
        const scaled = await downscaleImageDataUrl(source, 520, 'image/png', 0.95);
        onUpdateBranding({ signatureDataUrl: scaled });
      }
    } finally {
      setSigProcessing(false);
    }
  };

  const handleSignatureUpload = async (file: File) => {
    const raw = await readFileAsDataUrl(file);
    setRawSignatureSrc(raw);
    await applySignatureProcessing(raw, autoRemoveWhite, whiteThreshold);
  };

  const updateFieldLabel = (
    key: keyof BrandingConfig['fieldLabels'],
    val: string
  ) => {
    onUpdateBranding({
      fieldLabels: {
        ...branding.fieldLabels,
        [key]: val,
      },
    });
  };

  const samplePreviewStudent: StudentRecord =
    previewRole === 'TEACHER'
      ? {
          id: 'design-preview-teacher',
          idNo: '2167038',
          studentName: 'RITESH PADHAN',
          fatherName: 'Senior Physics Faculty',
          phone: '9938112349',
          role: 'TEACHER',
          photoDataUrl: PORTRAIT_ROHAN,
          photoFilename: 'ritesh.jpg',
          selectedForPrint: true,
          updatedAt: 0,
        }
      : {
          id: 'design-preview-student',
          idNo: '2167030',
          studentName: 'KANHA BHUE',
          fatherName: 'Rameshwar Bhue',
          phone: '9861423105',
          role: 'STUDENT',
          photoDataUrl: PORTRAIT_KANHA,
          photoFilename: 'kanha.jpg',
          selectedForPrint: true,
          updatedAt: 0,
        };

  return (
    <div className="mx-auto max-w-[1360px] space-y-6 px-6 py-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Card Design, Typography &amp; Text Customizer
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Switch card layouts, customize every text label, change fonts and sizes, configure Student &amp; Teacher role styles, and upload branding assets.
          </p>
        </div>

        <button
          type="button"
          onClick={onResetAllBranding}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset All Defaults
        </button>
      </div>

      {/* Main Split: Left Controls (7 cols) + Right Sticky Live Preview (5 cols) */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Controls Column */}
        <div className="space-y-6 lg:col-span-7">
          {/* 1. Card Design Changer */}
          <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <LayoutTemplate className="h-4 w-4 text-[#1C7C8C]" />
              <h2 className="text-sm font-bold text-slate-900">
                1. Card Design &amp; Layout Changer
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {DESIGN_TEMPLATES.map((tpl) => {
                const active = branding.designTemplate === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => onUpdateBranding({ designTemplate: tpl.id })}
                    className={`flex flex-col items-start rounded-lg border p-3 text-left transition-colors ${
                      active
                        ? 'border-[#1C7C8C] bg-teal-50/40'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">{tpl.name}</span>
                      {active ? <Check className="h-3.5 w-3.5 text-[#1C7C8C]" /> : null}
                    </div>
                    <span className="mt-1 text-[11px] text-slate-500">{tpl.desc}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
              <div>
                <span className="block text-xs font-semibold text-slate-700">
                  Photo Frame Shape
                </span>
                <div className="mt-2 grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1">
                  {(
                    [
                      { id: 'circle', label: 'Circle (24 mm)' },
                      { id: 'rounded-square', label: 'Rounded Square' },
                    ] as { id: CardPhotoShape; label: string }[]
                  ).map((shape) => (
                    <button
                      key={shape.id}
                      type="button"
                      onClick={() => onUpdateBranding({ photoShape: shape.id })}
                      className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                        branding.photoShape === shape.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {shape.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-700">
                  Card Surface Background
                </span>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {CARD_BG_SWATCHES.map((sw) => (
                    <button
                      key={sw.hex}
                      type="button"
                      onClick={() => onUpdateBranding({ cardBgColor: sw.hex })}
                      title={sw.label}
                      className={`h-7 w-7 rounded-md border transition-transform ${
                        branding.cardBgColor.toUpperCase() === sw.hex
                          ? 'scale-105 border-[#1C7C8C] ring-2 ring-[#1C7C8C]/30'
                          : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: sw.hex }}
                    />
                  ))}
                  <label className="flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700">
                    <input
                      type="color"
                      value={branding.cardBgColor}
                      onChange={(e) => onUpdateBranding({ cardBgColor: e.target.value })}
                      className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                    />
                    Custom
                  </label>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 border-t border-slate-100 pt-3">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={branding.showCardPattern}
                  onChange={(e) =>
                    onUpdateBranding({ showCardPattern: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-300 accent-[#1C7C8C]"
                />
                Subtle background dot texture
              </label>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={branding.showBarcode}
                  onChange={(e) => onUpdateBranding({ showBarcode: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 accent-[#1C7C8C]"
                />
                Show Code 128 Barcode
              </label>
            </div>
          </section>

          {/* 2. All Text & Role Labels */}
          <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Type className="h-4 w-4 text-[#1C7C8C]" />
              <h2 className="text-sm font-bold text-slate-900">
                2. All Card Text, Branch &amp; Role Labels
              </h2>
            </div>

            {/* Branch Title */}
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Institute / Branch Title
              </label>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {(
                  [
                    'BRILLIANCE POINT, GHESS',
                    'BRILLIANCE POINT, CHHURIAPALI',
                    'CUSTOM',
                  ] as BranchPreset[]
                ).map((preset) => {
                  const selected = branding.branchPreset === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onUpdateBranding({ branchPreset: preset })}
                      className={`rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                        selected
                          ? 'border-[#1C7C8C] bg-teal-50/40 text-slate-900'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {preset === 'CUSTOM' ? 'Custom Title...' : preset}
                    </button>
                  );
                })}
              </div>

              {branding.branchPreset === 'CUSTOM' ? (
                <input
                  type="text"
                  value={branding.customBranchTitle}
                  onChange={(e) =>
                    onUpdateBranding({ customBranchTitle: e.target.value })
                  }
                  placeholder="Enter any institute or branch title..."
                  className="mt-2.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-[#1C7C8C] focus:outline-none"
                />
              ) : null}

              <p className="mt-1.5 text-xs text-slate-500">
                Active title: <span className="font-semibold text-slate-800">{getActiveBranchTitle(branding)}</span>
              </p>
            </div>

            {/* Optional Subtitle & Signature Label */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Optional Header Subtitle
                </label>
                <input
                  type="text"
                  value={branding.fieldLabels.subtitleText}
                  onChange={(e) => updateFieldLabel('subtitleText', e.target.value)}
                  placeholder="e.g. Coaching & Science Academy (optional)"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-900 focus:border-[#1C7C8C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Signature Footer Text
                </label>
                <input
                  type="text"
                  value={branding.fieldLabels.signatureLabel}
                  onChange={(e) => updateFieldLabel('signatureLabel', e.target.value)}
                  placeholder="Principal’s Sign"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-900 focus:border-[#1C7C8C] focus:outline-none"
                />
              </div>
            </div>

            {/* Detail Row Labels */}
            <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Row 1 Label
                </label>
                <input
                  type="text"
                  value={branding.fieldLabels.idLabel}
                  onChange={(e) => updateFieldLabel('idLabel', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-900 focus:border-[#1C7C8C] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Student Row 2
                </label>
                <input
                  type="text"
                  value={branding.fieldLabels.studentSecondaryLabel}
                  onChange={(e) =>
                    updateFieldLabel('studentSecondaryLabel', e.target.value)
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-900 focus:border-[#1C7C8C] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Teacher Row 2
                </label>
                <input
                  type="text"
                  value={branding.fieldLabels.teacherSecondaryLabel}
                  onChange={(e) =>
                    updateFieldLabel('teacherSecondaryLabel', e.target.value)
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-900 focus:border-[#1C7C8C] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Row 3 Label
                </label>
                <input
                  type="text"
                  value={branding.fieldLabels.phoneLabel}
                  onChange={(e) => updateFieldLabel('phoneLabel', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-900 focus:border-[#1C7C8C] focus:outline-none"
                />
              </div>
            </div>

            {/* Text Casing & Default Role */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
              <div className="flex flex-wrap items-center gap-5">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={branding.uppercaseTitle}
                    onChange={(e) =>
                      onUpdateBranding({ uppercaseTitle: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-slate-300 accent-[#1C7C8C]"
                  />
                  Uppercase Institute Title
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={branding.uppercaseName}
                    onChange={(e) =>
                      onUpdateBranding({ uppercaseName: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-slate-300 accent-[#1C7C8C]"
                  />
                  Uppercase Member Name
                </label>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-700">Default Role:</span>
                <select
                  value={branding.defaultRole}
                  onChange={(e) => onUpdateBranding({ defaultRole: e.target.value })}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-[#1C7C8C] focus:outline-none"
                >
                  <option value="STUDENT">STUDENT</option>
                  <option value="TEACHER">TEACHER</option>
                  <option value="STAFF">STAFF</option>
                  <option value="FACULTY">FACULTY</option>
                </select>
              </div>
            </div>
          </section>

          {/* 3. Font & Size Changer */}
          <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Type className="h-4 w-4 text-[#1C7C8C]" />
              <h2 className="text-sm font-bold text-slate-900">
                3. Font Family, Size &amp; Text Color Changer
              </h2>
            </div>

            {/* Institute Title Font */}
            <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-12">
              <span className="text-xs font-semibold text-slate-700 sm:col-span-3">
                Institute Title
              </span>
              <select
                value={branding.titleFont}
                onChange={(e) =>
                  onUpdateBranding({ titleFont: e.target.value as CardFontFamily })
                }
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-900 sm:col-span-4"
              >
                {CARD_FONT_OPTIONS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
              <div className="flex items-center gap-2 sm:col-span-3">
                <input
                  type="range"
                  min={2.5}
                  max={4.0}
                  step={0.05}
                  value={branding.titleSizeMm}
                  onChange={(e) =>
                    onUpdateBranding({ titleSizeMm: parseFloat(e.target.value) })
                  }
                  className="h-1.5 flex-1 cursor-pointer accent-[#1C7C8C]"
                />
                <span className="font-mono-tabular w-12 text-right text-[11px] text-slate-600">
                  {branding.titleSizeMm.toFixed(2)}mm
                </span>
              </div>
              <div className="flex items-center justify-end gap-1.5 sm:col-span-2">
                <input
                  type="color"
                  title="Title Text Color"
                  value={branding.headerTextColor}
                  onChange={(e) =>
                    onUpdateBranding({ headerTextColor: e.target.value })
                  }
                  className="h-7 w-9 cursor-pointer rounded border border-slate-200 bg-white p-0.5"
                />
              </div>
            </div>

            {/* Member Name Font */}
            <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-12">
              <span className="text-xs font-semibold text-slate-700 sm:col-span-3">
                Member Name
              </span>
              <select
                value={branding.nameFont}
                onChange={(e) =>
                  onUpdateBranding({ nameFont: e.target.value as CardFontFamily })
                }
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-900 sm:col-span-4"
              >
                {CARD_FONT_OPTIONS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
              <div className="flex items-center gap-2 sm:col-span-3">
                <input
                  type="range"
                  min={2.6}
                  max={4.2}
                  step={0.05}
                  value={branding.nameSizeMm}
                  onChange={(e) =>
                    onUpdateBranding({ nameSizeMm: parseFloat(e.target.value) })
                  }
                  className="h-1.5 flex-1 cursor-pointer accent-[#1C7C8C]"
                />
                <span className="font-mono-tabular w-12 text-right text-[11px] text-slate-600">
                  {branding.nameSizeMm.toFixed(2)}mm
                </span>
              </div>
              <div className="flex items-center justify-end gap-1.5 sm:col-span-2">
                <input
                  type="color"
                  title="Name & Body Text Color"
                  value={branding.bodyTextColor}
                  onChange={(e) =>
                    onUpdateBranding({ bodyTextColor: e.target.value })
                  }
                  className="h-7 w-9 cursor-pointer rounded border border-slate-200 bg-white p-0.5"
                />
              </div>
            </div>

            {/* Details & Labels Font */}
            <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-12">
              <span className="text-xs font-semibold text-slate-700 sm:col-span-3">
                Details &amp; Labels
              </span>
              <select
                value={branding.detailsFont}
                onChange={(e) =>
                  onUpdateBranding({ detailsFont: e.target.value as CardFontFamily })
                }
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-900 sm:col-span-4"
              >
                {CARD_FONT_OPTIONS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
              <div className="flex items-center gap-2 sm:col-span-3">
                <input
                  type="range"
                  min={1.9}
                  max={2.65}
                  step={0.05}
                  value={branding.detailsSizeMm}
                  onChange={(e) =>
                    onUpdateBranding({ detailsSizeMm: parseFloat(e.target.value) })
                  }
                  className="h-1.5 flex-1 cursor-pointer accent-[#1C7C8C]"
                />
                <span className="font-mono-tabular w-12 text-right text-[11px] text-slate-600">
                  {branding.detailsSizeMm.toFixed(2)}mm
                </span>
              </div>
              <div className="flex items-center justify-end gap-1.5 sm:col-span-2">
                <input
                  type="color"
                  title="Field Label Color"
                  value={branding.labelTextColor}
                  onChange={(e) =>
                    onUpdateBranding({ labelTextColor: e.target.value })
                  }
                  className="h-7 w-9 cursor-pointer rounded border border-slate-200 bg-white p-0.5"
                />
              </div>
            </div>
          </section>

          {/* 4. Theme Accent Colors & Role Badge Colors */}
          <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-[#1C7C8C]" />
                <h2 className="text-sm font-bold text-slate-900">
                  4. Theme &amp; Role Badge Colors
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateBranding({
                    headerColorStart: DEFAULT_BRANDING.headerColorStart,
                    headerColorEnd: DEFAULT_BRANDING.headerColorEnd,
                    pillColor: DEFAULT_BRANDING.pillColor,
                    teacherPillColor: DEFAULT_BRANDING.teacherPillColor,
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
              >
                <RotateCcw className="h-3 w-3" />
                Reset Teal
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {THEME_PRESETS.map((preset) => {
                const active =
                  branding.headerColorStart.toLowerCase() === preset.start.toLowerCase();
                return (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() =>
                      onUpdateBranding({
                        headerColorStart: preset.start,
                        headerColorEnd: preset.end,
                        pillColor: preset.pill,
                        teacherPillColor: preset.teacherPill,
                      })
                    }
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                      active
                        ? 'border-[#1C7C8C] bg-teal-50/40 text-slate-900'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className="h-4 w-4 shrink-0 rounded-sm"
                      style={{
                        background: `linear-gradient(135deg, ${preset.start}, ${preset.end})`,
                      }}
                    />
                    <span className="truncate">{preset.name}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-4">
              <label className="block text-[11px] font-semibold text-slate-700">
                Header Start
                <div className="mt-1 flex items-center gap-2 rounded-lg border border-slate-200 px-2 py-1">
                  <input
                    type="color"
                    value={branding.headerColorStart}
                    onChange={(e) =>
                      onUpdateBranding({ headerColorStart: e.target.value })
                    }
                    className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
                  />
                  <span className="font-mono-tabular text-[11px] text-slate-600">
                    {branding.headerColorStart.toUpperCase()}
                  </span>
                </div>
              </label>

              <label className="block text-[11px] font-semibold text-slate-700">
                Header End
                <div className="mt-1 flex items-center gap-2 rounded-lg border border-slate-200 px-2 py-1">
                  <input
                    type="color"
                    value={branding.headerColorEnd}
                    onChange={(e) =>
                      onUpdateBranding({ headerColorEnd: e.target.value })
                    }
                    className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
                  />
                  <span className="font-mono-tabular text-[11px] text-slate-600">
                    {branding.headerColorEnd.toUpperCase()}
                  </span>
                </div>
              </label>

              <label className="block text-[11px] font-semibold text-slate-700">
                Student Pill
                <div className="mt-1 flex items-center gap-2 rounded-lg border border-slate-200 px-2 py-1">
                  <input
                    type="color"
                    value={branding.pillColor}
                    onChange={(e) => onUpdateBranding({ pillColor: e.target.value })}
                    className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
                  />
                  <span className="font-mono-tabular text-[11px] text-slate-600">
                    {branding.pillColor.toUpperCase()}
                  </span>
                </div>
              </label>

              <label className="block text-[11px] font-semibold text-slate-700">
                Teacher Pill
                <div className="mt-1 flex items-center gap-2 rounded-lg border border-slate-200 px-2 py-1">
                  <input
                    type="color"
                    value={branding.teacherPillColor}
                    onChange={(e) =>
                      onUpdateBranding({ teacherPillColor: e.target.value })
                    }
                    className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
                  />
                  <span className="font-mono-tabular text-[11px] text-slate-600">
                    {branding.teacherPillColor.toUpperCase()}
                  </span>
                </div>
              </label>
            </div>
          </section>

          {/* 5. Logo, Principal Signature & Auto-ID Seed */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {/* Institute Logo */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Institute Logo</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Auto-fitted inside the circular crest badge.
                </p>
              </div>
              <div className="mt-4 flex items-center gap-4">
                <div
                  className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-white p-1"
                  style={{ borderColor: branding.headerColorStart }}
                >
                  {branding.logoDataUrl ? (
                    <img
                      src={branding.logoDataUrl}
                      alt="Institute Crest"
                      className="h-full w-full rounded-full object-contain"
                    />
                  ) : null}
                </div>
                <div className="flex flex-col gap-2">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) await handleLogoUpload(file);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1C7C8C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#166573]"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Upload Logo
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateBranding({ logoDataUrl: DEFAULT_LOGO_URL })}
                    className="text-left text-xs font-medium text-slate-500 hover:text-slate-900"
                  >
                    Restore default crest
                  </button>
                </div>
              </div>
            </div>

            {/* Auto-ID Seed */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Auto-ID Numbering</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Sequential prefix &amp; starting number for Auto ID.
                </p>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700">
                    Prefix
                  </label>
                  <input
                    type="text"
                    value={branding.idPrefix}
                    onChange={(e) => onUpdateBranding({ idPrefix: e.target.value })}
                    placeholder="Optional"
                    className="font-mono-tabular mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700">
                    Starting Seed
                  </label>
                  <input
                    type="number"
                    value={branding.nextIdSeed}
                    onChange={(e) =>
                      onUpdateBranding({
                        nextIdSeed: Math.max(
                          1,
                          parseInt(e.target.value || '2167030', 10)
                        ),
                      })
                    }
                    className="font-mono-tabular mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Signature Upload */}
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-sm font-bold text-slate-900">Principal Signature PNG</h2>
            <p className="mt-1 text-xs text-slate-500">
              Upload a transparent PNG or a photo of a signature on white paper.
            </p>
            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="checkerboard-bg flex h-18 w-40 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 p-2">
                {branding.signatureDataUrl ? (
                  <img
                    src={branding.signatureDataUrl}
                    alt="Signature"
                    className="max-h-full max-w-full object-contain"
                  />
                ) : null}
              </div>

              <div className="flex-1 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={sigInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) await handleSignatureUpload(file);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => sigInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1C7C8C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#166573]"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Upload Signature
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRawSignatureSrc('');
                      onUpdateBranding({
                        signatureDataUrl: DEFAULT_SIGNATURE_DATA_URL,
                      });
                    }}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Default Sign
                  </button>
                </div>

                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={autoRemoveWhite}
                    onChange={async (e) => {
                      const checked = e.target.checked;
                      setAutoRemoveWhite(checked);
                      const src = rawSignatureSrc || branding.signatureDataUrl;
                      if (src) {
                        await applySignatureProcessing(src, checked, whiteThreshold);
                      }
                    }}
                    className="h-4 w-4 rounded border-slate-300 accent-[#1C7C8C]"
                  />
                  <Eraser className="h-3.5 w-3.5 text-slate-500" />
                  Auto-remove white paper background
                </label>

                {autoRemoveWhite ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">Threshold:</span>
                    <input
                      type="range"
                      min={155}
                      max={245}
                      value={whiteThreshold}
                      onChange={async (e) => {
                        const val = Number(e.target.value);
                        setWhiteThreshold(val);
                        const src = rawSignatureSrc || branding.signatureDataUrl;
                        if (src) {
                          await applySignatureProcessing(src, true, val);
                        }
                      }}
                      className="h-1.5 flex-1 cursor-pointer accent-[#1C7C8C]"
                    />
                    <span className="font-mono-tabular text-xs font-semibold text-slate-700">
                      {sigProcessing ? '...' : whiteThreshold}
                    </span>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {/* Right Sticky Live CR80 Preview Column */}
        <div className="lg:sticky lg:top-20 lg:col-span-5">
          <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-100/90 p-6">
            <div className="flex w-full items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800">
                Live Design &amp; Role Preview
              </span>
              <div className="flex items-center gap-1 rounded-lg bg-white p-1 shadow-2xs ring-1 ring-slate-200">
                <button
                  type="button"
                  onClick={() => setPreviewRole('STUDENT')}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                    previewRole === 'STUDENT'
                      ? 'bg-[#0D8A9E] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Student
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewRole('TEACHER')}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                    previewRole === 'TEACHER'
                      ? 'bg-[#B45309] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Teacher
                </button>
              </div>
            </div>

            <div className="my-6 flex items-center justify-center">
              <div
                style={{
                  width: 'calc(54mm * 1.48)',
                  height: 'calc(85.6mm * 1.48)',
                  position: 'relative',
                }}
              >
                <div
                  style={{
                    transform: 'scale(1.48)',
                    transformOrigin: 'top left',
                  }}
                >
                  <StudentIdCard
                    student={samplePreviewStudent}
                    branding={branding}
                    showShadow={true}
                  />
                </div>
              </div>
            </div>

            <p className="text-center text-xs text-slate-500">
              All changes apply instantly across every card in your queue and A4 print sheet.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
