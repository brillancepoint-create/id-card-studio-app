import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  Hash,
  Palette,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import {
  BranchPreset,
  BrandingConfig,
  CardDesignTemplate,
  CutGuideStyle,
  StudentRecord,
} from '../types';
import {
  createUid,
  generateNextIdNo,
  getActiveBranchTitle,
  getRolePillColor,
  getSecondaryFieldLabel,
  isValidPhone,
  sanitizePhoneInput,
  toTitleCase,
} from '../utils/defaults';
import { readFileAsDataUrl } from '../utils/imageProcessing';
import { StudentIdCard } from './StudentIdCard';

interface CardStudioViewProps {
  students: StudentRecord[];
  branding: BrandingConfig;
  cutGuideStyle: CutGuideStyle;
  onUpdateBranding: (patch: Partial<BrandingConfig>) => void;
  onSaveStudent: (student: StudentRecord, isNew: boolean) => void;
  onDeleteStudent: (id: string) => void;
  onDuplicateStudent: (student: StudentRecord) => void;
  onTogglePrintSelect: (id: string) => void;
  onSetAllPrintSelect: (selected: boolean) => void;
  onOpenPhotoStudio: (
    initialSrc: string,
    label: string,
    onDone: (processedUrl: string, filename?: string) => void
  ) => void;
  onOpenDesignStudio: () => void;
}

interface DraftForm {
  editingId: string | null;
  idNo: string;
  studentName: string;
  fatherName: string;
  phone: string;
  role: string;
  photoDataUrl: string;
  photoFilename: string;
}

type RoleFilter = 'ALL' | 'STUDENT' | 'TEACHER';

