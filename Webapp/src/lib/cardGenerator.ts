import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { FarmerRecord } from '../types';
import { buildVerificationUrl, createVerificationPayload } from './verificationUrl';
import {
  CARD_CANVAS_HEIGHT,
  CARD_CANVAS_WIDTH,
  CardSide,
  CardTemplate,
  CustomCardStyle,
  getCardTemplate,
  getCardTemplateUrl,
} from './cardTemplates';
import { drawSafeZonesOverlay } from './customDesignUtils';
import { getTranslations, Language } from '../i18n';

export const CR80_WIDTH_MM = 85.6;
export const CR80_HEIGHT_MM = 54;

export type CardPrintSides = 'both' | 'front' | 'back';
export type CardImageFormat = 'png' | 'jpg' | 'jpeg';

export interface CardRenderOptions {
  templateOverride?: CardTemplate;
  showSafeZones?: boolean;
  language?: Language;
}

export interface CardPrintOptions extends CardRenderOptions {
  sides?: CardPrintSides;
  preRendered?: {
    frontDataUrl?: string;
    backDataUrl?: string;
  };
}

const templateImageCache = new Map<string, Promise<HTMLImageElement>>();

function getResolvedTemplate(
  templateId?: string,
  options?: CardRenderOptions
): CardTemplate | undefined {
  return options?.templateOverride || getCardTemplate(templateId);
}

function getResolvedTemplateUrl(
  templateId?: string,
  side: CardSide = 'front',
  options?: CardRenderOptions
): string | undefined {
  if (options?.templateOverride) {
    return side === 'back'
      ? options.templateOverride.backUrl || options.templateOverride.frontUrl
      : options.templateOverride.frontUrl || options.templateOverride.backUrl;
  }
  return getCardTemplateUrl(templateId, side);
}

function getCardTextPalette(customStyle?: CustomCardStyle) {
  if (customStyle?.textTheme === 'light') {
    return {
      labelColor: '#ffffff',
      colonColor: '#cbd5e1',
      valueColor: '#f1f5f9',
      photoBorderColor: '#cbd5e1',
      sectionTitleColor: '#ffffff',
      tableHeaderColor: '#e2e8f0',
      tableDividerColor: 'rgba(203, 213, 225, 0.45)',
      sectionSeparatorColor: 'rgba(226, 232, 240, 0.35)',
      tableValueColor: '#f8fafc',
    };
  }

  return {
    labelColor: '#0f172a',
    colonColor: '#64748b',
    valueColor: '#1e293b',
    photoBorderColor: '#94a3b8',
    sectionTitleColor: '#0f172a',
    tableHeaderColor: '#1e293b',
    tableDividerColor: '#cbd5e1',
    sectionSeparatorColor: '#e2e8f0',
    tableValueColor: '#0c2d19ff',
  };
}

async function getCardTemplateImage(
  templateId?: string,
  side: CardSide = 'front',
  options?: CardRenderOptions
): Promise<HTMLImageElement> {
  const imageUrl = getResolvedTemplateUrl(templateId, side, options);
  if (!imageUrl) {
    throw new Error('No card template images found in src/assets/card_template/');
  }

  const cached = templateImageCache.get(imageUrl);
  if (cached) {
    return cached;
  }

  if (templateImageCache.size >= 40) {
    const oldestKey = templateImageCache.keys().next().value;
    if (oldestKey) {
      templateImageCache.delete(oldestKey);
    }
  }

  const loadPromise = loadImage(imageUrl).catch((err) => {
    templateImageCache.delete(imageUrl);
    throw err;
  });
  templateImageCache.set(imageUrl, loadPromise);
  return loadPromise;
}

/**
 * High-resolution canvas dimensions matching standard CR80 ID Card aspect ratio (85.6 x 54 mm).
 */
export const CARD_WIDTH = CARD_CANVAS_WIDTH;
export const CARD_HEIGHT = CARD_CANVAS_HEIGHT;

/**
 * Draws the shared ID Card base using the selected template front/back image.
 */
