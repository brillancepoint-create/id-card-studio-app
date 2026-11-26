import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FolderUp,
  ImagePlus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { StagedCsvRow, StudentRecord } from '../types';
import {
  extractImageFilesFromDataTransfer,
  findMatchedPhoto,
  normalizeFilename,
  parseStudentCsv,
  SAMPLE_CSV_CONTENT,
} from '../utils/csvParser';
import { createUid } from '../utils/defaults';
import { downscaleImageDataUrl, readFileAsDataUrl } from '../utils/imageProcessing';

interface BulkImportViewProps {
  existingStudents: StudentRecord[];
  onImportStudents: (newStudents: StudentRecord[], replaceExisting: boolean) => void;
  onOpenPhotoStudioForRow: (
    initialSrc: string,
    label: string,
    onDone: (processedUrl: string) => void
  ) => void;
}

export const BulkImportView: React.FC<BulkImportViewProps> = ({
  existingStudents,
  onImportStudents,
  onOpenPhotoStudioForRow,
}) => {
  const [csvRawText, setCsvRawText] = useState<string>('');
  const [csvFilename, setCsvFilename] = useState<string>('');
  const [photoMap, setPhotoMap] = useState<Map<string, string>>(new Map());
  const [matchedFileCount, setMatchedFileCount] = useState<number>(0);
  const [replaceExisting, setReplaceExisting] = useState<boolean>(false);
  const [fallbackRole, setFallbackRole] = useState<'STUDENT' | 'TEACHER'>('STUDENT');
  const [isDraggingPhotos, setIsDraggingPhotos] = useState<boolean>(false);
  const [isProcessingPhotos, setIsProcessingPhotos] = useState<boolean>(false);
  const [importNotice, setImportNotice] = useState<string>('');

  const csvInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const multiPhotoInputRef = useRef<HTMLInputElement | null>(null);

  const existingIdSet = useMemo(() => {
    if (replaceExisting) return new Set<string>();
    return new Set(existingStudents.map((s) => s.idNo.trim()));
  }, [existingStudents, replaceExisting]);

  const stagedRows: StagedCsvRow[] = useMemo(() => {
    if (!csvRawText) return [];
    return parseStudentCsv(csvRawText, existingIdSet, photoMap, fallbackRole);
  }, [csvRawText, existingIdSet, photoMap, fallbackRole]);

  const validRows = useMemo(
    () => stagedRows.filter((r) => r.errors.length === 0),
    [stagedRows]
  );

  const matchedPhotoTotal = useMemo(
    () => stagedRows.filter((r) => Boolean(r.matchedPhotoDataUrl)).length,
    [stagedRows]
  );

  const handleDownloadSampleCsv = () => {
    const blob = new Blob([SAMPLE_CSV_CONTENT], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'brilliance_point_sample_roster.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCsvUpload = async (file: File) => {
    const text = await file.text();
    setCsvRawText(text);
    setCsvFilename(file.name);
    setImportNotice('');
  };

  const ingestPhotoFiles = async (files: File[]) => {
    if (files.length === 0) return;
    setIsProcessingPhotos(true);
    try {
      const nextMap = new Map(photoMap);
      for (const file of files) {
        try {
          const rawUrl = await readFileAsDataUrl(file);
          const optimized = await downscaleImageDataUrl(rawUrl, 560, 'image/jpeg', 0.88);
          nextMap.set(normalizeFilename(file.name), optimized);
        } catch {
          // skip unreadable file
        }
      }
      setPhotoMap(nextMap);
      setMatchedFileCount(nextMap.size);
    } finally {
      setIsProcessingPhotos(false);
    }
  };

  const handlePhotoFolderDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingPhotos(false);
    const files = await extractImageFilesFromDataTransfer(e.dataTransfer);
    await ingestPhotoFiles(files);
  };

  const handleSingleRowPhotoUpload = async (row: StagedCsvRow, file: File) => {
    const rawUrl = await readFileAsDataUrl(file);
    const optimized = await downscaleImageDataUrl(rawUrl, 560, 'image/jpeg', 0.9);
    const key = normalizeFilename(row.photoFilename || file.name);
    const nextMap = new Map(photoMap);
    nextMap.set(key, optimized);
    setPhotoMap(nextMap);
    setMatchedFileCount(nextMap.size);
  };

  const handleCommitImport = () => {
    if (validRows.length === 0) return;
    const now = Date.now();
    const newRecords: StudentRecord[] = validRows.map((row, idx) => ({
      id: createUid(),
      idNo: row.idNo,
      studentName: row.studentName,
      fatherName: row.fatherName,
      phone: row.phone,
      role: row.role || fallbackRole,
      photoDataUrl: row.matchedPhotoDataUrl || findMatchedPhoto(row.photoFilename, photoMap),
      photoFilename: row.photoFilename,
      selectedForPrint: true,
      updatedAt: now + idx,
    }));

    onImportStudents(newRecords, replaceExisting);
    setImportNotice(
      `Imported ${newRecords.length} ID card${newRecords.length === 1 ? '' : 's'} into the queue.`
    );
    setCsvRawText('');
    setCsvFilename('');
  };

  return (
    <div className="mx-auto max-w-[1280px] space-y-6 px-6 py-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Bulk CSV &amp; Batch Photo Import
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Upload a student or teacher roster CSV and drop a folder of photos to match filenames automatically.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadSampleCsv}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4 text-[#1C7C8C]" />
          Download Sample CSV
        </button>
      </div>

      {/* Two Upload Dropzones: Step 1 CSV + Step 2 Photo Folder */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Step 1: CSV Upload */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tracking-wide text-slate-700 uppercase">
                1. Roster CSV
              </span>
              {csvFilename ? (
                <span className="font-mono-tabular text-xs font-medium text-[#1C7C8C]">
                  {csvFilename} · {stagedRows.length} rows
                </span>
              ) : null}
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              Columns:{' '}
              <span className="font-mono-tabular font-semibold text-slate-700">
                ID No, Student Name, Father&apos;s Name, Phone, Role (optional), Photo Filename
              </span>
            </p>
          </div>

          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={async (e) => {
              e.preventDefault();
              const file = e.dataTransfer.files?.[0];
              if (file) await handleCsvUpload(file);
            }}
            onClick={() => csvInputRef.current?.click()}
            className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-6 py-8 text-center transition-colors hover:border-[#1C7C8C] hover:bg-teal-50/20"
          >
            <FileSpreadsheet className="h-8 w-8 text-[#1C7C8C]" strokeWidth={1.6} />
            <p className="mt-2.5 text-sm font-semibold text-slate-800">
              {csvFilename ? `Loaded: ${csvFilename}` : 'Drop .csv file here or click to browse'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Supports Student &amp; Teacher rosters exported from Excel or Google Sheets
            </p>
            <input
              ref={csvInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) await handleCsvUpload(file);
                e.target.value = '';
              }}
            />
          </div>
        </div>

        {/* Step 2: Batch Folder / Multi-Photo Drag-and-Drop */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tracking-wide text-slate-700 uppercase">
                2. Batch Photo Folder Matcher
              </span>
              {matchedFileCount > 0 ? (
                <span className="font-mono-tabular text-xs font-medium text-emerald-700">
                  {matchedFileCount} photos loaded
                </span>
              ) : null}
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              Drag and drop a folder of photos (or select multiple images) to match each row&apos;s{' '}
              <span className="font-mono-tabular font-semibold text-slate-700">
                Photo Filename
              </span>
              .
            </p>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingPhotos(true);
            }}
            onDragLeave={() => setIsDraggingPhotos(false)}
            onDrop={handlePhotoFolderDrop}
            className={`mt-4 flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-6 text-center transition-colors ${
              isDraggingPhotos
                ? 'border-[#1C7C8C] bg-teal-50/50'
                : 'border-slate-300 bg-slate-50/70'
            }`}
          >
            <FolderUp className="h-8 w-8 text-[#1C7C8C]" strokeWidth={1.6} />
            <p className="mt-2.5 text-sm font-semibold text-slate-800">
              {isProcessingPhotos
                ? 'Optimizing portrait photos...'
                : 'Drag & drop a photo folder or image files here'}
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => folderInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <FolderUp className="h-3.5 w-3.5" />
                Select Folder
              </button>
              <button
                type="button"
                onClick={() => multiPhotoInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Upload className="h-3.5 w-3.5" />
                Select Multiple Photos
              </button>
              {matchedFileCount > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setPhotoMap(new Map());
                    setMatchedFileCount(0);
                  }}
                  className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </button>
              ) : null}
            </div>

            <input
              ref={folderInputRef}
              type="file"
              webkitdirectory=""
              multiple
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const files = Array.from(e.target.files || []).filter(
                  (f) =>
                    f.type.startsWith('image/') || /\.(jpg|jpeg|png|webp)$/i.test(f.name)
                );
                await ingestPhotoFiles(files);
                e.target.value = '';
              }}
            />
            <input
              ref={multiPhotoInputRef}
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const files = Array.from(e.target.files || []);
                await ingestPhotoFiles(files);
                e.target.value = '';
              }}
            />
          </div>
        </div>
      </div>

      {importNotice ? (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{importNotice}</span>
        </div>
      ) : null}

      {/* Staged Preview Table */}
      {stagedRows.length > 0 ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
              <span className="font-semibold text-slate-900">Staged Preview</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {validRows.length} / {stagedRows.length} valid rows
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {matchedPhotoTotal} / {stagedRows.length} photos matched
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2 text-xs text-slate-700">
                <span className="font-medium">Default Role:</span>
                <select
                  value={fallbackRole}
                  onChange={(e) =>
                    setFallbackRole(e.target.value as 'STUDENT' | 'TEACHER')
                  }
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800"
                >
                  <option value="STUDENT">STUDENT</option>
                  <option value="TEACHER">TEACHER</option>
                </select>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={replaceExisting}
                  onChange={(e) => setReplaceExisting(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-[#1C7C8C]"
                />
                Replace existing queue
              </label>

              <button
                type="button"
                disabled={validRows.length === 0}
                onClick={handleCommitImport}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1C7C8C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#166573] disabled:opacity-50 whitespace-nowrap"
              >
                Import {validRows.length} Valid Card{validRows.length === 1 ? '' : 's'}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Photo</th>
                  <th className="px-4 py-3">ID No</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Secondary Detail</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Photo Filename</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stagedRows.map((row) => {
                  const hasErrors = row.errors.length > 0;
                  return (
                    <tr key={row.rowKey} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          {row.matchedPhotoDataUrl ? (
                            <button
                              type="button"
                              onClick={() =>
                                onOpenPhotoStudioForRow(
                                  row.matchedPhotoDataUrl,
                                  row.studentName || row.idNo,
                                  (processed) => {
                                    const key = normalizeFilename(
                                      row.photoFilename || `${row.idNo}.jpg`
                                    );
                                    const next = new Map(photoMap);
                                    next.set(key, processed);
                                    setPhotoMap(next);
                                  }
                                )
                              }
                              title="Edit in Photo Studio"
                              className="group relative h-9 w-9 overflow-hidden rounded-full border border-slate-300"
                            >
                              <img
                                src={row.matchedPhotoDataUrl}
                                alt={row.studentName}
                                className="h-full w-full object-cover"
                              />
                              <span className="absolute inset-0 flex items-center justify-center bg-slate-900/50 opacity-0 transition-opacity group-hover:opacity-100">
                                <Sparkles className="h-3.5 w-3.5 text-white" />
                              </span>
                            </button>
                          ) : (
                            <label
                              title="Attach photo manually"
                              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-dashed border-slate-300 bg-slate-50 text-slate-400 hover:border-[#1C7C8C] hover:text-[#1C7C8C]"
                            >
                              <ImagePlus className="h-4 w-4" />
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={async (e) => {
                                  const f = e.target.files?.[0];
                                  if (f) await handleSingleRowPhotoUpload(row, f);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          )}
                        </div>
                      </td>
                      <td className="font-mono-tabular px-4 py-2.5 text-xs font-semibold text-slate-900">
                        {row.idNo || '—'}
                      </td>
                      <td className="px-4 py-2.5 text-xs font-semibold text-slate-900">
                        {row.studentName || '—'}
                      </td>
                      <td className="font-mono-tabular px-4 py-2.5 text-xs font-bold text-slate-700">
                        {row.role}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-700">
                        {row.fatherName || '—'}
                      </td>
                      <td className="font-mono-tabular px-4 py-2.5 text-xs text-slate-700">
                        {row.phone || '—'}
                      </td>
                      <td className="font-mono-tabular px-4 py-2.5 text-xs text-slate-500">
                        {row.photoFilename || '—'}
                      </td>
                      <td className="px-4 py-2.5 text-xs">
                        {hasErrors ? (
                          <span className="inline-flex items-center gap-1 font-medium text-rose-600">
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                            {row.errors[0]}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            Ready
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-10 text-center">
          <p className="text-sm font-semibold text-slate-800">No CSV staged yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Download the sample CSV template above or upload your campus spreadsheet to preview Student &amp; Teacher cards before importing.
          </p>
        </div>
      )}
    </div>
  );
};
