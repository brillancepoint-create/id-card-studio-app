import { useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import { A4PrintSheetView } from './components/A4PrintSheetView';
import { BrandSettingsView } from './components/BrandSettingsView';
import { BulkImportView } from './components/BulkImportView';
import { CardStudioView } from './components/CardStudioView';
import { PhotoStudioModal } from './components/PhotoStudioModal';
import {
  BrandingConfig,
  PrintConfig,
  StudentRecord,
  WorkspaceTab,
} from './types';
import {
  createUid,
  DEFAULT_BRANDING,
  DEFAULT_PRINT_CONFIG,
  DEFAULT_SAMPLE_STUDENTS,
  generateNextIdNo,
  loadFromStorage,
  mergeBrandingWithDefaults,
  normalizeLoadedStudents,
  saveToStorage,
  STORAGE_KEYS,
} from './utils/defaults';

interface PhotoStudioRequest {
  isOpen: boolean;
  initialSrc: string;
  label: string;
  onDone: (processedUrl: string, filename?: string) => void;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('studio');

  const [branding, setBranding] = useState<BrandingConfig>(() =>
    mergeBrandingWithDefaults(
      loadFromStorage<Partial<BrandingConfig> | null>(STORAGE_KEYS.BRANDING, null)
    )
  );

  const [students, setStudents] = useState<StudentRecord[]>(() =>
    normalizeLoadedStudents(
      loadFromStorage<StudentRecord[] | null>(
        STORAGE_KEYS.STUDENTS,
        DEFAULT_SAMPLE_STUDENTS
      )
    )
  );

  const [printConfig, setPrintConfig] = useState<PrintConfig>(() =>
    loadFromStorage<PrintConfig>(STORAGE_KEYS.PRINT, DEFAULT_PRINT_CONFIG)
  );

  const [storageWarning, setStorageWarning] = useState<string>('');

  const [photoModal, setPhotoModal] = useState<PhotoStudioRequest>({
    isOpen: false,
    initialSrc: '',
    label: '',
    onDone: () => {},
  });

  useEffect(() => {
    const ok = saveToStorage(STORAGE_KEYS.BRANDING, branding);
    if (!ok) {
      setStorageWarning('Browser storage is full. Consider smaller logo or signature images.');
    }
  }, [branding]);

  useEffect(() => {
    const ok = saveToStorage(STORAGE_KEYS.STUDENTS, students);
    if (!ok) {
      setStorageWarning(
        'Browser storage quota reached. Export your A4 PDF or delete unused records.'
      );
    } else {
      setStorageWarning('');
    }
  }, [students]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.PRINT, printConfig);
  }, [printConfig]);

  const handleUpdateBranding = (patch: Partial<BrandingConfig>) => {
    setBranding((prev) => ({ ...prev, ...patch }));
  };

  const handleResetAllBranding = () => {
    setBranding(DEFAULT_BRANDING);
  };

  const handleUpdatePrintConfig = (patch: Partial<PrintConfig>) => {
    setPrintConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleSaveStudent = (record: StudentRecord, isNew: boolean) => {
    setStudents((prev) => {
      if (isNew) {
        return [record, ...prev];
      }
      return prev.map((s) => (s.id === record.id ? record : s));
    });
  };

  const handleDeleteStudent = (id: string) => {
    setStudents((prev) => prev.filter((s) => s.id !== id));
  };

  const handleDuplicateStudent = (source: StudentRecord) => {
    setStudents((prev) => {
      const nextIdNo = generateNextIdNo(prev, branding.idPrefix, branding.nextIdSeed);
      const copy: StudentRecord = {
        ...source,
        id: createUid(),
        idNo: nextIdNo,
        studentName: `${source.studentName} (COPY)`,
        selectedForPrint: true,
        updatedAt: Date.now(),
      };
      return [copy, ...prev];
    });
  };

  const handleTogglePrintSelect = (id: string) => {
    setStudents((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, selectedForPrint: !s.selectedForPrint } : s
      )
    );
  };

  const handleSetAllPrintSelect = (selected: boolean) => {
    setStudents((prev) => prev.map((s) => ({ ...s, selectedForPrint: selected })));
  };

  const handleBulkImport = (newStudents: StudentRecord[], replaceExisting: boolean) => {
    setStudents((prev) => (replaceExisting ? newStudents : [...newStudents, ...prev]));
  };

  const handleOpenPhotoStudio = (
    initialSrc: string,
    label: string,
    onDone: (processedUrl: string, filename?: string) => void
  ) => {
    setPhotoModal({
      isOpen: true,
      initialSrc,
      label,
      onDone,
    });
  };

  const selectedPrintCount = students.filter((s) => s.selectedForPrint).length;

  const navItems: { id: WorkspaceTab; label: string }[] = [
    { id: 'studio', label: 'Card Studio' },
    { id: 'bulk', label: 'Bulk Import' },
    { id: 'sheet', label: 'A4 Print Sheet' },
    { id: 'branding', label: 'Design & Text' },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* 3-Zone Top Navigation Bar (hidden when printing) */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-6 py-3.5">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('studio')}
            className="text-left text-base font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Brilliance Point ID Studio
          </button>

          {/* Zone 2: Single-line Navigation Links */}
          <nav
            aria-label="Primary Navigation"
            className="flex items-center gap-6 overflow-x-auto"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-1 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-[#1C7C8C]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {active ? (
                    <span
                      aria-hidden="true"
                      className="absolute right-0 -bottom-3.5 left-0 h-0.5 bg-[#1C7C8C]"
                    />
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('sheet')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1C7C8C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#166573] whitespace-nowrap shrink-0"
            >
              <Printer className="h-3.5 w-3.5" />
              Print A4 Sheet ({selectedPrintCount})
            </button>
          </div>
        </div>
      </header>

      {storageWarning ? (
        <div className="no-print border-b border-amber-200 bg-amber-50 px-6 py-2 text-center text-xs font-medium text-amber-800">
          {storageWarning}
        </div>
      ) : null}

      {/* Main Workspace Views */}
      <main>
        {activeTab === 'studio' ? (
          <CardStudioView
            students={students}
            branding={branding}
            cutGuideStyle={printConfig.cutGuideStyle}
            onUpdateBranding={handleUpdateBranding}
            onSaveStudent={handleSaveStudent}
            onDeleteStudent={handleDeleteStudent}
            onDuplicateStudent={handleDuplicateStudent}
            onTogglePrintSelect={handleTogglePrintSelect}
            onSetAllPrintSelect={handleSetAllPrintSelect}
            onOpenPhotoStudio={handleOpenPhotoStudio}
            onOpenDesignStudio={() => setActiveTab('branding')}
          />
        ) : null}

        {activeTab === 'bulk' ? (
          <BulkImportView
            existingStudents={students}
            onImportStudents={handleBulkImport}
            onOpenPhotoStudioForRow={handleOpenPhotoStudio}
          />
        ) : null}

        {activeTab === 'sheet' ? (
          <A4PrintSheetView
            students={students}
            branding={branding}
            printConfig={printConfig}
            onUpdatePrintConfig={handleUpdatePrintConfig}
            onGoToStudio={() => setActiveTab('studio')}
          />
        ) : null}

        {activeTab === 'branding' ? (
          <BrandSettingsView
            branding={branding}
            onUpdateBranding={handleUpdateBranding}
            onResetAllBranding={handleResetAllBranding}
          />
        ) : null}
      </main>

      {/* Integrated Photo Studio Modal */}
      <PhotoStudioModal
        isOpen={photoModal.isOpen}
        initialImageSrc={photoModal.initialSrc}
        studentLabel={photoModal.label}
        onClose={() => setPhotoModal((prev) => ({ ...prev, isOpen: false }))}
        onApply={(processedUrl, filename) => {
          photoModal.onDone(processedUrl, filename);
          setPhotoModal((prev) => ({ ...prev, isOpen: false }));
        }}
      />
    </div>
  );
}