async function drawCardBase(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  templateId?: string,
  side: CardSide = 'front',
  options?: CardRenderOptions
) {
  const template = getResolvedTemplate(templateId, options);
  const customStyle = template?.customStyle;

  // 1. Clear background
  ctx.fillStyle = customStyle?.textTheme === 'light' ? '#0f172a' : '#ffffff';
  ctx.fillRect(0, 0, w, h);

  // 2. Draw user-provided or built-in background card template for the requested side
  try {
    const templateImg = await getCardTemplateImage(templateId, side, options);
    ctx.drawImage(templateImg, 0, 0, w, h);
  } catch (err) {
    console.warn(`Could not draw card ${side} template image:`, err);
  }

  // 2b. Optional readability panel behind data fields/tables for busy custom backgrounds
  if (customStyle?.contentBackdrop === 'light' || customStyle?.contentBackdrop === 'dark') {
    const isLightPanel = customStyle.contentBackdrop === 'light';
    ctx.save();
    ctx.fillStyle = isLightPanel ? 'rgba(255, 255, 255, 0.86)' : 'rgba(15, 23, 42, 0.78)';
    ctx.strokeStyle = isLightPanel ? 'rgba(226, 232, 240, 0.9)' : 'rgba(51, 65, 85, 0.85)';
    ctx.lineWidth = 1.5;
    if (side === 'front') {
      roundRect(ctx, 10, 130, 1030, 472, 16);
    } else {
      roundRect(ctx, 32, 130, 986, 452, 16);
    }
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 3. Crisp outer rounded card border (unless disabled on custom template)
  if (customStyle?.borderColor !== 'none') {
    ctx.save();
    ctx.strokeStyle = customStyle?.borderColor || '#15803d';
    ctx.lineWidth = 2.5;
    roundRect(ctx, 2, 2, w - 4, h - 4, 20);
    ctx.stroke();
    ctx.restore();
  }
}

function normalizeFieldValue(val?: string | null): string {
  return (val ?? '').trim();
}

/**
 * Generates FRONT SIDE ID Card Canvas.
 */
export async function generateFrontCardCanvas(
  record: FarmerRecord,
  templateId?: string,
  options?: CardRenderOptions
): Promise<HTMLCanvasElement> {
  // Wait for Google Fonts to be ready for perfect Devanagari text rendering
  if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch { }
  }

  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get 2D context for card generation');

  const resolvedTemplate = getResolvedTemplate(templateId, options);
  const palette = getCardTextPalette(resolvedTemplate?.customStyle);
  const lang: Language = options?.language || 'mr';
  const cardText = getTranslations(lang).cardCanvas;

  // Shared Base Frame (Front template)
  await drawCardBase(ctx, CARD_WIDTH, CARD_HEIGHT, templateId, 'front', options);

  // 1. Photo Frame (Left side matching template) - hidden if no photo is provided
  const px = 36;
  const py = 220;
  const pw = 191;
  const ph = 241;
  const photoRadius = 16;
  const photoUrl = normalizeFieldValue(record.photo_url);

  if (photoUrl) {
    let drewPhoto = false;
    ctx.save();
    try {
      const img = await loadImage(photoUrl);
      ctx.beginPath();
      roundRect(ctx, px, py, pw, ph, photoRadius);
      ctx.clip();

      // Detect content bounds to trim any white paper margin on all 4 sides (top, bottom, left, right)
      const bounds = detectContentBounds(img);
      const targetAspect = pw / ph;
      const contentAspect = bounds.w / bounds.h;

      let sx = bounds.x;
      let sy = bounds.y;
      let sw = bounds.w;
      let sh = bounds.h;

      if (contentAspect >= targetAspect) {
        // Content is wider than frame -> fit height, crop excess width centered
        sw = Math.round(bounds.h * targetAspect);
        sx = bounds.x + Math.round((bounds.w - sw) / 2);
        sy = bounds.y;
        sh = bounds.h;
      } else {
        // Content is narrower/taller than frame -> fit width, crop excess height anchored to bottom
        sw = bounds.w;
        sh = Math.round(bounds.w / targetAspect);
        sx = bounds.x;
        // Anchor to bottom so the shirt cleanly touches the bottom of the photo frame with ZERO white gap
        sy = bounds.y + Math.max(0, bounds.h - sh);
      }

      ctx.drawImage(img, sx, sy, sw, sh, px, py, pw, ph);
      drewPhoto = true;
    } catch {
      // Hide photo slot if image fails to load
    }
    ctx.restore();

    if (drewPhoto) {
      ctx.save();
      ctx.strokeStyle = palette.photoBorderColor;
      ctx.lineWidth = 1.5;
      roundRect(ctx, px, py, pw, ph, photoRadius);
      ctx.stroke();
      ctx.restore();
    }
  }

  // QR Code geometry (Right Side Box)
  const qw = 235;
  const qh = 235;
  const qx = 795;
  const qy = 223;
  const qRadius = 12;

  // 2. Information Fields List (Middle Section) - only show fields that have data
  const nameVal = normalizeFieldValue(record.farmer_name);
  const dobVal = normalizeFieldValue(record.dob);
  const genderVal = normalizeFieldValue(record.gender) ? formatGender(record.gender, lang) : '';
  const mobileVal = normalizeFieldValue(record.mobile_number);
  const panVal = normalizeFieldValue(record.pan_card);
  const pmKisanVal = normalizeFieldValue(record.enrollment_no);
  const aadhaarVal = normalizeFieldValue(record.aadhaar_number)
    ? formatAadhaar(record.aadhaar_number)
    : '';
  const farmerIdVal = normalizeFieldValue(record.farmer_id);

  const fields = [
    { label: cardText.frontLabels.farmerId, value: farmerIdVal, isEmphasized: true },
    { label: cardText.frontLabels.name, value: nameVal, isEmphasized: false },
    { label: cardText.frontLabels.dob, value: dobVal, isEmphasized: false },
    { label: cardText.frontLabels.gender, value: genderVal, isEmphasized: false },
    { label: cardText.frontLabels.mobile, value: mobileVal, isEmphasized: false },
    { label: cardText.frontLabels.pan, value: panVal, isEmphasized: false },
    { label: cardText.frontLabels.pmKisan, value: pmKisanVal, isEmphasized: false },
    { label: cardText.frontLabels.aadhaar, value: aadhaarVal, isEmphasized: false },
  ].filter((field) => field.value.length > 0);

  const rowGap = 36;
  const emphasizedRowGap = 41;
  const labelColX = 260;
  const colonColX = 490;
  const valColX = 508;
  const maxLabelW = colonColX - labelColX - 12;
  const widthBeforeQr = qx - valColX - 14;
  const rawAddress = normalizeFieldValue(record.address);

  // Measure middle content height so fields + address sit vertically centered between header & footer
  const contentTop = 132;
  const footerY = CARD_HEIGHT - 54 - 4; // Footer top boundary
  const targetCenterY = 360;
  const firstTopOffset = fields.length > 0 ? (fields[0].isEmphasized ? -27 : -22) : -20;

  let relCy = 0;
  let lastFieldRelY = 0;
  fields.forEach((field) => {
    lastFieldRelY = relCy;
    relCy += field.isEmphasized ? emphasizedRowGap : rowGap;
  });

  const relAddrY = fields.length > 0 ? relCy + 12 : 0;
  const computeFirstCy = (blockBottomRel: number): number => {
    const totalVisualH = blockBottomRel - firstTopOffset;
    const centeredTop = targetCenterY - totalVisualH / 2;
    const maxFirstCy = footerY - 8 - blockBottomRel;
    return Math.round(Math.max(contentTop - firstTopOffset, Math.min(maxFirstCy, centeredTop - firstTopOffset)));
  };

  let addrFontSize = 25;
  let addrLineH = 30;
  let addrLines: string[] = [];
  let cy = 166;

  if (rawAddress) {
    ctx.font = `500 ${addrFontSize}px Inter, "Noto Sans Devanagari", sans-serif`;
    addrLines = wrapTextToLines(ctx, rawAddress, 500);
    let blockBottomRel = relAddrY + Math.max(0, addrLines.length - 1) * addrLineH + 6;
    cy = computeFirstCy(blockBottomRel);

    // Re-wrap if the centered address sits beside the QR code box
    const candidateAddrY = cy + relAddrY;
    if (candidateAddrY - 20 <= qy + qh) {
      addrLines = wrapTextToLines(ctx, rawAddress, widthBeforeQr);
      blockBottomRel = relAddrY + Math.max(0, addrLines.length - 1) * addrLineH + 6;
      cy = computeFirstCy(blockBottomRel);
    }
  } else if (fields.length > 0) {
    const blockBottomRel = lastFieldRelY + 6;
    cy = computeFirstCy(blockBottomRel);
  }

  fields.forEach((field) => {
    const isEmphasized = field.isEmphasized;

    // Label (auto-scaled slightly if a translation exceeds column width)
    ctx.fillStyle = palette.labelColor;
    let labelFontSize = isEmphasized ? 32 : 30;
    ctx.font = `700 ${labelFontSize}px "Noto Sans Devanagari", Inter, sans-serif`;
    while (labelFontSize > 18 && ctx.measureText(field.label).width > maxLabelW) {
      labelFontSize -= 1;
      ctx.font = `700 ${labelFontSize}px "Noto Sans Devanagari", Inter, sans-serif`;
    }
    ctx.textAlign = 'left';
    ctx.fillText(field.label, labelColX, cy);

    // Separator colon
    ctx.fillStyle = palette.colonColor;
    ctx.font = `700 ${isEmphasized ? 32 : 30}px Inter, sans-serif`;
    ctx.fillText(':', colonColX, cy);

    // Avoid overlapping the QR box if the row sits beside [qy .. qy + qh]
    const overlapsQrVertically = cy + 6 >= qy && cy - 24 <= qy + qh;
    const availableValW = overlapsQrVertically ? widthBeforeQr : 495;
    const valText = field.value;

    ctx.fillStyle = palette.valueColor;
    let valFontSize = isEmphasized ? 38 : 30;
    const valWeight = isEmphasized ? '800' : '600';
    ctx.font = `${valWeight} ${valFontSize}px Inter, "Noto Sans Devanagari", sans-serif`;

    // Scale font size down if text exceeds width so ALL text is shown without cropping
    while (valFontSize > 16 && ctx.measureText(valText).width > availableValW) {
      valFontSize -= 1;
      ctx.font = `${valWeight} ${valFontSize}px Inter, "Noto Sans Devanagari", sans-serif`;
    }

    // Draw full value without truncation
    ctx.fillText(valText, valColX, cy);

    cy += isEmphasized ? emphasizedRowGap : rowGap;
  });

  // 3. Address (Enhanced 28px/25px font, full text, never cropped) - hidden if empty
  if (rawAddress) {
    const addrY = fields.length > 0 ? cy + 12 : cy;
    ctx.fillStyle = palette.labelColor;
    let addrLabelSize = 28;
    ctx.font = `700 ${addrLabelSize}px "Noto Sans Devanagari", Inter, sans-serif`;
    while (addrLabelSize > 18 && ctx.measureText(cardText.frontLabels.address).width > maxLabelW) {
      addrLabelSize -= 1;
      ctx.font = `700 ${addrLabelSize}px "Noto Sans Devanagari", Inter, sans-serif`;
    }
    ctx.textAlign = 'left';
    ctx.fillText(cardText.frontLabels.address, labelColX, addrY);

    ctx.fillStyle = palette.colonColor;
    ctx.font = '700 28px Inter, sans-serif';
    ctx.fillText(':', colonColX, addrY);

    const maxAvailableH = footerY - addrY - 6;

    // Keep address clear of QR code if fewer fields pushed address up beside the QR box
    const maxAddrW = addrY - 20 <= qy + qh ? widthBeforeQr : 500;
    ctx.font = `500 ${addrFontSize}px Inter, "Noto Sans Devanagari", sans-serif`;
    addrLines = wrapTextToLines(ctx, rawAddress, maxAddrW);

    // If address has many lines, auto-adjust font size & line height so ALL lines fit above the footer
    if (addrLines.length * addrLineH > maxAvailableH) {
      addrFontSize = Math.max(16, Math.floor(maxAvailableH / addrLines.length) - 2);
      addrLineH = addrFontSize + 4;
      ctx.font = `500 ${addrFontSize}px Inter, "Noto Sans Devanagari", sans-serif`;
      addrLines = wrapTextToLines(ctx, rawAddress, maxAddrW);
    }

    // Draw ALL address lines without slicing or cropping
    ctx.fillStyle = palette.valueColor;
    addrLines.forEach((line, i) => {
      ctx.fillText(line, valColX, addrY + i * addrLineH);
    });
  }

  // 4. Scannable QR Code (Right Side Box) - shown whenever any verification field is provided
  const verificationPayload = createVerificationPayload(record);
  if (Object.keys(verificationPayload).length > 0) {
    // Outer QR container box
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    roundRect(ctx, qx, qy, qw, qh, qRadius);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Generate & Draw QR code
    try {
      const surveyFallback = normalizeFieldValue(
        record.land_records?.[0]?.survey_no || record.land_detail?.survey_gat_no
      );
      const khataFallback = normalizeFieldValue(
        record.land_records?.[0]?.khata_no || record.land_detail?.khata_no
      );
      const villageFallback = normalizeFieldValue(
        record.land_records?.[0]?.village || record.land_detail?.village
      );
      const districtFallback = normalizeFieldValue(record.land_detail?.district);

      const fallbackLines = [
        nameVal ? `Name: ${nameVal}` : '',
        farmerIdVal ? `Farmer ID: ${farmerIdVal}` : '',
        pmKisanVal ? `PM Kisan: ${pmKisanVal}` : '',
        dobVal ? `DOB: ${dobVal}` : '',
        mobileVal ? `Mobile: ${mobileVal}` : '',
        aadhaarVal ? `Aadhaar: ${aadhaarVal}` : '',
        panVal ? `PAN: ${panVal}` : '',
        surveyFallback ? `Gat No: ${surveyFallback}` : '',
        khataFallback ? `Khata No: ${khataFallback}` : '',
        villageFallback ? `Village: ${villageFallback}` : '',
        districtFallback ? `District: ${districtFallback}` : '',
      ].filter(Boolean);

      // Generate URL that navigates to the verification page with farmer data in param
      const qrPayload = buildVerificationUrl(record) || fallbackLines.join('\n');

      const qrDataUrl = await QRCode.toDataURL(qrPayload, {
        margin: 1,
        errorCorrectionLevel: 'M',
        width: 250,
        color: {
          dark: '#0f172a',
          light: '#ffffff',
        },
      });

      const qrImg = await loadImage(qrDataUrl);
      ctx.drawImage(qrImg, qx + 8, qy + 8, qw - 16, qh - 16);
    } catch (qrErr) {
      console.warn('QR Code generation failed:', qrErr);
    }
  }

  if (options?.showSafeZones) {
    drawSafeZonesOverlay(ctx, CARD_WIDTH, CARD_HEIGHT, 'front');
  }

  return canvas;
}

