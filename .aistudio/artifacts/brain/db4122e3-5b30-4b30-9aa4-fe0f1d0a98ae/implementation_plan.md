# Brilliance Point Student ID Card Studio & A4 Print Platform

A responsive, print-accurate desktop studio for designing, batch-importing, photo-editing, and A4-formatting portrait CR80 student ID cards (`54 mm × 85.6 mm`) for **BRILLIANCE POINT** branches (`GHESS`, `CHHURIAPALI`, and custom locations).

## User Review & Critical Decisions

> [!IMPORTANT]
> The following workflow decisions were confirmed during clarification and serve as the baseline defaults for the build:

- **Pre-Loaded Starter Workspace**: Launches pre-populated with a default Brilliance Point circular crest, a transparent Principal signature specimen, and sample student records (led by `KANHA BHUE` and enough sample cards to preview a full 9-card A4 print grid immediately).
- **Rounded CR80 Print Finish**: The A4 sheet defaults to standard rounded CR80 card corners (`3.18 mm` radius) paired with toggleable hairline corner crop/cut marks around each `54 mm × 85.6 mm` slot.
- **Batch Drag-and-Drop Photo Matching**: Bulk CSV import includes a multi-file / folder drag-and-drop zone that automatically matches uploaded student photos against each CSV row's `Photo Filename` column, while allowing individual refinement in the Photo Studio.

---

## 1. Overview & Core Concept

- **What It Does**: Provides an end-to-end, browser-resident ID card production workstation—combining live CR80 card rendering, automated in-browser student photo background removal and circular framing, bulk CSV + photo batch ingestion, and calibrated 9-up A4 print/300 DPI PDF generation.
- **Target Audience**: Coaching institute administrators and print operators at Brilliance Point campuses preparing reusable student ID cards without relying on external graphic design software.
- **Key Value**: Eliminates manual alignment, background editing in separate tools, and academic-year card reprints (by omitting Class/Session fields and fixing the `STUDENT` role badge), turning a spreadsheet and photo folder into a press-ready A4 sheet in minutes.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Immediate First-Visit Preview**: Opens directly into the Card Studio with sample students (starting with `KANHA BHUE`), default crest, and signature loaded so operators can inspect the live CR80 card, test barcode scanning, or switch immediately to the 9-card A4 Sheet view.
2. **Single Student Entry & Photo Studio**: Operator clicks **Upload Photo**, triggering the **Photo Studio Modal** (one-click AI background removal, fallback Magic Wand/Eraser brush, background color swatches, and interactive pan/zoom inside a circular mask). Filling **Student Name** (auto-uppercased on card), **ID No** (manual or sequential "Auto-Generate Next ID" with configurable prefix), **Father's Name** (auto-Title-Cased), and **10-digit Phone** updates the live CR80 card and real-time `Code 128` barcode instantaneously.
3. **Bulk CSV + Batch Photo Import**: Operator opens the **Bulk Import** drawer/tab, optionally downloads the **Sample CSV** template (`ID No, Student Name, Father's Name, Phone, Photo Filename`), uploads a `.csv`, and drops a folder or batch of student photos onto the matcher dropzone. Unmatched rows are flagged cleanly so operators can attach or edit photos directly from the queue.
4. **Branding & Template Customization**: Operator switches active branch (`BRILLIANCE POINT, GHESS`, `BRILLIANCE POINT, CHHURIAPALI`, or custom), uploads an institute logo, uploads a Principal signature PNG (with one-click white-paper background removal), and optionally adjusts the header teal gradient colors—persisted automatically in browser storage.
5. **Queue Management & A4 Print / PDF Export**: Operator searches, edits, duplicates, deletes, or toggles print-selection checkboxes in the **Student Queue**, switches to the **A4 Print Sheet** view (`210 mm × 297 mm`, 3×3 grid), tunes card gap (`2 mm`–`6 mm`) and corner crop marks, and either prints 1:1 via browser print (`@media print`) or exports a 300 DPI multi-page PDF.

### Visual Identity & Theme

