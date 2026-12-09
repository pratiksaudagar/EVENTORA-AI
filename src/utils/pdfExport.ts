import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  AgentExchangeRecord,
  DevilsAdvocateOutput,
  EventInput,
  MastermindOutput,
  WorkhorseOutput,
} from '../types/event.ts';
import {
  calculateBudgetSummary,
  computeRiskMetrics,
  detectScheduleConflicts,
  formatDisplayTime,
  formatINRPlain,
} from './eventMetrics.ts';

export interface ExportReportParams {
  eventInput: EventInput;
  strategy: MastermindOutput | null;
  execution: WorkhorseOutput | null;
  audit: DevilsAdvocateOutput | null;
  exchangeLog: AgentExchangeRecord[];
  runtimeMode: 'live' | 'demo';
}

// Brand Palette — Event-Poster Inspired (Pink, Sunshine Yellow, Soft Cream, Dark Plum)
const C = {
  primaryPink: [244, 166, 193] as [number, number, number],   // #F4A6C1
  deepPink: [232, 93, 145] as [number, number, number],       // #E85D91
  berryPink: [200, 62, 116] as [number, number, number],      // #C83E74
  softPink: [252, 232, 240] as [number, number, number],      // #FCE8F0
  yellow: [255, 216, 77] as [number, number, number],         // #FFD84D
  warmYellow: [255, 244, 204] as [number, number, number],    // #FFF4CC
  amber: [180, 118, 0] as [number, number, number],           // #B47600
  cream: [255, 248, 232] as [number, number, number],         // #FFF8E8
  creamBorder: [239, 226, 202] as [number, number, number],   // #EFE2CA
  white: [255, 255, 255] as [number, number, number],         // #FFFFFF
  darkText: [48, 37, 43] as [number, number, number],         // #30252B
  bodyText: [76, 61, 69] as [number, number, number],         // #4C3D45
  mutedText: [110, 91, 101] as [number, number, number],      // #6E5B65
  greenBg: [236, 253, 245] as [number, number, number],       // #ECFDF5
  greenText: [21, 128, 61] as [number, number, number],       // #15803D
  redBg: [255, 241, 242] as [number, number, number],         // #FFF1F2
  redText: [190, 18, 60] as [number, number, number],         // #BE123C
};

/**
 * Normalizes typography so jsPDF's standard Helvetica font renders crisp,
 * readable glyphs with zero broken Unicode characters (such as rupee signs or arrows).
 */