/**
 * Draws text centered at (centerX, y), dynamically reducing font size if it exceeds maxW,
 * and gracefully truncating with an ellipsis if it still exceeds maxW.
 */
function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  maxW: number,
  baseFontSize: number,
  fontFamily: string = 'Inter, "Noto Sans Devanagari", sans-serif'
) {
  let size = baseFontSize;
  ctx.font = `700 ${size}px ${fontFamily}`;
  while (size > 13 && ctx.measureText(text).width > maxW) {
    size -= 1;
    ctx.font = `700 ${size}px ${fontFamily}`;
  }
  let display = text;
  if (ctx.measureText(display).width > maxW) {
    while (display.length > 2 && ctx.measureText(display + '…').width > maxW) {
      display = display.slice(0, -1);
    }
    display = display + '…';
  }
  ctx.fillText(display, centerX, y);
}

/**
 * Wraps and fits a bank name into multiple lines if long:
 * - If bank name is short and fits within maxWidth on one line, returns single line
 * - If bank name is long, wraps words and shifts text onto next line (2 balanced lines,
 *   or max 3 lines if exceptionally long)
 * - Automatically finds natural break points (e.g. after comma/hyphen or before Branch/शाखा)
 */
function wrapBankNameToLines(
  ctx: CanvasRenderingContext2D,
  rawText: string,
  maxWidth: number,
  baseFontSize: number,
  fontFamily: string = '"Noto Sans Devanagari", Inter, sans-serif'
): { lines: string[]; fontSize: number; lineH: number } {
  const text = (rawText || '').trim();
  if (!text) {
    return { lines: [], fontSize: baseFontSize, lineH: baseFontSize + 6 };
  }

  // 1. If explicit newlines are present, honor them
  if (text.includes('\n')) {
    const rawLines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (rawLines.length > 0) {
      let currentSize = baseFontSize;
      ctx.font = `700 ${currentSize}px ${fontFamily}`;
      while (currentSize > 15 && rawLines.some(l => ctx.measureText(l).width > maxWidth)) {
        currentSize -= 1;
        ctx.font = `700 ${currentSize}px ${fontFamily}`;
      }
      return {
        lines: rawLines,
        fontSize: currentSize,
        lineH: currentSize + (currentSize <= 20 ? 5 : 6),
      };
    }
  }

  // 2. Check if the entire text fits on a single line at the base font size
  ctx.font = `700 ${baseFontSize}px ${fontFamily}`;
  if (ctx.measureText(text).width <= maxWidth) {
    return { lines: [text], fontSize: baseFontSize, lineH: baseFontSize + 6 };
  }

  // 3. Text is long! Wrap and shift overflowing words to next line
  // Ensure space after punctuation like commas, semicolons, or slashes if not already spaced
  const normalizedText = text.replace(/([,;/])(?=[^\s])/g, '$1 ');
  const words = normalizedText.split(/\s+/).filter(Boolean);

  if (words.length <= 1) {
    // Single unbroken word that exceeds maxWidth: scale font down
    let currentSize = baseFontSize;
    ctx.font = `700 ${currentSize}px ${fontFamily}`;
    while (currentSize > 14 && ctx.measureText(text).width > maxWidth) {
      currentSize -= 1;
      ctx.font = `700 ${currentSize}px ${fontFamily}`;
    }
    return { lines: [text], fontSize: currentSize, lineH: currentSize + 6 };
  }

  // 4. Try 2-line balanced wrap (ideal for card layout)
  // Search from baseFontSize down to 18px for the best 2-line split
  for (let s = baseFontSize; s >= 18; s--) {
    ctx.font = `700 ${s}px ${fontFamily}`;

    let bestSplit = -1;
    let minScore = Infinity;

    for (let k = 1; k < words.length; k++) {
      const l1 = words.slice(0, k).join(' ');
      const l2 = words.slice(k).join(' ');
      const w1 = ctx.measureText(l1).width;
      const w2 = ctx.measureText(l2).width;

      if (w1 <= maxWidth && w2 <= maxWidth) {
        // Natural break bonus if l1 ends with a comma/dash or l2 starts with branch/शाखा
        const endsWithPunctuation = /[,;:\-–]$/.test(l1);
        const isBranchWord = /^(?:Branch|शाखा|Br\.|Br\b|Ta\.|Dist\.)/i.test(words[k]);
        const bonus = (endsWithPunctuation ? 60 : 0) + (isBranchWord ? 80 : 0);

        const diff = Math.abs(w1 - w2);
        const score = diff - bonus;

        if (score < minScore) {
          minScore = score;
          bestSplit = k;
        }
      }
    }

    if (bestSplit !== -1) {
      const line1 = words.slice(0, bestSplit).join(' ');
      const line2 = words.slice(bestSplit).join(' ');
      return {
        lines: [line1, line2],
        fontSize: s,
        lineH: s + (s <= 20 ? 5 : 6),
      };
    }
  }

  // 5. If it cannot fit in 2 lines even at 18px, wrap into 3 lines
  let currentSize = Math.min(baseFontSize, 20);
  ctx.font = `700 ${currentSize}px ${fontFamily}`;
  let wrappedLines = wrapTextToLines(ctx, normalizedText, maxWidth);

  while (currentSize > 15 && wrappedLines.length > 3) {
    currentSize -= 1;
    ctx.font = `700 ${currentSize}px ${fontFamily}`;
    wrappedLines = wrapTextToLines(ctx, normalizedText, maxWidth);
  }

  return {
    lines: wrappedLines,
    fontSize: currentSize,
    lineH: currentSize + 5,
  };
}

/**
 * Generates BACK SIDE ID Card Canvas.
 * Matches the layout from the attached PDF:
 * - Top Header: MyAgriCard, माझे  किसान कार्ड, leaves with dew drops
 * - Section 1: जमिनीचा तपशील (1 to 5 rows: Survey Number, Khata Number, Village, Owner Type, Area)
 * - Section 2: बँक तपशील (बँकचे नाव आणि शाखा, बचत खाता नंबर, IFSC CODE)
 * - Bottom Landscape: rolling hills, tractor, birds
 * - Bottom Footer: "This card is only for personal use not for Govt. issue card. —— | फार्मर आईडी"
 */