- **Aesthetic Direction**: Clean, utilitarian print-production workstation with crisp physical-unit precision and calm neutral framing so the Brilliance Point teal ID cards remain the unmistakable visual focal point.
- **Color Palette & Tokens**:
  - *Studio Workspace*: Cool off-white canvas (`--background: #F8FAFC`), pure white work surfaces (`--surface: #FFFFFF`), 1px structural hairline borders (`--border: #E2E8F0`), deep slate ink (`--foreground: #0F172A`), and Brilliance Teal (`--primary: #1C7C8C`) reserved strictly for primary actions and active workspace tabs.
  - *Physical CR80 Card Specification (Locked)*: Deep Teal header gradient (`#1C7C8C` to `#2A92A3`) with a crisp diagonal slanted wave divider into a subtle textured `#F4F6F7` card body, white circular logo badge with teal ring, `~24 mm` circular student photo overlapping header and body, `#0D8A9E` rounded `STUDENT` badge, high-contrast black `Code 128` barcode, and bottom-right transparent signature over `Principal’s Sign`.
- **Typography & Hierarchy**:
  - *Workspace Display & Navigation*: `Plus Jakarta Sans` (weights 500, 600, 700) for clear, single-line controls and section structure.
  - *Card Condensed Header*: `Barlow Condensed` (700/800) for the uppercase branch headline (`BRILLIANCE POINT, GHESS`) and crisp card hierarchy.
  - *Tabular & Code Figures*: `JetBrains Mono` with `tabular-nums` for ID numbers, 10-digit phone numbers, millimeter dimensions (`54.0 × 85.6 mm`), and queue counts.
- **Component Styling & Layout**:
  - **Top Bar Contract**: Single-row 3-zone header containing the wordmark (`Brilliance Point ID Studio`), concise single-line view links (`Card Studio`, `Bulk Import`, `A4 Print Sheet`, `Brand Settings`), and one primary action (`Print / Export PDF`).
  - **Zero-Pill Workspace Discipline**: All studio queue metadata (branch name, count, selection tally, photo status) renders as quiet unboxed text with `·` separators rather than pill chips (preserving the rounded teal `STUDENT` pill strictly inside the physical ID card design where required).
  - **Single-Elevation Surfaces**: Flat workspace panels separated by `1px` hairline borders and generous whitespace—no nested cards-within-cards, no thick left accent stripes, and no decorative status dots.

### Interactive Feedback & Motion

- Sub-200ms (`cubic-bezier(0.16, 1, 0.3, 1)`) transitions for modal openings, tab switching, and queue selection updates.
- Real-time WASM download/inference progress indicator inside the Photo Studio during AI background removal, plus instant canvas previews for eraser/magic-wand strokes and circular pan/zoom.
- Explicit empty, search-no-match, validation error (10-digit phone, duplicate ID warning), and PDF export progress states.

---

## 3. Key Product Decisions & Trade-Offs

- **Client-Side Persistence (`localStorage` + IndexedDB/Canvas Compression)**
  - *Chosen Approach*: Store branding assets, template colors, and student records locally in the browser, optimizing uploaded photos into bounded circular data URLs (e.g., `600×600` PNG/WebP) to fit comfortably within browser storage limits while preserving 300 DPI print sharpness for a `24 mm` frame.
  - *Why*: Zero backend setup friction, instant responsiveness during batch editing, and full privacy for student photos and signatures.
  - *Alternatives Considered*: Server-side database storage—unnecessary overhead for an offline-capable coaching center print tool, though JSON backup export/import can also be supported cleanly.

- **Two-Tier Background Removal Engine (AI WASM + Manual Fallback)**
  - *Chosen Approach*: Run `@imgly/background-removal` directly in the browser as the primary one-click remover, paired with an interactive HTML5 Canvas **Magic Wand** (tolerance-based flood fill) and **Eraser / Restore Brush** in the same modal.
  - *Why*: Automated AI segmentation handles complex studio/classroom backgrounds effortlessly, while the Magic Wand and Eraser guarantee operators are never blocked if offline assets fail to load or hair/collar edges need manual touch-up.
  - *Alternatives Considered*: Server-side API background removal—rejected due to latency, external key requirements, and privacy of student portraits.

- **True Physical CSS Millimeter Layout + Dedicated Print & High-DPI PDF Pipeline**
  - *Chosen Approach*: Render the A4 sheet using exact CSS `mm` units (`210mm × 297mm`, `54mm × 85.6mm` cards, `3.18mm` CR80 border radius, `2mm`–`6mm` adjustable gap) and SVG `JsBarcode` (`Code 128`) elements, paired with `@media print` (`@page { size: A4 portrait; margin: 0; }`) and an offscreen 300 DPI `html2canvas` (`scale >= 3.125`) + `jsPDF` exporter.
  - *Why*: Guarantees exact 1:1 physical CR80 dimensions when printed at 100% scale from Chrome/Edge, and ensures crisp, scanner-readable `Code 128` bars in exported PDFs.
  - *Alternatives Considered*: Pure canvas-only card rendering—harder to maintain crisp typography and browser-native `@media print` vector fidelity.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### System Architecture & Component Hierarchy

