import React, { useCallback, useEffect, useRef, useState } from 'react';
import { removeBackground } from '@imgly/background-removal';
import {
  Eraser,
  Loader2,
  Move,
  Paintbrush,
  RotateCcw,
  Sparkles,
  Undo2,
  Upload,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
  Check,
} from 'lucide-react';
import {
  applyMagicWandErase,
  loadImageElement,
  readFileAsDataUrl,
  renderFinalPortraitDataUrl,
} from '../utils/imageProcessing';

interface PhotoStudioModalProps {
  isOpen: boolean;
  initialImageSrc: string;
  studentLabel?: string;
  onClose: () => void;
  onApply: (processedDataUrl: string, filename?: string) => void;
}

type StudioTool = 'pan' | 'wand' | 'eraser' | 'restore';

const BG_SWATCHES = [
  { label: 'Soft Sky Blue', hex: '#CBE6F5' },
  { label: 'Studio Teal', hex: '#1C7C8C' },
  { label: 'Pure White', hex: '#FFFFFF' },
  { label: 'Light Grey', hex: '#E5E7EB' },
];

const VIEWPORT_SIZE = 280;

export const PhotoStudioModal: React.FC<PhotoStudioModalProps> = ({
  isOpen,
  initialImageSrc,
  studentLabel,
  onClose,
  onApply,
}) => {
  const [sourceImageSrc, setSourceImageSrc] = useState<string>(initialImageSrc);
  const [activeFilename, setActiveFilename] = useState<string | undefined>(undefined);
  const [tool, setTool] = useState<StudioTool>('pan');
  const [bgColor, setBgColor] = useState<string>('#CBE6F5');
  const [zoom, setZoom] = useState<number>(1.05);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [wandTolerance, setWandTolerance] = useState<number>(38);
  const [brushSize, setBrushSize] = useState<number>(22);

  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiStatus, setAiStatus] = useState<string>('');
  const [aiError, setAiError] = useState<string>('');
  const [hasMaskEdits, setHasMaskEdits] = useState<boolean>(false);
  const [undoCount, setUndoCount] = useState<number>(0);

  // Offscreen working canvases
  const originalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const undoStackRef = useRef<ImageData[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Pointer drag state
  const isPointerDownRef = useRef<boolean>(false);
  const dragStartRef = useRef<{ x: number; y: number; origX: number; origY: number }>({
    x: 0,
    y: 0,
    origX: 0,
    origY: 0,
  });
  const lastBrushPointRef = useRef<{ x: number; y: number } | null>(null);

  const drawPreview = useCallback(() => {
    const preview = previewCanvasRef.current;
    const fg = fgCanvasRef.current;
    if (!preview || !fg) return;

    const ctx = preview.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, VIEWPORT_SIZE, VIEWPORT_SIZE);

    // Draw background fill inside viewport
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, VIEWPORT_SIZE, VIEWPORT_SIZE);

    // Cover-fit foreground canvas
    const baseScale = Math.max(VIEWPORT_SIZE / fg.width, VIEWPORT_SIZE / fg.height);
    const drawW = fg.width * baseScale * zoom;
    const drawH = fg.height * baseScale * zoom;
    const drawX = (VIEWPORT_SIZE - drawW) / 2 + offset.x;
    const drawY = (VIEWPORT_SIZE - drawH) / 2 + offset.y;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(fg, drawX, drawY, drawW, drawH);
  }, [bgColor, offset.x, offset.y, zoom]);

  const initCanvasesFromSrc = useCallback(
    async (src: string) => {
      if (!src) return;
      try {
        const img = await loadImageElement(src);
        const maxSide = 720;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));

        const orig = document.createElement('canvas');
        orig.width = w;
        orig.height = h;
        const oCtx = orig.getContext('2d');
        oCtx?.drawImage(img, 0, 0, w, h);

        const fg = document.createElement('canvas');
        fg.width = w;
        fg.height = h;
        const fCtx = fg.getContext('2d');
        fCtx?.drawImage(img, 0, 0, w, h);

        originalCanvasRef.current = orig;
        fgCanvasRef.current = fg;
        undoStackRef.current = [];
        setUndoCount(0);
        setHasMaskEdits(false);
        setAiError('');
        setZoom(1.05);
        setOffset({ x: 0, y: 0 });
        drawPreview();
      } catch {
        setAiError('Could not load the selected image into the canvas.');
      }
    },
    [drawPreview]
  );

  useEffect(() => {
    if (isOpen) {
      setSourceImageSrc(initialImageSrc);
      setActiveFilename(undefined);
      setTool('pan');
      setAiStatus('');
      setAiError('');
      if (initialImageSrc) {
        initCanvasesFromSrc(initialImageSrc);
      }
    }
  }, [isOpen, initialImageSrc, initCanvasesFromSrc]);

  useEffect(() => {
    if (isOpen) {
      drawPreview();
    }
  }, [isOpen, drawPreview]);

  const pushUndoSnapshot = () => {
    const fg = fgCanvasRef.current;
    if (!fg) return;
    const ctx = fg.getContext('2d');
    if (!ctx) return;
    const snap = ctx.getImageData(0, 0, fg.width, fg.height);
    undoStackRef.current = [...undoStackRef.current.slice(-11), snap];
    setUndoCount(undoStackRef.current.length);
  };

  const handleUndo = () => {
    const fg = fgCanvasRef.current;
    const stack = undoStackRef.current;
    if (!fg || stack.length === 0) return;
    const ctx = fg.getContext('2d');
    if (!ctx) return;
    const prev = stack[stack.length - 1];
    ctx.putImageData(prev, 0, 0);
    undoStackRef.current = stack.slice(0, -1);
    setUndoCount(undoStackRef.current.length);
    drawPreview();
  };

  const handleResetOriginal = () => {
    const orig = originalCanvasRef.current;
    const fg = fgCanvasRef.current;
    if (!orig || !fg) return;
    pushUndoSnapshot();
    const fCtx = fg.getContext('2d');
    if (!fCtx) return;
    fCtx.clearRect(0, 0, fg.width, fg.height);
    fCtx.drawImage(orig, 0, 0);
    setHasMaskEdits(false);
    setAiError('');
    drawPreview();
  };

  const handleAiBackgroundRemoval = async () => {
    const orig = originalCanvasRef.current;
    const fg = fgCanvasRef.current;
    if (!orig || !fg) return;

    try {
      setAiLoading(true);
      setAiError('');
      setAiStatus('Preparing AI segmentation model...');

      const blobInput: Blob | null = await new Promise((resolve) =>
        orig.toBlob((b) => resolve(b), 'image/png')
      );
      if (!blobInput) throw new Error('Unable to serialize portrait');

      const resultBlob = await removeBackground(blobInput, {
        progress: (key, current, total) => {
          if (total > 0) {
            const pct = Math.min(100, Math.round((current / total) * 100));
            setAiStatus(
              key.includes('fetch')
                ? `Downloading AI model (${pct}%)...`
                : `Removing background (${pct}%)...`
            );
          } else {
            setAiStatus('Refining portrait edges...');
          }
        },
      });

      const url = URL.createObjectURL(resultBlob);
      const cutImg = await loadImageElement(url);
      URL.revokeObjectURL(url);

      pushUndoSnapshot();
      const fCtx = fg.getContext('2d');
      if (fCtx) {
        fCtx.clearRect(0, 0, fg.width, fg.height);
        fCtx.drawImage(cutImg, 0, 0, fg.width, fg.height);
      }

      setHasMaskEdits(true);
      setAiStatus('Background removed cleanly');
      drawPreview();
    } catch (err) {
      console.error('AI background removal failed:', err);
      setAiError(
        'Auto AI model could not load (check connection). Use Magic Wand or Eraser below.'
      );
      setAiStatus('');
    } finally {
      setAiLoading(false);
    }
  };

  // Convert viewport pointer coords into fgCanvas pixel coordinates
  const viewportToCanvasCoords = (clientX: number, clientY: number) => {
    const preview = previewCanvasRef.current;
    const fg = fgCanvasRef.current;
    if (!preview || !fg) return null;

    const rect = preview.getBoundingClientRect();
    const vx = ((clientX - rect.left) / rect.width) * VIEWPORT_SIZE;
    const vy = ((clientY - rect.top) / rect.height) * VIEWPORT_SIZE;

    const baseScale = Math.max(VIEWPORT_SIZE / fg.width, VIEWPORT_SIZE / fg.height);
    const drawW = fg.width * baseScale * zoom;
    const drawH = fg.height * baseScale * zoom;
    const drawX = (VIEWPORT_SIZE - drawW) / 2 + offset.x;
    const drawY = (VIEWPORT_SIZE - drawH) / 2 + offset.y;

    const cx = ((vx - drawX) / drawW) * fg.width;
    const cy = ((vy - drawY) / drawH) * fg.height;
    return { x: cx, y: cy, vx, vy, scaleToCanvas: fg.width / drawW };
  };

  const applyBrushAt = (
    cx: number,
    cy: number,
    scaleToCanvas: number,
    mode: 'eraser' | 'restore'
  ) => {
    const fg = fgCanvasRef.current;
    const orig = originalCanvasRef.current;
    if (!fg || !orig) return;
    const fCtx = fg.getContext('2d');
    if (!fCtx) return;

    const radius = (brushSize / 2) * scaleToCanvas;

    if (mode === 'eraser') {
      fCtx.save();
      fCtx.globalCompositeOperation = 'destination-out';
      fCtx.beginPath();
      fCtx.arc(cx, cy, radius, 0, Math.PI * 2);
      fCtx.fill();
      fCtx.restore();
    } else {
      fCtx.save();
      fCtx.beginPath();
      fCtx.arc(cx, cy, radius, 0, Math.PI * 2);
      fCtx.clip();
      fCtx.drawImage(orig, 0, 0);
      fCtx.restore();
    }
    setHasMaskEdits(true);
    drawPreview();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (aiLoading) return;
    const preview = previewCanvasRef.current;
    const fg = fgCanvasRef.current;
    if (!preview || !fg) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    isPointerDownRef.current = true;

    if (tool === 'pan') {
      dragStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        origX: offset.x,
        origY: offset.y,
      };
      return;
    }

    const pt = viewportToCanvasCoords(e.clientX, e.clientY);
    if (!pt) return;

    if (tool === 'wand') {
      const fCtx = fg.getContext('2d');
      if (!fCtx) return;
      pushUndoSnapshot();
      const imgData = fCtx.getImageData(0, 0, fg.width, fg.height);
      const updated = applyMagicWandErase(imgData, pt.x, pt.y, wandTolerance);
      fCtx.putImageData(updated, 0, 0);
      setHasMaskEdits(true);
      drawPreview();
      isPointerDownRef.current = false;
      return;
    }

    if (tool === 'eraser' || tool === 'restore') {
      pushUndoSnapshot();
      lastBrushPointRef.current = { x: pt.x, y: pt.y };
      applyBrushAt(pt.x, pt.y, pt.scaleToCanvas, tool);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isPointerDownRef.current) return;

    if (tool === 'pan') {
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      setOffset({
        x: dragStartRef.current.origX + dx,
        y: dragStartRef.current.origY + dy,
      });
      return;
    }

    if (tool === 'eraser' || tool === 'restore') {
      const pt = viewportToCanvasCoords(e.clientX, e.clientY);
      if (!pt) return;
      const prev = lastBrushPointRef.current || { x: pt.x, y: pt.y };
      const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
      const step = Math.max(2, (brushSize * pt.scaleToCanvas) / 4);
      const steps = Math.max(1, Math.ceil(dist / step));

      for (let i = 1; i <= steps; i++) {
        const ix = prev.x + ((pt.x - prev.x) * i) / steps;
        const iy = prev.y + ((pt.y - prev.y) * i) / steps;
        applyBrushAt(ix, iy, pt.scaleToCanvas, tool);
      }
      lastBrushPointRef.current = { x: pt.x, y: pt.y };
    }
  };

  const handlePointerUp = () => {
    isPointerDownRef.current = false;
    lastBrushPointRef.current = null;
  };

  const handleReplacePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setSourceImageSrc(dataUrl);
      setActiveFilename(file.name);
      await initCanvasesFromSrc(dataUrl);
    } catch {
      setAiError('Could not read uploaded photo.');
    }
    e.target.value = '';
  };

  const handleApplyFinal = () => {
    const fg = fgCanvasRef.current;
    if (!fg) return;
    const finalUrl = renderFinalPortraitDataUrl(fg, bgColor, zoom, offset.x, offset.y, 560);
    if (finalUrl) {
      onApply(finalUrl, activeFilename);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Student Photo Studio"
    >
      <div className="flex w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-bold text-slate-900">Student Photo Studio</h2>
            {studentLabel ? (
              <span className="text-xs font-medium text-slate-500">· {studentLabel}</span>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleReplacePhotoUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5" />
              Choose Different Photo
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Photo Studio"
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Studio Workspace Body */}
        <div className="grid grid-cols-1 gap-6 p-6 md:grid-cols-12">
          {/* Left: Interactive Circular Preview & Direct Canvas Editor */}
          <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-6 md:col-span-6">
            <div className="mb-3 flex w-full items-center justify-between text-xs text-slate-500">
              <span>
                {tool === 'pan' && 'Drag photo to center face inside circle'}
                {tool === 'wand' && 'Click any background color area to erase'}
                {tool === 'eraser' && 'Brush over unwanted edges to erase'}
                {tool === 'restore' && 'Brush to restore original photo details'}
              </span>
              <span className="font-mono-tabular font-medium text-slate-600">24 mm frame</span>
            </div>

            {/* Interactive Canvas Viewport */}
            <div className="relative flex items-center justify-center">
              <div
                className="relative overflow-hidden rounded-lg border border-slate-300 shadow-inner"
                style={{ width: VIEWPORT_SIZE, height: VIEWPORT_SIZE }}
              >
                <canvas
                  ref={previewCanvasRef}
                  width={VIEWPORT_SIZE}
                  height={VIEWPORT_SIZE}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  className={`block touch-none ${
                    tool === 'pan'
                      ? 'cursor-grab active:cursor-grabbing'
                      : 'cursor-crosshair'
                  }`}
                />

                {/* Circular Crop Mask Overlay */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 280 280"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                >
                  <defs>
                    <mask id="photo-circle-mask">
                      <rect width="280" height="280" fill="white" />
                      <circle cx="140" cy="140" r="122" fill="black" />
                    </mask>
                  </defs>
                  <rect
                    width="280"
                    height="280"
                    fill="rgba(15, 23, 42, 0.52)"
                    mask="url(#photo-circle-mask)"
                  />
                  <circle
                    cx="140"
                    cy="140"
                    r="122"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                  />
                  {/* Subtle face alignment crosshair */}
                  <line
                    x1="140"
                    y1="26"
                    x2="140"
                    y2="254"
                    stroke="rgba(255,255,255,0.22)"
                    strokeDasharray="4 4"
                  />
                  <line
                    x1="26"
                    y1="122"
                    x2="254"
                    y2="122"
                    stroke="rgba(255,255,255,0.22)"
                    strokeDasharray="4 4"
                  />
                </svg>

                {aiLoading ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-slate-950/65 px-6 text-center text-white">
                    <Loader2 className="h-7 w-7 animate-spin text-teal-300" />
                    <p className="text-xs font-semibold">{aiStatus || 'Processing...'}</p>
                  </div>
                ) : null}
              </div>
            </div>

            {/* Zoom & Undo Bar */}
            <div className="mt-5 flex w-full max-w-[300px] items-center gap-3">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.1).toFixed(2))))}
                aria-label="Zoom out"
                className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <input
                type="range"
                min={0.75}
                max={2.8}
                step={0.02}
                value={zoom}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
                className="h-1.5 flex-1 cursor-pointer accent-[#1C7C8C]"
              />
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.8, Number((z + 0.1).toFixed(2))))}
                aria-label="Zoom in"
                className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono-tabular w-11 text-right text-xs font-semibold text-slate-700">
                {Math.round(zoom * 100)}%
              </span>
            </div>
          </div>

          {/* Right: AI Removal, Manual Tools & Studio Background Fill */}
          <div className="flex flex-col justify-between gap-5 md:col-span-6">
            <div className="space-y-5">
              {/* 1. One-Click AI Background Removal */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold tracking-wide text-slate-700 uppercase">
                    1. Background Removal
                  </span>
                  {hasMaskEdits ? (
                    <span className="text-xs font-semibold text-[#1C7C8C]">Cutout Active</span>
                  ) : null}
                </div>

                <button
                  type="button"
                  disabled={aiLoading || !sourceImageSrc}
                  onClick={handleAiBackgroundRemoval}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1C7C8C] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#166573] disabled:opacity-50"
                >
                  {aiLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  {aiLoading ? 'Removing Background...' : 'One-Click AI Background Removal'}
                </button>

                {aiStatus && !aiLoading && !aiError ? (
                  <p className="mt-1.5 text-xs font-medium text-emerald-700">{aiStatus}</p>
                ) : null}
                {aiError ? (
                  <p className="mt-1.5 text-xs font-medium text-amber-700">{aiError}</p>
                ) : null}
              </div>

              {/* 2. Tool Mode & Manual Refinement */}
              <div className="border-t border-slate-200 pt-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-xs font-bold tracking-wide text-slate-700 uppercase">
                    2. Pan &amp; Manual Touch-Up
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={undoCount === 0}
                      onClick={handleUndo}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                    >
                      <Undo2 className="h-3 w-3" />
                      Undo
                    </button>
                    <button
                      type="button"
                      onClick={handleResetOriginal}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reset
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1.5 rounded-lg bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setTool('pan')}
                    className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      tool === 'pan'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Move className="h-3.5 w-3.5" />
                    Move
                  </button>
                  <button
                    type="button"
                    onClick={() => setTool('wand')}
                    className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      tool === 'wand'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    Wand
                  </button>
                  <button
                    type="button"
                    onClick={() => setTool('eraser')}
                    className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      tool === 'eraser'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Eraser className="h-3.5 w-3.5" />
                    Eraser
                  </button>
                  <button
                    type="button"
                    onClick={() => setTool('restore')}
                    className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      tool === 'restore'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Paintbrush className="h-3.5 w-3.5" />
                    Restore
                  </button>
                </div>

                {tool === 'wand' ? (
                  <div className="mt-3 flex items-center gap-3">
                    <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
                      Wand Tolerance
                    </span>
                    <input
                      type="range"
                      min={10}
                      max={90}
                      value={wandTolerance}
                      onChange={(e) => setWandTolerance(Number(e.target.value))}
                      className="h-1.5 flex-1 cursor-pointer accent-[#1C7C8C]"
                    />
                    <span className="font-mono-tabular w-8 text-right text-xs font-semibold text-slate-700">
                      {wandTolerance}
                    </span>
                  </div>
                ) : null}

                {tool === 'eraser' || tool === 'restore' ? (
                  <div className="mt-3 flex items-center gap-3">
                    <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
                      Brush Size
                    </span>
                    <input
                      type="range"
                      min={6}
                      max={48}
                      value={brushSize}
                      onChange={(e) => setBrushSize(Number(e.target.value))}
                      className="h-1.5 flex-1 cursor-pointer accent-[#1C7C8C]"
                    />
                    <span className="font-mono-tabular w-10 text-right text-xs font-semibold text-slate-700">
                      {brushSize}px
                    </span>
                  </div>
                ) : null}
              </div>

              {/* 3. Background Color Fill Swatches */}
              <div className="border-t border-slate-200 pt-4">
                <span className="mb-2.5 block text-xs font-bold tracking-wide text-slate-700 uppercase">
                  3. Background Color Fill
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  {BG_SWATCHES.map((sw) => {
                    const active = bgColor.toUpperCase() === sw.hex;
                    return (
                      <button
                        key={sw.hex}
                        type="button"
                        onClick={() => setBgColor(sw.hex)}
                        title={sw.label}
                        className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? 'border-[#1C7C8C] bg-teal-50/50 text-slate-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className="h-4 w-4 rounded-full border border-slate-300"
                          style={{ backgroundColor: sw.hex }}
                        />
                        {sw.label}
                      </button>
                    );
                  })}

                  <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                    <input
                      type="color"
                      value={bgColor}
                      onChange={(e) => setBgColor(e.target.value)}
                      className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                    />
                    Custom
                  </label>
                </div>
              </div>
            </div>

            {/* Footer Apply Actions */}
            <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyFinal}
                disabled={aiLoading}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1C7C8C] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#166573] disabled:opacity-50"
              >
                <Check className="h-4 w-4" />
                Apply Portrait
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