export async function generateBackCardCanvas(
  record: FarmerRecord,
  templateId?: string,
  options?: CardRenderOptions
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch { }
  }

  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get 2D context for card generation');

  const resolvedTemplate = getResolvedTemplate(templateId, options);
  const palette = getCardTextPalette(resolvedTemplate?.customStyle);
  const lang: Language = options?.language || 'mr';
  const backLabels = getTranslations(lang).cardCanvas.backLabels;

  // Shared Base Frame (Back template)
  await drawCardBase(ctx, CARD_WIDTH, CARD_HEIGHT, templateId, 'back', options);

  const centerX = CARD_WIDTH / 2;
  const tableLeft = 70;
  const tableWidth = CARD_WIDTH - 140;

  // ==========================================
  // SECTION 1: Land Details (hidden if no land data is provided)
  // ==========================================
  const rawLandRows = (record.land_records && record.land_records.length > 0)
    ? record.land_records.slice(0, 5).map((row) => ({
      khata_no: normalizeFieldValue(row.khata_no),
      survey_no: normalizeFieldValue(row.survey_no),
      village: normalizeFieldValue(row.village),
      owner_type: normalizeFieldValue(row.owner_type),
      area: normalizeFieldValue(row.area),
    }))
    : [{
      khata_no: normalizeFieldValue(record.land_detail?.khata_no),
      survey_no: normalizeFieldValue(record.land_detail?.survey_gat_no),
      village: normalizeFieldValue(record.land_detail?.village),
      owner_type: '',
      area: normalizeFieldValue(record.land_detail?.total_area_hectare)
        ? `${normalizeFieldValue(record.land_detail?.total_area_hectare)} Ha`
        : normalizeFieldValue(record.land_detail?.summary),
    }];

  const landRows = rawLandRows.filter(
    (row) => row.survey_no || row.khata_no || row.village || row.owner_type || row.area
  );

  type LandColKey = 'survey_no' | 'khata_no' | 'village' | 'owner_type' | 'area';
  const allLandCols: { key: LandColKey; label: string; defaultX: number; defaultMaxW: number }[] = [
    { key: 'survey_no', label: backLabels.surveyNo, defaultX: 160, defaultMaxW: 168 },
    { key: 'khata_no', label: backLabels.khataNo, defaultX: 330, defaultMaxW: 148 },
    { key: 'village', label: backLabels.village, defaultX: 515, defaultMaxW: 196 },
    { key: 'owner_type', label: backLabels.ownerType, defaultX: 715, defaultMaxW: 176 },
    { key: 'area', label: backLabels.area, defaultX: 895, defaultMaxW: 158 },
  ];

  const activeLandCols = allLandCols.filter((col) =>
    landRows.some((row) => row[col.key].length > 0)
  );
  const hasLandSection = landRows.length > 0 && activeLandCols.length > 0;
  const numRows = landRows.length;

  // ==========================================
  // SECTION 2: Bank Details (hidden if no bank data is provided)
  // ==========================================
  const bankNameVal = normalizeFieldValue(
    record.bank_detail?.bank_name_branch || record.bank_detail?.bank_name
  );
  const accountVal = normalizeFieldValue(record.bank_detail?.account_no);
  const ifscVal = normalizeFieldValue(record.bank_detail?.ifsc_code);

  const allBankCols = [
    {
      key: 'bank',
      label: backLabels.bankNameBranch,
      value: bankNameVal,
      defaultX: 230,
      defaultHeaderMaxW: 320,
      defaultValMaxW: 330,
      isBankName: true,
    },
    {
      key: 'account',
      label: backLabels.accountNo,
      value: accountVal,
      defaultX: 525,
      defaultHeaderMaxW: 250,
      defaultValMaxW: 260,
      isBankName: false,
    },
    {
      key: 'ifsc',
      label: backLabels.ifscCode,
      value: ifscVal,
      defaultX: 820,
      defaultHeaderMaxW: 210,
      defaultValMaxW: 220,
      isBankName: false,
    },
  ];
  const activeBankCols = allBankCols.filter((col) => col.value.length > 0);
  const hasBankSection = activeBankCols.length > 0;

  ctx.save();
  ctx.textAlign = 'center';

  // Precompute relative section heights so back-side content stays vertically centered
  const headerFontSize = numRows <= 2 ? 21 : 19;
  const rowHeight = numRows <= 1 ? 42 : numRows === 2 ? 38 : numRows === 3 ? 32 : numRows === 4 ? 28 : 26;
  const valFontSize = numRows <= 1 ? 25 : numRows === 2 ? 23 : numRows === 3 ? 21 : numRows === 4 ? 19 : 18;

  const landHeaderRelY = 38;
  const landDividerRelY = landHeaderRelY + 12;
  const landStartRowRelY = landDividerRelY + (numRows <= 1 ? 32 : 24);
  const landLastRowRelY = landStartRowRelY + Math.max(0, numRows - 1) * rowHeight;
  const landTableBottomRelY = landLastRowRelY + (numRows <= 1 ? 16 : 10);
  const relSeparatorY = Math.max(138, landTableBottomRelY + 14);
  const relS2Y = hasLandSection ? relSeparatorY + 38 : 0;

  const bankHeaderFontSize = !hasLandSection || numRows <= 2 ? 24 : 22;
  const bankValFontSize = !hasLandSection || numRows <= 2 ? 26 : 24;
  const bankColSpan = activeBankCols.length > 0 ? tableWidth / activeBankCols.length : tableWidth;
  const resolvedBankCols = activeBankCols.map((col, idx) => {
    const valMaxW = activeBankCols.length === 3
      ? col.defaultValMaxW
      : Math.min(520, Math.floor(bankColSpan - 20));
    const wrappedBank = col.isBankName
      ? wrapBankNameToLines(ctx, col.value, valMaxW, bankValFontSize)
      : null;
    return {
      ...col,
      x: activeBankCols.length === 3
        ? col.defaultX
        : tableLeft + bankColSpan * (idx + 0.5),
      headerMaxW: activeBankCols.length === 3
        ? col.defaultHeaderMaxW
        : Math.min(480, Math.floor(bankColSpan - 24)),
      valMaxW,
      wrappedBank,
    };
  });

  const bankHeaderRelY = relS2Y + (!hasLandSection || numRows <= 2 ? 36 : 34);
  const bankDividerRelY = bankHeaderRelY + 12;
  const bankValRelY = bankDividerRelY + (!hasLandSection || numRows <= 2 ? 28 : 25);

  let contentBottomRel = 0;
  if (hasBankSection) {
    let maxBankBottomRel = bankValRelY + 8;
    resolvedBankCols.forEach((col) => {
      if (col.wrappedBank && col.wrappedBank.lines.length > 1) {
        const b = bankValRelY + (col.wrappedBank.lines.length - 1) * col.wrappedBank.lineH + 8;
        if (b > maxBankBottomRel) maxBankBottomRel = b;
      }
    });
    contentBottomRel = maxBankBottomRel;
  } else if (hasLandSection) {
    contentBottomRel = landLastRowRelY + 8;
  }

  const backTitleTopOffset = -25;
  const backTargetCenterY = 356;
  const backTotalVisualH = contentBottomRel - backTitleTopOffset;
  const backStartY = (hasLandSection || hasBankSection)
    ? Math.round(
        Math.max(
          162,
          Math.min(
            584 - contentBottomRel,
            backTargetCenterY - backTotalVisualH / 2 - backTitleTopOffset
          )
        )
      )
    : 182;

  let s2Y = backStartY + relS2Y;

  if (hasLandSection) {
    const s1Y = backStartY;

    const landColSpan = tableWidth / activeLandCols.length;
    const resolvedLandCols = activeLandCols.map((col, idx) => ({
      ...col,
      x: activeLandCols.length === allLandCols.length
        ? col.defaultX
        : tableLeft + landColSpan * (idx + 0.5),
      maxW: activeLandCols.length === allLandCols.length
        ? col.defaultMaxW
        : Math.max(120, Math.floor(landColSpan - 20)),
    }));

    // Title: Land Details
    ctx.fillStyle = palette.sectionTitleColor;
    ctx.font = '700 34px "Noto Sans Devanagari", Inter, sans-serif';
    ctx.fillText(backLabels.landDetailsTitle, centerX, s1Y);

    // Table Header (No background, clean text)
    const tableHeaderY = s1Y + landHeaderRelY;
    ctx.fillStyle = palette.tableHeaderColor;
    resolvedLandCols.forEach((col) => {
      drawFittedText(
        ctx,
        col.label,
        col.x,
        tableHeaderY,
        col.maxW,
        headerFontSize,
        '"Noto Sans Devanagari", Inter, sans-serif'
      );
    });

    // Divider line between table header and table body
    const tableDividerY = s1Y + landDividerRelY;
    ctx.strokeStyle = palette.tableDividerColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tableLeft, tableDividerY);
    ctx.lineTo(CARD_WIDTH - tableLeft, tableDividerY);
    ctx.stroke();

    // Table Data Rows
    const startRowY = s1Y + landStartRowRelY;

    landRows.forEach((row, i) => {
      const rY = startRowY + i * rowHeight;
      ctx.fillStyle = palette.tableValueColor;
      resolvedLandCols.forEach((col) => {
        const cellVal = row[col.key];
        if (cellVal) {
          drawFittedText(ctx, cellVal, col.x, rY, col.maxW, valFontSize);
        }
      });
    });

    if (hasBankSection) {
      const separatorY = s1Y + relSeparatorY;

      // Subtle separator line between Land and Bank sections
      ctx.strokeStyle = palette.sectionSeparatorColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(80, separatorY);
      ctx.lineTo(CARD_WIDTH - 80, separatorY);
      ctx.stroke();
    }
  }

  if (hasBankSection) {
    ctx.fillStyle = palette.sectionTitleColor;
    ctx.font = '700 34px "Noto Sans Devanagari", Inter, sans-serif';
    ctx.fillText(backLabels.bankDetailsTitle, centerX, s2Y);

    // Bank Header (No background, clean text)
    const bankHeaderY = s2Y + (!hasLandSection || numRows <= 2 ? 36 : 34);
    ctx.fillStyle = palette.tableHeaderColor;
    resolvedBankCols.forEach((col) => {
      drawFittedText(
        ctx,
        col.label,
        col.x,
        bankHeaderY,
        col.headerMaxW,
        bankHeaderFontSize,
        '"Noto Sans Devanagari", Inter, sans-serif'
      );
    });

    // Divider line between bank header and bank values
    const bankDividerY = bankHeaderY + 12;
    ctx.strokeStyle = palette.tableDividerColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tableLeft, bankDividerY);
    ctx.lineTo(CARD_WIDTH - tableLeft, bankDividerY);
    ctx.stroke();

    // Bank Values row
    const bankValY = bankDividerY + (!hasLandSection || numRows <= 2 ? 28 : 25);
    ctx.fillStyle = palette.tableValueColor;

    resolvedBankCols.forEach((col) => {
      if (col.isBankName && col.wrappedBank) {
        col.wrappedBank.lines.forEach((line, idx) => {
          drawFittedText(
            ctx,
            line,
            col.x,
            bankValY + idx * col.wrappedBank!.lineH,
            col.valMaxW,
            col.wrappedBank!.fontSize,
            '"Noto Sans Devanagari", Inter, sans-serif'
          );
        });
      } else {
        drawFittedText(ctx, col.value, col.x, bankValY, col.valMaxW, bankValFontSize);
      }
    });
  }

  ctx.restore();

  if (options?.showSafeZones) {
    drawSafeZonesOverlay(ctx, CARD_WIDTH, CARD_HEIGHT, 'back');
  }

  return canvas;
}

