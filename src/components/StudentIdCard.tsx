import React, { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';
import { User } from 'lucide-react';
import { BrandingConfig, CutGuideStyle, StudentRecord } from '../types';
import {
  getActiveBranchTitle,
  getRolePillColor,
  getSecondaryFieldLabel,
} from '../utils/defaults';

interface StudentIdCardProps {
  student: StudentRecord;
  branding: BrandingConfig;
  cutGuideStyle?: CutGuideStyle;
  showShadow?: boolean;
  className?: string;
}

export const StudentIdCard: React.FC<StudentIdCardProps> = ({
  student,
  branding,
  cutGuideStyle = 'rounded-crop',
  showShadow = false,
  className = '',
}) => {
  const barcodeRef = useRef<SVGSVGElement | null>(null);
  const branchTitle = getActiveBranchTitle(branding);

  const safeIdNo = (student.idNo || '').trim() || '0000000';
  const rawName = (student.studentName || 'MEMBER NAME').trim();
  const displayName = branding.uppercaseName ? rawName.toUpperCase() : rawName;
  const displaySecondary = (student.fatherName || '—').trim();
  const displayPhone = (student.phone || '—').trim();
  const displayRole = (student.role || branding.defaultRole || 'STUDENT').trim().toUpperCase();

  const rolePillBg = getRolePillColor(displayRole, branding);
  const secondaryLabel = getSecondaryFieldLabel(displayRole, branding);
  const idLabel = branding.fieldLabels?.idLabel || 'ID No';
  const phoneLabel = branding.fieldLabels?.phoneLabel || 'Phone';
  const signatureLabel = branding.fieldLabels?.signatureLabel || 'Principal’s Sign';
  const subtitleText = (branding.fieldLabels?.subtitleText || '').trim();

  const template = branding.designTemplate || 'teal-wave';
  const cardBg = branding.cardBgColor || '#F4F6F7';
  const bodyInk = branding.bodyTextColor || '#0B1320';
  const labelInk = branding.labelTextColor || '#475569';

  // For dark-header templates (full-crown, diagonal-split, geometric-shield) default title to white unless user customized or chose teal-wave/minimal-frame
  const isDarkCrownTemplate =
    template === 'full-crown' ||
    template === 'diagonal-split' ||
    template === 'geometric-shield';

  const resolvedTitleColor =
    isDarkCrownTemplate && branding.headerTextColor === '#0B1320'
      ? '#FFFFFF'
      : branding.headerTextColor || '#0B1320';

  const resolvedSubtitleColor =
    isDarkCrownTemplate && branding.headerTextColor === '#0B1320'
      ? 'rgba(255,255,255,0.88)'
      : '#475569';

  useEffect(() => {
    const svg = barcodeRef.current;
    if (!svg || !branding.showBarcode) return;
    try {
      JsBarcode(svg, safeIdNo, {
        format: 'CODE128',
        displayValue: false,
        lineColor: '#0B1320',
        background: 'transparent',
        width: 1.4,
        height: 24,
        margin: 0,
      });
    } catch {
      try {
        JsBarcode(svg, '0000000', {
          format: 'CODE128',
          displayValue: false,
          lineColor: '#0B1320',
          background: 'transparent',
          width: 1.4,
          height: 24,
          margin: 0,
        });
      } catch {
        // ignore
      }
    }
  }, [safeIdNo, branding.showBarcode]);

  const borderRadius = cutGuideStyle === 'square-bleed' ? '0mm' : '3.18mm';
  const cardBorder =
    cutGuideStyle === 'border-outline'
      ? '0.25mm solid #94A3B8'
      : '0.15mm solid rgba(15, 23, 42, 0.08)';

  const baseTitleSize = branding.titleSizeMm || 3.25;
  const adaptiveTitleSize =
    branchTitle.length > 28
      ? `${Math.max(2.3, baseTitleSize - 0.55)}mm`
      : branchTitle.length > 22
      ? `${Math.max(2.5, baseTitleSize - 0.28)}mm`
      : `${baseTitleSize}mm`;

  const baseNameSize = branding.nameSizeMm || 3.4;
  const adaptiveNameSize =
    displayName.length > 22
      ? `${Math.max(2.5, baseNameSize - 0.5)}mm`
      : displayName.length > 17
      ? `${Math.max(2.7, baseNameSize - 0.25)}mm`
      : `${baseNameSize}mm`;

  const detailsFontSize = `${branding.detailsSizeMm || 2.25}mm`;

  const titleFontCss = `"${branding.titleFont || 'Barlow Condensed'}", sans-serif`;
  const nameFontCss = `"${branding.nameFont || 'Plus Jakarta Sans'}", sans-serif`;
  const detailsFontCss = `"${branding.detailsFont || 'Plus Jakarta Sans'}", sans-serif`;

  const gradId = `bp-grad-${template}-${student.id}`;
  const texId = `bp-tex-${template}-${student.id}`;

  const photoIsSquare = branding.photoShape === 'rounded-square';

  return (
    <div
      className={className}
      style={{
        width: '54mm',
        height: '85.6mm',
        borderRadius,
        border: cardBorder,
        backgroundColor: cardBg,
        position: 'relative',
        overflow: 'hidden',
        boxSizing: 'border-box',
        fontFamily: detailsFontCss,
        boxShadow: showShadow
          ? '0 14px 34px -10px rgba(15, 23, 42, 0.22), 0 4px 12px -4px rgba(15, 23, 42, 0.1)'
          : 'none',
        WebkitPrintColorAdjust: 'exact',
        printColorAdjust: 'exact',
      }}
    >
      {/* Subtle Card Body Texture */}
      {branding.showCardPattern ? (
        <svg
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
          }}
          viewBox="0 0 54 85.6"
          preserveAspectRatio="none"
        >
          <defs>
            <pattern id={texId} width="3.6" height="3.6" patternUnits="userSpaceOnUse">
              <circle
                cx="1.8"
                cy="1.8"
                r="0.22"
                fill={branding.headerColorStart}
                fillOpacity="0.065"
              />
            </pattern>
          </defs>
          <rect x="0" y="24" width="54" height="61.6" fill={`url(#${texId})`} />
        </svg>
      ) : null}

      {/* Header Artwork per Selected Design Template */}
      <svg
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '54mm',
          height: '35mm',
          pointerEvents: 'none',
        }}
        viewBox="0 0 54 35"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={branding.headerColorStart} />
            <stop offset="100%" stopColor={branding.headerColorEnd} />
          </linearGradient>
        </defs>

        {template === 'teal-wave' ? (
          <>
            <path
              d="M0 0 L54 0 L54 27.2 Q39 32.8, 27 30.6 Q13 28.2, 0 31.8 Z"
              fill={`url(#${gradId})`}
            />
            <polygon points="0,0 24,0 8,30.2 0,31.8" fill="#FFFFFF" fillOpacity="0.07" />
            <polygon points="36,0 54,0 54,27.2 26,30.5" fill="#FFFFFF" fillOpacity="0.06" />
            <path
              d="M0 29.8 Q14 26.2, 27 29.1 Q40 31.6, 54 25.8 L54 27.5 Q40 33.2, 27 30.8 Q14 28.2, 0 32.1 Z"
              fill="#FFFFFF"
              fillOpacity="0.28"
            />
            <path
              d="M0 12.1 L54 11.0 L54 17.9 L0 19.0 Z"
              fill="#FFFFFF"
              fillOpacity="0.94"
            />
          </>
        ) : null}

        {template === 'diagonal-split' ? (
          <>
            <polygon points="0,0 54,0 54,24.5 0,33.2" fill={`url(#${gradId})`} />
            <polygon points="0,31.2 54,22.5 54,24.5 0,33.2" fill="#FFFFFF" fillOpacity="0.24" />
            <polygon points="35,0 54,0 54,20 23,0" fill="#FFFFFF" fillOpacity="0.07" />
          </>
        ) : null}

        {template === 'full-crown' ? (
          <>
            <path
              d="M0 0 L54 0 L54 27.5 Q27 33.5, 0 27.5 Z"
              fill={`url(#${gradId})`}
            />
            <path
              d="M0 26.1 Q27 32.1, 54 26.1 L54 27.5 Q27 33.5, 0 27.5 Z"
              fill="#FFFFFF"
              fillOpacity="0.25"
            />
          </>
        ) : null}

        {template === 'minimal-frame' ? (
          <>
            <rect x="0" y="0" width="54" height="4.2" fill={`url(#${gradId})`} />
            <rect x="0" y="4.2" width="54" height="0.6" fill={branding.pillColor} fillOpacity="0.35" />
            <line
              x1="6"
              y1="20.2"
              x2="48"
              y2="20.2"
              stroke={branding.headerColorStart}
              strokeOpacity="0.18"
              strokeWidth="0.25"
            />
          </>
        ) : null}

        {template === 'geometric-shield' ? (
          <>
            <path
              d="M0 0 L54 0 L54 24.5 Q40 27.5, 27 32.8 Q14 27.5, 0 24.5 Z"
              fill={`url(#${gradId})`}
            />
            <path
              d="M0 22.8 Q14 25.8, 27 31.0 Q40 25.8, 54 22.8"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.32"
              strokeWidth="0.45"
            />
            <polygon points="0,0 16,0 0,14" fill="#FFFFFF" fillOpacity="0.08" />
            <polygon points="54,0 38,0 54,14" fill="#FFFFFF" fillOpacity="0.08" />
          </>
        ) : null}
      </svg>

      {/* Top-Center Circular Logo Badge */}
      <div
        style={{
          position: 'absolute',
          top: template === 'minimal-frame' ? '2.2mm' : '1.8mm',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '9.2mm',
          height: '9.2mm',
          borderRadius: '999px',
          backgroundColor: '#FFFFFF',
          border: `0.42mm solid ${branding.headerColorStart}`,
          boxShadow: '0 0.5mm 1.4mm rgba(15, 23, 42, 0.2)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          padding: '0.6mm',
          zIndex: 3,
        }}
      >
        {branding.logoDataUrl ? (
          <img
            src={branding.logoDataUrl}
            alt="Institute Logo"
            referrerPolicy="no-referrer"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              borderRadius: '999px',
            }}
          />
        ) : (
          <span
            style={{
              fontFamily: titleFontCss,
              fontWeight: 800,
              fontSize: '3.2mm',
              color: branding.headerColorStart,
            }}
          >
            BP
          </span>
        )}
      </div>

      {/* Institute Title & Optional Subtitle */}
      <div
        style={{
          position: 'absolute',
          top: template === 'minimal-frame' ? '12.1mm' : '11.8mm',
          left: '2mm',
          right: '2mm',
          height: '6.6mm',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 3,
        }}
      >
        <div
          style={{
            fontFamily: titleFontCss,
            fontWeight: 800,
            fontSize: adaptiveTitleSize,
            lineHeight: 1.05,
            letterSpacing: '0.03em',
            color: resolvedTitleColor,
            textTransform: branding.uppercaseTitle ? 'uppercase' : 'none',
            textAlign: 'center',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            width: '100%',
          }}
        >
          {branchTitle}
        </div>
        {subtitleText ? (
          <div
            style={{
              fontFamily: detailsFontCss,
              fontSize: '1.65mm',
              fontWeight: 600,
              lineHeight: 1.1,
              color: resolvedSubtitleColor,
              letterSpacing: '0.04em',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              maxWidth: '100%',
              marginTop: '0.25mm',
            }}
          >
            {subtitleText}
          </div>
        ) : null}
      </div>

      {/* Member Photo Frame (~24mm) */}
      <div
        style={{
          position: 'absolute',
          top: '19.2mm',
          left: '50%',
          transform: 'translateX(-50%)',
          width: photoIsSquare ? '22.4mm' : '24mm',
          height: '24mm',
          borderRadius: photoIsSquare ? '3mm' : '999px',
          backgroundColor: '#E2E8F0',
          border: '0.85mm solid #FFFFFF',
          outline: `0.3mm solid ${branding.headerColorStart}`,
          boxShadow: '0 1.2mm 3mm rgba(15, 23, 42, 0.18)',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 4,
        }}
      >
        {student.photoDataUrl ? (
          <img
            src={student.photoDataUrl}
            alt={displayName}
            referrerPolicy="no-referrer"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
            }}
          />
        ) : (
          <div
            style={{
              width: '100%',
              height: '100%',
              backgroundColor: '#E2E8F0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#64748B',
            }}
          >
            <User style={{ width: '9mm', height: '9mm' }} strokeWidth={1.6} />
          </div>
        )}
      </div>

      {/* Member Name & Role Pill (STUDENT / TEACHER / CUSTOM) */}
      <div
        style={{
          position: 'absolute',
          top: '44.4mm',
          left: '2.5mm',
          right: '2.5mm',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          zIndex: 3,
        }}
      >
        <div
          style={{
            fontFamily: nameFontCss,
            fontSize: adaptiveNameSize,
            fontWeight: 800,
            lineHeight: 1.15,
            color: bodyInk,
            textTransform: branding.uppercaseName ? 'uppercase' : 'none',
            letterSpacing: '0.025em',
            textAlign: 'center',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            maxWidth: '100%',
          }}
        >
          {displayName}
        </div>

        <div
          style={{
            marginTop: '1mm',
            backgroundColor: rolePillBg,
            color: '#FFFFFF',
            borderRadius: '999px',
            padding: '0.65mm 3.6mm',
            fontSize: '2.05mm',
            fontWeight: 800,
            letterSpacing: '0.13em',
            lineHeight: 1,
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
            maxWidth: '46mm',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {displayRole}
        </div>
      </div>

      {/* Aligned Details Block */}
      <div
        style={{
          position: 'absolute',
          top: '55.1mm',
          left: '4.2mm',
          right: '4.2mm',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.85mm',
          fontFamily: detailsFontCss,
          fontSize: detailsFontSize,
          lineHeight: 1.25,
          color: bodyInk,
          zIndex: 3,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'baseline' }}>
          <span
            style={{
              width: '17.2mm',
              fontWeight: 600,
              color: labelInk,
              flexShrink: 0,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {idLabel}
          </span>
          <span style={{ width: '2.1mm', fontWeight: 700, color: labelInk, flexShrink: 0 }}>
            :
          </span>
          <span
            style={{
              fontFamily: '"JetBrains Mono", monospace',
              fontWeight: 700,
              color: bodyInk,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {safeIdNo}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'baseline' }}>
          <span
            style={{
              width: '17.2mm',
              fontWeight: 600,
              color: labelInk,
              flexShrink: 0,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {secondaryLabel}
          </span>
          <span style={{ width: '2.1mm', fontWeight: 700, color: labelInk, flexShrink: 0 }}>
            :
          </span>
          <span
            style={{
              fontWeight: 600,
              color: bodyInk,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {displaySecondary}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'baseline' }}>
          <span
            style={{
              width: '17.2mm',
              fontWeight: 600,
              color: labelInk,
              flexShrink: 0,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {phoneLabel}
          </span>
          <span style={{ width: '2.1mm', fontWeight: 700, color: labelInk, flexShrink: 0 }}>
            :
          </span>
          <span
            style={{
              fontFamily: '"JetBrains Mono", monospace',
              fontWeight: 600,
              color: bodyInk,
              whiteSpace: 'nowrap',
            }}
          >
            {displayPhone}
          </span>
        </div>
      </div>

      {/* Centered Scannable Code 128 Barcode */}
      {branding.showBarcode ? (
        <div
          style={{
            position: 'absolute',
            top: '65.8mm',
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: '#FFFFFF',
            padding: '0.7mm 2.2mm',
            borderRadius: '0.6mm',
            border: '0.12mm solid rgba(15, 23, 42, 0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            maxWidth: '46mm',
            zIndex: 3,
          }}
        >
          <svg
            ref={barcodeRef}
            style={{
              display: 'block',
              height: '6.8mm',
              maxWidth: '42mm',
              width: 'auto',
            }}
          />
        </div>
      ) : null}

      {/* Bottom-Right Principal's Signature */}
      <div
        style={{
          position: 'absolute',
          bottom: '1.9mm',
          right: '3.4mm',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          zIndex: 3,
        }}
      >
        <div
          style={{
            height: '5.2mm',
            minWidth: '15mm',
            maxWidth: '20mm',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
          }}
        >
          {branding.signatureDataUrl ? (
            <img
              src={branding.signatureDataUrl}
              alt={signatureLabel}
              referrerPolicy="no-referrer"
              style={{
                maxHeight: '5.2mm',
                maxWidth: '19mm',
                objectFit: 'contain',
                display: 'block',
              }}
            />
          ) : null}
        </div>
        <div
          style={{
            minWidth: '17.5mm',
            borderTop: '0.16mm solid #64748B',
            marginTop: '0.35mm',
            paddingTop: '0.35mm',
            fontFamily: detailsFontCss,
            fontSize: '1.8mm',
            fontWeight: 600,
            color: labelInk,
            textAlign: 'center',
            lineHeight: 1,
            whiteSpace: 'nowrap',
          }}
        >
          {signatureLabel}
        </div>
      </div>

      {/* Subtle Bottom Accent Bar */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: '0.9mm',
          background: `linear-gradient(90deg, ${branding.headerColorStart}, ${branding.headerColorEnd})`,
          zIndex: 2,
        }}
      />
    </div>
  );
};