function cleanText(value: string | number | undefined | null): string {
  if (value === undefined || value === null) return '';
  return String(value)
    .replace(/₹/g, 'INR ')
    .replace(/→/g, ' -> ')
    .replace(/←/g, ' <- ')
    .replace(/[—–]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[•·]/g, ' - ')
    .replace(/…/g, '...')
    .replace(/[^\x20-\x7E\n\r\t\u00A0-\u00FF]/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function formatReadableDate(rawDate: string): string {
  const trimmed = cleanText(rawDate);
  if (!trimmed) return 'Date TBD';
  const parsed = new Date(`${trimmed}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return trimmed;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function drawFourPointStar(
  doc: jsPDF,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  color: [number, number, number]
): void {
  doc.setFillColor(...color);
  // Draw two intersecting slender triangles / diamonds forming a crisp 4-point sparkle
  doc.triangle(cx, cy - outerR, cx - innerR, cy, cx + innerR, cy, 'F');
  doc.triangle(cx, cy + outerR, cx - innerR, cy, cx + innerR, cy, 'F');
  doc.triangle(cx - outerR, cy, cx, cy - innerR, cx, cy + innerR, 'F');
  doc.triangle(cx + outerR, cy, cx, cy - innerR, cx, cy + innerR, 'F');
}

function drawEventoraLogoBadge(doc: jsPDF, x: number, y: number, size: number): void {
  // Sunshine Yellow rounded square badge
  doc.setFillColor(...C.yellow);
  doc.roundedRect(x, y, size, size, size * 0.24, size * 0.24, 'F');

  // Inner subtle cream ring
  const cx = x + size / 2;
  const cy = y + size / 2;
  doc.setDrawColor(...C.deepPink);
  doc.setLineWidth(1.4);
  doc.circle(cx, cy, size * 0.34, 'S');

  // Three collaborating AI agent nodes forming a triangle
  const r = size * 0.24;
  const n1 = { x: cx, y: cy - r };
  const n2 = { x: cx - r * 0.88, y: cy + r * 0.65 };
  const n3 = { x: cx + r * 0.88, y: cy + r * 0.65 };

  doc.setDrawColor(...C.darkText);
  doc.setLineWidth(1.1);
  doc.line(n1.x, n1.y, n2.x, n2.y);
  doc.line(n2.x, n2.y, n3.x, n3.y);
  doc.line(n3.x, n3.y, n1.x, n1.y);

  // Agent nodes
  doc.setFillColor(...C.deepPink);
  doc.circle(n1.x, n1.y, size * 0.085, 'F');
  doc.setFillColor(...C.darkText);
  doc.circle(n2.x, n2.y, size * 0.085, 'F');
  doc.setFillColor(...C.berryPink);
  doc.circle(n3.x, n3.y, size * 0.085, 'F');

  // Center sparkle
  drawFourPointStar(doc, cx, cy + size * 0.03, size * 0.13, size * 0.045, C.white);
}

function drawCoverMetadataIcon(
  doc: jsPDF,
  kind: 'calendar' | 'pin' | 'guests' | 'budget',
  x: number,
  y: number
): void {
  // Soft tinted circular badge
  const bg = kind === 'calendar' || kind === 'guests' ? C.softPink : C.warmYellow;
  const fg = kind === 'calendar' || kind === 'guests' ? C.deepPink : C.amber;

  doc.setFillColor(...bg);
  doc.circle(x + 11, y + 11, 11, 'F');

  doc.setDrawColor(...fg);
  doc.setFillColor(...fg);
  doc.setLineWidth(1.2);

  const cx = x + 11;
  const cy = y + 11;

  if (kind === 'calendar') {
    doc.roundedRect(cx - 5, cy - 4, 10, 9, 1.5, 1.5, 'S');
    doc.line(cx - 5, cy - 1, cx + 5, cy - 1);
    doc.line(cx - 2.5, cy - 6, cx - 2.5, cy - 3.5);
    doc.line(cx + 2.5, cy - 6, cx + 2.5, cy - 3.5);
    doc.circle(cx - 2, cy + 2, 0.9, 'F');
    doc.circle(cx + 2, cy + 2, 0.9, 'F');
  } else if (kind === 'pin') {
    doc.circle(cx, cy - 1.5, 3.6, 'S');
    doc.circle(cx, cy - 1.5, 1.3, 'F');
    doc.triangle(cx - 3.2, cy + 0.5, cx + 3.2, cy + 0.5, cx, cy + 5.8, 'F');
  } else if (kind === 'guests') {
    doc.circle(cx - 2.2, cy - 2.5, 2.2, 'F');
    doc.circle(cx + 2.6, cy - 1.8, 1.7, 'F');
    doc.roundedRect(cx - 5.4, cy + 0.8, 6.4, 3.8, 1.8, 1.8, 'F');
    doc.roundedRect(cx + 0.4, cy + 1.4, 4.6, 3.2, 1.4, 1.4, 'F');
  } else {
    doc.roundedRect(cx - 5.5, cy - 3.8, 11, 7.6, 1.6, 1.6, 'S');
    doc.circle(cx, cy, 2, 'S');
    doc.line(cx - 3.5, cy - 1.8, cx - 3.5, cy + 1.8);
    doc.line(cx + 3.5, cy - 1.8, cx + 3.5, cy + 1.8);
  }
}

function drawCoverPage(
  doc: jsPDF,
  params: ExportReportParams,
  budgetSummary: ReturnType<typeof calculateBudgetSummary> | null,
  riskMetrics: ReturnType<typeof computeRiskMetrics> | null
): void {
  const { eventInput, audit, runtimeMode } = params;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 42;
  const contentWidth = pageWidth - margin * 2;

  // 1. Full Soft Cream Background
  doc.setFillColor(...C.cream);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  // Subtle decorative bottom-left cream/pink corner halo
  doc.setFillColor(...C.softPink);
  doc.circle(46, pageHeight - 135, 95, 'F');
  doc.setFillColor(...C.cream);
  doc.circle(46, pageHeight - 135, 62, 'F');

  // 2. Top Poster Hero Band (Deep Pink with layered geometric shapes & event art)
  const heroHeight = 222;
  doc.setFillColor(...C.deepPink);
  doc.rect(0, 0, pageWidth, heroHeight, 'F');

  // Layered modern poster shapes inside hero right side
  doc.setFillColor(...C.berryPink);
  doc.circle(pageWidth - 36, 44, 148, 'F');

  doc.setFillColor(...C.primaryPink);
  doc.circle(pageWidth - 68, 138, 102, 'F');

  doc.setFillColor(...C.yellow);
  doc.circle(pageWidth - 28, 186, 56, 'F');

  // Subtle concentric poster ring outlines
  doc.setDrawColor(255, 248, 232);
  doc.setLineWidth(0.9);
  doc.circle(pageWidth - 68, 138, 86, 'S');

  // Creative Event Illustrations (upper right poster artwork zone)
  // A. Festive Bunting / Pennant Garland
  doc.setDrawColor(...C.cream);
  doc.setLineWidth(1.2);
  doc.line(348, 24, 578, 56);
  const pennantColors: [number, number, number][] = [C.yellow, C.cream, C.softPink, C.yellow, C.cream];
  for (let i = 0; i < 5; i++) {
    const t0 = i / 5;
    const t1 = (i + 0.82) / 5;
    const x1 = 358 + t0 * 210;
    const y1 = 25.5 + t0 * 30;
    const x2 = 358 + t1 * 210;
    const y2 = 25.5 + t1 * 30;
    const mx = (x1 + x2) / 2 - 2;
    const my = (y1 + y2) / 2 + 22;
    doc.setFillColor(...pennantColors[i]);
    doc.triangle(x1, y1, x2, y2, mx, my, 'F');
  }

  // B. Stylized Event Calendar & Sparkle Emblem Card (floating poster motif)
  const calX = 374;
  const calY = 96;
  doc.setFillColor(...C.white);
  doc.roundedRect(calX, calY, 64, 68, 8, 8, 'F');
  doc.setFillColor(...C.yellow);
  doc.roundedRect(calX, calY, 64, 18, 8, 8, 'F');
  doc.rect(calX, calY + 10, 64, 8, 'F');
  // Calendar rings
  doc.setFillColor(...C.darkText);
  doc.roundedRect(calX + 14, calY - 5, 5, 11, 2, 2, 'F');
  doc.roundedRect(calX + 45, calY - 5, 5, 11, 2, 2, 'F');
  // Calendar date dots + highlight star
  for (let r = 0; r < 3; r++) {
    for (let col = 0; col < 4; col++) {
      const dx = calX + 13 + col * 12.5;
      const dy = calY + 30 + r * 12;
      if (r === 1 && col === 2) {
        doc.setFillColor(...C.deepPink);
        doc.circle(dx, dy, 4.2, 'F');
      } else {
        doc.setFillColor(...C.primaryPink);
        doc.circle(dx, dy, 2.3, 'F');
      }
    }
  }

  // C. Floating Celebration Balloons (vector ellipses + gloss + strings)
  const balloons: Array<{ x: number; y: number; rx: number; ry: number; color: [number, number, number] }> = [
    { x: 472, y: 112, rx: 17, ry: 21, color: C.yellow },
    { x: 516, y: 94, rx: 15, ry: 19, color: C.cream },
    { x: 500, y: 136, rx: 14, ry: 17, color: C.softPink },
  ];
  balloons.forEach((b) => {
    doc.setDrawColor(...C.white);
    doc.setLineWidth(1);
    doc.line(b.x, b.y + b.ry, b.x - 4, b.y + b.ry + 28);
    doc.setFillColor(...b.color);
    doc.ellipse(b.x, b.y, b.rx, b.ry, 'F');
    // Glossy specular highlight
    doc.setFillColor(...C.white);
    doc.ellipse(b.x - b.rx * 0.34, b.y - b.ry * 0.32, b.rx * 0.16, b.ry * 0.24, 'F');
    // Knot
    doc.setFillColor(...b.color);
    doc.triangle(b.x - 3, b.y + b.ry + 2, b.x + 3, b.y + b.ry + 2, b.x, b.y + b.ry - 1, 'F');
  });

  // D. Geometric 4-Point Celebration Sparkles & Confetti Dots
  drawFourPointStar(doc, 350, 88, 9, 2.6, C.yellow);
  drawFourPointStar(doc, 444, 72, 7, 2.1, C.cream);
  drawFourPointStar(doc, 554, 146, 8, 2.4, C.white);
  drawFourPointStar(doc, 434, 186, 6.5, 1.9, C.yellow);

  // Confetti dots
  doc.setFillColor(...C.yellow);
  doc.circle(336, 146, 3.2, 'F');
  doc.circle(458, 178, 2.8, 'F');
  doc.setFillColor(...C.cream);
  doc.circle(362, 180, 2.5, 'F');
  doc.circle(548, 86, 3, 'F');
  doc.setFillColor(...C.softPink);
  doc.circle(406, 66, 2.6, 'F');

  // Clean hero bottom trim & Sunshine Yellow accent ribbon
  doc.setFillColor(...C.cream);
  doc.rect(0, heroHeight, pageWidth, 16, 'F');
  doc.setFillColor(...C.yellow);
  doc.rect(0, heroHeight - 6, pageWidth, 6, 'F');
  doc.setFillColor(...C.primaryPink);
  doc.rect(0, heroHeight, pageWidth * 0.38, 3, 'F');

  // 3. EVENTORA AI Branding & Logo Lockup (Top Left inside Hero)
  drawEventoraLogoBadge(doc, margin, 42, 48);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(23);
  doc.setTextColor(...C.white);
  doc.text('EVENTORA AI', margin + 60, 65);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...C.warmYellow);
  doc.text('INTELLIGENT MULTI-AGENT EVENT PLANNER', margin + 60, 81);

  // Clean descriptive tagline inside left hero
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(...C.cream);
  const heroBlurb = doc.splitTextToSize(
    'Strategically planned, operationally scheduled, and independently risk-audited by three collaborating AI agents.',
    272
  );
  doc.text(heroBlurb, margin, 126);

  // Event Category Badge inside Hero Bottom-Left
  const catText = `${cleanText(eventInput.eventType).toUpperCase()} EDITION`;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  const catW = Math.min(220, doc.getTextWidth(catText) + 24);
  doc.setFillColor(...C.yellow);
  doc.roundedRect(margin, 174, catW, 22, 11, 11, 'F');
  doc.setTextColor(...C.darkText);
  doc.text(catText, margin + 12, 188);

  // 4. Main Cover Title & Subtitle Section
  const titleStartY = 264;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...C.berryPink);
  doc.text('OFFICIAL EXECUTIVE DOSSIER', margin, titleStartY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(30);
  doc.setTextColor(...C.darkText);
  doc.text('EVENT PLAN &', margin, titleStartY + 38);
  doc.setTextColor(...C.deepPink);
  doc.text('MANAGEMENT REPORT', margin, titleStartY + 73);

  // Sunshine Yellow editorial underline
  doc.setFillColor(...C.yellow);
  doc.roundedRect(margin, titleStartY + 86, 96, 5, 2.5, 2.5, 'F');
  doc.setFillColor(...C.primaryPink);
  doc.roundedRect(margin + 104, titleStartY + 86, 26, 5, 2.5, 2.5, 'F');

  // Subtitle
  doc.setFont('helvetica', 'bolditalic');
  doc.setFontSize(14);
  doc.setTextColor(...C.bodyText);
  doc.text('Plan Smarter. Celebrate Better.', margin, titleStartY + 112);

  // 5. Featured Event Spotlight Card (Actual User Event Data)
  const cardY = 400;
  const cardH = 220;

  // Soft shadow backdrop
  doc.setFillColor(242, 226, 232);
  doc.roundedRect(margin + 3, cardY + 4, contentWidth, cardH, 14, 14, 'F');

  // White main card
  doc.setFillColor(...C.white);
  doc.setDrawColor(...C.primaryPink);
  doc.setLineWidth(1.2);
  doc.roundedRect(margin, cardY, contentWidth, cardH, 14, 14, 'FD');

  // Left Deep Pink vertical accent bar
  doc.setFillColor(...C.deepPink);
  doc.roundedRect(margin, cardY, 8, cardH, 4, 4, 'F');
  doc.rect(margin + 4, cardY, 4, cardH, 'F');

  const cardInnerX = margin + 24;
  const cardInnerW = contentWidth - 40;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...C.berryPink);
  doc.text('PREPARED FOR EVENT', cardInnerX, cardY + 24);

  // Dynamic Event Name (scales smoothly for long names)
  const cleanName = cleanText(eventInput.eventName) || 'Untitled Event';
  const nameFontSize = cleanName.length > 38 ? 16.5 : cleanName.length > 26 ? 19 : 21.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(nameFontSize);
  doc.setTextColor(...C.darkText);
  const wrappedName = doc.splitTextToSize(cleanName, cardInnerW).slice(0, 2);
  doc.text(wrappedName, cardInnerX, cardY + 46);

  const afterNameY = cardY + 46 + (wrappedName.length - 1) * (nameFontSize + 3);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...C.mutedText);
  const themeLine = `${cleanText(eventInput.eventType)}  |  Theme: ${cleanText(eventInput.eventTheme || 'Modern Celebration')}  |  ${cleanText(eventInput.eventDuration)}`;
  doc.text(doc.splitTextToSize(themeLine, cardInnerW)[0], cardInnerX, afterNameY + 17);

  // Warm cream divider line inside card
  const gridTopY = cardY + 98;
  doc.setDrawColor(...C.creamBorder);
  doc.setLineWidth(1);
  doc.line(cardInnerX, gridTopY - 12, margin + contentWidth - 18, gridTopY - 12);

  // 2x2 Event Details Grid
  const colMidX = cardInnerX + cardInnerW / 2 + 8;
  const colW = cardInnerW / 2 - 36;

  // Row 1 Col 1: Event Date
  drawCoverMetadataIcon(doc, 'calendar', cardInnerX, gridTopY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...C.mutedText);
  doc.text('EVENT DATE', cardInnerX + 30, gridTopY + 8);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...C.darkText);
  doc.text(formatReadableDate(eventInput.eventDate), cardInnerX + 30, gridTopY + 22);

  // Row 1 Col 2: Location
  drawCoverMetadataIcon(doc, 'pin', colMidX, gridTopY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...C.mutedText);
  doc.text('LOCATION', colMidX + 30, gridTopY + 8);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...C.darkText);
  const locLines = doc.splitTextToSize(cleanText(eventInput.eventLocation) || 'Venue TBD', colW).slice(0, 2);
  doc.text(locLines, colMidX + 30, gridTopY + 22);

  // Row 2 Col 1: Expected Guests
  const row2Y = gridTopY + 56;
  drawCoverMetadataIcon(doc, 'guests', cardInnerX, row2Y);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...C.mutedText);
  doc.text('EXPECTED GUESTS', cardInnerX + 30, row2Y + 8);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...C.darkText);
  doc.text(
    `${eventInput.guestCount.toLocaleString('en-IN')} Guests`,
    cardInnerX + 30,
    row2Y + 22
  );

  // Row 2 Col 2: Total Budget
  drawCoverMetadataIcon(doc, 'budget', colMidX, row2Y);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...C.mutedText);
  doc.text('BUDGET CAP', colMidX + 30, row2Y + 8);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...C.darkText);
  doc.text(formatINRPlain(eventInput.totalBudget), colMidX + 30, row2Y + 22);
  if (budgetSummary) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(
      ...(budgetSummary.isOverBudget ? C.redText : C.greenText)
    );
    doc.text(
      `Est. ${formatINRPlain(budgetSummary.estimatedExpenses)} (${budgetSummary.budgetStatus})`,
      colMidX + 30,
      row2Y + 34
    );
  }

  // 6. Three Collaborating AI Agents Showcase Strip
  const agentsY = 644;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...C.mutedText);
  doc.text('COLLABORATING AI AGENT TEAM', margin, agentsY);

  const agentCardGap = 14;
  const agentCardW = (contentWidth - agentCardGap * 2) / 3;
  const agentCardY = agentsY + 8;
  const agentCardH = 74;

  const agentsMeta = [
    {
      name: 'MASTERMIND',
      role: 'Strategic Planner',
      desc: 'Event vision, priorities & roadmap',
      bg: C.softPink,
      accent: C.deepPink,
    },
    {
      name: 'WORKHORSE',
      role: 'Execution Manager',
      desc: 'Timeline, budget split & tasks',
      bg: C.warmYellow,
      accent: C.yellow,
    },
    {
      name: "DEVIL'S ADVOCATE",
      role: 'Quality & Risk Auditor',
      desc: 'Conflict checks & risk controls',
      bg: C.white,
      accent: C.darkText,
    },
  ];

  agentsMeta.forEach((ag, idx) => {
    const ax = margin + idx * (agentCardW + agentCardGap);
    doc.setFillColor(...ag.bg);
    doc.setDrawColor(...C.creamBorder);
    doc.setLineWidth(0.9);
    doc.roundedRect(ax, agentCardY, agentCardW, agentCardH, 10, 10, 'FD');

    // Top color bar
    doc.setFillColor(...ag.accent);
    doc.roundedRect(ax, agentCardY, agentCardW, 6, 3, 3, 'F');
    doc.rect(ax, agentCardY + 3, agentCardW, 3, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...C.darkText);
    doc.text(ag.name, ax + 11, agentCardY + 24);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(...C.berryPink);
    doc.text(ag.role, ax + 11, agentCardY + 37);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...C.mutedText);
    const dLines = doc.splitTextToSize(ag.desc, agentCardW - 22);
    doc.text(dLines, ax + 11, agentCardY + 50);
  });

  // 7. Cover Page Bottom Footer Band
  const footerY = pageHeight - 86;
  doc.setFillColor(...C.softPink);
  doc.rect(0, footerY, pageWidth, 86, 'F');
  doc.setFillColor(...C.yellow);
  doc.rect(0, footerY, pageWidth, 3.5, 'F');

  // Subtle decorative star on right of footer
  drawFourPointStar(doc, pageWidth - 26, footerY + 20, 6, 1.8, C.primaryPink);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...C.darkText);
  doc.text('Prepared by: EVENTORA AI - Three AI Agents', margin, footerY + 34);

  const generatedDate = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const engineLabel =
    runtimeMode === 'live'
      ? 'Live Multi-Agent Engine'
      : 'Demo Multi-Agent Simulation';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...C.mutedText);
  doc.text(
    `Generated on ${generatedDate}  |  ${engineLabel}`,
    margin,
    footerY + 51
  );

  // Verdict badge on bottom-right of cover
  const statusText = audit ? cleanText(audit.approvalStatus) : 'Plan Drafted';
  const riskLabel = riskMetrics ? `Risk Score: ${riskMetrics.score}/100` : '';
  const isApproved = audit?.approvalStatus === 'Approved';
  const pillBg = isApproved ? C.greenBg : C.warmYellow;
  const pillText = isApproved ? C.greenText : C.amber;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  const pillW = Math.max(124, doc.getTextWidth(`Status: ${statusText}`) + 22);
  const pillX = pageWidth - margin - pillW;

  doc.setFillColor(...pillBg);
  doc.setDrawColor(...pillText);
  doc.setLineWidth(0.8);
  doc.roundedRect(pillX, footerY + 21, pillW, 22, 11, 11, 'FD');
  doc.setTextColor(...pillText);
  doc.text(`Status: ${statusText}`, pillX + pillW / 2, footerY + 35, {
    align: 'center',
  });

  if (riskLabel) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...C.mutedText);
    doc.text(riskLabel, pageWidth - margin, footerY + 56, { align: 'right' });
  }
}

function drawRunningHeadersAndFooters(doc: jsPDF, eventName: string): void {
  const totalPages = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 42;
  const shortEventName =
    eventName.length > 42 ? `${eventName.slice(0, 39)}...` : eventName;

  for (let pageNum = 2; pageNum <= totalPages; pageNum++) {
    doc.setPage(pageNum);

    // Top brand accent strip (Pink + Sunshine Yellow)
    doc.setFillColor(...C.deepPink);
    doc.rect(0, 0, pageWidth * 0.72, 4, 'F');
    doc.setFillColor(...C.yellow);
    doc.rect(pageWidth * 0.72, 0, pageWidth * 0.28, 4, 'F');

    // Subtle cream header bar background
    doc.setFillColor(...C.cream);
    doc.rect(0, 4, pageWidth, 38, 'F');

    // Header Left: Mini brand mark + Event Name
    doc.setFillColor(...C.yellow);
    doc.roundedRect(margin, 15, 14, 14, 3.5, 3.5, 'F');
    doc.setFillColor(...C.deepPink);
    doc.circle(margin + 7, 22, 3.2, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...C.darkText);
    doc.text('EVENTORA AI', margin + 20, 25);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...C.mutedText);
    doc.text(`  |  ${shortEventName}`, margin + 84, 25);

    // Header Right: Document title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...C.berryPink);
    doc.text('EVENT PLAN & MANAGEMENT REPORT', pageWidth - margin, 25, {
      align: 'right',
    });

    // Header bottom rule
    doc.setDrawColor(...C.creamBorder);
    doc.setLineWidth(0.9);
    doc.line(margin, 42, pageWidth - margin, 42);

    // Footer top rule
    const footerLineY = pageHeight - 36;
    doc.setDrawColor(...C.creamBorder);
    doc.setLineWidth(0.9);
    doc.line(margin, footerLineY, pageWidth - margin, footerLineY);

    // Footer Left
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(...C.mutedText);
    doc.text(
      'Prepared by EVENTORA AI - Three AI Agents  |  Plan Smarter. Celebrate Better.',
      margin,
      pageHeight - 20
    );

    // Footer Right: Page Number Pill
    const pageLabel = `Page ${pageNum} of ${totalPages}`;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    const labelW = doc.getTextWidth(pageLabel) + 16;
    doc.setFillColor(...C.softPink);
    doc.roundedRect(
      pageWidth - margin - labelW,
      pageHeight - 30,
      labelW,
      15,
      7.5,
      7.5,
      'F'
    );
    doc.setTextColor(...C.berryPink);
    doc.text(pageLabel, pageWidth - margin - labelW / 2, pageHeight - 20, {
      align: 'center',
    });
  }
}

export function buildEventReportPDF(params: ExportReportParams): jsPDF {
  const { eventInput, strategy, execution, audit, exchangeLog } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 42;
  const contentWidth = pageWidth - margin * 2;
  const contentTopY = 62;
  const contentBottomLimit = pageHeight - 54;

  const budgetSummary = execution
    ? calculateBudgetSummary(
        eventInput.totalBudget,
        execution.budget,
        eventInput.guestCount
      )
    : null;
  const conflicts = execution ? detectScheduleConflicts(execution.timeline) : [];
  const riskMetrics =
    audit && budgetSummary
      ? computeRiskMetrics(audit.risks, budgetSummary, conflicts)
      : null;

  // =========================================================================
  // PAGE 1: SPECIALLY DESIGNED FRONT COVER PAGE
  // =========================================================================
  drawCoverPage(doc, params, budgetSummary, riskMetrics);

  // =========================================================================
  // PAGES 2+: EXECUTIVE REPORT CONTENT (6 CLEAR SECTIONS)
  // =========================================================================
  doc.addPage();
  let cursorY = contentTopY;

  const ensureSpace = (needed: number) => {
    if (cursorY + needed > contentBottomLimit) {
      doc.addPage();
      cursorY = contentTopY;
    }
  };

  const getLastTableY = (): number => {
    const tableRef = (doc as unknown as { lastAutoTable?: { finalY?: number } })
      .lastAutoTable;
    return tableRef?.finalY ?? cursorY;
  };

  const addSectionHeader = (
    numberLabel: string,
    title: string,
    subtitle?: string
  ) => {
    ensureSpace(subtitle ? 56 : 42);

    // Number badge in Sunshine Yellow
    doc.setFillColor(...C.yellow);
    doc.roundedRect(margin, cursorY - 12, 26, 20, 6, 6, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...C.darkText);
    doc.text(numberLabel, margin + 13, cursorY + 1.5, { align: 'center' });

    // Section Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...C.darkText);
    doc.text(title, margin + 34, cursorY + 2);

    // Pink accent rule under title
    doc.setDrawColor(...C.deepPink);
    doc.setLineWidth(1.5);
    doc.line(margin, cursorY + 12, pageWidth - margin, cursorY + 12);

    cursorY += 22;

    if (subtitle) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.8);
      doc.setTextColor(...C.mutedText);
      doc.text(cleanText(subtitle), margin, cursorY);
      cursorY += 14;
    }
  };

  const addCalloutBox = (
    label: string,
    body: string,
    bgColor: [number, number, number],
    accentColor: [number, number, number]
  ) => {
    const sanitizedBody = cleanText(body);
    if (!sanitizedBody) return;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.2);
    const lines = doc.splitTextToSize(sanitizedBody, contentWidth - 28);
    const boxHeight = 26 + lines.length * 13 + 8;
    ensureSpace(boxHeight + 10);

    doc.setFillColor(...bgColor);
    doc.setDrawColor(...C.creamBorder);
    doc.setLineWidth(0.7);
    doc.roundedRect(margin, cursorY, contentWidth, boxHeight, 8, 8, 'FD');

    doc.setFillColor(...accentColor);
    doc.roundedRect(margin, cursorY, 5, boxHeight, 2.5, 2.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(...accentColor);
    doc.text(cleanText(label).toUpperCase(), margin + 14, cursorY + 15);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.2);
    doc.setTextColor(...C.darkText);
    doc.text(lines, margin + 14, cursorY + 29);

    cursorY += boxHeight + 14;
  };

  const baseTableMargin = {
    top: contentTopY,
    bottom: 52,
    left: margin,
    right: margin,
  };

  // -------------------------------------------------------------------------
  // SECTION 1: EVENT OVERVIEW
  // -------------------------------------------------------------------------
  addSectionHeader(
    '01',
    'Event Overview',
    'Core event profile, key financial metrics, and strategic objectives.'
  );

  // 4-Metric KPI Strip
  ensureSpace(64);
  const kpiGap = 10;
  const kpiW = (contentWidth - kpiGap * 3) / 4;
  const kpiCards = [
    {
      label: 'TOTAL BUDGET',
      value: formatINRPlain(eventInput.totalBudget),
      sub: 'Approved cap',
      bg: C.cream,
      accent: C.deepPink,
    },
    {
      label: 'ESTIMATED COST',
      value: budgetSummary
        ? formatINRPlain(budgetSummary.estimatedExpenses)
        : 'Pending',
      sub: budgetSummary ? budgetSummary.budgetStatus : 'Not calculated',
      bg: budgetSummary?.isOverBudget ? C.redBg : C.softPink,
      accent: budgetSummary?.isOverBudget ? C.redText : C.berryPink,
    },
    {
      label: 'EXPECTED GUESTS',
      value: `${eventInput.guestCount.toLocaleString('en-IN')}`,
      sub: budgetSummary
        ? `${formatINRPlain(budgetSummary.costPerGuest)} / guest`
        : 'Attendee target',
      bg: C.warmYellow,
      accent: C.amber,
    },
    {
      label: 'AUDIT VERDICT',
      value: audit ? cleanText(audit.approvalStatus) : 'Draft',
      sub: riskMetrics
        ? `Risk: ${riskMetrics.score}/100 (${riskMetrics.band})`
        : 'Awaiting audit',
      bg: audit?.approvalStatus === 'Approved' ? C.greenBg : C.cream,
      accent: audit?.approvalStatus === 'Approved' ? C.greenText : C.darkText,
    },
  ];

  kpiCards.forEach((kpi, idx) => {
    const kx = margin + idx * (kpiW + kpiGap);
    doc.setFillColor(...kpi.bg);
    doc.setDrawColor(...C.creamBorder);
    doc.setLineWidth(0.7);
    doc.roundedRect(kx, cursorY, kpiW, 54, 8, 8, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...C.mutedText);
    doc.text(kpi.label, kx + 10, cursorY + 14);

    doc.setFont('helvetica', 'bold');
    const valSize = kpi.value.length > 14 ? 9.2 : 11;
    doc.setFontSize(valSize);
    doc.setTextColor(...kpi.accent);
    doc.text(kpi.value, kx + 10, cursorY + 30);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...C.bodyText);
    doc.text(doc.splitTextToSize(kpi.sub, kpiW - 18)[0], kx + 10, cursorY + 44);
  });
  cursorY += 68;

  if (strategy?.executiveSummary) {
    addCalloutBox(
      'Strategic Summary (Mastermind)',
      strategy.executiveSummary,
      C.softPink,
      C.deepPink
    );
  }

  // Event Details Specification Table
  const overviewRows: string[][] = [
    ['Event Name', cleanText(eventInput.eventName), 'Event Type', cleanText(eventInput.eventType)],
    [
      'Event Date',
      formatReadableDate(eventInput.eventDate),
      'Duration',
      cleanText(eventInput.eventDuration),
    ],
    [
      'Venue / Location',
      cleanText(eventInput.eventLocation),
      'Expected Guests',
      `${eventInput.guestCount.toLocaleString('en-IN')} attendees`,
    ],
    [
      'Event Theme',
      cleanText(eventInput.eventTheme || 'Modern Celebration'),
      'Remaining Buffer',
      budgetSummary
        ? budgetSummary.isOverBudget
          ? `Overrun by ${formatINRPlain(budgetSummary.overrunAmount)}`
          : formatINRPlain(budgetSummary.remainingBalance)
        : 'N/A',
    ],
  ];

  if (eventInput.additionalRequirements?.trim()) {
    overviewRows.push([
      'Special Notes',
      cleanText(eventInput.additionalRequirements),
      'Schedule Health',
      conflicts.length === 0
        ? 'Conflict-Free'
        : `${conflicts.length} conflict(s) flagged`,
    ]);
  }

  autoTable(doc, {
    startY: cursorY,
    margin: baseTableMargin,
    head: [['Detail', 'Specification', 'Detail', 'Specification']],
    body: overviewRows,
    theme: 'grid',
    headStyles: {
      fillColor: C.darkText,
      textColor: C.white,
      fontSize: 8.5,
      fontStyle: 'bold',
      cellPadding: 6,
    },
    bodyStyles: {
      fontSize: 8.3,
      textColor: C.darkText,
      cellPadding: 6,
      lineColor: C.creamBorder,
      lineWidth: 0.5,
    },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: C.cream, cellWidth: 84 },
      1: { cellWidth: 168 },
      2: { fontStyle: 'bold', fillColor: C.cream, cellWidth: 86 },
      3: { cellWidth: 'auto' },
    },
  });
  cursorY = getLastTableY() + 16;

  // Key Objectives & Arrangements (concise two-column table)
  if (
    strategy &&
    (strategy.strategicObjectives.length > 0 ||
      strategy.recommendedArrangements.length > 0)
  ) {
    const maxLen = Math.max(
      strategy.strategicObjectives.length,
      strategy.recommendedArrangements.length
    );
    const stratPairs: string[][] = [];
    for (let i = 0; i < maxLen; i++) {
      stratPairs.push([
        strategy.strategicObjectives[i]
          ? `${i + 1}. ${cleanText(strategy.strategicObjectives[i])}`
          : '',
        strategy.recommendedArrangements[i]
          ? `${i + 1}. ${cleanText(strategy.recommendedArrangements[i])}`
          : '',
      ]);
    }
    autoTable(doc, {
      startY: cursorY,
      margin: baseTableMargin,
      head: [['Key Strategic Objectives', 'Recommended Event Arrangements']],
      body: stratPairs,
      theme: 'grid',
      headStyles: {
        fillColor: C.deepPink,
        textColor: C.white,
        fontSize: 8.5,
        fontStyle: 'bold',
        cellPadding: 6,
      },
      bodyStyles: {
        fontSize: 8.2,
        textColor: C.bodyText,
        cellPadding: 6,
        lineColor: C.creamBorder,
      },
      alternateRowStyles: { fillColor: C.cream },
    });
    cursorY = getLastTableY() + 22;
  }

  // -------------------------------------------------------------------------
  // SECTION 2: BUDGET BREAKDOWN
  // -------------------------------------------------------------------------
  addSectionHeader(
    '02',
    'Budget Breakdown',
    'Category-wise financial allocation, estimated expenditure, and variance analysis.'
  );

  if (strategy?.budgetGuidance) {
    addCalloutBox(
      'Budget Allocation Strategy',
      strategy.budgetGuidance,
      C.warmYellow,
      C.amber
    );
  }

  if (execution && execution.budget.length > 0 && budgetSummary) {
    // Visual Vector Budget Distribution Bar Chart (top categories with spend > 0)
    const activeCats = execution.budget.filter((b) => b.estimated > 0 || b.allocated > 0);
    if (activeCats.length > 0) {
      const chartH = 26 + activeCats.length * 16 + 10;
      ensureSpace(chartH + 10);

      doc.setFillColor(...C.cream);
      doc.setDrawColor(...C.creamBorder);
      doc.setLineWidth(0.7);
      doc.roundedRect(margin, cursorY, contentWidth, chartH, 8, 8, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.2);
      doc.setTextColor(...C.darkText);
      doc.text('ESTIMATED SPEND DISTRIBUTION', margin + 12, cursorY + 15);

      const maxVal = Math.max(
        1,
        ...activeCats.map((b) => Math.max(b.estimated, b.allocated))
      );
      const barStartX = margin + 132;
      const maxBarW = contentWidth - 224;
      const totalEst = Math.max(1, budgetSummary.estimatedExpenses);

      activeCats.forEach((item, idx) => {
        const rowY = cursorY + 30 + idx * 16;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.8);
        doc.setTextColor(...C.darkText);
        doc.text(cleanText(item.category), margin + 12, rowY);

        // Track
        doc.setFillColor(...C.white);
        doc.roundedRect(barStartX, rowY - 7, maxBarW, 8, 3, 3, 'F');

        // Fill bar alternating Deep Pink & Sunshine Yellow
        const ratio = Math.min(1, item.estimated / maxVal);
        const barW = Math.max(4, ratio * maxBarW);
        doc.setFillColor(...(idx % 2 === 0 ? C.deepPink : C.yellow));
        doc.roundedRect(barStartX, rowY - 7, barW, 8, 3, 3, 'F');

        // Right value & percentage
        const pct = Math.round((item.estimated / totalEst) * 100);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.6);
        doc.setTextColor(...C.mutedText);
        doc.text(
          `${formatINRPlain(item.estimated)} (${pct}%)`,
          pageWidth - margin - 10,
          rowY,
          { align: 'right' }
        );
      });

      cursorY += chartH + 14;
    }

    // Budget Table
    const totalEstSafe = Math.max(1, budgetSummary.estimatedExpenses);
    const budgetBody = [
      ...execution.budget.map((b) => {
        const variance = b.allocated - b.estimated;
        const share = `${Math.round((b.estimated / totalEstSafe) * 100)}%`;
        return [
          cleanText(b.category),
          formatINRPlain(b.allocated),
          formatINRPlain(b.estimated),
          variance >= 0
            ? `+${formatINRPlain(variance)}`
            : formatINRPlain(variance),
          share,
          cleanText(b.notes),
        ];
      }),
      [
        'TOTAL',
        formatINRPlain(budgetSummary.allocatedBudget),
        formatINRPlain(budgetSummary.estimatedExpenses),
        budgetSummary.isOverBudget
          ? `Overrun ${formatINRPlain(budgetSummary.overrunAmount)}`
          : `Saved ${formatINRPlain(budgetSummary.remainingBalance)}`,
        '100%',
        `Budget Cap: ${formatINRPlain(eventInput.totalBudget)}`,
      ],
    ];

    autoTable(doc, {
      startY: cursorY,
      margin: baseTableMargin,
      head: [['Category', 'Allocated', 'Estimated', 'Variance', 'Share', 'Notes']],
      body: budgetBody,
      theme: 'grid',
      headStyles: {
        fillColor: C.darkText,
        textColor: C.yellow,
        fontSize: 8.3,
        fontStyle: 'bold',
        cellPadding: 6,
      },
      bodyStyles: {
        fontSize: 8,
        textColor: C.darkText,
        cellPadding: 5.5,
        lineColor: C.creamBorder,
      },
      alternateRowStyles: { fillColor: C.cream },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 90 },
        1: { halign: 'right', cellWidth: 68 },
        2: { halign: 'right', fontStyle: 'bold', cellWidth: 68 },
        3: { halign: 'right', cellWidth: 74 },
        4: { halign: 'center', cellWidth: 38 },
        5: { cellWidth: 'auto' },
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.row.index === budgetBody.length - 1) {
          data.cell.styles.fillColor = C.softPink;
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.textColor = C.darkText;
        }
      },
    });
    cursorY = getLastTableY() + 22;
  }

  // -------------------------------------------------------------------------
  // SECTION 3: EVENT SCHEDULE
  // -------------------------------------------------------------------------
  addSectionHeader(
    '03',
    'Event Schedule',
    'Chronological run-of-show timeline with assigned teams and priorities.'
  );

  if (conflicts.length > 0) {
    addCalloutBox(
      'Schedule Conflict Notice',
      `${conflicts.length} overlapping time window(s) were detected in the current schedule. Review highlighted sessions before event day.`,
      C.redBg,
      C.redText
    );
  }

  if (execution && execution.timeline.length > 0) {
    autoTable(doc, {
      startY: cursorY,
      margin: baseTableMargin,
      head: [['Time Window', 'Activity', 'Responsible Team', 'Priority', 'Status']],
      body: execution.timeline.map((item) => [
        `${formatDisplayTime(item.startTime)} - ${formatDisplayTime(item.endTime)}`,
        cleanText(item.activity),
        cleanText(item.responsibleTeam),
        cleanText(item.priority),
        cleanText(item.status),
      ]),
      theme: 'grid',
      headStyles: {
        fillColor: C.yellow,
        textColor: C.darkText,
        fontSize: 8.5,
        fontStyle: 'bold',
        cellPadding: 6.5,
      },
      bodyStyles: {
        fontSize: 8.2,
        textColor: C.darkText,
        cellPadding: 6,
        lineColor: C.creamBorder,
      },
      alternateRowStyles: { fillColor: C.cream },
      columnStyles: {
        0: { fontStyle: 'bold', textColor: C.berryPink, cellWidth: 106 },
        1: { fontStyle: 'bold', cellWidth: 'auto' },
        2: { cellWidth: 102 },
        3: { halign: 'center', cellWidth: 56 },
        4: { halign: 'center', cellWidth: 66 },
      },
    });
    cursorY = getLastTableY() + 22;
  }

  // -------------------------------------------------------------------------
  // SECTION 4: IMPORTANT TASKS
  // -------------------------------------------------------------------------
  addSectionHeader(
    '04',
    'Important Tasks',
    'Actionable execution checklist and priority milestones for the organizing team.'
  );

  if (execution && execution.tasks.length > 0) {
    const priorityRank: Record<string, number> = { High: 0, Medium: 1, Low: 2 };
    const sortedTasks = [...execution.tasks].sort(
      (a, b) => (priorityRank[a.priority] ?? 3) - (priorityRank[b.priority] ?? 3)
    );

    autoTable(doc, {
      startY: cursorY,
      margin: baseTableMargin,
      head: [['Task', 'Category', 'Owner', 'Due', 'Priority', 'Status']],
      body: sortedTasks.map((t) => [
        cleanText(t.title),
        cleanText(t.category),
        cleanText(t.assignee),
        cleanText(t.dueLabel),
        cleanText(t.priority),
        cleanText(t.status),
      ]),
      theme: 'grid',
      headStyles: {
        fillColor: C.deepPink,
        textColor: C.white,
        fontSize: 8.3,
        fontStyle: 'bold',
        cellPadding: 6,
      },
      bodyStyles: {
        fontSize: 8,
        textColor: C.darkText,
        cellPadding: 5.5,
        lineColor: C.creamBorder,
      },
      alternateRowStyles: { fillColor: C.cream },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 'auto' },
        1: { cellWidth: 72 },
        2: { cellWidth: 84 },
        3: { cellWidth: 60 },
        4: { halign: 'center', fontStyle: 'bold', cellWidth: 52 },
        5: { halign: 'center', cellWidth: 64 },
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 4) {
          const val = String(data.cell.raw);
          if (val === 'High') data.cell.styles.textColor = C.berryPink;
          else if (val === 'Medium') data.cell.styles.textColor = C.amber;
          else data.cell.styles.textColor = C.mutedText;
        }
        if (data.section === 'body' && data.column.index === 5) {
          if (String(data.cell.raw) === 'Completed') {
            data.cell.styles.textColor = C.greenText;
            data.cell.styles.fontStyle = 'bold';
          }
        }
      },
    });
    cursorY = getLastTableY() + 22;
  }

  // -------------------------------------------------------------------------
  // SECTION 5: RISK ANALYSIS
  // -------------------------------------------------------------------------
  addSectionHeader(
    '05',
    'Risk Analysis',
    "Independent quality audit, detected risks, and mitigation plans by Devil's Advocate."
  );

  if (audit) {
    const verdictBg =
      audit.approvalStatus === 'Approved' ? C.greenBg : C.warmYellow;
    const verdictAccent =
      audit.approvalStatus === 'Approved' ? C.greenText : C.amber;

    addCalloutBox(
      `Audit Verdict: ${cleanText(audit.approvalStatus)}${
        riskMetrics
          ? `  |  Risk Score: ${riskMetrics.score}/100 (${riskMetrics.band})`
          : ''
      }`,
      audit.decisionRationale,
      verdictBg,
      verdictAccent
    );

    if (audit.unresolvedIssues.length > 0) {
      addCalloutBox(
        'Open Issues Requiring Organizer Attention',
        audit.unresolvedIssues
          .map((u, i) => `${i + 1}. ${cleanText(u)}`)
          .join('\n'),
        C.redBg,
        C.redText
      );
    }

    if (audit.risks.length > 0) {
      autoTable(doc, {
        startY: cursorY,
        margin: baseTableMargin,
        head: [['Risk Title', 'Category', 'Severity', 'Status', 'Mitigation Plan']],
        body: audit.risks.map((r) => [
          cleanText(r.title),
          cleanText(r.category),
          cleanText(r.severity),
          r.resolved ? 'Handled' : 'Active',
          cleanText(r.recommendedSolution),
        ]),
        theme: 'grid',
        headStyles: {
          fillColor: C.darkText,
          textColor: C.white,
          fontSize: 8.3,
          fontStyle: 'bold',
          cellPadding: 6,
        },
        bodyStyles: {
          fontSize: 8,
          textColor: C.darkText,
          cellPadding: 5.5,
          lineColor: C.creamBorder,
        },
        alternateRowStyles: { fillColor: C.cream },
        columnStyles: {
          0: { fontStyle: 'bold', cellWidth: 116 },
          1: { cellWidth: 66 },
          2: { halign: 'center', fontStyle: 'bold', cellWidth: 52 },
          3: { halign: 'center', cellWidth: 52 },
          4: { cellWidth: 'auto' },
        },
        didParseCell: (data) => {
          if (data.section === 'body' && data.column.index === 2) {
            const sev = String(data.cell.raw);
            if (sev === 'High') data.cell.styles.textColor = C.redText;
            else if (sev === 'Medium') data.cell.styles.textColor = C.amber;
            else data.cell.styles.textColor = C.mutedText;
          }
          if (data.section === 'body' && data.column.index === 3) {
            if (String(data.cell.raw) === 'Handled') {
              data.cell.styles.textColor = C.greenText;
              data.cell.styles.fontStyle = 'bold';
            }
          }
        },
      });
      cursorY = getLastTableY() + 22;
    }
  }

  // -------------------------------------------------------------------------
  // SECTION 6: FINAL RECOMMENDATIONS
  // -------------------------------------------------------------------------
  addSectionHeader(
    '06',
    'Final Recommendations',
    'Prioritized next steps and multi-agent verification sign-off for a seamless event.'
  );

  const recommendations =
    audit && audit.recommendedCorrections.length > 0
      ? audit.recommendedCorrections
      : strategy?.recommendedArrangements ?? [];

  if (recommendations.length > 0) {
    recommendations.forEach((rec, idx) => {
      const text = cleanText(rec);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      const lines = doc.splitTextToSize(text, contentWidth - 46);
      const cardH = Math.max(30, lines.length * 12.5 + 16);
      ensureSpace(cardH + 8);

      const isEven = idx % 2 === 0;
      doc.setFillColor(...(isEven ? C.softPink : C.cream));
      doc.setDrawColor(...(isEven ? C.primaryPink : C.creamBorder));
      doc.setLineWidth(0.7);
      doc.roundedRect(margin, cursorY, contentWidth, cardH, 8, 8, 'FD');

      // Number circle
      doc.setFillColor(...(isEven ? C.deepPink : C.yellow));
      doc.circle(margin + 18, cursorY + cardH / 2, 10, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...(isEven ? C.white : C.darkText));
      doc.text(`0${idx + 1}`.slice(-2), margin + 18, cursorY + cardH / 2 + 3, {
        align: 'center',
      });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(...C.darkText);
      doc.text(lines, margin + 36, cursorY + 17);

      cursorY += cardH + 8;
    });
  }

  // Compact Multi-Agent Sign-Off Card at End of Report
  ensureSpace(74);
  cursorY += 6;
  doc.setFillColor(...C.cream);
  doc.setDrawColor(...C.deepPink);
  doc.setLineWidth(1);
  doc.roundedRect(margin, cursorY, contentWidth, 62, 10, 10, 'FD');

  doc.setFillColor(...C.yellow);
  doc.roundedRect(margin, cursorY, contentWidth, 18, 10, 10, 'F');
  doc.rect(margin, cursorY + 9, contentWidth, 9, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...C.darkText);
  doc.text(
    'MULTI-AGENT VERIFICATION SIGN-OFF',
    margin + 14,
    cursorY + 12
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...C.bodyText);
  const signOffText = `Completed ${Math.max(1, exchangeLog.length)} structured agent handoff(s) across Mastermind (Strategy), Workhorse (Schedule & Budget), and Devil's Advocate (Risk Audit). Final report verified for ${cleanText(eventInput.eventName)}.`;
  const signOffLines = doc.splitTextToSize(signOffText, contentWidth - 28);
  doc.text(signOffLines, margin + 14, cursorY + 34);

  // =========================================================================
  // APPLY PROFESSIONAL RUNNING HEADERS, FOOTERS & PAGE NUMBERS (PAGES 2..N)
  // =========================================================================
  drawRunningHeadersAndFooters(doc, cleanText(eventInput.eventName) || 'Event Plan');

  return doc;
}

export function exportEventReportPDF(params: ExportReportParams): void {
  const doc = buildEventReportPDF(params);
  const safeSlug = cleanText(params.eventInput.eventName)
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 44);
  doc.save(`Eventora_AI_${safeSlug || 'Event'}_Plan_Report.pdf`);
}