/**
 * Universal wrapper for single side:
 * - 'front' -> Front side canvas
 * - 'back' -> Back side canvas
 */
export async function generateCardCanvas(
  record: FarmerRecord,
  side: 'front' | 'back' = 'front',
  templateId?: string,
  options?: CardRenderOptions
): Promise<HTMLCanvasElement> {
  return side === 'back'
    ? generateBackCardCanvas(record, templateId, options)
    : generateFrontCardCanvas(record, templateId, options);
}

/**
 * Combines pre-rendered Front and Back card canvases side-by-side on a unified canvas.
 */
export function combineCardCanvases(
  frontCanvas: HTMLCanvasElement,
  backCanvas: HTMLCanvasElement
): HTMLCanvasElement {
  const gap = 30;
  const padding = 20;
  const totalW = frontCanvas.width * 2 + gap + padding * 2;
  const totalH = frontCanvas.height + padding * 2;

  const canvas = document.createElement('canvas');
  canvas.width = totalW;
  canvas.height = totalH;

  const ctx = canvas.getContext('2d');
  if (!ctx) return frontCanvas;

  // Background
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, totalW, totalH);

  // Draw Front Side
  ctx.drawImage(frontCanvas, padding, padding);

  // Draw Back Side
  ctx.drawImage(backCanvas, padding + frontCanvas.width + gap, padding);

  return canvas;
}

/**
 * Generates both Front and Back cards side-by-side on a single unified canvas:
 * Ideal for quick 1-click preview and combined PNG export!
 */
export async function generateBothCardsCanvas(
  record: FarmerRecord,
  templateId?: string,
  options?: CardRenderOptions
): Promise<HTMLCanvasElement> {
  const [frontCanvas, backCanvas] = await Promise.all([
    generateFrontCardCanvas(record, templateId, options),
    generateBackCardCanvas(record, templateId, options),
  ]);

  return combineCardCanvases(frontCanvas, backCanvas);
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  centerY: number,
  tracking: number,
  mode: 'fill' | 'stroke'
): void {
  const chars = Array.from(text);
  if (chars.length === 0) return;

  const charWidths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    charWidths.reduce((sum, w) => sum + w, 0) + tracking * Math.max(0, chars.length - 1);

  let x = centerX - totalWidth / 2;
  for (let i = 0; i < chars.length; i++) {
    if (mode === 'stroke') {
      ctx.strokeText(chars[i], x, centerY);
    } else {
      ctx.fillText(chars[i], x, centerY);
    }
    x += charWidths[i] + tracking;
  }
}

/**
 * Returns a copy of a rendered card canvas with a subtle, balanced diagonal "PREVIEW"
 * watermark baked into the pixels so preview images cannot be copied cleanly while
 * keeping all card details clearly legible.
 */