export const CardStudioView: React.FC<CardStudioViewProps> = ({
  students,
  branding,
  cutGuideStyle,
  onUpdateBranding,
  onSaveStudent,
  onDeleteStudent,
  onDuplicateStudent,
  onTogglePrintSelect,
  onSetAllPrintSelect,
  onOpenPhotoStudio,
  onOpenDesignStudio,
}) => {
  const createBlankDraft = (): DraftForm => ({
    editingId: null,
    idNo: generateNextIdNo(students, branding.idPrefix, branding.nextIdSeed),
    studentName: '',
    fatherName: '',
    phone: '',
    role: branding.defaultRole || 'STUDENT',
    photoDataUrl: '',
    photoFilename: '',
  });

  const [draft, setDraft] = useState<DraftForm>(() => ({
    editingId: students[0]?.id ?? null,
    idNo: students[0]?.idNo ?? generateNextIdNo(students, branding.idPrefix, branding.nextIdSeed),
    studentName: students[0]?.studentName ?? '',
    fatherName: students[0]?.fatherName ?? '',
    phone: students[0]?.phone ?? '',
    role: students[0]?.role ?? (branding.defaultRole || 'STUDENT'),
    photoDataUrl: students[0]?.photoDataUrl ?? '',
    photoFilename: students[0]?.photoFilename ?? '',
  }));

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ALL');
  const [formError, setFormError] = useState<string>('');
  const [savedFeedback, setSavedFeedback] = useState<string>('');

  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const isStandardStudentOrTeacher =
    draft.role.toUpperCase() === 'STUDENT' || draft.role.toUpperCase() === 'TEACHER';

  const activeSecondaryLabel = getSecondaryFieldLabel(draft.role, branding);

  const previewStudent: StudentRecord = useMemo(
    () => ({
      id: draft.editingId || 'live-preview',
      idNo: draft.idNo || '2167030',
      studentName: draft.studentName || 'MEMBER NAME',
      fatherName: draft.fatherName
        ? toTitleCase(draft.fatherName)
        : activeSecondaryLabel,
      phone: draft.phone || '9876543210',
      role: draft.role || 'STUDENT',
      photoDataUrl: draft.photoDataUrl,
      photoFilename: draft.photoFilename,
      selectedForPrint: true,
      updatedAt: Date.now(),
    }),
    [draft, activeSecondaryLabel]
  );

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      const r = (s.role || 'STUDENT').toUpperCase();
      if (roleFilter === 'STUDENT' && r !== 'STUDENT') return false;
      if (roleFilter === 'TEACHER' && r === 'STUDENT') return false;
      if (!q) return true;
      return (
        s.studentName.toLowerCase().includes(q) ||
        s.idNo.toLowerCase().includes(q) ||
        s.fatherName.toLowerCase().includes(q) ||
        s.phone.includes(q) ||
        r.toLowerCase().includes(q)
      );
    });
  }, [students, searchQuery, roleFilter]);

  const selectedCount = useMemo(
    () => students.filter((s) => s.selectedForPrint).length,
    [students]
  );

  const handlePhotoFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const rawUrl = await readFileAsDataUrl(file);
      onOpenPhotoStudio(
        rawUrl,
        draft.studentName || draft.idNo || 'New Member',
        (processedUrl, newFilename) => {
          setDraft((prev) => ({
            ...prev,
            photoDataUrl: processedUrl,
            photoFilename: newFilename || file.name,
          }));
        }
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleAutoGenerateId = () => {
    const nextId = generateNextIdNo(students, branding.idPrefix, branding.nextIdSeed);
    setDraft((prev) => ({ ...prev, idNo: nextId }));
    setFormError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSavedFeedback('');

    const cleanId = draft.idNo.trim();
    const cleanName = branding.uppercaseName
      ? draft.studentName.trim().toUpperCase()
      : draft.studentName.trim();
    const cleanFather = toTitleCase(draft.fatherName);
    const cleanPhone = sanitizePhoneInput(draft.phone);
    const cleanRole = (draft.role.trim() || 'STUDENT').toUpperCase();

    if (!cleanName) {
      setFormError('Please enter the person name.');
      return;
    }
    if (!cleanId) {
      setFormError('Please enter or auto-generate an ID No.');
      return;
    }
    if (!cleanFather) {
      setFormError(`Please enter ${activeSecondaryLabel}.`);
      return;
    }
    if (!isValidPhone(cleanPhone)) {
      setFormError('Phone number must be exactly 10 digits.');
      return;
    }

    const duplicate = students.find(
      (s) => s.idNo.trim() === cleanId && s.id !== draft.editingId
    );
    if (duplicate) {
      setFormError(`ID No ${cleanId} is already assigned to ${duplicate.studentName}.`);
      return;
    }

    const isNew = !draft.editingId;
    const existing = students.find((s) => s.id === draft.editingId);
    const record: StudentRecord = {
      id: draft.editingId || createUid(),
      idNo: cleanId,
      studentName: cleanName,
      fatherName: cleanFather,
      phone: cleanPhone,
      role: cleanRole,
      photoDataUrl: draft.photoDataUrl,
      photoFilename: draft.photoFilename || `${cleanId}.jpg`,
      selectedForPrint: existing ? existing.selectedForPrint : true,
      updatedAt: Date.now(),
    };

    onSaveStudent(record, isNew);

    if (isNew) {
      setSavedFeedback(`Added ${cleanName} (${cleanRole} · ${cleanId}) to queue.`);
      const nextSeedList = [...students, record];
      setDraft({
        editingId: null,
        idNo: generateNextIdNo(nextSeedList, branding.idPrefix, branding.nextIdSeed),
        studentName: '',
        fatherName: '',
        phone: '',
        role: cleanRole,
        photoDataUrl: '',
        photoFilename: '',
      });
    } else {
      setSavedFeedback(`Updated ${cleanName} (${cleanRole} · ${cleanId}).`);
      setDraft((prev) => ({
        ...prev,
        studentName: cleanName,
        fatherName: cleanFather,
        phone: cleanPhone,
        role: cleanRole,
      }));
    }
  };

  const handleEditFromQueue = (student: StudentRecord) => {
    setDraft({
      editingId: student.id,
      idNo: student.idNo,
      studentName: student.studentName,
      fatherName: student.fatherName,
      phone: student.phone,
      role: student.role || 'STUDENT',
      photoDataUrl: student.photoDataUrl,
      photoFilename: student.photoFilename,
    });
    setFormError('');
    setSavedFeedback('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartNewCard = () => {
    setDraft(createBlankDraft());
    setFormError('');
    setSavedFeedback('');
  };

  return (
    <div className="mx-auto max-w-[1360px] space-y-6 px-6 py-6">
      {/* Top Studio Split: Entry Form (Left) + Live CR80 Inspector (Right) */}
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        {/* Entry Form */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7"
        >
          <div className="space-y-5">
            {/* Form Header + Quick Branch Selector */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <h1 className="text-lg font-bold text-slate-900">
                  {draft.editingId ? 'Edit ID Card' : 'New ID Card'}
                </h1>
                <p className="text-xs text-slate-500">
                  Student &amp; Teacher roles · Live Code 128 barcode · All text customizable
                </p>
              </div>

              <div className="flex items-center gap-2">
                <select
                  aria-label="Active Branch Title"
                  value={branding.branchPreset}
                  onChange={(e) =>
                    onUpdateBranding({ branchPreset: e.target.value as BranchPreset })
                  }
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-[#1C7C8C] focus:outline-none"
                >
                  <option value="BRILLIANCE POINT, GHESS">BRILLIANCE POINT, GHESS</option>
                  <option value="BRILLIANCE POINT, CHHURIAPALI">
                    BRILLIANCE POINT, CHHURIAPALI
                  </option>
                  <option value="CUSTOM">
                    {branding.customBranchTitle || 'Custom Branch'}
                  </option>
                </select>

                {draft.editingId ? (
                  <button
                    type="button"
                    onClick={handleStartNewCard}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    New Card
                  </button>
                ) : null}
              </div>
            </div>

            {/* Role Selector (Student / Teacher / Custom) */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
              <div>
                <span className="block text-xs font-bold text-slate-800">Card Role</span>
                <span className="text-[11px] text-slate-500">
                  Switches role badge &amp; secondary field label
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
                  <button
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, role: 'STUDENT' }))}
                    className={`rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                      draft.role.toUpperCase() === 'STUDENT'
                        ? 'bg-[#0D8A9E] text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Student
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, role: 'TEACHER' }))}
                    className={`rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                      draft.role.toUpperCase() === 'TEACHER'
                        ? 'bg-[#B45309] text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Teacher
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({
                        ...p,
                        role: isStandardStudentOrTeacher ? 'FACULTY' : p.role,
                      }))
                    }
                    className={`rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                      !isStandardStudentOrTeacher
                        ? 'bg-slate-900 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Custom
                  </button>
                </div>

                {!isStandardStudentOrTeacher ? (
                  <input
                    type="text"
                    value={draft.role}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, role: e.target.value.toUpperCase() }))
                    }
                    placeholder="e.g. STAFF"
                    className="w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 uppercase focus:border-[#1C7C8C] focus:outline-none"
                  />
                ) : null}
              </div>
            </div>

            {/* Photo Upload Row */}
            <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-slate-200 shadow-xs ring-1 ring-slate-300">
                {draft.photoDataUrl ? (
                  <img
                    src={draft.photoDataUrl}
                    alt="Member Portrait"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-7 w-7 text-slate-400" />
                )}
              </div>

              <div className="min-w-[200px] flex-1">
                <p className="text-xs font-bold text-slate-800">Portrait Photo</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Upload any photo to remove background &amp; align face inside the frame.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoFileSelected}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1C7C8C] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#166573] whitespace-nowrap"
                >
                  <Camera className="h-3.5 w-3.5" />
                  {draft.photoDataUrl ? 'Replace Photo' : 'Upload Photo'}
                </button>

                {draft.photoDataUrl ? (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenPhotoStudio(
                        draft.photoDataUrl,
                        draft.studentName || draft.idNo || 'Member',
                        (processedUrl, newFilename) => {
                          setDraft((prev) => ({
                            ...prev,
                            photoDataUrl: processedUrl,
                            photoFilename: newFilename || prev.photoFilename,
                          }));
                        }
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#1C7C8C]" />
                    Photo Studio
                  </button>
                ) : null}
              </div>
            </div>

            {/* Entry Fields */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Full Name{' '}
                  <span className="text-slate-400">
                    ({branding.uppercaseName ? 'auto-uppercased' : 'as typed'})
                  </span>
                </label>
                <input
                  type="text"
                  value={draft.studentName}
                  onChange={(e) => {
                    setDraft((prev) => ({ ...prev, studentName: e.target.value }));
                    setFormError('');
                  }}
                  placeholder={
                    draft.role.toUpperCase() === 'TEACHER'
                      ? 'e.g. RITESH PADHAN'
                      : 'e.g. KANHA BHUE'
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 placeholder:font-normal focus:border-[#1C7C8C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {branding.fieldLabels.idLabel || 'ID No'}{' '}
                  <span className="text-slate-400">(drives barcode)</span>
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    type="text"
                    value={draft.idNo}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, idNo: e.target.value }));
                      setFormError('');
                    }}
                    placeholder="2167030"
                    className="font-mono-tabular w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-[#1C7C8C] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAutoGenerateId}
                    title="Auto-Generate Next Sequential ID"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap"
                  >
                    <Hash className="h-3.5 w-3.5 text-[#1C7C8C]" />
                    Auto ID
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {branding.fieldLabels.phoneLabel || 'Phone'}{' '}
                  <span className="text-slate-400">(10 digits)</span>
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={draft.phone}
                  onChange={(e) => {
                    setDraft((prev) => ({
                      ...prev,
                      phone: sanitizePhoneInput(e.target.value),
                    }));
                    setFormError('');
                  }}
                  placeholder="9861423105"
                  className="font-mono-tabular mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-[#1C7C8C] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">
                  {activeSecondaryLabel}{' '}
                  <span className="text-slate-400">(Title Case)</span>
                </label>
                <input
                  type="text"
                  value={draft.fatherName}
                  onChange={(e) => {
                    setDraft((prev) => ({ ...prev, fatherName: e.target.value }));
                    setFormError('');
                  }}
                  onBlur={() =>
                    setDraft((prev) => ({
                      ...prev,
                      fatherName: toTitleCase(prev.fatherName),
                    }))
                  }
                  placeholder={
                    draft.role.toUpperCase() === 'TEACHER'
                      ? 'e.g. Senior Physics Faculty'
                      : 'e.g. Rameshwar Bhue'
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-[#1C7C8C] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Form Error / Feedback & Submit */}
          <div className="mt-6 space-y-3 border-t border-slate-200 pt-4">
            {formError ? (
              <p className="text-xs font-semibold text-rose-600">{formError}</p>
            ) : null}
            {savedFeedback ? (
              <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <Check className="h-3.5 w-3.5" />
                {savedFeedback}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleStartNewCard}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                Clear / Reset Form
              </button>

              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-[#1C7C8C] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#166573]"
              >
                <Check className="h-4 w-4" />
                {draft.editingId ? 'Update ID Card' : 'Add Card to Queue'}
              </button>
            </div>
          </div>
        </form>

        {/* Right: Live CR80 Portrait Preview + Quick Design Switcher */}
        <div className="flex flex-col items-center justify-between rounded-xl border border-slate-200 bg-slate-100/80 p-6 lg:col-span-5">
          <div className="flex w-full flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span className="font-semibold text-slate-700">Live CR80 Preview</span>
            <div className="flex items-center gap-2">
              <select
                aria-label="Quick Card Design Template"
                value={branding.designTemplate}
                onChange={(e) =>
                  onUpdateBranding({
                    designTemplate: e.target.value as CardDesignTemplate,
                  })
                }
                className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800 focus:border-[#1C7C8C] focus:outline-none"
              >
                <option value="teal-wave">Design: Teal Wave</option>
                <option value="diagonal-split">Design: Diagonal Split</option>
                <option value="full-crown">Design: Full Crown</option>
                <option value="minimal-frame">Design: Minimal Frame</option>
                <option value="geometric-shield">Design: Geometric Shield</option>
              </select>

              <button
                type="button"
                onClick={onOpenDesignStudio}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#1C7C8C] hover:bg-slate-50"
              >
                <Palette className="h-3.5 w-3.5" />
                Fonts &amp; Text
              </button>
            </div>
          </div>

          <div className="my-4 flex items-center justify-center">
            <div
              style={{
                width: 'calc(54mm * 1.42)',
                height: 'calc(85.6mm * 1.42)',
                position: 'relative',
              }}
            >
              <div
                style={{
                  transform: 'scale(1.42)',
                  transformOrigin: 'top left',
                }}
              >
                <StudentIdCard
                  student={previewStudent}
                  branding={branding}
                  cutGuideStyle={cutGuideStyle}
                  showShadow={true}
                />
              </div>
            </div>
          </div>

          <p className="font-mono-tabular text-center text-xs text-slate-500">
            54.0 × 85.6 mm · {getActiveBranchTitle(branding)} · {branding.titleFont}
          </p>
        </div>
      </div>

      {/* Searchable Member Queue */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-sm font-bold text-slate-900">Card Queue</h2>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono-tabular text-xs font-medium text-slate-600">
              {students.length} total
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono-tabular text-xs font-semibold text-[#1C7C8C]">
              {selectedCount} selected for A4 print
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Role Filter Tabs */}
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              {(
                [
                  { id: 'ALL', label: 'All' },
                  { id: 'STUDENT', label: 'Students' },
                  { id: 'TEACHER', label: 'Teachers' },
                ] as { id: RoleFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRoleFilter(tab.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                    roleFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, ID, role, phone..."
                className="w-56 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-800 focus:border-[#1C7C8C] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSetAllPrintSelect(true)}
                className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={() => onSetAllPrintSelect(false)}
                className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 whitespace-nowrap"
              >
                Clear
              </button>
            </div>
          </div>
        </div>

        {filteredStudents.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-slate-800">
              {students.length === 0
                ? 'No ID cards in queue yet'
                : 'No cards match your filter'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {students.length === 0
                ? 'Create a card using the form above or import a CSV spreadsheet.'
                : 'Try clearing the search query or switching the role filter.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="w-12 px-4 py-3 text-center">Print</th>
                  <th className="w-14 px-3 py-3">Photo</th>
                  <th className="px-4 py-3">ID No</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Secondary Detail</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((student) => {
                  const isEditing = draft.editingId === student.id;
                  const roleUpper = (student.role || 'STUDENT').toUpperCase();
                  const roleAccent = getRolePillColor(roleUpper, branding);
                  return (
                    <tr
                      key={student.id}
                      className={`transition-colors ${
                        isEditing ? 'bg-teal-50/40' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="px-4 py-2.5 text-center">
                        <input
                          type="checkbox"
                          checked={student.selectedForPrint}
                          onChange={() => onTogglePrintSelect(student.id)}
                          aria-label={`Select ${student.studentName} for print`}
                          className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-[#1C7C8C]"
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenPhotoStudio(
                              student.photoDataUrl,
                              student.studentName,
                              (processedUrl, filename) => {
                                onSaveStudent(
                                  {
                                    ...student,
                                    photoDataUrl: processedUrl,
                                    photoFilename: filename || student.photoFilename,
                                    updatedAt: Date.now(),
                                  },
                                  false
                                );
                                if (draft.editingId === student.id) {
                                  setDraft((prev) => ({
                                    ...prev,
                                    photoDataUrl: processedUrl,
                                  }));
                                }
                              }
                            )
                          }
                          title="Edit photo in Photo Studio"
                          className="group relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-100"
                        >
                          {student.photoDataUrl ? (
                            <img
                              src={student.photoDataUrl}
                              alt={student.studentName}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <User className="h-4 w-4 text-slate-400" />
                          )}
                          <span className="absolute inset-0 flex items-center justify-center bg-slate-900/45 opacity-0 transition-opacity group-hover:opacity-100">
                            <Sparkles className="h-3.5 w-3.5 text-white" />
                          </span>
                        </button>
                      </td>
                      <td className="font-mono-tabular px-4 py-2.5 text-xs font-semibold text-slate-900">
                        {student.idNo}
                      </td>
                      <td className="px-4 py-2.5 text-xs font-bold text-slate-900">
                        {student.studentName}
                      </td>
                      <td className="px-4 py-2.5 text-xs">
                        <button
                          type="button"
                          title="Click to toggle Student / Teacher"
                          onClick={() => {
                            const nextRole =
                              roleUpper === 'STUDENT' ? 'TEACHER' : 'STUDENT';
                            onSaveStudent(
                              {
                                ...student,
                                role: nextRole,
                                updatedAt: Date.now(),
                              },
                              false
                            );
                            if (draft.editingId === student.id) {
                              setDraft((prev) => ({ ...prev, role: nextRole }));
                            }
                          }}
                          className="font-mono-tabular font-bold tracking-wide transition-opacity hover:opacity-75"
                          style={{ color: roleAccent }}
                        >
                          {roleUpper}
                        </button>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-700">
                        {student.fatherName}
                      </td>
                      <td className="font-mono-tabular px-4 py-2.5 text-xs text-slate-700">
                        {student.phone}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleEditFromQueue(student)}
                            title="Edit Card"
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Pencil className="h-3 w-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateStudent(student)}
                            title="Duplicate Card"
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Copy className="h-3 w-3" />
                            Duplicate
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteStudent(student.id);
                              if (draft.editingId === student.id) {
                                handleStartNewCard();
                              }
                            }}
                            title="Delete Card"
                            className="inline-flex items-center rounded-md border border-slate-200 bg-white p-1.5 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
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
    </div>
  );
};
