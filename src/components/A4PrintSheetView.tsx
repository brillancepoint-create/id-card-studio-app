import React, { useMemo, useRef, useState } from 'react';
import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';
import {
  FileDown,
  Loader2,
  Printer,
  Scissors,
} from 'lucide-react';
import { BrandingConfig, CutGuideStyle, PrintConfig, StudentRecord } from '../types';
import { StudentIdCard } from './StudentIdCard';

interface A4PrintSheetViewProps {
  students: StudentRecord[];
  branding: BrandingConfig;
  printConfig: PrintConfig;
  onUpdatePrintConfig: (patch: Partial<PrintConfig>) => void;
  onGoToStudio: () => void;
}

const CARDS_PER_PAGE = 9;

interface PageGridProps {
  pageStudents: StudentRecord[];
  branding: BrandingConfig;
  printConfig: PrintConfig;
}

const CropMarksOverlay: React.FC = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 60 91.6"
    style={{
      position: 'absolute',
      top: '-3mm',
      left: '-3mm',
      width: '60mm',
      height: '91.6mm',
      pointerEvents: 'none',
      zIndex: 10,
    }}
  >
    {/* Top-Left */}
    <path d="M0.5 3 L2.4 3 M3 0.5 L3 2.4" stroke="#475569" strokeWidth="0.22" fill="none" />
    {/* Top-Right */}
    <path d="M57.6 3 L59.5 3 M57 0.5 L57 2.4" stroke="#475569" strokeWidth="0.22" fill="none" />
    {/* Bottom-Left */}
    <path d="M0.5 88.6 L2.4 88.6 M3 89.2 L3 91.1" stroke="#475569" strokeWidth="0.22" fill="none" />
    {/* Bottom-Right */}
    <path d="M57.6 88.6 L59.5 88.6 M57 89.2 L57 91.1" stroke="#475569" strokeWidth="0.22" fill="none" />
  </svg>
);

