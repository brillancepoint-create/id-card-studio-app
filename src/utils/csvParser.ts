import { StagedCsvRow } from '../types';
import { isValidPhone, sanitizePhoneInput, toTitleCase } from './defaults';

export const SAMPLE_CSV_CONTENT = [
  "ID No,Student Name,Father's Name,Phone,Role,Photo Filename",
  '2167040,AARAV SHARMA,Manoj Kumar Sharma,9861234501,STUDENT,aarav_sharma.jpg',
  '2167041,DIVYA PATEL,Rameshwar Patel,9437889012,STUDENT,divya_patel.jpg',
  '2167042,KARAN MEHER,Mathematics Faculty,9937445621,TEACHER,karan_meher.jpg',
  '2167043,POOJA SAHOO,Narendra Sahoo,9776112233,STUDENT,pooja_sahoo.jpg',
].join('\n');

export function normalizeFilename(name: string): string {
  const base = name.trim().split(/[/\\]/).pop() || '';
  return base.toLowerCase();
}

export function stripExtension(filename: string): string {
  const normalized = normalizeFilename(filename);
  const dotIdx = normalized.lastIndexOf('.');
  return dotIdx > 0 ? normalized.slice(0, dotIdx) : normalized;
}

/**
 * RFC-4180 compliant CSV parser handling quoted fields, escaped quotes, and BOM.
 */
export function parseCsvMatrix(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell.length > 0)) rows.push(row);
  }

  return rows;
}

function findColumnIndex(headers: string[], candidates: string[]): number {
  const normalizedHeaders = headers.map((h) =>
    h.toLowerCase().replace(/[^a-z0-9]/g, '')
  );
  for (const candidate of candidates) {
    const idx = normalizedHeaders.indexOf(candidate);
    if (idx !== -1) return idx;
  }
  return -1;
}

export function parseStudentCsv(
  rawText: string,
  existingIdNos: Set<string>,
  photoMap: Map<string, string>,
  defaultRole = 'STUDENT'
): StagedCsvRow[] {
  const matrix = parseCsvMatrix(rawText);
  if (matrix.length < 2) return [];

  const headers = matrix[0];
  const idIdx = findColumnIndex(headers, ['idno', 'id', 'studentid', 'rollno', 'empid']);
  const nameIdx = findColumnIndex(headers, ['studentname', 'membername', 'name', 'fullname']);
  const fatherIdx = findColumnIndex(headers, [
    'fathersname',
    'fathername',
    'father',
    'designation',
    'department',
    'subject',
  ]);
  const phoneIdx = findColumnIndex(headers, ['phone', 'phonenumber', 'mobile', 'contact']);
  const roleIdx = findColumnIndex(headers, ['role', 'type', 'category']);
  const photoIdx = findColumnIndex(headers, ['photofilename', 'photo', 'image', 'filename']);

  const seenInCsv = new Set<string>();
  const staged: StagedCsvRow[] = [];

  for (let r = 1; r < matrix.length; r++) {
    const cells = matrix[r];
    const idNo = (idIdx >= 0 ? cells[idIdx] : cells[0] || '').trim();
    const studentName = (nameIdx >= 0 ? cells[nameIdx] : cells[1] || '')
      .trim()
      .toUpperCase();
    const fatherName = toTitleCase(fatherIdx >= 0 ? cells[fatherIdx] : cells[2] || '');
    const phone = sanitizePhoneInput(phoneIdx >= 0 ? cells[phoneIdx] : cells[3] || '');
    const rawRole = roleIdx >= 0 ? cells[roleIdx] || '' : '';
    const role = (rawRole.trim() || defaultRole || 'STUDENT').toUpperCase();
    const photoFilename = (
      photoIdx >= 0 ? cells[photoIdx] : cells[roleIdx >= 0 ? 5 : 4] || ''
    ).trim();

    const errors: string[] = [];
    if (!idNo) errors.push('Missing ID No');
    if (!studentName) errors.push('Missing Name');
    if (!fatherName) errors.push('Missing Secondary Detail');
    if (!isValidPhone(phone)) errors.push('Phone must be 10 digits');
    if (idNo && existingIdNos.has(idNo)) errors.push('ID already exists in queue');
    if (idNo && seenInCsv.has(idNo)) errors.push('Duplicate ID in CSV');
    if (idNo) seenInCsv.add(idNo);

    const matchedPhotoDataUrl = findMatchedPhoto(photoFilename, photoMap);

    staged.push({
      rowKey: `csv-row-${r}-${idNo || 'blank'}`,
      idNo,
      studentName,
      fatherName,
      phone,
      role,
      photoFilename,
      matchedPhotoDataUrl,
      errors,
    });
  }

  return staged;
}

export function findMatchedPhoto(
  photoFilename: string,
  photoMap: Map<string, string>
): string {
  if (!photoFilename) return '';
  const exact = photoMap.get(normalizeFilename(photoFilename));
  if (exact) return exact;

  const baseTarget = stripExtension(photoFilename);
  for (const [key, val] of photoMap.entries()) {
    if (stripExtension(key) === baseTarget) {
      return val;
    }
  }
  return '';
}

/**
 * Recursively collects all image File objects from dropped files and folders.
 */
export async function extractImageFilesFromDataTransfer(
  dataTransfer: DataTransfer
): Promise<File[]> {
  const collected: File[] = [];
  const items = dataTransfer.items;

  if (!items || items.length === 0) {
    return Array.from(dataTransfer.files).filter(
      (f) => f.type.startsWith('image/') || /\.(jpg|jpeg|png|webp)$/i.test(f.name)
    );
  }

  async function traverseEntry(entry: FileSystemEntry): Promise<void> {
    if (entry.isFile) {
      const fileEntry = entry as FileSystemFileEntry;
      await new Promise<void>((resolve) => {
        fileEntry.file(
          (file) => {
            if (
              file.type.startsWith('image/') ||
              /\.(jpg|jpeg|png|webp)$/i.test(file.name)
            ) {
              collected.push(file);
            }
            resolve();
          },
          () => resolve()
        );
      });
    } else if (entry.isDirectory) {
      const dirEntry = entry as FileSystemDirectoryEntry;
      const reader = dirEntry.createReader();
      const readBatch = (): Promise<FileSystemEntry[]> =>
        new Promise((resolve) => {
          reader.readEntries(
            (entries) => resolve(entries),
            () => resolve([])
          );
        });

      let entries = await readBatch();
      while (entries.length > 0) {
        for (const child of entries) {
          await traverseEntry(child);
        }
        entries = await readBatch();
      }
    }
  }

  const entries: FileSystemEntry[] = [];
  for (let i = 0; i < items.length; i++) {
    const entry = items[i].webkitGetAsEntry?.();
    if (entry) entries.push(entry);
  }

  if (entries.length > 0) {
    for (const entry of entries) {
      await traverseEntry(entry);
    }
    return collected;
  }

  return Array.from(dataTransfer.files).filter(
    (f) => f.type.startsWith('image/') || /\.(jpg|jpeg|png|webp)$/i.test(f.name)
  );
}