export function createWatermarkedPreviewCanvas(
  sourceCanvas: HTMLCanvasElement,
  label = 'PREVIEW',
  subLabel = 'cardstudio.vedamit.com'
): HTMLCanvasElement {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;

  const ctx = canvas.getContext('2d');
  if (!ctx) return sourceCanvas;

  ctx.drawImage(sourceCanvas, 0, 0);

  ctx.save();
  roundRect(ctx, 2, 2, w - 4, h - 4, 20);
  ctx.clip();

  const angle = (-24 * Math.PI) / 180;
  const fontSize = Math.max(24, Math.round(Math.min(w, h) * 0.062));
  const tracking = Math.max(5, Math.round(fontSize * 0.22));
  const fontSpec = `700 ${fontSize}px Inter, system-ui, -apple-system, sans-serif`;
  const subFontSize = Math.max(13, Math.round(fontSize * 0.42));
  const subFontSpec = `700 ${subFontSize}px Inter, system-ui, -apple-system, sans-serif`;

  const stepX = Math.round(w * 0.40);
  const stepY = Math.round(h * 0.32);
  const span = Math.hypot(w, h) * 0.72;
  const lineExtent = span + stepX;

  ctx.save();
  ctx.font = subFontSpec;
  const subLabelWidth = subLabel ? ctx.measureText(subLabel).width : 0;
  ctx.restore();

  const urlGapHalf = subLabelWidth > 0 ? subLabelWidth / 2 + 14 : 0;
  const urlStepX = Math.max(Math.round(w * 0.56), Math.round(subLabelWidth + 240));

  const getLineUrlCenters = (lineIdx: number): number[] => {
    if (!subLabel || subLabelWidth <= 0) return [];
    const offset = (lineIdx % 2) * (urlStepX / 2);
    const centers: number[] = [];
    for (let x = -lineExtent - urlStepX; x <= lineExtent + urlStepX; x += urlStepX) {
      const cx = x + offset;
      if (cx + urlGapHalf > -lineExtent && cx - urlGapHalf < lineExtent) {
        centers.push(cx);
      }
    }
    return centers;
  };

  const configureGridContext = (targetCtx: CanvasRenderingContext2D) => {
    targetCtx.translate(w / 2, h / 2);
    targetCtx.rotate(angle);
    targetCtx.font = fontSpec;
    targetCtx.textBaseline = 'middle';
    targetCtx.textAlign = 'left';
    targetCtx.lineJoin = 'round';
  };

  const drawSegmentedLine = (
    targetCtx: CanvasRenderingContext2D,
    lineY: number,
    lineIdx: number,
    lineColor: string,
    lineWidth: number,
    drawSubLabel: (cx: number) => void
  ) => {
    const centers = getLineUrlCenters(lineIdx);
    targetCtx.strokeStyle = lineColor;
    targetCtx.lineWidth = lineWidth;

    let cursor = -lineExtent;
    for (const cx of centers) {
      const segEnd = Math.min(lineExtent, cx - urlGapHalf);
      if (segEnd > cursor) {
        targetCtx.beginPath();
        targetCtx.moveTo(cursor, lineY);
        targetCtx.lineTo(segEnd, lineY);
        targetCtx.stroke();
      }
      if (cx >= -lineExtent && cx <= lineExtent) {
        drawSubLabel(cx);
      }
      cursor = Math.max(cursor, cx + urlGapHalf);
    }

    if (cursor < lineExtent) {
      targetCtx.beginPath();
      targetCtx.moveTo(cursor, lineY);
      targetCtx.lineTo(lineExtent, lineY);
      targetCtx.stroke();
    }
  };

  // 1. Soft white halo under-layer on main canvas for legibility on dark regions
  ctx.save();
  configureGridContext(ctx);

  const drawHaloUrl = (cx: number, lineY: number) => {
    if (!subLabel) return;
    ctx.save();
    ctx.font = subFontSpec;
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.lineWidth = 3.2;
    ctx.strokeText(subLabel, cx, lineY);
    ctx.restore();
  };

  let rowIdx = 0;
  let lineIdx = 0;
  const firstLineY = -span - stepY / 2;
  drawSegmentedLine(ctx, firstLineY, lineIdx++, 'rgba(255, 255, 255, 0.30)', 7.0, (cx) =>
    drawHaloUrl(cx, firstLineY)
  );
  for (let y = -span; y <= span; y += stepY) {
    const rowOffset = (rowIdx % 2) * (stepX / 2);
    for (let x = -span - stepX / 2; x <= span + stepX / 2; x += stepX) {
      const cx = x + rowOffset;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.lineWidth = 6.5;
      drawTrackedText(ctx, label, cx, y, tracking, 'stroke');
    }
    const nextLineY = y + stepY / 2;
    drawSegmentedLine(ctx, nextLineY, lineIdx++, 'rgba(255, 255, 255, 0.30)', 7.0, (cx) =>
      drawHaloUrl(cx, nextLineY)
    );
    rowIdx += 1;
  }
  ctx.restore();

  // 2. Thicker wording with red outline rendered on an offscreen layer and composited uniformly
  const textOverlay = document.createElement('canvas');
  textOverlay.width = w;
  textOverlay.height = h;
  const tctx = textOverlay.getContext('2d');
  if (tctx) {
    configureGridContext(tctx);

    let textRowIdx = 0;
    for (let y = -span; y <= span; y += stepY) {
      const rowOffset = (textRowIdx % 2) * (stepX / 2);
      for (let x = -span - stepX / 2; x <= span + stepX / 2; x += stepX) {
        const cx = x + rowOffset;
        tctx.strokeStyle = '#dc2626';
        tctx.lineWidth = 4.6;
        drawTrackedText(tctx, label, cx, y, tracking, 'stroke');

        tctx.strokeStyle = '#0f172a';
        tctx.fillStyle = '#0f172a';
        tctx.lineWidth = 1.4;
        drawTrackedText(tctx, label, cx, y, tracking, 'stroke');
        drawTrackedText(tctx, label, cx, y, tracking, 'fill');
      }
      textRowIdx += 1;
    }

    ctx.save();
    ctx.globalAlpha = 0.38;
    ctx.drawImage(textOverlay, 0, 0);
    ctx.restore();
  }

  // 3. Thicker continuous red lines with inline URL woven cleanly between wording rows
  ctx.save();
  configureGridContext(ctx);
  const drawInlineUrl = (cx: number, lineY: number) => {
    if (!subLabel) return;
    ctx.save();
    ctx.font = subFontSpec;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(185, 28, 28, 0.50)';
    ctx.fillText(subLabel, cx, lineY);
    ctx.restore();
  };

  let redLineIdx = 0;
  drawSegmentedLine(ctx, firstLineY, redLineIdx++, 'rgba(220, 38, 38, 0.38)', 4.5, (cx) =>
    drawInlineUrl(cx, firstLineY)
  );
  for (let y = -span; y <= span; y += stepY) {
    const nextLineY = y + stepY / 2;
    drawSegmentedLine(ctx, nextLineY, redLineIdx++, 'rgba(220, 38, 38, 0.38)', 4.5, (cx) =>
      drawInlineUrl(cx, nextLineY)
    );
  }
  ctx.restore();

  ctx.restore();
  return canvas;
}

function getCustomerFileBaseName(farmerName?: string): string {
  const cleaned = (farmerName || '')
    .trim()
    .replace(/[^\p{L}\p{M}\p{N}_\- ]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || 'Farmer';
}

function sanitizeCardFileName(farmerName?: string): string {
  const cleaned = (farmerName || '')
    .trim()
    .replace(/[^\p{L}\p{M}\p{N}_-]+/gu, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || 'farmer';
}

function normalizeImageFormat(format: CardImageFormat = 'png'): {
  ext: CardImageFormat;
  mimeType: 'image/png' | 'image/jpeg';
} {
  const lower = format.toLowerCase();
  if (lower === 'jpg') return { ext: 'jpg', mimeType: 'image/jpeg' };
  if (lower === 'jpeg') return { ext: 'jpeg', mimeType: 'image/jpeg' };
  return { ext: 'png', mimeType: 'image/png' };
}

function canvasToImageBlob(
  canvas: HTMLCanvasElement,
  mimeType: 'image/png' | 'image/jpeg',
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
          return;
        }
        try {
          const dataUrl = canvas.toDataURL(mimeType, quality);
          const [header, base64] = dataUrl.split(',');
          const mimeMatch = header.match(/data:([^;]+)/);
          const resolvedMime = mimeMatch ? mimeMatch[1] : mimeType;
          const binary = atob(base64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
          }
          resolve(new Blob([bytes], { type: resolvedMime }));
        } catch (err) {
          reject(err);
        }
      },
      mimeType,
      quality
    );
  });
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}

async function resolveCardSideImages(
  record: FarmerRecord,
  sides: CardPrintSides = 'both',
  templateId?: string,
  options?: CardPrintOptions
): Promise<Array<{ label: string; dataUrl: string }>> {
  const needsFront = sides === 'front' || sides === 'both';
  const needsBack = sides === 'back' || sides === 'both';

  const cachedFront = options?.preRendered?.frontDataUrl;
  const cachedBack = options?.preRendered?.backDataUrl;

  const [frontCanvas, backCanvas] = await Promise.all([
    needsFront && !cachedFront ? generateFrontCardCanvas(record, templateId, options) : Promise.resolve(null),
    needsBack && !cachedBack ? generateBackCardCanvas(record, templateId, options) : Promise.resolve(null),
  ]);

  const pages: Array<{ label: string; dataUrl: string }> = [];
  if (needsFront) {
    const dataUrl = cachedFront || frontCanvas?.toDataURL('image/png', 1.0);
    if (dataUrl) pages.push({ label: 'Front Side', dataUrl });
  }
  if (needsBack) {
    const dataUrl = cachedBack || backCanvas?.toDataURL('image/png', 1.0);
    if (dataUrl) pages.push({ label: 'Back Side', dataUrl });
  }

  return pages;
}

/**
 * Downloads the card image(s) in PNG, JPG, or JPEG format.
 * When side is 'both', Front and Back are downloaded separately as two distinct image files
 * named using the customer's name rather than combined onto a single page.
 */
export async function downloadCardAsImage(
  record: FarmerRecord,
  side: 'front' | 'back' | 'both' = 'both',
  format: CardImageFormat = 'png',
  filename?: string,
  templateId?: string,
  options?: CardRenderOptions
): Promise<void> {
  const { ext, mimeType } = normalizeImageFormat(format);
  const quality = mimeType === 'image/jpeg' ? 0.95 : undefined;
  const customerName = getCustomerFileBaseName(record.farmer_name);

  const needsFront = side === 'front' || side === 'both';
  const needsBack = side === 'back' || side === 'both';

  const [frontCanvas, backCanvas] = await Promise.all([
    needsFront ? generateFrontCardCanvas(record, templateId, options) : Promise.resolve(null),
    needsBack ? generateBackCardCanvas(record, templateId, options) : Promise.resolve(null),
  ]);

  const tasks: Array<{ canvas: HTMLCanvasElement; targetName: string }> = [];
  if (frontCanvas) {
    const targetName =
      side === 'front' && filename
        ? filename
        : `${customerName} - Front.${ext}`;
    tasks.push({ canvas: frontCanvas, targetName });
  }
  if (backCanvas) {
    const targetName =
      side === 'back' && filename
        ? filename
        : `${customerName} - Back.${ext}`;
    tasks.push({ canvas: backCanvas, targetName });
  }

  const downloads = await Promise.all(
    tasks.map(async ({ canvas, targetName }) => ({
      blob: await canvasToImageBlob(canvas, mimeType, quality),
      targetName,
    }))
  );

  for (let i = 0; i < downloads.length; i++) {
    if (i > 0) {
      await new Promise((resolve) => window.setTimeout(resolve, 250));
    }
    triggerBlobDownload(downloads[i].blob, downloads[i].targetName);
  }
}