const A4PageCanvas: React.FC<PageGridProps> = ({
  pageStudents,
  branding,
  printConfig,
}) => {
  return (
    <div
      className="a4-sheet-page"
      style={{
        width: '210mm',
        height: '297mm',
        backgroundColor: '#FFFFFF',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxSizing: 'border-box',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 54mm)',
          gridTemplateRows: 'repeat(3, 85.6mm)',
          columnGap: `${printConfig.cardGapMm}mm`,
          rowGap: `${printConfig.cardGapMm}mm`,
          alignContent: 'center',
          justifyContent: 'center',
        }}
      >
        {pageStudents.map((student) => (
          <div
            key={student.id}
            style={{
              width: '54mm',
              height: '85.6mm',
              position: 'relative',
            }}
          >
            {printConfig.showCropMarks ? <CropMarksOverlay /> : null}
            <StudentIdCard
              student={student}
              branding={branding}
              cutGuideStyle={printConfig.cutGuideStyle}
              showShadow={false}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

export const A4PrintSheetView: React.FC<A4PrintSheetViewProps> = ({
  students,
  branding,
  printConfig,
  onUpdatePrintConfig,
  onGoToStudio,
}) => {
  const [screenZoom, setScreenZoom] = useState<number>(0.72);
  const [exportingPdf, setExportingPdf] = useState<boolean>(false);
  const [exportStatus, setExportStatus] = useState<string>('');
  const exportContainerRef = useRef<HTMLDivElement | null>(null);

  const selectedStudents = useMemo(
    () => students.filter((s) => s.selectedForPrint),
    [students]
  );

  const pages = useMemo(() => {
    const chunks: StudentRecord[][] = [];
    for (let i = 0; i < selectedStudents.length; i += CARDS_PER_PAGE) {
      chunks.push(selectedStudents.slice(i, i + CARDS_PER_PAGE));
    }
    return chunks;
  }, [selectedStudents]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = async () => {
    if (!exportContainerRef.current || pages.length === 0) return;

    try {
      setExportingPdf(true);
      const pageNodes = exportContainerRef.current.querySelectorAll<HTMLElement>(
        '.a4-sheet-page'
      );
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true,
      });

      for (let i = 0; i < pageNodes.length; i++) {
        setExportStatus(`Rendering page ${i + 1} of ${pageNodes.length} at 300 DPI...`);
        const canvas = await html2canvas(pageNodes[i], {
          scale: 3.125, // 300 DPI relative to 96 CSS DPI
          backgroundColor: '#FFFFFF',
          useCORS: true,
          logging: false,
        });

        const imgData = canvas.toDataURL('image/png');
        if (i > 0) pdf.addPage('a4', 'portrait');
        pdf.addImage(imgData, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
      }

      const dateTag = new Date().toISOString().slice(0, 10);
      pdf.save(`Brilliance_Point_ID_Cards_A4_${dateTag}.pdf`);
      setExportStatus('');
    } catch (err) {
      console.error('PDF export failed:', err);
      setExportStatus('PDF export encountered an error. Try browser Print to PDF.');
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <>
      {/* Interactive Screen Workspace (hidden during @media print) */}
      <div className="no-print mx-auto max-w-[1360px] space-y-5 px-6 py-6">
        {/* Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4">
          <div className="flex flex-wrap items-center gap-5">
            {/* Cut-Guide Style */}
            <div className="flex items-center gap-2">
              <Scissors className="h-4 w-4 text-slate-500" />
              <span className="text-xs font-semibold text-slate-700">Cut Finish:</span>
              <select
                value={printConfig.cutGuideStyle}
                onChange={(e) =>
                  onUpdatePrintConfig({ cutGuideStyle: e.target.value as CutGuideStyle })
                }
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-[#1C7C8C] focus:outline-none"
              >
                <option value="rounded-crop">Rounded CR80 (3.18 mm) + Crop Marks</option>
                <option value="square-bleed">Square Corners (Bleed)</option>
                <option value="border-outline">Full Border Outline</option>
              </select>
            </div>

            {/* Crop Marks Toggle */}
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={printConfig.showCropMarks}
                onChange={(e) => onUpdatePrintConfig({ showCropMarks: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 accent-[#1C7C8C]"
              />
              Corner Crop Marks
            </label>

            {/* Gap Slider */}
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-medium text-slate-700 whitespace-nowrap">
                Card Gap:
              </span>
              <input
                type="range"
                min={2}
                max={6}
                step={0.5}
                value={printConfig.cardGapMm}
                onChange={(e) =>
                  onUpdatePrintConfig({ cardGapMm: parseFloat(e.target.value) })
                }
                className="h-1.5 w-24 cursor-pointer accent-[#1C7C8C]"
              />
              <span className="font-mono-tabular text-xs font-semibold text-slate-800">
                {printConfig.cardGapMm} mm
              </span>
            </div>

            {/* Preview Zoom */}
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              {[0.55, 0.72, 0.9].map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setScreenZoom(z)}
                  className={`font-mono-tabular rounded-md px-2 py-1 text-xs font-semibold transition-colors ${
                    screenZoom === z
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {Math.round(z * 100)}%
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={selectedStudents.length === 0 || exportingPdf}
              onClick={handlePrint}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
            >
              <Printer className="h-4 w-4 text-slate-600" />
              Print A4 Sheet (1:1)
            </button>

            <button
              type="button"
              disabled={selectedStudents.length === 0 || exportingPdf}
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1C7C8C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#166573] disabled:opacity-50 whitespace-nowrap"
            >
              {exportingPdf ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileDown className="h-4 w-4" />
              )}
              {exportingPdf ? 'Exporting PDF...' : 'Download Print-Ready PDF (300 DPI)'}
            </button>
          </div>
        </div>

        {/* Summary & Print Calibration Tip */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-mono-tabular font-semibold text-slate-800">
              {selectedStudents.length} card{selectedStudents.length === 1 ? '' : 's'} selected
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              {pages.length} A4 page{pages.length === 1 ? '' : 's'} (3 × 3 grid · 54 × 85.6 mm)
            </span>
          </div>
          <span>
            {exportStatus ||
              'Print calibration: Select A4 Paper, Scale 100%, Margins None in browser print dialog.'}
          </span>
        </div>

        {/* A4 Pages Preview Stage */}
        {pages.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
            <p className="text-base font-bold text-slate-900">No cards selected for printing</p>
            <p className="mt-1.5 text-sm text-slate-500">
              Check one or more students in the Card Studio queue to generate A4 print sheets.
            </p>
            <button
              type="button"
              onClick={onGoToStudio}
              className="mt-4 rounded-lg bg-[#1C7C8C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#166573]"
            >
              Return to Card Studio
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-8 rounded-xl border border-slate-200 bg-slate-200/70 p-6 overflow-x-auto">
            {pages.map((pageStudents, pageIdx) => (
              <div key={`preview-page-${pageIdx}`} className="flex flex-col items-center gap-2">
                <span className="font-mono-tabular text-xs font-semibold text-slate-600">
                  Page {pageIdx + 1} of {pages.length} · A4 Portrait (210 × 297 mm)
                </span>
                <div
                  style={{
                    width: `calc(210mm * ${screenZoom})`,
                    height: `calc(297mm * ${screenZoom})`,
                    position: 'relative',
                  }}
                >
                  <div
                    className="shadow-xl ring-1 ring-slate-300"
                    style={{
                      width: '210mm',
                      height: '297mm',
                      transform: `scale(${screenZoom})`,
                      transformOrigin: 'top left',
                    }}
                  >
                    <A4PageCanvas
                      pageStudents={pageStudents}
                      branding={branding}
                      printConfig={printConfig}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Unscaled 1:1 Container for both @media print AND 300 DPI html2canvas PDF capture */}
      <div
        ref={exportContainerRef}
        className="print-only-container"
        style={{
          position: 'fixed',
          left: '-99999px',
          top: 0,
          pointerEvents: 'none',
        }}
      >
        {pages.map((pageStudents, pageIdx) => (
          <A4PageCanvas
            key={`print-page-${pageIdx}`}
            pageStudents={pageStudents}
            branding={branding}
            printConfig={printConfig}
          />
        ))}
      </div>
    </>
  );
};