```text
┌───────────────────────────────────────────────────────────────────────────┐
│                          Browser Storage Layer                            │
│  [Branding Config: Branch, Logo, Signature, Accent]  +  [Student Roster]  │
└────────────────────────────────────┬──────────────────────────────────────┘
                                     │
                                     ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                        Application Shell & Top Bar                        │
│   Wordmark  ·  Navigation (Studio | Bulk Import | A4 Sheet | Branding)    │
│                           Primary Action: Export / Print                  │
└──────┬──────────────────────┬───────────────────────┬─────────────────────┘
       │                      │                       │
       ▼                      ▼                       ▼
┌──────────────┐    ┌───────────────────┐    ┌──────────────────────────────┐
│ Card Studio  │    │ Bulk CSV & Folder │    │   A4 Print & PDF Engine      │
│              │    │   Photo Matcher   │    │                              │
│ • Entry Form │    │ • CSV Parser      │    │ • 9-Up Paginator (3×3 Grid)  │
│ • Live CR80  │    │ • Sample CSV Gen  │    │ • Rounded CR80 + Crop Marks  │
│   Card View  │    │ • Drag-Drop Match │    │ • Gap Slider (2mm – 6mm)     │
│ • Searchable │    └─────────┬─────────┘    │ • @media print (1:1 A4)      │
│   Queue      │              │              │ • 300 DPI jsPDF Exporter     │
└──────┬───────┘              │              └──────────────────────────────┘
       │                      │
       ▼                      ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                      Integrated Photo Studio Modal                        │
│  [AI Remove (@imgly)] ─▶ [Magic Wand / Eraser] ─▶ [BG Color] ─▶ [Pan/Zoom]│
└───────────────────────────────────────────────────────────────────────────┘
```

### Data Model & State

- **Branding Settings**: Active branch preset or custom title, uploaded institute logo image, uploaded transparent Principal signature image, header gradient start/end colors (`#1C7C8C` / `#2A92A3`), and next-ID prefix/counter configuration.
- **Student Record**: Unique internal key, `idNo` (string, drives live `Code 128` barcode), `studentName` (formatted uppercase on card), `fatherName` (Title Case), `phone` (validated 10-digit string), `photoDataUrl` (processed circular/cropped portrait), `photoFilename` (for CSV matching), and `selectedForPrint` boolean.
- **Print Configuration**: Selected cut-guide mode (defaulting to rounded `3.18 mm` corners with corner crop marks, switchable to square bleed or full outline), card gap (`2 mm` to `6 mm`), and automatic pagination chunks of 9 cards per A4 page.

### Interactive Component & State Mapping

- **Student Entry & Live Card Sync**: Editing any input immediately re-renders the `54 mm × 85.6 mm` CR80 preview and regenerates its `Code 128` SVG barcode; clicking **Auto-Generate Next ID** scans existing numeric suffixes to assign the next sequential ID without collisions.
- **Photo Studio Workflow**: Uploading a portrait (or clicking **Edit Photo** on any queued student) opens the modal with the raw image; users can trigger WASM AI background removal (showing download/model progress), refine edges with the Magic Wand or Eraser/Restore brush, pick a studio background color swatch, drag/zoom inside the circular mask, and apply the cropped result back to the active student.
- **Signature White-Background Cleaner**: Inside **Brand Settings**, uploading a signature photo on white paper runs a luminance-to-alpha pass with a tunable threshold slider so dark ink remains crisp while white paper becomes transparent.
- **Bulk CSV + Folder Matcher**: Parsing a CSV validates headers and populates staged rows; dropping files onto the photo zone normalizes filenames (case-insensitive, matching with or without extension) to bind photos automatically in one pass before committing to the student queue.
- **A4 Pagination & Export**: Selected queue items automatically group into pages of 9 (`3 × 3`); **Print A4 Sheet** invokes `window.print()` with print-only CSS isolating the A4 pages at `margin: 0`, while **Download 300 DPI PDF** sequentially rasterizes each A4 page container at high scale into an A4 `jsPDF` document.