/**
 * Downloads the card as a PNG image (wrapper around downloadCardAsImage):
 * side: 'front' | 'back' | 'both'
 */
export async function downloadCardAsPng(
  record: FarmerRecord,
  side: 'front' | 'back' | 'both' = 'front',
  filename?: string,
  templateId?: string,
  options?: CardRenderOptions
): Promise<void> {
  await downloadCardAsImage(record, side, 'png', filename, templateId, options);
}

/**
 * Creates a CR80 card-size PDF (85.6 mm x 54 mm) for Front, Back, or Both sides.
 */
export async function createCardPdf(
  record: FarmerRecord,
  templateId?: string,
  options?: CardPrintOptions
): Promise<jsPDF> {
  const sides = options?.sides ?? 'both';
  const pages = await resolveCardSideImages(record, sides, templateId, options);
  if (pages.length === 0) {
    throw new Error('No card pages available to export.');
  }

  // Standard CR80 landscape card size in mm
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [CR80_WIDTH_MM, CR80_HEIGHT_MM],
  });

  pages.forEach((page, index) => {
    if (index > 0) {
      pdf.addPage([CR80_WIDTH_MM, CR80_HEIGHT_MM], 'landscape');
    }
    pdf.addImage(page.dataUrl, 'PNG', 0, 0, CR80_WIDTH_MM, CR80_HEIGHT_MM);
  });

  return pdf;
}

/**
 * Generates an A4 Printable Sheet PDF for Front, Back, or Both sides with cut guidelines.
 * Perfect for standard desktop paper and PVC printer sheets.
 */
export async function createPrintSheetPdf(
  record: FarmerRecord,
  templateId?: string,
  options?: CardPrintOptions
): Promise<jsPDF> {
  const sides = options?.sides ?? 'both';
  const pages = await resolveCardSideImages(record, sides, templateId, options);
  if (pages.length === 0) {
    throw new Error('No card pages available to export.');
  }

  // Standard A4 portrait (210 x 297 mm)
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const cardW = CR80_WIDTH_MM;
  const cardH = CR80_HEIGHT_MM;
  const gap = 10;
  const totalW = pages.length * cardW + (pages.length - 1) * gap;
  const startX = (210 - totalW) / 2; // Center horizontally
  const startY = 40;

  // Header title on A4 sheet
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(16);
  pdf.setTextColor(21, 128, 61);
  pdf.text('Card Studio - Farmer Summary Card Print Sheet', 105, 22, { align: 'center' });

  const headerParts = [
    normalizeFieldValue(record.farmer_name)
      ? `Farmer: ${normalizeFieldValue(record.farmer_name)}`
      : '',
    normalizeFieldValue(record.farmer_id)
      ? `ID: ${normalizeFieldValue(record.farmer_id)}`
      : '',
  ].filter(Boolean);
  if (headerParts.length > 0) {
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.setTextColor(100, 116, 139);
    pdf.text(headerParts.join('  |  '), 105, 29, { align: 'center' });
  }

  pages.forEach((page, index) => {
    const x = startX + index * (cardW + gap);
    pdf.addImage(page.dataUrl, 'PNG', x, startY, cardW, cardH);
    pdf.setFontSize(9);
    pdf.text(page.label.toUpperCase(), x + cardW / 2, startY + cardH + 6, { align: 'center' });
  });

  // Fold / Cut instruction
  pdf.setFontSize(8);
  pdf.setTextColor(148, 163, 184);
  const cutNote =
    pages.length > 1
      ? 'Cut along the card borders and fold/laminate together.'
      : 'Cut along the card borders.';
  pdf.text(cutNote, 105, startY + cardH + 16, { align: 'center' });

  return pdf;
}

export function getCardPdfFilename(
  record: FarmerRecord,
  sides: CardPrintSides = 'both'
): string {
  const cleanName = sanitizeCardFileName(record.farmer_name);
  return sides === 'both'
    ? `${cleanName}_id_card_2sided.pdf`
    : `${cleanName}_id_card_${sides}.pdf`;
}

/**
 * Downloads the CR80 PDF (Front, Back, or 2-page Front & Back).
 */
export async function downloadCardAsPdf(
  record: FarmerRecord,
  filename?: string,
  templateId?: string,
  options?: CardPrintOptions
): Promise<void> {
  const defaultFilename = getCardPdfFilename(record, options?.sides ?? 'both');
  const pdf = await createCardPdf(record, templateId, options);
  pdf.save(filename || defaultFilename);
}

/**
 * Downloads the A4 printable sheet PDF (Front, Back, or Both sides).
 */
export async function downloadCardPrintSheetPdf(
  record: FarmerRecord,
  filename?: string,
  templateId?: string,
  options?: CardPrintOptions
): Promise<void> {
  const sides = options?.sides ?? 'both';
  const cleanName = sanitizeCardFileName(record.farmer_name);
  const defaultFilename =
    sides === 'both'
      ? `${cleanName}_id_card_print_sheet.pdf`
      : `${cleanName}_id_card_${sides}_print_sheet.pdf`;
  const pdf = await createPrintSheetPdf(record, templateId, options);
  pdf.save(filename || defaultFilename);
}

const PVC_PRINT_IFRAME_ID = 'pvc-card-print-iframe';

/**
 * Opens the browser's Print dialog formatted directly for CR80 PVC printers (85.6 mm x 54 mm).
 * Supports printing Front only, Back only, or Both sides (2 pages).
 */
export async function printCardForPvc(
  record: FarmerRecord,
  templateId?: string,
  options?: CardPrintOptions
): Promise<void> {
  const sides = options?.sides ?? 'both';
  const pages = await resolveCardSideImages(record, sides, templateId, options);
  if (pages.length === 0) {
    throw new Error('No card pages available to print.');
  }

  const existingIframe = document.getElementById(PVC_PRINT_IFRAME_ID);
  if (existingIframe) {
    existingIframe.remove();
  }

  const iframe = document.createElement('iframe');
  iframe.id = PVC_PRINT_IFRAME_ID;
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '1px';
  iframe.style.height = '1px';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument;
  const win = iframe.contentWindow;
  if (!doc || !win) {
    iframe.remove();
    throw new Error('Print frame is unavailable.');
  }

  const printStyles = `
    @page {
      size: ${CR80_WIDTH_MM}mm ${CR80_HEIGHT_MM}mm;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      width: ${CR80_WIDTH_MM}mm;
      margin: 0;
      padding: 0;
      background: #ffffff;
      font-size: 0;
      line-height: 0;
    }
    .pvc-page {
      width: ${CR80_WIDTH_MM}mm;
      height: 53.95mm;
      overflow: hidden;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .pvc-page + .pvc-page {
      page-break-before: always;
      break-before: page;
    }
    .pvc-page img {
      display: block;
      width: ${CR80_WIDTH_MM}mm;
      height: ${CR80_HEIGHT_MM}mm;
      object-fit: fill;
    }
  `;

  doc.open();
  doc.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>${printStyles}</style></head><body></body></html>`);
  doc.close();

  const titleLabel = (record.farmer_name || 'Farmer').trim() || 'Farmer';
  doc.title = `${titleLabel} - PVC Card (CR80)`;

  const imageReadyPromises = pages.map((page) => {
    const wrapper = doc.createElement('div');
    wrapper.className = 'pvc-page';

    const img = doc.createElement('img');
    img.alt = page.label;

    const ready = new Promise<void>((resolve) => {
      let settled = false;
      const done = async () => {
        if (settled) return;
        settled = true;
        if (typeof img.decode === 'function') {
          try {
            await img.decode();
          } catch {
            // Image is already loaded; ignore decode error
          }
        }
        resolve();
      };
      img.onload = () => {
        void done();
      };
      img.onerror = () => {
        settled = true;
        resolve();
      };
      img.src = page.dataUrl;
      if (img.complete) {
        void done();
      }
    });

    wrapper.appendChild(img);
    doc.body.appendChild(wrapper);
    return ready;
  });

  await Promise.all(imageReadyPromises);

  // Yield one frame so layout settles before triggering print
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

  const cleanup = () => {
    window.setTimeout(() => {
      iframe.remove();
    }, 1000);
  };
  win.addEventListener('afterprint', cleanup, { once: true });
  window.setTimeout(() => {
    if (document.body.contains(iframe)) {
      iframe.remove();
    }
  }, 120000);

  win.focus();
  win.print();
}

// ==========================================
// UTILITY HELPERS
// ==========================================

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    // Only set crossOrigin for remote http(s) URLs (e.g. remote photos)
    // to avoid CORS issues on local assets or data URLs
    if (src.startsWith('http://') || src.startsWith('https://')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = e => reject(e);
    img.src = src;
  });
}

interface ContentBounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Accurately detects the active photo content boundaries by trimming any blank,
 * transparent, or white scanned paper margins on all 4 sides (top, bottom, left, right),
 * and cleanly isolates the subject from any detached dark table lines or signatures below a blank gap.
 */
function detectContentBounds(img: HTMLImageElement): ContentBounds {
  const naturalW = img.naturalWidth || img.width || 100;
  const naturalH = img.naturalHeight || img.height || 100;

  try {
    const sw = 160;
    const sh = Math.max(1, Math.round((naturalH / naturalW) * sw));

    const canvas = document.createElement('canvas');
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return { x: 0, y: 0, w: naturalW, h: naturalH };

    ctx.drawImage(img, 0, 0, sw, sh);
    const imgData = ctx.getImageData(0, 0, sw, sh);
    const data = imgData.data;

    // Helper: is a pixel blank/white/transparent paper background?
    const isBlank = (x: number, y: number) => {
      const idx = (y * sw + x) * 4;
      const a = data[idx + 3];
      if (a < 35) return true;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const gray = (r * 299 + g * 587 + b * 114) / 1000;
      return gray >= 235;
    };

    const centerX = Math.floor(sw / 2);
    const sampleW = Math.max(8, Math.floor(sw * 0.15));
    const cx1 = Math.max(0, centerX - sampleW);
    const cx2 = Math.min(sw - 1, centerX + sampleW);
    const cSpan = cx2 - cx1 + 1;

    // 1. Locate subject top along central axis
    let topRow = 0;
    for (let y = 0; y < Math.floor(sh * 0.40); y++) {
      let count = 0;
      for (let x = cx1; x <= cx2; x++) {
        if (!isBlank(x, y)) count++;
      }
      if (count >= Math.max(2, Math.floor(cSpan * 0.10))) {
        topRow = y;
        break;
      }
    }

    // 2. Locate subject bottom along central axis
    // If a blank gap (>= 4 rows) appears below the shirt, stop immediately
    // so any detached table borders or dark lines below the gap are cleanly excluded!
    let bottomRow = sh - 1;
    let lastContentY = topRow + 30;
    let blankRowStreak = 0;
    for (let y = topRow + 30; y < sh; y++) {
      let count = 0;
      for (let x = cx1; x <= cx2; x++) {
        if (!isBlank(x, y)) count++;
      }
      if (count < Math.max(2, Math.floor(cSpan * 0.05))) {
        blankRowStreak++;
        if (blankRowStreak >= 4 && lastContentY > topRow + 35) {
          bottomRow = lastContentY;
          break;
        }
      } else {
        blankRowStreak = 0;
        lastContentY = y;
      }
    }
    if (blankRowStreak < 4) {
      bottomRow = lastContentY;
    }

    // 3. Scan outwards horizontally from centerX strictly within [yStart..yEnd]
    const yStart = Math.min(bottomRow, topRow + 10);
    const yEnd = Math.max(topRow, bottomRow - 10);
    const vSpan = Math.max(1, yEnd - yStart + 1);

    // Left edge: scan leftwards from centerX
    let leftCol = 0;
    let blankColStreak = 0;
    let lastGoodX = centerX;
    for (let x = centerX; x >= 0; x--) {
      let count = 0;
      for (let y = yStart; y <= yEnd; y++) {
        if (!isBlank(x, y)) count++;
      }
      if (count < Math.max(2, Math.floor(vSpan * 0.10))) {
        blankColStreak++;
        if (blankColStreak >= 3) {
          leftCol = lastGoodX;
          break;
        }
      } else {
        blankColStreak = 0;
        lastGoodX = x;
      }
    }
    if (blankColStreak < 3) leftCol = lastGoodX;

    // Right edge: scan rightwards from centerX
    let rightCol = sw - 1;
    blankColStreak = 0;
    lastGoodX = centerX;
    for (let x = centerX; x < sw; x++) {
      let count = 0;
      for (let y = yStart; y <= yEnd; y++) {
        if (!isBlank(x, y)) count++;
      }
      if (count < Math.max(2, Math.floor(vSpan * 0.10))) {
        blankColStreak++;
        if (blankColStreak >= 3) {
          rightCol = lastGoodX;
          break;
        }
      } else {
        blankColStreak = 0;
        lastGoodX = x;
      }
    }
    if (blankColStreak < 3) rightCol = lastGoodX;

    const scaleX = naturalW / sw;
    const scaleY = naturalH / sh;

    const cropX = Math.max(0, Math.round(leftCol * scaleX));
    const cropY = Math.max(0, Math.round(topRow * scaleY));
    const cropW = Math.min(naturalW - cropX, Math.round((rightCol - leftCol + 1) * scaleX));
    const cropH = Math.min(naturalH - cropY, Math.round((bottomRow - topRow + 1) * scaleY));

    // Safety fallback: if detected box is unreasonably small, fallback to full image
    if (cropW < naturalW * 0.4 || cropH < naturalH * 0.4) {
      return { x: 0, y: 0, w: naturalW, h: naturalH };
    }

    return { x: cropX, y: cropY, w: cropW, h: cropH };
  } catch {
    return { x: 0, y: 0, w: naturalW, h: naturalH };
  }
}

function formatGender(gender?: string, language: Language = 'mr'): string {
  if (!gender || !gender.trim()) return '';
  const g = gender.trim().toLowerCase();
  const labels = getTranslations(language).cardCanvas.gender;
  if (g === 'male' || g === 'm' || g === 'पुरुष') return labels.male;
  if (g === 'female' || g === 'f' || g === 'स्त्री') return labels.female;
  if (g === 'transgender' || g === 'other' || g === 'इतर' || g === 'तृतीयपंथी') return labels.transgender;
  return gender.trim();
}

function formatAadhaar(aadhaar?: string): string {
  if (!aadhaar || !aadhaar.trim()) return '';
  const digits = aadhaar.replace(/\s+/g, '');
  if (digits.length === 12) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 8)} ${digits.slice(8, 12)}`;
  }
  return aadhaar.trim();
}

function wrapTextToLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  if (!text || !text.trim()) return [];

  const paragraphs = text.split(/\r?\n/);
  const resultLines: string[] = [];

  for (const paragraph of paragraphs) {
    const trimmed = paragraph.trim();
    if (!trimmed) continue;

    const words = trimmed.split(/\s+/);
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        currentLine = candidate;
      } else {
        if (currentLine) {
          resultLines.push(currentLine);
          currentLine = '';
        }

        if (ctx.measureText(word).width > maxWidth) {
          let partial = '';
          for (let i = 0; i < word.length; i++) {
            const char = word[i];
            if (ctx.measureText(partial + char).width <= maxWidth) {
              partial += char;
            } else {
              resultLines.push(partial);
              partial = char;
            }
          }
          currentLine = partial;
        } else {
          currentLine = word;
        }
      }
    }

    if (currentLine) {
      resultLines.push(currentLine);
    }
  }

  return resultLines;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number | { tl?: number; tr?: number; bl?: number; br?: number }
) {
  let r = { tl: 0, tr: 0, bl: 0, br: 0 };
  if (typeof radius === 'number') {
    r = { tl: radius, tr: radius, bl: radius, br: radius };
  } else {
    r = { ...r, ...radius };
  }

  ctx.beginPath();
  ctx.moveTo(x + r.tl, y);
  ctx.lineTo(x + w - r.tr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r.tr);
  ctx.lineTo(x + w, y + h - r.br);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r.br, y + h);
  ctx.lineTo(x + r.bl, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r.bl);
  ctx.lineTo(x, y + r.tl);
  ctx.quadraticCurveTo(x, y, x + r.tl, y);
  ctx.closePath();
}
