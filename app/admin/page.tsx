'use client';

import { createContext, type FormEvent, type MouseEvent, type ReactNode, useCallback, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import { useConvex, useMutation, useQuery } from 'convex/react';
import { ConvexError } from 'convex/values';
import { api } from '@/convex/_generated/api';
import { type Id } from '@/convex/_generated/dataModel';
import { getEventDisplayName } from '@/lib/event-protocols';
import { sha256 } from '@/lib/sha256';

type Reg = {
  _id: Id<'registrations'>;
  team_name: string;
  college_name: string;
  accommodation_required?: boolean;
  member_1_name: string;
  member_1_college_id: string;
  member_1_email: string;
  member_1_phone?: string;
  member_2_name?: string;
  member_2_college_id?: string;
  member_2_email?: string;
  member_2_phone?: string;
  member_3_name?: string;
  member_3_college_id?: string;
  member_3_email?: string;
  member_3_phone?: string;
  member_4_name?: string;
  member_4_college_id?: string;
  member_4_email?: string;
  member_4_phone?: string;
  technical_event: string[];
  non_technical_event: string[];
  optional_events: string[];
  is_ramco_team?: boolean;
  on_spot?: boolean;
  payment_proof_storage_id?: Id<'_storage'>;
  member_1_id_card_storage_id?: Id<'_storage'>;
  member_2_id_card_storage_id?: Id<'_storage'>;
  member_3_id_card_storage_id?: Id<'_storage'>;
  member_4_id_card_storage_id?: Id<'_storage'>;
  transaction_hash_id?: string;
  team_member_count?: number;
  fee_per_member?: number;
  registration_fee_total?: number;
  payment_verified?: boolean;
  created_at: number;
};

const TECH_EVENTS = ['HACKXPRESS', 'PROJECT EXPO', 'GLITCH HUNTERS'];
// Removed event; shown in the edit form only for older teams that still have it.
const LEGACY_TECH_EVENT = 'Pixel Craft 2050';
const NONTECH_EVENTS = ['MYSTIQUE', 'PIXEL BLEND', 'FRAME FLIX', 'FUN FRENZY'];
const SESSION_KEY = 'nexgen_admin_session';
const ADMIN_DATE_FORMATTER = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Kolkata',
});
const adminSessionListeners = new Set<() => void>();

function requiresPaymentForEvents(technicalEvents: string[], isRamcoTeam?: boolean, onSpot?: boolean) {
  return isRamcoTeam !== true && onSpot !== true;
}

// Admin edits stay lenient so older registrations can still be edited.
function validateEventSelection(technicalEvents: string[], nonTechnicalEvents: string[]) {
  if (technicalEvents.length > 2) return 'A team can have at most 2 technical events.';
  if (new Set(nonTechnicalEvents).size !== nonTechnicalEvents.length) return 'Duplicate non-technical events selected.';
  return null;
}

function getRegistrationReviewStatus(reg: Pick<Reg, 'technical_event' | 'is_ramco_team' | 'on_spot' | 'payment_verified'>) {
  const paymentRequired = requiresPaymentForEvents(reg.technical_event, reg.is_ramco_team, reg.on_spot);
  if (reg.payment_verified === true) {
    return {
      key: 'verified' as const,
      label: 'VERIFIED',
      color: '#12805C',
      bg: '#E3F5EE',
      border: 'rgba(18,128,92,0.25)',
      paymentRequired,
    };
  }

  if (reg.payment_verified === false) {
    return {
      key: 'rejected' as const,
      label: 'REJECTED',
      color: '#C8323C',
      bg: '#FBE9EA',
      border: 'rgba(200,50,60,0.25)',
      paymentRequired,
    };
  }

  return {
    key: 'pending' as const,
    label: 'PENDING',
    color: '#9A5B00',
    bg: 'rgba(255,182,39,0.20)',
    border: 'rgba(255,182,39,0.55)',
    paymentRequired,
  };
}

function getRegistrationMemberCount(reg: Pick<Reg, 'member_1_name' | 'member_2_name' | 'member_3_name' | 'member_4_name'>) {
  return [reg.member_1_name, reg.member_2_name, reg.member_3_name, reg.member_4_name].filter(Boolean).length;
}

// Amount the team should have paid: the saved total, or members x fee for older records without one.
function getExpectedPaymentAmount(reg: Reg) {
  if (typeof reg.registration_fee_total === 'number') return reg.registration_fee_total;
  const feePerMember = reg.is_ramco_team ? 0 : reg.on_spot ? 450 : 400;
  return getRegistrationMemberCount(reg) * feePerMember;
}

function getRegistrationCollegeCategory(reg: Pick<Reg, 'is_ramco_team'>) {
  return reg.is_ramco_team === true
    ? { key: 'internal' as const, label: 'INTERNAL COLLEGE' }
    : { key: 'external' as const, label: 'EXTERNAL COLLEGE' };
}

function getRegistrationModeLabel(reg: Pick<Reg, 'on_spot'>) {
  return reg.on_spot ? 'ON-SPOT' : 'ONLINE';
}

function getRegistrationPaymentLabel(reg: Pick<Reg, 'technical_event' | 'is_ramco_team' | 'on_spot' | 'transaction_hash_id'>) {
  const paymentRequired = requiresPaymentForEvents(reg.technical_event, reg.is_ramco_team, reg.on_spot);
  return reg.on_spot
    ? reg.transaction_hash_id || 'COLLECT ON SPOT'
    : reg.is_ramco_team
      ? 'RIT WAIVED'
      : paymentRequired
        ? reg.transaction_hash_id || '-'
        : 'NOT REQUIRED';
}

function getRegistrationTypeLabel(reg: Pick<Reg, 'technical_event' | 'is_ramco_team' | 'on_spot'>) {
  const paymentRequired = requiresPaymentForEvents(reg.technical_event, reg.is_ramco_team, reg.on_spot);
  return reg.is_ramco_team
    ? 'RIT Waived'
    : reg.on_spot
      ? 'On-Spot (Rs. 450/member)'
      : paymentRequired
        ? 'Other College (Payment Required)'
        : 'Other College (No Payment Required)';
}

function getRegistrationProofEmptyLabel(reg: Pick<Reg, 'technical_event' | 'is_ramco_team' | 'on_spot'>) {
  const paymentRequired = requiresPaymentForEvents(reg.technical_event, reg.is_ramco_team, reg.on_spot);
  return reg.on_spot ? 'ON-SPOT' : reg.is_ramco_team ? 'WAIVED' : paymentRequired ? 'NOT UPLOADED' : 'NOT REQUIRED';
}

function getRegistrationMembers(reg: Pick<Reg,
  'member_1_name' | 'member_1_college_id' | 'member_1_email' | 'member_1_phone' |
  'member_2_name' | 'member_2_college_id' | 'member_2_email' | 'member_2_phone' |
  'member_3_name' | 'member_3_college_id' | 'member_3_email' | 'member_3_phone' |
  'member_4_name' | 'member_4_college_id' | 'member_4_email' | 'member_4_phone'
>) {
  const members = [
    {
      label: 'Member 1',
      name: reg.member_1_name,
      collegeId: reg.member_1_college_id,
      email: reg.member_1_email,
      phone: reg.member_1_phone,
    },
    reg.member_2_name
      ? {
          label: 'Member 2',
          name: reg.member_2_name,
          collegeId: reg.member_2_college_id || '',
          email: reg.member_2_email || '',
          phone: reg.member_2_phone,
        }
      : null,
    reg.member_3_name
      ? {
          label: 'Member 3',
          name: reg.member_3_name,
          collegeId: reg.member_3_college_id || '',
          email: reg.member_3_email || '',
          phone: reg.member_3_phone,
        }
      : null,
    reg.member_4_name
      ? {
          label: 'Member 4',
          name: reg.member_4_name,
          collegeId: reg.member_4_college_id || '',
          email: reg.member_4_email || '',
          phone: reg.member_4_phone,
        }
      : null,
  ];

  return members.filter((member): member is NonNullable<(typeof members)[number]> => member !== null);
}

function normalizePdfText(value: string) {
  return value
    .normalize('NFKD')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function fitPdfCellText(value: string, maxChars: number) {
  const normalized = normalizePdfText(value);
  if (normalized.length <= maxChars) return normalized;
  if (maxChars <= 3) return normalized.slice(0, maxChars);
  return `${normalized.slice(0, maxChars - 3).trimEnd()}...`;
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getAcceptedEventSections(registrations: Reg[]) {
  const preferredEventOrder = [...TECH_EVENTS, ...NONTECH_EVENTS];
  const grouped = new Map<string, Array<{ teamName: string; studentName: string; collegeName: string }>>();

  registrations.forEach((registration) => {
    const selectedEvents = [...registration.technical_event, ...registration.non_technical_event, ...registration.optional_events];
    const members = getRegistrationMembers(registration);

    if (selectedEvents.length === 0) {
      const fallbackEvent = 'NO EVENT ASSIGNED';
      const existingFallback = grouped.get(fallbackEvent) || [];
      members.forEach((member) => {
        existingFallback.push({
          teamName: registration.team_name,
          studentName: member.name,
          collegeName: registration.college_name,
        });
      });
      grouped.set(fallbackEvent, existingFallback);
      return;
    }

    selectedEvents.map(getEventDisplayName).forEach((eventName) => {
      const rows = grouped.get(eventName) || [];
      members.forEach((member) => {
        rows.push({
          teamName: registration.team_name,
          studentName: member.name,
          collegeName: registration.college_name,
        });
      });
      grouped.set(eventName, rows);
    });
  });

  const discoveredEvents = [...grouped.keys()];
  const orderedEvents = [
    ...preferredEventOrder.filter((eventName) => grouped.has(eventName)),
    ...discoveredEvents.filter((eventName) => !preferredEventOrder.includes(eventName)).sort((left, right) => left.localeCompare(right)),
  ];

  return orderedEvents.map((eventName) => ({
    eventName,
    rows: (grouped.get(eventName) || []).map((row, index) => ({
      serial: index + 1,
      ...row,
    })),
  }));
}

async function loadPdfLogoAsset() {
  const response = await fetch('/Collegelogo.png');
  if (!response.ok) {
    throw new Error('Failed to load college logo.');
  }

  const blob = await response.blob();
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Failed to prepare college logo.'));
    };
    reader.onerror = () => reject(new Error('Failed to prepare college logo.'));
    reader.readAsDataURL(blob);
  });

  return {
    dataUrl,
  };
}

function buildAttendanceSheetPageMarkup(
  rows: Array<{ serial: number; teamName: string; studentName: string; collegeName: string }>,
  eventName: string,
  logoDataUrl: string,
  rowsPerPage: number,
  isLastPage: boolean
) {
  const visibleRows = rows.map((row) => ({
    serial: fitPdfCellText(String(row.serial), 4),
    teamName: row.teamName,
    studentName: row.studentName,
    collegeName: row.collegeName,
  }));
  const rowMarkup = visibleRows
    .map((row) => `
      <tr>
        <td class="center">${escapeHtml(row.serial)}</td>
        <td>${escapeHtml(row.teamName)}</td>
        <td>${escapeHtml(row.studentName)}</td>
        <td>${escapeHtml(row.collegeName)}</td>
        <td></td>
      </tr>
    `)
    .join('');

  return `
    <div xmlns="http://www.w3.org/1999/xhtml" class="pdf-page">
      <style>
        * {
          box-sizing: border-box;
        }
        .pdf-page {
          width: 842px;
          height: 595px;
          padding: 0;
          box-sizing: border-box;
          background: #ffffff;
          color: #111827;
          font-family: "Times New Roman", Georgia, serif;
        }
        .page-frame {
          width: 100%;
          height: 100%;
          border: 1px solid #1f2937;
          box-sizing: border-box;
          padding: 9px 10px 8px;
          display: grid;
          grid-template-rows: auto auto auto auto 1fr auto;
          gap: 6px;
          overflow: hidden;
        }
        .header {
          display: grid;
          grid-template-columns: 88px 1fr;
          gap: 10px;
          align-items: center;
        }
        .logo {
          width: 80px;
          height: auto;
          object-fit: contain;
          margin: 0 auto;
        }
        .header-copy {
          text-align: center;
          line-height: 1.04;
        }
        .header-copy h1 {
          margin: 0;
          color: #1e3a8a;
          font-size: 23px;
          font-weight: 700;
          letter-spacing: 0.02em;
        }
        .header-copy .sub-1 {
          margin-top: 2px;
          color: #b91c1c;
          font-size: 11px;
          font-weight: 700;
        }
        .header-copy .sub-2 {
          margin-top: 1px;
          color: #1f2937;
          font-size: 8px;
        }
        .header-copy .sub-3 {
          margin-top: 1px;
          color: #9a3412;
          font-size: 8px;
          font-weight: 700;
        }
        .header-copy .sub-4 {
          margin-top: 2px;
          color: #111827;
          font-size: 13px;
          font-weight: 700;
          letter-spacing: 0.05em;
        }
        .divider {
          height: 1px;
          background: #1f2937;
        }
        .sheet-title {
          text-align: center;
          font-size: 15px;
          font-weight: 700;
          letter-spacing: 0.08em;
        }
        .meta {
          display: flex;
          justify-content: center;
          align-items: center;
          min-height: 20px;
        }
        .meta-event {
          font-size: 13px;
          font-weight: 700;
          text-align: center;
        }
        .table-wrap {
          min-height: 0;
          height: 100%;
          overflow: hidden;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          table-layout: fixed;
          font-size: 10px;
        }
        th, td {
          border: 1px solid #374151;
          padding: 4px 6px;
          vertical-align: middle;
          overflow: hidden;
          line-height: 1.1;
          word-wrap: break-word;
        }
        th {
          background: #e5e7eb;
          text-align: center;
          font-weight: 700;
          font-size: 10px;
          height: 26px;
        }
        td {
          min-height: 22px;
        }
        .center {
          text-align: center;
        }
        .col-sno {
          width: 7%;
        }
        .col-team {
          width: 24%;
        }
        .col-student {
          width: 24%;
        }
        .col-college {
          width: 28%;
        }
        .col-signature {
          width: 17%;
        }
        .footer {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          height: 50px;
          padding: 0 30px 10px 30px;
          font-size: 11px;
          font-weight: 700;
          color: #111827;
        }
      </style>
      <div class="page-frame">
        <div class="header">
          <img class="logo" src="${logoDataUrl}" alt="Ramco Institute of Technology logo" />
          <div class="header-copy">
            <h1>RAMCO INSTITUTE OF TECHNOLOGY</h1>
            <div class="sub-1">Approved by AICTE, New Delhi &amp; Affiliated to Anna University</div>
            <div class="sub-2">NAAC Accredited with 'A+' Grade &amp; An ISO 9001: 2015 Certified Institution</div>
            <div class="sub-3">NBA Accredited UG Programs: CSE, EEE, ECE and MECH</div>
            <div class="sub-4">AN AUTONOMOUS INSTITUTION</div>
          </div>
        </div>
        <div class="divider"></div>
        <div class="sheet-title">ATTENDANCE SHEET</div>
        <div class="meta">
          <div class="meta-event">Event: ${escapeHtml(eventName)}</div>
        </div>
        <div class="table-wrap">
          <table>
            <colgroup>
              <col class="col-sno" />
              <col class="col-team" />
              <col class="col-student" />
              <col class="col-college" />
              <col class="col-signature" />
            </colgroup>
            <thead>
              <tr>
                <th>S.No</th>
                <th>Team Name</th>
                <th>Student Name</th>
                <th>College</th>
                <th>Signature</th>
              </tr>
            </thead>
            <tbody>
              ${rowMarkup}
            </tbody>
          </table>
        </div>
        <div class="footer">
          ${isLastPage ? `
            <span>Student Co-ordinators</span>
            <span>Faculty Co-ordinators</span>
            <span>HOD</span>
          ` : ''}
        </div>
      </div>
    </div>
  `;
}

async function renderAttendancePageImage(markup: string, pageWidth: number, pageHeight: number) {
  const scale = 2;
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${pageWidth}" height="${pageHeight}" viewBox="0 0 ${pageWidth} ${pageHeight}">
      <foreignObject x="0" y="0" width="${pageWidth}" height="${pageHeight}">
        ${markup}
      </foreignObject>
    </svg>
  `;
  const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error('Failed to render attendance page.'));
    element.src = svgUrl;
  });
  const canvas = document.createElement('canvas');
  canvas.width = pageWidth * scale;
  canvas.height = pageHeight * scale;

  const context = canvas.getContext('2d');
  if (!context) throw new Error('Unable to prepare attendance page image.');

  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  return {
    width: canvas.width,
    height: canvas.height,
    dataUrl: canvas.toDataURL('image/jpeg', 0.95),
  };
}

function dataUrlToPdfJpegObject(dataUrl: string, width: number, height: number) {
  const base64 = dataUrl.split(',')[1] || '';
  const binary = atob(base64);
  let hex = '';

  for (let index = 0; index < binary.length; index += 1) {
    hex += binary.charCodeAt(index).toString(16).padStart(2, '0');
  }

  hex += '>';

  return `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter [/ASCIIHexDecode /DCTDecode] /Length ${hex.length} >>\nstream\n${hex}\nendstream`;
}

function buildStatsSheetPageMarkup(
  title: string,
  totalLabel: string,
  stats: {
    total: number;
    totalMembers: number;
    internalCollegeTeams: number;
    internalCollegeMembers: number;
    externalCollegeTeams: number;
    externalCollegeMembers: number;
  },
  eventCounts: Array<{ eventName: string; teamCount: number; participantCount: number }>,
  logoDataUrl: string
) {
  const eventRowsMarkup = eventCounts.map((ev) => `
    <tr>
      <td>${escapeHtml(ev.eventName)}</td>
      <td class="center">${ev.teamCount}</td>
      <td class="center">${ev.participantCount}</td>
    </tr>
  `).join('');

  return `
    <div xmlns="http://www.w3.org/1999/xhtml" class="pdf-page">
      <style>
        * { box-sizing: border-box; }
        .pdf-page {
          width: 842px;
          height: 595px;
          padding: 0;
          background: #ffffff;
          color: #111827;
          font-family: "Times New Roman", Georgia, serif;
        }
        .page-frame {
          width: 100%;
          height: 100%;
          border: 1px solid #1f2937;
          padding: 16px 20px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .header { display: grid; grid-template-columns: 88px 1fr; gap: 10px; align-items: center; }
        .logo { width: 80px; height: auto; object-fit: contain; margin: 0 auto; }
        .header-copy { text-align: center; line-height: 1.04; }
        .header-copy h1 { margin: 0; color: #1e3a8a; font-size: 23px; font-weight: 700; letter-spacing: 0.02em; }
        .header-copy .sub-1 { margin-top: 2px; color: #b91c1c; font-size: 11px; font-weight: 700; }
        .header-copy .sub-2 { margin-top: 1px; color: #1f2937; font-size: 8px; }
        .header-copy .sub-3 { margin-top: 1px; color: #9a3412; font-size: 8px; font-weight: 700; }
        .header-copy .sub-4 { margin-top: 2px; color: #111827; font-size: 13px; font-weight: 700; letter-spacing: 0.05em; }
        .divider { height: 1px; background: #1f2937; margin-top: 4px; flex-shrink: 0; }
        
        .sheet-title { text-align: center; font-size: 16px; font-weight: 700; letter-spacing: 0.08em; flex-shrink: 0; }
        
        .main-content {
          display: grid;
          grid-template-columns: 320px 1fr;
          gap: 30px;
          flex-grow: 1;
        }
        
        .summary-box { display: flex; flex-direction: column; gap: 16px; }
        .summary-card { border: 1px solid #374151; padding: 12px 16px; border-radius: 4px; }
        .summary-card h3 { margin: 0 0 12px 0; font-size: 13px; color: #1e3a8a; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid #e5e7eb; padding-bottom: 6px; }
        .stat-row { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 12px; }
        .stat-row strong { font-weight: 700; font-size: 13px; }
        
        .table-area {
          display: flex;
          flex-direction: column;
        }
        .table-area h3 { margin: 0 0 12px 0; font-size: 13px; color: #1e3a8a; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid #e5e7eb; padding-bottom: 6px; }
        table { width: 100%; border-collapse: collapse; font-size: 11px; }
        th, td { border: 1px solid #374151; padding: 6px 10px; line-height: 1.2; }
        th { background: #e5e7eb; font-weight: 700; text-align: center; }
        .center { text-align: center; }
        
        .footer {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          padding-top: 10px;
          font-size: 12px;
          font-weight: 700;
          flex-shrink: 0;
        }
      </style>
      <div class="page-frame">
        <div class="header">
          <img class="logo" src="${logoDataUrl}" alt="College logo" />
          <div class="header-copy">
            <h1>RAMCO INSTITUTE OF TECHNOLOGY</h1>
            <div class="sub-1">Approved by AICTE, New Delhi &amp; Affiliated to Anna University</div>
            <div class="sub-2">NAAC Accredited with 'A+' Grade &amp; An ISO 9001: 2015 Certified Institution</div>
            <div class="sub-3">NBA Accredited UG Programs: CSE, EEE, ECE and MECH</div>
            <div class="sub-4">AN AUTONOMOUS INSTITUTION</div>
          </div>
        </div>
        
        <div class="divider"></div>
        <div class="sheet-title">${escapeHtml(title)}</div>
        
        <div class="main-content">
          <div class="summary-box">
            <div class="summary-card">
              <h3>Overall Metrics</h3>
              <div class="stat-row"><span>Total ${escapeHtml(totalLabel)} Teams</span><strong>${stats.total}</strong></div>
              <div class="stat-row"><span>Total ${escapeHtml(totalLabel)} Participants</span><strong>${stats.totalMembers}</strong></div>
            </div>
            
            <div class="summary-card">
              <h3>College Demographics</h3>
              <div class="stat-row"><span>Internal (RIT) Teams</span><strong>${stats.internalCollegeTeams}</strong></div>
              <div class="stat-row"><span>Internal (RIT) Members</span><strong>${stats.internalCollegeMembers}</strong></div>
              <div class="stat-row" style="margin-top: 6px; padding-top: 6px; border-top: 1px dashed #e5e7eb;"><span>External Teams</span><strong>${stats.externalCollegeTeams}</strong></div>
              <div class="stat-row"><span>External Members</span><strong>${stats.externalCollegeMembers}</strong></div>
            </div>
          </div>
          
          <div class="table-area">
            <h3>Event Participation Breakdown</h3>
            <table>
              <thead>
                <tr>
                  <th style="text-align: left;">Event Name</th>
                  <th class="center" style="width: 25%;">Registered Teams</th>
                  <th class="center" style="width: 25%;">Total Participants</th>
                </tr>
              </thead>
              <tbody>
                ${eventRowsMarkup}
              </tbody>
            </table>
          </div>
        </div>

        <div class="footer">
          <span>Date Generated: ${new Date().toISOString().slice(0, 10)}</span>
        </div>
      </div>
    </div>
  `;
}

function buildTeamDetailsSheetPageMarkup(
  pageRegistrations: Reg[],
  pageNumber: number,
  totalPages: number,
  logoDataUrl: string,
  startIndex: number,
  title: string,
  isLastPage: boolean
) {
  const rowMarkup = pageRegistrations.map((reg, index) => {
    const memberNames = getRegistrationMembers(reg).map(m => m.name).join(', ');
    const events = [...reg.technical_event, ...reg.non_technical_event, ...reg.optional_events].map(getEventDisplayName).join(', ');
    const status = getRegistrationReviewStatus(reg);
    const tags = [
      reg.on_spot ? 'On-Spot' : '',
      status.key === 'verified' ? 'Verified' : 'Pending'
    ].filter(Boolean).join(' | ');

    return `
      <tr>
        <td class="center">${startIndex + index + 1}</td>
        <td>
          <div style="font-weight: 700; color: #1e3a8a; margin-bottom: 2px;">${escapeHtml(reg.team_name)}</div>
          <div style="font-size: 10px; color: #4b5563;">${escapeHtml(reg.college_name)}</div>
        </td>
        <td style="white-space: normal; word-wrap: break-word;">${escapeHtml(memberNames)}</td>
        <td style="white-space: normal; word-wrap: break-word;">${escapeHtml(events)}</td>
        <td>
          <div style="color: ${status.key === 'verified' ? '#166534' : '#991b1b'}; font-weight: 700; font-size: 10px;">${escapeHtml(tags)}</div>
        </td>
      </tr>
    `;
  }).join('');

  return `
    <div xmlns="http://www.w3.org/1999/xhtml" class="pdf-page">
      <style>
        * { box-sizing: border-box; }
        .pdf-page {
          width: 842px;
          height: 595px;
          padding: 0;
          background: #ffffff;
          color: #111827;
          font-family: "Times New Roman", Georgia, serif;
        }
        .page-frame {
          width: 100%;
          height: 100%;
          border: 1px solid #1f2937;
          padding: 16px 20px;
          display: flex;
          flex-direction: column;
        }
        .header { display: grid; grid-template-columns: 88px 1fr; gap: 10px; align-items: center; margin-bottom: 12px; }
        .logo { width: 80px; height: auto; object-fit: contain; margin: 0 auto; }
        .header-copy { text-align: center; line-height: 1.04; }
        .header-copy h1 { margin: 0; color: #1e3a8a; font-size: 23px; font-weight: 700; letter-spacing: 0.02em; }
        .header-copy .sub-1 { margin-top: 2px; color: #b91c1c; font-size: 11px; font-weight: 700; }
        .header-copy .sub-2 { margin-top: 1px; color: #1f2937; font-size: 8px; }
        .header-copy .sub-3 { margin-top: 1px; color: #9a3412; font-size: 8px; font-weight: 700; }
        .header-copy .sub-4 { margin-top: 2px; color: #111827; font-size: 13px; font-weight: 700; letter-spacing: 0.05em; }
        .divider { height: 1px; background: #1f2937; margin-bottom: 8px; }
        
        .sheet-title { text-align: center; font-size: 14px; font-weight: 700; letter-spacing: 0.08em; margin-bottom: 12px; text-transform: uppercase; color: #1e3a8a; }
        
        .table-area { flex-grow: 1; }
        table { width: 100%; border-collapse: collapse; font-size: 11px; table-layout: fixed; }
        .col-sno { width: 34px; }
        .col-team { width: 22%; }
        .col-members { width: 30%; }
        .col-events { width: 28%; }
        .col-tags { width: 15%; }
        th, td { border: 1px solid #374151; padding: 6px 10px; line-height: 1.3; vertical-align: top; }
        th { background: #e5e7eb; font-weight: 700; text-align: left; }
        .center { text-align: center; }
        
        .footer {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          padding-top: 8px;
          font-size: 11px;
          font-weight: 700;
          color: #4b5563;
        }
      </style>
      <div class="page-frame">
        <div class="header">
          <img class="logo" src="${logoDataUrl}" alt="College logo" />
          <div class="header-copy">
            <h1>RAMCO INSTITUTE OF TECHNOLOGY</h1>
            <div class="sub-1">Approved by AICTE, New Delhi &amp; Affiliated to Anna University</div>
            <div class="sub-2">NAAC Accredited with 'A+' Grade &amp; An ISO 9001: 2015 Certified Institution</div>
            <div class="sub-3">NBA Accredited UG Programs: CSE, EEE, ECE and MECH</div>
            <div class="sub-4">AN AUTONOMOUS INSTITUTION</div>
          </div>
        </div>
        
        <div class="divider"></div>
        <div class="sheet-title">${escapeHtml(title)}</div>
        
        <div class="table-area">
          <table>
            <colgroup>
              <col class="col-sno" />
              <col class="col-team" />
              <col class="col-members" />
              <col class="col-events" />
              <col class="col-tags" />
            </colgroup>
            <thead>
              <tr>
                <th class="center">#</th>
                <th>Team &amp; College</th>
                <th>Members</th>
                <th>Registered Events</th>
                <th>Tags &amp; Status</th>
              </tr>
            </thead>
            <tbody>
              ${rowMarkup}
            </tbody>
          </table>
        </div>

        <div class="footer" style="margin-bottom: 12px; ${isLastPage ? '' : 'display: none;'}">
          <span>Faculty Co-ordinators</span>
          <span>HOD</span>
        </div>
        <div class="footer" style="font-weight: normal; color: #6b7280; font-size: 10px;">
          <span>Date Generated: ${new Date().toISOString().slice(0, 10)}</span>
          <span>Page ${pageNumber} of ${totalPages}</span>
        </div>
      </div>
    </div>
  `;
}

async function buildStatsPdfContent(
  registrations: Reg[]
) {
  // Separate and sort by External Colleges first, then Internal within each status
  const sortRegistrationFn = (a: Reg, b: Reg) => {
    const isInternalA = getRegistrationCollegeCategory(a).key === 'internal';
    const isInternalB = getRegistrationCollegeCategory(b).key === 'internal';
    return isInternalA === isInternalB ? 0 : isInternalA ? 1 : -1;
  };

  const verifiedRegistrations = registrations.filter(r => getRegistrationReviewStatus(r).key === 'verified').sort(sortRegistrationFn);
  const pendingRegistrations = registrations.filter(r => getRegistrationReviewStatus(r).key === 'pending').sort(sortRegistrationFn);

  const getStatsForSubset = (subset: Reg[]) => {
    const internal = subset.filter(r => getRegistrationCollegeCategory(r).key === 'internal');
    const external = subset.filter(r => getRegistrationCollegeCategory(r).key === 'external');
    return {
      total: subset.length,
      totalMembers: subset.reduce((s, r) => s + getRegistrationMemberCount(r), 0),
      internalCollegeTeams: internal.length,
      internalCollegeMembers: internal.reduce((s, r) => s + getRegistrationMemberCount(r), 0),
      externalCollegeTeams: external.length,
      externalCollegeMembers: external.reduce((s, r) => s + getRegistrationMemberCount(r), 0),
    };
  };

  const getEventCountsForSubset = (subset: Reg[]) => {
    const eventSections = getAcceptedEventSections(subset);
    return eventSections.filter(s => s.eventName !== 'NO EVENT ASSIGNED').map((section) => ({
      eventName: section.eventName,
      participantCount: section.rows.length,
      teamCount: new Set(section.rows.map((r) => r.teamName)).size,
    }));
  };

  const logoAsset = await loadPdfLogoAsset();
  const pdfPageWidth = 842;
  const pdfPageHeight = 595;
  const rowsPerPage = 7;

  const renderTeamPagesForSubset = async (subset: Reg[], subsetTitle: string) => {
    if (subset.length === 0) return [];
    const subsetPages = Math.ceil(subset.length / rowsPerPage);
    return Promise.all(
      Array.from({ length: subsetPages }).map(async (_, index) => {
        const chunk = subset.slice(index * rowsPerPage, (index + 1) * rowsPerPage);
        const isLastPage = index === subsetPages - 1;
        const markup = buildTeamDetailsSheetPageMarkup(
          chunk,
          index + 1,
          subsetPages,
          logoAsset.dataUrl,
          index * rowsPerPage,
          subsetTitle,
          isLastPage
        );
        return renderAttendancePageImage(markup, pdfPageWidth, pdfPageHeight);
      })
    );
  };

  const allRenderedPages: Array<{ width: number; height: number; dataUrl: string }> = [];

  if (verifiedRegistrations.length > 0) {
    const statsMarkupVerified = buildStatsSheetPageMarkup('APPROVED REGISTRATION STATISTICS', 'Approved', getStatsForSubset(verifiedRegistrations), getEventCountsForSubset(verifiedRegistrations), logoAsset.dataUrl);
    allRenderedPages.push(await renderAttendancePageImage(statsMarkupVerified, pdfPageWidth, pdfPageHeight));
    allRenderedPages.push(...await renderTeamPagesForSubset(verifiedRegistrations, 'APPROVED TEAM REGISTRATIONS'));
  }

  if (pendingRegistrations.length > 0) {
    const statsMarkupPending = buildStatsSheetPageMarkup('PENDING REGISTRATION STATISTICS', 'Pending', getStatsForSubset(pendingRegistrations), getEventCountsForSubset(pendingRegistrations), logoAsset.dataUrl);
    allRenderedPages.push(await renderAttendancePageImage(statsMarkupPending, pdfPageWidth, pdfPageHeight));
    allRenderedPages.push(...await renderTeamPagesForSubset(pendingRegistrations, 'PENDING TEAM REGISTRATIONS'));
  }

  const pageCount = allRenderedPages.length;

  const firstPageObjectId = 3;
  const firstContentObjectId = firstPageObjectId + pageCount;
  const firstImageObjectId = firstContentObjectId + pageCount;

  const objects: string[] = [];
  objects[0] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[1] = `<< /Type /Pages /Kids [${allRenderedPages.map((_, index) => `${firstPageObjectId + index} 0 R`).join(' ')}] /Count ${pageCount} >>`;

  allRenderedPages.forEach((renderedPage, index) => {
    const pageObjectId = firstPageObjectId + index;
    const contentObjectId = firstContentObjectId + index;
    const imageObjectId = firstImageObjectId + index;

    const stream = `q ${pdfPageWidth} 0 0 ${pdfPageHeight} 0 0 cm /Im1 Do Q`;
    const imageObject = dataUrlToPdfJpegObject(renderedPage.dataUrl, renderedPage.width, renderedPage.height);

    objects[pageObjectId - 1] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pdfPageWidth} ${pdfPageHeight}] /Resources << /XObject << /Im1 ${imageObjectId} 0 R >> >> /Contents ${contentObjectId} 0 R >>`;
    objects[contentObjectId - 1] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
    objects[imageObjectId - 1] = imageObject;
  });

  let pdf = '%PDF-1.4\n';
  const offsets = [0];

  objects.forEach((object, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return pdf;
}

async function buildAcceptedRegistrationsPdfContent(registrations: Reg[]) {
  const logoAsset = await loadPdfLogoAsset();
  const eventSections = getAcceptedEventSections(registrations);
  const rowsPerPage = 16;
  const pdfPageWidth = 842;
  const pdfPageHeight = 595;
  const pages: Array<{
    eventName: string;
    eventPageNumber: number;
    eventPageCount: number;
    rows: Array<{ serial: number; teamName: string; studentName: string; collegeName: string }>;
    eventParticipantCount: number;
  }> = [];

  eventSections.forEach((section) => {
    const eventPages = Math.max(1, Math.ceil(section.rows.length / rowsPerPage));
    for (let index = 0; index < eventPages; index += 1) {
      pages.push({
        eventName: section.eventName,
        eventPageNumber: index + 1,
        eventPageCount: eventPages,
        rows: section.rows.slice(index * rowsPerPage, (index + 1) * rowsPerPage),
        eventParticipantCount: section.rows.length,
      });
    }
  });

  if (pages.length === 0) {
    pages.push({
      eventName: 'NO EVENT ASSIGNED',
      eventPageNumber: 1,
      eventPageCount: 1,
      rows: [],
      eventParticipantCount: 0,
    });
  }

  const pageCount = pages.length;
  const firstPageObjectId = 3;
  const firstContentObjectId = firstPageObjectId + pageCount;
  const firstImageObjectId = firstContentObjectId + pageCount;
  const objects: string[] = [];

  objects[0] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[1] = `<< /Type /Pages /Kids [${pages.map((_, index) => `${firstPageObjectId + index} 0 R`).join(' ')}] /Count ${pageCount} >>`;

  const renderedPages = await Promise.all(
    pages.map(async (pageRows) => {
      const isLastPage = pageRows.eventPageNumber === pageRows.eventPageCount;
      const markup = buildAttendanceSheetPageMarkup(
        pageRows.rows,
        pageRows.eventName,
        logoAsset.dataUrl,
        rowsPerPage,
        isLastPage
      );

      return renderAttendancePageImage(markup, pdfPageWidth, pdfPageHeight);
    })
  );

  pages.forEach((_, index) => {
    const pageObjectId = firstPageObjectId + index;
    const contentObjectId = firstContentObjectId + index;
    const imageObjectId = firstImageObjectId + index;
    const stream = `q ${pdfPageWidth} 0 0 ${pdfPageHeight} 0 0 cm /Im1 Do Q`;
    const imageObject = dataUrlToPdfJpegObject(renderedPages[index].dataUrl, renderedPages[index].width, renderedPages[index].height);

    objects[pageObjectId - 1] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pdfPageWidth} ${pdfPageHeight}] /Resources << /XObject << /Im1 ${imageObjectId} 0 R >> >> /Contents ${contentObjectId} 0 R >>`;
    objects[contentObjectId - 1] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
    objects[imageObjectId - 1] = imageObject;
  });

  let pdf = '%PDF-1.4\n';
  const offsets = [0];

  objects.forEach((object, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return pdf;
}

function getRegistrationSearchBlob(reg: Reg) {
  const status = getRegistrationReviewStatus(reg);
  const collegeCategory = getRegistrationCollegeCategory(reg);
  const memberCount = getRegistrationMemberCount(reg);

  return [
    reg.team_name,
    reg.college_name,
    reg.member_1_name,
    reg.member_1_college_id,
    reg.member_1_email,
    reg.member_1_phone || '',
    reg.member_2_name || '',
    reg.member_2_college_id || '',
    reg.member_2_email || '',
    reg.member_2_phone || '',
    reg.member_3_name || '',
    reg.member_3_college_id || '',
    reg.member_3_email || '',
    reg.member_3_phone || '',
    reg.member_4_name || '',
    reg.member_4_college_id || '',
    reg.member_4_email || '',
    reg.member_4_phone || '',
    reg.transaction_hash_id || '',
    reg.payment_proof_storage_id || '',
    reg.on_spot === true ? 'on spot walk in offline cash' : 'online registration',
    reg.is_ramco_team === true ? 'internal college ramco rit' : 'external college other',
    status.label,
    status.key,
    collegeCategory.label,
    collegeCategory.key,
    `${memberCount} members`,
    formatRegistrationDate(reg.created_at),
    ...reg.technical_event,
    ...reg.non_technical_event,
    ...reg.optional_events,
    ...[...reg.technical_event, ...reg.non_technical_event, ...reg.optional_events].map(getEventDisplayName),
  ].join(' ').toLowerCase();
}

// Login session token, shared with the components that call admin-only server functions.
const AdminTokenContext = createContext('');

type AdminSession = { token: string; email: string };

function parseAdminSession(raw: string): AdminSession | null {
  try {
    const parsed = JSON.parse(raw) as Partial<AdminSession>;
    return typeof parsed.token === 'string' && typeof parsed.email === 'string' ? { token: parsed.token, email: parsed.email } : null;
  } catch {
    return null;
  }
}

function getAdminErrorMessage(err: unknown, fallback: string) {
  if (err instanceof ConvexError && typeof err.data === 'string') return err.data;
  return err instanceof Error ? err.message : fallback;
}

function emitAdminSessionChange() {
  for (const listener of adminSessionListeners) listener();
}

function subscribeToAdminSession(listener: () => void) {
  adminSessionListeners.add(listener);

  if (typeof window === 'undefined') {
    return () => {
      adminSessionListeners.delete(listener);
    };
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === SESSION_KEY) listener();
  };

  window.addEventListener('storage', handleStorage);

  return () => {
    adminSessionListeners.delete(listener);
    window.removeEventListener('storage', handleStorage);
  };
}

function getAdminSessionSnapshot() {
  if (typeof window === 'undefined') return '';
  return window.localStorage.getItem(SESSION_KEY) || '';
}

function getAdminSessionServerSnapshot() {
  return null;
}

function AdminThemeStyles() {
  return (
    <style>{`
      .admin-shell { --primary-accent:#4F35D6; --neon-accent:#4F35D6; --cyan-accent:#4F35D6; --warning-accent:#9A5B00; --danger-accent:#C8323C; --success-accent:#12805C; --text-main:#15173D; --text-dim:#5A5F84; --border-soft:#E1E4F0; --border-neon:#E1E4F0; --border-strong:#C9CEE3; --surface:#F4F5FB; --surface-2:#ECEEF8; --brand-tint:#EEEAFE; --shadow-card:0 1px 2px rgba(21,23,61,.06), 0 8px 24px -12px rgba(21,23,61,.12); min-height:100vh; background:#FFFFFF; color:var(--text-main); font-family:var(--font-text-family), system-ui, sans-serif; position:relative; overflow-x:hidden; color-scheme:light; }
      .admin-shell * { box-sizing:border-box; }
      .admin-shell h1,.admin-shell h2,.admin-shell h3 { color:var(--text-main); }
      .admin-container { max-width:100%; margin:0 auto; padding:0 40px 42px; position:relative; z-index:2; }
      .admin-mono { font-family:inherit; }
      .admin-tx-box .admin-mono, .admin-tx-box code { font-family:ui-monospace, 'SFMono-Regular', Consolas, monospace; }
      .admin-topbar { position:sticky; top:0; z-index:30; background:rgba(255,255,255,.9); backdrop-filter:blur(14px); -webkit-backdrop-filter:blur(14px); border-bottom:1px solid var(--border-soft); }
      .admin-topbar-inner { max-width:100%; margin:0 auto; padding:14px 40px; display:flex; align-items:center; justify-content:space-between; gap:16px; }
      .admin-brand { display:flex; align-items:center; gap:14px; }
      .admin-brand-badge { width:44px; height:44px; border-radius:12px; display:grid; place-items:center; background:var(--primary-accent); color:#FFFFFF; font-family:var(--font-display-family), var(--font-text-family), sans-serif; font-weight:700; font-size:14px; box-shadow:0 6px 16px -8px rgba(79,53,214,.6); }
      .admin-kicker { color:var(--primary-accent); font-size:11px; letter-spacing:.14em; text-transform:uppercase; font-weight:700; }
      .admin-panel { background:#FFFFFF; border:1px solid var(--border-soft); border-radius:16px; box-shadow:var(--shadow-card); position:relative; overflow:hidden; }
      .admin-panel-content { position:relative; z-index:1; padding:28px; }
      .admin-hero { display:grid; grid-template-columns:1.3fr .95fr; gap:20px; padding:32px 0 26px; }
      .admin-title { font-family:var(--font-display-family), var(--font-text-family), sans-serif; font-size:clamp(2.1rem,3.4vw,3.4rem); font-weight:800; line-height:1.04; letter-spacing:-.035em; margin:12px 0 16px; color:var(--text-main); text-wrap:balance; }
      .admin-lead { color:var(--text-dim); font-size:15px; line-height:1.7; }
      .admin-metric { font-family:var(--font-heading-family), var(--font-text-family), sans-serif; font-variant-numeric:tabular-nums; letter-spacing:-.04em; }
      .admin-meta-grid,.admin-stat-grid { display:grid; gap:16px; }
      .admin-meta-grid { grid-template-columns:repeat(3,minmax(0,1fr)); margin-top:24px; }
      .admin-mini-card,.admin-stat-card { border-radius:16px; background:var(--surface); border:1px solid var(--border-soft); }
      .admin-mini-card { padding:16px; }
      .admin-mini-card strong { display:block; color:var(--primary-accent); font-size:11px; margin-bottom:8px; letter-spacing:.08em; text-transform:uppercase; }
      .admin-mini-card span { font-size:14px; color:var(--text-main); }
      .admin-stat-grid { grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); margin-bottom:26px; }
      .admin-stat-card { padding:22px; min-height:130px; position:relative; overflow:hidden; background:#FFFFFF; box-shadow:var(--shadow-card); border-top:3px solid var(--primary-accent); }
      .admin-toolbar { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:14px; align-items:center; margin-bottom:20px; }
      .admin-search { width:100%; min-height:50px; padding:13px 16px; border-radius:12px; border:1px solid var(--border-strong); background:#FFFFFF !important; color:var(--text-main) !important; -webkit-text-fill-color:var(--text-main); caret-color:var(--primary-accent); color-scheme:light; outline:none; appearance:none; -webkit-appearance:none; transition:border-color .2s ease, box-shadow .2s ease; font-size:14px; }
      .admin-search::placeholder { color:#8A8FB0; }
      .admin-search:hover { border-color:#AEB4D2; }
      .admin-search:focus { border-color:var(--primary-accent); box-shadow:0 0 0 3px rgba(79,53,214,.18); }
      .admin-search:-webkit-autofill,
      .admin-search:-webkit-autofill:hover,
      .admin-search:-webkit-autofill:focus,
      .admin-search:-webkit-autofill:active {
        -webkit-text-fill-color: var(--text-main) !important;
        caret-color: var(--primary-accent);
        -webkit-box-shadow: 0 0 0 1000px #FFFFFF inset !important;
        box-shadow: 0 0 0 1000px #FFFFFF inset !important;
        background-clip: content-box !important;
        transition: background-color 9999s ease-out 0s;
      }
      .admin-search:-moz-autofill {
        box-shadow: 0 0 0 1000px #FFFFFF inset !important;
        -moz-text-fill-color: var(--text-main);
        caret-color: var(--primary-accent);
      }
      .admin-filters { display:flex; gap:8px; flex-wrap:wrap; }
      .admin-filter-btn { padding:9px 15px; border-radius:999px; border:1px solid var(--border-strong); background:#FFFFFF; color:var(--text-dim); font-size:12px; font-weight:600; cursor:pointer; transition:all .2s ease; font-family:inherit; }
      .admin-filter-btn:hover { border-color:var(--primary-accent); color:var(--primary-accent); }
      .admin-filter-btn[data-active='true'] { border-color:var(--primary-accent); color:#FFFFFF; background:var(--primary-accent); }
      .admin-filter-btn:focus-visible,.admin-terminal-btn:focus-visible { outline:none; box-shadow:0 0 0 3px rgba(79,53,214,.18); }
      .admin-data-shell { border-radius:16px; overflow:hidden; border:1px solid var(--border-soft); background:#FFFFFF; box-shadow:var(--shadow-card); }
      .admin-data-head { display:flex; justify-content:space-between; align-items:center; gap:12px; padding:16px 22px; background:var(--surface); border-bottom:1px solid var(--border-soft); }
      .admin-table-wrap { overflow-x:auto; -webkit-overflow-scrolling:touch; }
      .admin-table { width:100%; min-width:1120px; border-collapse:collapse; }
      .admin-table th { text-align:left; padding:14px 20px; color:var(--text-dim); font-size:11px; font-weight:700; letter-spacing:.1em; text-transform:uppercase; background:#FFFFFF; border-bottom:1px solid var(--border-soft); }
      .admin-row { transition:background .2s ease; }
      .admin-row:hover { background:var(--surface); }
      .admin-row td { padding:18px 20px; border-bottom:1px solid var(--border-soft); vertical-align:top; }
      .admin-empty { text-align:center; padding:70px 24px; color:var(--text-dim); }
      .admin-terminal-btn { padding:10px 18px; border-radius:12px; border:1px solid var(--border-strong); background:#FFFFFF; color:var(--text-main); cursor:pointer; font-size:13px; font-weight:600; letter-spacing:.02em; transition:all .2s ease; font-family:inherit; }
      .admin-terminal-btn:hover { transform:translateY(-1px); border-color:var(--primary-accent); color:var(--primary-accent); box-shadow:0 4px 12px -6px rgba(21,23,61,.18); }
      .admin-chip { display:inline-flex; align-items:center; padding:5px 10px; border-radius:999px; font-size:11px; font-weight:700; border:1px solid var(--border-soft); background:var(--surface); color:var(--text-main); }
      .admin-tx-box { margin-top:10px; padding:10px 12px; background:var(--brand-tint); border:1px solid rgba(79,53,214,.22); border-radius:12px; }
      .admin-detail-card { padding:16px; border-radius:16px; border:1px solid var(--border-soft); background:var(--surface); }
      .admin-detail-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(220px,1fr)); gap:12px 18px; font-size:12px; }
      .admin-detail-grid strong { display:block; color:var(--primary-accent); margin-bottom:8px; font-size:10px; letter-spacing:.1em; text-transform:uppercase; }
      .admin-login-shell { min-height:100vh; display:flex; align-items:center; justify-content:center; padding:28px; position:relative; background:linear-gradient(180deg, #FFFFFF 0%, var(--surface) 100%); }
      .admin-login-grid { width:100%; max-width:1200px; display:grid; grid-template-columns:minmax(0,1.04fr) minmax(380px,.82fr); gap:22px; position:relative; z-index:2; align-items:stretch; }
      .admin-login-card { background:#FFFFFF; border:1px solid var(--border-soft); border-radius:16px; overflow:hidden; box-shadow:var(--shadow-card); position:relative; min-height:632px; display:flex; }
      .admin-login-content { position:relative; z-index:1; padding:38px; display:flex; flex-direction:column; width:100%; }
      .admin-login-form { display:grid; gap:18px; margin-top:26px; }
      .admin-label { display:block; color:var(--text-main); font-size:12px; letter-spacing:.08em; text-transform:uppercase; margin-bottom:8px; font-weight:700; }
      .admin-input { width:100%; min-height:52px; padding:13px 16px; font-size:15px; border-radius:12px; border:1px solid var(--border-strong); background:#FFFFFF; color:var(--text-main) !important; -webkit-text-fill-color:var(--text-main); caret-color:var(--primary-accent); color-scheme:light; outline:none; font-family:inherit; transition:border-color .2s ease, box-shadow .2s ease; }
      .admin-input::placeholder { color:#8A8FB0; }
      .admin-input:hover { border-color:#AEB4D2; }
      .admin-input:focus { border-color:var(--primary-accent); box-shadow:0 0 0 3px rgba(79,53,214,.18); }
      .admin-input:-webkit-autofill,
      .admin-input:-webkit-autofill:hover,
      .admin-input:-webkit-autofill:focus,
      .admin-input:-webkit-autofill:active {
        -webkit-text-fill-color: var(--text-main) !important;
        caret-color: var(--primary-accent);
        -webkit-box-shadow: 0 0 0 1000px #FFFFFF inset !important;
        box-shadow: 0 0 0 1000px #FFFFFF inset !important;
        background-clip: content-box !important;
        transition: background-color 9999s ease-out 0s;
      }
      .admin-input:-moz-autofill {
        box-shadow: 0 0 0 1000px #FFFFFF inset !important;
        -moz-text-fill-color: var(--text-main);
        caret-color: var(--primary-accent);
      }
      .admin-login-hero-copy { max-width: 560px; }
      .admin-login-title { font-size:clamp(2rem,3.2vw,3.1rem); margin-top:30px; max-width:12ch; }
      .admin-login-meta { margin-top:auto; }
      .admin-login-form-card { margin-top:auto; padding:22px; border-radius:16px; border:1px solid var(--border-soft); background:var(--surface); }
      .admin-login-support { display:flex; flex-wrap:wrap; gap:10px; margin-top:18px; }
      .admin-login-support-chip { display:inline-flex; align-items:center; gap:8px; padding:8px 12px; border-radius:999px; border:1px solid var(--border-soft); background:#FFFFFF; color:var(--text-dim); font-size:12px; }
      .admin-password-toggle { position:absolute; right:14px; top:50%; transform:translateY(-50%); background:transparent; border:none; color:var(--primary-accent); font-weight:600; cursor:pointer; letter-spacing:.06em; font-family:inherit; }
      .admin-submit { width:100%; padding:15px 18px; margin-top:6px; background:var(--primary-accent); border-color:var(--primary-accent); color:#FFFFFF; }
      .admin-submit:hover { background:#3F27BE; border-color:#3F27BE; color:#FFFFFF; }
      .admin-submit:disabled { opacity:.65; cursor:not-allowed; transform:none; }
      .admin-action-row { display:flex; gap:10px; flex-wrap:wrap; }
      @media (max-width:1100px) { .admin-hero,.admin-toolbar,.admin-login-grid { grid-template-columns:1fr; } .admin-data-head { flex-direction:column; align-items:flex-start; } .admin-login-card { min-height:auto; } .admin-login-title { max-width:14ch; } }
      @media (max-width:900px) { .admin-stat-grid,.admin-meta-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } .admin-table { min-width:960px; } }
      @media (max-width:640px) { .admin-topbar-inner { flex-direction:column; align-items:flex-start; padding:12px 16px; } .admin-stat-grid,.admin-meta-grid { grid-template-columns:1fr; } .admin-container,.admin-login-shell { padding-left:16px; padding-right:16px; } .admin-panel-content,.admin-login-content { padding:22px; } .admin-table { min-width:820px; } .admin-action-row { width:100%; } .admin-login-form-card { padding:18px; } .admin-login-support { gap:8px; } }
    `}</style>
  );
}

function formatRegistrationDate(timestamp: number) {
  return ADMIN_DATE_FORMATTER.format(new Date(timestamp));
}

function ProofViewer({ storageId, teamName, emptyLabel = 'WAIVED', buttonLabel = 'VIEW PROOF', kicker = 'PAYMENT PROOF', details }: { storageId?: Id<'_storage'>; teamName: string; emptyLabel?: string; buttonLabel?: string; kicker?: string; details?: ReactNode }) {
  const token = useContext(AdminTokenContext);
  const url = useQuery(api.registrations.getPaymentProofUrl, storageId ? { storageId, token } : 'skip');
  const [open, setOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');
  const [viewError, setViewError] = useState(false);

  const downloadFile = async () => {
    if (!url || downloading) return;
    setDownloading(true);
    setDownloadError('');
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`File request failed (${response.status}).`);
      const blob = await response.blob();
      if (!blob.size) throw new Error('The stored file is empty.');
      const mimeType = blob.type || response.headers.get('content-type') || '';
      const extension = mimeType.includes('png') ? 'png' : mimeType.includes('webp') ? 'webp' : 'jpg';
      const fileName = `${teamName}-${kicker}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') + `.${extension}`;
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = fileName;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    } catch (error) {
      setDownloadError(error instanceof Error ? error.message : 'Could not download this file. Open the original file to view it.');
    } finally {
      setDownloading(false);
    }
  };

  if (!storageId) return <span style={{ color: 'var(--text-dim)', fontSize: 12 }}>{emptyLabel}</span>;
  if (url === undefined) return <span style={{ color: 'var(--text-dim)', fontSize: 12 }}>Loading file…</span>;
  if (url === null) return <span style={{ color: 'var(--danger-accent)', fontSize: 12 }}>File unavailable. Check the admin session or ask the team to upload it again.</span>;

  return (
    <>
      <button onClick={() => setOpen(true)} className="admin-terminal-btn admin-mono" style={{ padding: '10px 16px', fontSize: 13 }}>
        {buttonLabel}
      </button>
      {open && (
        <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(21,23,61,.55)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '4vh 16px', overflowY: 'auto' }}>
          <div onClick={(event) => event.stopPropagation()} className="admin-panel" style={{ width: '100%', maxWidth: 880, margin: 'auto' }}>
            <div className="admin-panel-content">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14, flexWrap: 'wrap' }}>
                <div>
                  <div className="admin-kicker admin-mono">{kicker}</div>
                  <p style={{ color: 'var(--text-main)', fontWeight: 700, marginTop: 6 }}>{teamName}</p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <a href={url} target="_blank" rel="noreferrer" className="admin-terminal-btn admin-mono" style={{ textDecoration: 'none' }}>
                    OPEN ORIGINAL
                  </a>
                  <button type="button" onClick={() => void downloadFile()} disabled={downloading} className="admin-terminal-btn admin-mono" style={{ opacity: downloading ? 0.65 : 1 }}>
                    {downloading ? 'DOWNLOADING…' : 'DOWNLOAD FILE'}
                  </button>
                  <button onClick={() => setOpen(false)} className="admin-terminal-btn admin-mono">
                    CLOSE
                  </button>
                </div>
              </div>
              {details}
              {downloadError && <p role="status" style={{ color: 'var(--danger-accent)', fontSize: 13, margin: '0 0 12px' }}>{downloadError}</p>}
              {viewError ? (
                <p role="alert" style={{ color: 'var(--danger-accent)', padding: 24, textAlign: 'center' }}>The image could not be displayed. Use OPEN ORIGINAL to view it in a new tab, or try DOWNLOAD FILE.</p>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={url} alt={`${kicker} for ${teamName}`} onError={() => setViewError(true)} style={{ width: '100%', maxHeight: '75vh', objectFit: 'contain', borderRadius: 18, border: '1px solid rgba(21,23,61,0.08)' }} />
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// A team member's uploaded student ID card.
function MemberIdCard({ storageId, teamName, member }: { storageId?: Id<'_storage'>; teamName: string; member: number }) {
  return (
    <span style={{ display: 'inline-block', marginTop: 8 }} onClick={(event) => event.stopPropagation()}>
      <ProofViewer storageId={storageId} teamName={`${teamName} - Member ${member}`} emptyLabel="ID card not uploaded" buttonLabel="VIEW ID CARD" kicker="ID CARD" />
    </span>
  );
}

function ActionBtn({ label, onClick, tone = 'default', disabled = false }: { label: string; onClick: (event: MouseEvent<HTMLButtonElement>) => void; tone?: 'default' | 'danger' | 'info'; disabled?: boolean }) {
  const palette =
    tone === 'danger'
      ? { color: 'var(--danger-accent)', bg: 'rgba(200,50,60,0.08)', border: 'rgba(200,50,60,0.20)' }
      : tone === 'info'
        ? { color: 'var(--cyan-accent)', bg: 'rgba(79,53,214,0.08)', border: 'rgba(79,53,214,0.18)' }
        : { color: 'var(--neon-accent)', bg: 'rgba(79,53,214,0.08)', border: 'rgba(79,53,214,0.18)' };

  return <button onClick={onClick} disabled={disabled} className="admin-terminal-btn admin-mono" style={{ padding: '10px 16px', fontSize: 13, color: palette.color, background: palette.bg, borderColor: palette.border, opacity: disabled ? 0.5 : 1, cursor: disabled ? 'not-allowed' : 'pointer' }}>{label}</button>;
}

function EditModal({ reg, onClose }: { reg: Reg; onClose: () => void }) {
  const update = useMutation(api.registrations.updateRegistration);
  const token = useContext(AdminTokenContext);
  // Older records may hold earlier event names; edit them under the current names.
  const [form, setForm] = useState({
    ...reg,
    technical_event: reg.technical_event.map(getEventDisplayName),
    non_technical_event: reg.non_technical_event.map(getEventDisplayName),
    optional_events: reg.optional_events.map(getEventDisplayName),
  });
  const [saving, setSaving] = useState(false);
  const paymentRequired = requiresPaymentForEvents(form.technical_event, form.is_ramco_team === true, form.on_spot === true);
  const eventSelectionError = validateEventSelection(form.technical_event, form.non_technical_event);

  const field = (key: keyof Reg, label: string) => (
    <div key={String(key)}>
      <label className="admin-label admin-mono">{label}</label>
      <input className="admin-input" value={(form[key] as string) ?? ''} onChange={(event) => setForm((prev) => ({ ...prev, [key]: event.target.value }))} />
    </div>
  );

  const setRamcoTeam = (value: boolean) =>
    setForm((prev) => {
      if (value) {
        return {
          ...prev,
          is_ramco_team: true,
          college_name: 'Ramco Institute of Technology',
          transaction_hash_id: undefined,
        };
      }

      return {
        ...prev,
        is_ramco_team: false,
        college_name: prev.college_name === 'Ramco Institute of Technology' ? '' : prev.college_name,
      };
    });

  const setOnSpotRegistration = (value: boolean) =>
    setForm((prev) => ({
      ...prev,
      on_spot: value,
      transaction_hash_id: value ? undefined : prev.transaction_hash_id,
    }));

  const toggleEvent = (fieldName: 'technical_event' | 'non_technical_event', value: string) =>
    setForm((prev) => ({
      ...prev,
      [fieldName]:
        fieldName === 'technical_event'
          ? (prev[fieldName].includes(value) ? prev[fieldName].filter((item) => item !== value) : [value])
          : (prev[fieldName].includes(value) ? prev[fieldName].filter((item) => item !== value) : [...prev[fieldName], value]),
    }));

  const save = async () => {
    const isRamcoTeam = form.is_ramco_team === true;
    const normalizedTransactionId = (form.transaction_hash_id ?? '').trim();
    if (eventSelectionError) {
      alert(eventSelectionError);
      return;
    }
    if (paymentRequired && !normalizedTransactionId) {
      alert('Transaction ID is required.');
      return;
    }

    setSaving(true);
    try {
      await update({
        token,
        id: reg._id,
        team_name: form.team_name,
        college_name: form.college_name,
        member_1_name: form.member_1_name,
        member_1_college_id: form.member_1_college_id,
        member_1_email: form.member_1_email,
        member_1_phone: form.member_1_phone || undefined,
        member_2_name: form.member_2_name,
        member_2_college_id: form.member_2_college_id,
        member_2_email: form.member_2_email,
        member_2_phone: form.member_2_phone || undefined,
        member_3_name: form.member_3_name || undefined,
        member_3_college_id: form.member_3_college_id || undefined,
        member_3_email: form.member_3_email || undefined,
        member_3_phone: form.member_3_phone || undefined,
        member_4_name: form.member_4_name || undefined,
        member_4_college_id: form.member_4_college_id || undefined,
        member_4_email: form.member_4_email || undefined,
        member_4_phone: form.member_4_phone || undefined,
        accommodation_required: form.accommodation_required === true,
        technical_event: form.technical_event,
        non_technical_event: form.non_technical_event,
        optional_events: form.optional_events,
        is_ramco_team: isRamcoTeam,
        on_spot: form.on_spot === true,
        transaction_hash_id: paymentRequired ? normalizedTransactionId : undefined,
        payment_verified: form.payment_verified,
      });
      onClose();
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to save registration.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(21,23,61,.55)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '4vh 16px', overflowY: 'auto' }}>
      <div onClick={(event) => event.stopPropagation()} className="admin-panel" style={{ width: '100%', maxWidth: 980, margin: 'auto' }}>
        <div className="admin-panel-content">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
            <div>
              <div className="admin-kicker admin-mono">EDIT REGISTRATION</div>
              <h2 style={{ fontSize: 28, fontWeight: 800, marginTop: 8 }}>{reg.team_name}</h2>
            </div>
            <button onClick={onClose} className="admin-terminal-btn admin-mono">CLOSE</button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px 20px' }}>
            {field('team_name', 'Team Name')}
            {field('college_name', 'College')}
            {field('member_1_name', 'Member 1 Name')}
            {field('member_1_college_id', 'Member 1 Register Number')}
            {field('member_1_email', 'Member 1 Email')}
            {field('member_1_phone', 'Member 1 Phone')}
            {field('member_2_name', 'Member 2 Name')}
            {field('member_2_college_id', 'Member 2 Register Number')}
            {field('member_2_email', 'Member 2 Email')}
            {field('member_2_phone', 'Member 2 Phone')}
            {field('member_3_name', 'Member 3 Name')}
            {field('member_3_college_id', 'Member 3 Register Number')}
            {field('member_3_email', 'Member 3 Email')}
            {field('member_3_phone', 'Member 3 Phone')}
            {field('member_4_name', 'Member 4 Name')}
            {field('member_4_college_id', 'Member 4 Register Number')}
            {field('member_4_email', 'Member 4 Email')}
            {field('member_4_phone', 'Member 4 Phone')}
            {paymentRequired ? field('transaction_hash_id', 'Transaction ID') : (
              <div className="admin-detail-card">
                <strong className="admin-mono">Payment</strong>
                <div style={{ color: 'var(--text-main)', marginTop: 8 }}>
                  {form.is_ramco_team === true
                    ? 'This registration is waived and does not need a transaction ID.'
                    : form.on_spot === true
                      ? 'This team is marked as on-spot registration. Collect Rs. 450 per member (covers all selected events) offline; no transaction ID is required.'
                      : 'This registration does not need a transaction ID.'}
                </div>
              </div>
            )}
          </div>

          <div style={{ marginTop: 18 }}>
            <label className="admin-label admin-mono">Registration Type</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" onClick={() => setRamcoTeam(false)} className="admin-filter-btn admin-mono" data-active={form.is_ramco_team !== true}>
                EXTERNAL TEAM
              </button>
              <button type="button" onClick={() => setRamcoTeam(true)} className="admin-filter-btn admin-mono" data-active={form.is_ramco_team === true}>
                RAMCO TEAM
              </button>
            </div>
          </div>

          <div style={{ marginTop: 18 }}>
            <label className="admin-label admin-mono">On Spot</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" onClick={() => setOnSpotRegistration(false)} className="admin-filter-btn admin-mono" data-active={form.on_spot !== true}>
                ONLINE
              </button>
              <button type="button" onClick={() => setOnSpotRegistration(true)} className="admin-filter-btn admin-mono" data-active={form.on_spot === true}>
                ON-SPOT
              </button>
            </div>
            <p style={{ color: 'var(--text-dim)', marginTop: 10, fontSize: 12 }}>
              On-spot registrations are charged at Rs. 450 per member, covering all selected events, and do not require an online transaction ID.
            </p>
          </div>

          <div style={{ marginTop: 22 }}>
            <label className="admin-label admin-mono">Technical Events</label>
            <p style={{ color: 'var(--text-dim)', marginBottom: 10, fontSize: 12 }}>Pick 1 technical event. Choosing another one replaces it.</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {[...TECH_EVENTS, ...(form.technical_event.includes(LEGACY_TECH_EVENT) ? [LEGACY_TECH_EVENT] : [])].map((event) => (
                <button key={event} type="button" onClick={() => toggleEvent('technical_event', event)} className="admin-filter-btn admin-mono" data-active={form.technical_event.includes(event)}>
                  {getEventDisplayName(event)}
                </button>
              ))}
            </div>
          </div>

          <div style={{ marginTop: 18 }}>
            <label className="admin-label admin-mono" style={{ color: 'var(--cyan-accent)' }}>Non-Technical Events</label>
            <p style={{ color: 'var(--text-dim)', marginBottom: 10, fontSize: 12 }}>Pick 1 or more non-technical events.</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {NONTECH_EVENTS.map((event) => (
                <button key={event} type="button" onClick={() => toggleEvent('non_technical_event', event)} className="admin-filter-btn admin-mono" data-active={form.non_technical_event.includes(event)}>
                  {getEventDisplayName(event)}
                </button>
              ))}
            </div>
          </div>

          {eventSelectionError && (
            <div className="admin-detail-card" style={{ marginTop: 18, color: 'var(--danger-accent)', borderColor: 'rgba(200,50,60,0.18)', background: 'rgba(200,50,60,0.08)' }}>
              {eventSelectionError}
            </div>
          )}

          <div style={{ marginTop: 18 }}>
            <label className="admin-label admin-mono" style={{ color: 'var(--warning-accent)' }}>Payment Status</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {([undefined, true, false] as const).map((value) => (
                <button key={String(value)} type="button" onClick={() => setForm((prev) => ({ ...prev, payment_verified: value }))} className="admin-filter-btn admin-mono" data-active={form.payment_verified === value}>
                  {value === true ? 'VERIFIED' : value === false ? 'REJECTED' : 'PENDING'}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 24, flexWrap: 'wrap' }}>
            <button onClick={onClose} className="admin-terminal-btn admin-mono">CANCEL</button>
            <button onClick={save} disabled={saving} className="admin-terminal-btn admin-mono" style={{ background: 'rgba(79,53,214,0.08)' }}>
              {saving ? 'SAVING...' : 'SAVE CHANGES'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ label, value, subcopy, detail }: { label: string; value: string; subcopy: string; detail?: string }) {
  return (
    <div className="admin-stat-card">
      <div className="admin-kicker admin-mono">{label}</div>
      <div className="admin-metric" style={{ fontSize: 38, fontWeight: 700, marginTop: 16, letterSpacing: '-0.05em' }}>{value}</div>
      {detail && <div className="admin-mono" style={{ marginTop: 8, color: 'var(--cyan-accent)', fontSize: 12, fontWeight: 700 }}>{detail}</div>}
      <p style={{ color: 'var(--text-dim)', marginTop: 10, fontSize: 13, lineHeight: 1.6 }}>{subcopy}</p>
    </div>
  );
}

function EventChip({ label, tone = 'default' }: { label: string; tone?: 'default' | 'info' | 'warn' }) {
  const style =
    tone === 'info'
      ? { color: 'var(--cyan-accent)', background: 'rgba(79,53,214,0.10)', borderColor: 'rgba(79,53,214,0.20)' }
      : tone === 'warn'
        ? { color: 'var(--warning-accent)', background: 'rgba(255,182,39,0.20)', borderColor: 'rgba(255,182,39,0.55)' }
        : { color: 'var(--neon-accent)', background: 'rgba(79,53,214,0.08)', borderColor: 'rgba(79,53,214,0.20)' };
  return <span className="admin-chip admin-mono" style={style}>{label}</span>;
}

function DetailBlock({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="admin-detail-card">
      <strong className="admin-mono">{label}</strong>
      <div style={{ color: 'var(--text-main)', lineHeight: 1.7 }}>{value}</div>
    </div>
  );
}

function RegRow({ reg, onEdit, onDelete, onVerify, verifyingId }: { reg: Reg; onEdit: (registration: Reg) => void; onDelete: (id: Id<'registrations'>) => void; onVerify: (id: Id<'registrations'>, verified: boolean) => void; verifyingId: Id<'registrations'> | null }) {
  const [expanded, setExpanded] = useState(false);
  const status = getRegistrationReviewStatus(reg);
  const collegeCategory = getRegistrationCollegeCategory(reg);
  const memberCount = getRegistrationMemberCount(reg);
  const allEvents = [...reg.technical_event, ...reg.non_technical_event];
  const isVerifying = verifyingId === reg._id;
  const paymentLabel = getRegistrationPaymentLabel(reg);
  const registrationTypeLabel = getRegistrationTypeLabel(reg);
  const onSpotLabel = getRegistrationModeLabel(reg);
  const proofEmptyLabel = getRegistrationProofEmptyLabel(reg);

  return (
    <>
      <tr className="admin-row" onClick={() => setExpanded((prev) => !prev)} style={{ cursor: 'pointer' }}>
        <td>
          <div style={{ fontWeight: 800, fontSize: 15 }}>{reg.team_name}</div>
          <div style={{ color: 'var(--text-dim)', fontSize: 12, marginTop: 6 }}>{reg.college_name}</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
            <span className="admin-chip admin-mono" style={{ color: 'var(--text-main)' }}>{memberCount} MEMBERS</span>
            <span
              className="admin-chip admin-mono"
              style={{
                color: reg.on_spot ? 'var(--warning-accent)' : 'var(--cyan-accent)',
                background: reg.on_spot ? 'rgba(255,182,39,0.20)' : 'rgba(79,53,214,0.08)',
                borderColor: reg.on_spot ? 'rgba(255,182,39,0.55)' : 'rgba(79,53,214,0.20)',
              }}
            >
              {onSpotLabel}
            </span>
            <span
              className="admin-chip admin-mono"
              style={{
                color: collegeCategory.key === 'internal' ? '#4F35D6' : 'var(--warning-accent)',
                background: collegeCategory.key === 'internal' ? 'rgba(79,53,214,0.08)' : 'rgba(255,182,39,0.20)',
                borderColor: collegeCategory.key === 'internal' ? 'rgba(79,53,214,0.22)' : 'rgba(255,182,39,0.55)',
              }}
            >
              {collegeCategory.label}
            </span>
          </div>
          <div className="admin-tx-box">
            <div className="admin-kicker admin-mono" style={{ color: 'var(--cyan-accent)' }}>Transaction ID</div>
            <div className="admin-mono" style={{ marginTop: 6, fontSize: 13, wordBreak: 'break-word' }}>
              {paymentLabel}
            </div>
          </div>
        </td>
        <td>
          <div style={{ display: 'grid', gap: 10 }}>
            <div>
              <div style={{ fontWeight: 700 }}>{reg.member_1_name}</div>
              <div style={{ color: 'var(--text-dim)', fontSize: 12 }}>{reg.member_1_email}</div>
            </div>
            {reg.member_2_name && (
              <div>
                <div style={{ fontWeight: 700 }}>{reg.member_2_name}</div>
                <div style={{ color: 'var(--text-dim)', fontSize: 12 }}>{reg.member_2_email || '-'}</div>
              </div>
            )}
          </div>
        </td>
        <td>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {allEvents.length === 0 && <span style={{ color: 'var(--text-dim)', fontSize: 12 }}>No events</span>}
            {reg.technical_event.map((event) => <EventChip key={`tech-${event}`} label={getEventDisplayName(event)} />)}
            {reg.non_technical_event.map((event) => <EventChip key={`non-${event}`} label={getEventDisplayName(event)} tone="info" />)}
            {reg.optional_events.map((event) => <EventChip key={`opt-${event}`} label={event} tone="warn" />)}
          </div>
        </td>
        <td>
          <span className="admin-chip admin-mono" style={{ color: reg.on_spot ? 'var(--warning-accent)' : 'var(--text-dim)', background: reg.on_spot ? 'rgba(255,182,39,0.20)' : 'rgba(21,23,61,0.03)', borderColor: reg.on_spot ? 'rgba(255,182,39,0.55)' : 'rgba(21,23,61,0.08)' }}>
            {onSpotLabel}
          </span>
        </td>
        <td>
          <span className="admin-chip admin-mono" style={{ color: status.color, background: status.bg, borderColor: status.border }}>{status.label}</span>
        </td>
        <td>
          <ProofViewer
            storageId={reg.payment_proof_storage_id}
            teamName={reg.team_name}
            emptyLabel={proofEmptyLabel}
            details={
              <div className="admin-detail-card" style={{ display: 'flex', gap: '10px 28px', flexWrap: 'wrap', marginBottom: 14 }}>
                <div>
                  <div className="admin-kicker admin-mono">EXPECTED AMOUNT</div>
                  <div style={{ fontSize: 24, fontWeight: 900, marginTop: 4 }}>Rs. {getExpectedPaymentAmount(reg).toLocaleString('en-IN')}</div>
                  <div style={{ color: 'var(--text-dim)', fontSize: 12, marginTop: 2 }}>{getRegistrationMemberCount(reg)} member(s)</div>
                </div>
                <div>
                  <div className="admin-kicker admin-mono">TRANSACTION ID (UTR)</div>
                  <div className="admin-mono" style={{ fontSize: 16, fontWeight: 700, marginTop: 8, overflowWrap: 'anywhere' }}>{reg.transaction_hash_id || '-'}</div>
                </div>
                <div style={{ color: 'var(--text-dim)', fontSize: 12, flexBasis: '100%' }}>
                  Check that the screenshot shows this amount, this transaction ID and the event UPI ID as the payee, then confirm it in the bank statement before verifying.
                </div>
              </div>
            }
          />
          {reg.payment_proof_storage_id && (
            <div className="admin-mono" style={{ color: 'var(--text-dim)', fontSize: 11, marginTop: 6 }}>EXPECTED Rs. {getExpectedPaymentAmount(reg).toLocaleString('en-IN')}</div>
          )}
        </td>
        <td style={{ color: 'var(--text-dim)', whiteSpace: 'nowrap' }}>
          {formatRegistrationDate(reg.created_at)}
        </td>
        <td>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }} onClick={(event) => event.stopPropagation()}>
            <ActionBtn label={isVerifying ? 'SAVING...' : 'VERIFY'} onClick={() => onVerify(reg._id, true)} tone="default" disabled={isVerifying} />
            <ActionBtn label={isVerifying ? 'SAVING...' : 'REJECT'} tone="danger" onClick={() => onVerify(reg._id, false)} disabled={isVerifying} />
            <ActionBtn label="EDIT" tone="info" onClick={() => onEdit(reg)} />
            <ActionBtn label="DELETE" tone="danger" onClick={() => onDelete(reg._id)} />
          </div>
        </td>
      </tr>
      {expanded && (
        <tr>
          <td colSpan={8} style={{ padding: 20, borderBottom: '1px solid rgba(21,23,61,0.05)', background: 'rgba(21,23,61,0.02)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
              <div>
                <div className="admin-kicker admin-mono">TEAM DETAILS</div>
                <h3 style={{ fontSize: 24, fontWeight: 800, marginTop: 8 }}>{reg.team_name}</h3>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignSelf: 'flex-start' }}>
                <span className="admin-chip admin-mono" style={{ color: 'var(--text-main)' }}>{memberCount} MEMBERS</span>
                <span
                  className="admin-chip admin-mono"
                  style={{
                    color: reg.on_spot ? 'var(--warning-accent)' : 'var(--cyan-accent)',
                    background: reg.on_spot ? 'rgba(255,182,39,0.20)' : 'rgba(79,53,214,0.08)',
                    borderColor: reg.on_spot ? 'rgba(255,182,39,0.55)' : 'rgba(79,53,214,0.20)',
                  }}
                >
                  {onSpotLabel}
                </span>
                <span
                  className="admin-chip admin-mono"
                  style={{
                    color: collegeCategory.key === 'internal' ? '#4F35D6' : 'var(--warning-accent)',
                    background: collegeCategory.key === 'internal' ? 'rgba(79,53,214,0.08)' : 'rgba(255,182,39,0.20)',
                    borderColor: collegeCategory.key === 'internal' ? 'rgba(79,53,214,0.22)' : 'rgba(255,182,39,0.55)',
                  }}
                >
                  {collegeCategory.label}
                </span>
                <span className="admin-chip admin-mono" style={{ color: status.color, background: status.bg, borderColor: status.border }}>{status.label}</span>
              </div>
            </div>
            <div className="admin-detail-grid">
              <DetailBlock label="College" value={reg.college_name} />
              <DetailBlock label="Member 1" value={<>{reg.member_1_name}<br />{reg.member_1_email}<br />{reg.member_1_phone || '-'}<br />ID: {reg.member_1_college_id}<br /><MemberIdCard storageId={reg.member_1_id_card_storage_id} teamName={reg.team_name} member={1} /></>} />
              {reg.member_2_name && (
                <DetailBlock label="Member 2" value={<>{reg.member_2_name}<br />{reg.member_2_email || '-'}<br />{reg.member_2_phone || '-'}<br />ID: {reg.member_2_college_id || '-'}<br /><MemberIdCard storageId={reg.member_2_id_card_storage_id} teamName={reg.team_name} member={2} /></>} />
              )}
              {reg.member_3_name && (
                <DetailBlock label="Member 3" value={<>{reg.member_3_name}<br />{reg.member_3_email || '-'}<br />{reg.member_3_phone || '-'}<br />ID: {reg.member_3_college_id || '-'}<br /><MemberIdCard storageId={reg.member_3_id_card_storage_id} teamName={reg.team_name} member={3} /></>} />
              )}
              {reg.member_4_name && (
                <DetailBlock label="Member 4" value={<>{reg.member_4_name}<br />{reg.member_4_email || '-'}<br />{reg.member_4_phone || '-'}<br />ID: {reg.member_4_college_id || '-'}<br /><MemberIdCard storageId={reg.member_4_id_card_storage_id} teamName={reg.team_name} member={4} /></>} />
              )}
              <DetailBlock label="Technical Events" value={reg.technical_event.length ? reg.technical_event.map(getEventDisplayName).join(', ') : '-'} />
              <DetailBlock label="Non-Technical Events" value={reg.non_technical_event.length ? reg.non_technical_event.map(getEventDisplayName).join(', ') : '-'} />
              <DetailBlock label="Optional Events" value={reg.optional_events.length ? reg.optional_events.map(getEventDisplayName).join(', ') : '-'} />
              <DetailBlock label="On Spot" value={reg.on_spot ? 'Yes - Rs. 450 per member' : 'No'} />
              <DetailBlock label="Registration Type" value={registrationTypeLabel} />
              <DetailBlock label="Transaction ID" value={<span className="admin-mono">{paymentLabel}</span>} />
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

function LoginPage({ onLogin }: { onLogin: (session: AdminSession) => void }) {
  const convex = useConvex();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const password_hash = await sha256(password);
      const admin = await convex.mutation(api.registrations.adminLogin, { email: email.trim().toLowerCase(), password_hash });
      if (!admin) {
        setError('Invalid email or password.');
        return;
      }
      onLogin({ token: admin.token, email: admin.email });
    } catch (loginError) {
      const message = loginError instanceof Error ? loginError.message : '';
      setError(
        /network|fetch|websocket|connection|deployment|unavailable/i.test(message)
          ? 'Cannot reach the local Convex backend. Start the Convex dev server and try again.'
          : 'Admin login could not be completed. Check the Convex backend and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-shell">
      <AdminThemeStyles />
      <div className="admin-login-shell">
        <div className="admin-login-grid">
          <section className="admin-login-card">
            <div className="admin-login-content">
              <div className="admin-login-hero-copy">
                <div className="admin-brand">
                  <div className="admin-brand-badge admin-mono">NX</div>
                  <div>
                    <div className="admin-kicker admin-mono">ADMIN CONSOLE</div>
                    <div style={{ fontWeight: 800, fontSize: 20, marginTop: 6 }}>NEXGEN AI 2K27 Control Layer</div>
                  </div>
                </div>
                <h1 className="admin-title admin-login-title">Monitor registrations from a futuristic command center.</h1>
                <p className="admin-lead">Review payment proofs, verify teams, inspect member details, and manage the entire registration pipeline from one clear operations dashboard.</p>
              </div>
              <div className="admin-meta-grid admin-login-meta">
                <div className="admin-mini-card"><strong className="admin-mono">Realtime Review</strong><span>Approve and reject payments from an operations-first layout.</span></div>
                <div className="admin-mini-card"><strong className="admin-mono">Team Intel</strong><span>Expand each row to inspect all team members and event selections.</span></div>
                <div className="admin-mini-card"><strong className="admin-mono">Clean Workflow</strong><span>Search, filter, edit, and delete without leaving the dashboard.</span></div>
              </div>
            </div>
          </section>

          <section className="admin-login-card">
            <div className="admin-login-content">
              <div className="admin-kicker admin-mono">SECURE ACCESS</div>
              <h2 style={{ fontSize: 30, fontWeight: 800, marginTop: 10 }}>Administrator Login</h2>
              <p style={{ color: 'var(--text-dim)', marginTop: 10, lineHeight: 1.7 }}>Use your admin credentials to unlock the registration command center.</p>
              <div className="admin-login-support">
                <span className="admin-login-support-chip admin-mono">LIVE QUEUE</span>
                <span className="admin-login-support-chip admin-mono">PAYMENT REVIEW</span>
                <span className="admin-login-support-chip admin-mono">TEAM RECORDS</span>
              </div>

              <div className="admin-login-form-card">
                <form onSubmit={submit} className="admin-login-form">
                  <div>
                    <label className="admin-label admin-mono">Admin Email</label>
                    <input className="admin-input" type="email" placeholder="Enter you E-Mail" value={email} onChange={(event) => setEmail(event.target.value)} required />
                  </div>
                  <div>
                    <label className="admin-label admin-mono">Password</label>
                    <div style={{ position: 'relative' }}>
                      <input className="admin-input" type={showPassword ? 'text' : 'password'} placeholder="Enter your password" value={password} onChange={(event) => setPassword(event.target.value)} required />
                      <button type="button" onClick={() => setShowPassword((prev) => !prev)} className="admin-mono admin-password-toggle">
                        {showPassword ? 'HIDE' : 'SHOW'}
                      </button>
                    </div>
                  </div>

                  {error && <div className="admin-detail-card" style={{ color: 'var(--danger-accent)', borderColor: 'rgba(200,50,60,0.18)', background: 'rgba(200,50,60,0.08)' }}>{error}</div>}

                  <button type="submit" disabled={loading} className="admin-terminal-btn admin-mono admin-submit">
                    {loading ? 'AUTHENTICATING...' : 'ENTER DASHBOARD'}
                  </button>
                </form>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function AdminBootPage() {
  return (
    <div className="admin-shell">
      <AdminThemeStyles />
      <div className="admin-login-shell">
        <div className="admin-login-grid" style={{ maxWidth: 760 }}>
          <section className="admin-login-card">
            <div className="admin-login-content">
              <div className="admin-brand">
                <div className="admin-brand-badge admin-mono">NX</div>
                <div>
                  <div className="admin-kicker admin-mono">ADMIN CONSOLE</div>
                  <div style={{ fontWeight: 800, fontSize: 20, marginTop: 6 }}>NEXGEN AI 2K27 Control Layer</div>
                </div>
              </div>
              <h1 className="admin-title" style={{ fontSize: 'clamp(2rem, 4vw, 3.2rem)', marginTop: 28 }}>
                Restoring administrator session.
              </h1>
              <p className="admin-lead">
                Preparing the registration dashboard and validating secure local session state.
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

type EventStatusFilter = 'all' | 'verified' | 'pending';

function matchesEventStatus(paymentVerified: boolean | null, filter: EventStatusFilter) {
  if (filter === 'verified') return paymentVerified === true;
  if (filter === 'pending') return paymentVerified === null;
  return true;
}

// Event-wise registrations: teams and students per event, counted on the server from saved registrations.
function EventWiseRegistrations({ token }: { token: string }) {
  const statistics = useQuery(api.registrations.getEventStatistics, { token });
  const [statusFilter, setStatusFilter] = useState<EventStatusFilter>('all');
  const [openEventKey, setOpenEventKey] = useState<string | null>(null);

  const events = (statistics?.events ?? []).map((event) => {
    const teams = event.teams.filter((team) => matchesEventStatus(team.payment_verified, statusFilter));
    return { ...event, teams, teamCount: teams.length, studentCount: teams.reduce((sum, team) => sum + team.member_count, 0) };
  });
  const openEvent = events.find((event) => event.key === openEventKey) ?? null;

  return (
    <section className="admin-panel" style={{ marginBottom: 26 }}>
      <div className="admin-panel-content">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, flexWrap: 'wrap' }}>
          <div>
            <div className="admin-kicker admin-mono">EVENT-WISE REGISTRATIONS</div>
            <div style={{ marginTop: 6, color: 'var(--text-dim)', fontSize: 13 }}>Teams and students per event. Click an event to see its teams and members.</div>
          </div>
          <div className="admin-filters">
            {(['all', 'verified', 'pending'] as const).map((value) => (
              <button key={value} className="admin-filter-btn admin-mono" data-active={statusFilter === value} onClick={() => setStatusFilter(value)}>
                {value === 'all' ? 'ALL TEAMS' : value === 'verified' ? 'VERIFIED' : 'PENDING'}
              </button>
            ))}
          </div>
        </div>

        {statistics === undefined ? (
          <div className="admin-empty" style={{ padding: '32px 12px' }}>Loading event statistics...</div>
        ) : statistics === null ? null : (
          <>
            {statistics.truncated && (
              <div className="admin-mono" style={{ marginTop: 14, color: 'var(--warning-accent)', fontSize: 12 }}>Showing the first 5000 registrations only.</div>
            )}
            <div style={{ marginTop: 20, display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(140px,1fr))', gap: 12 }}>
              {events.map((event) => {
                const isOpen = event.key === openEventKey;
                return (
                  <button
                    key={event.key}
                    type="button"
                    className="admin-detail-card"
                    onClick={() => setOpenEventKey(isOpen ? null : event.key)}
                    aria-expanded={isOpen}
                    style={{
                      textAlign: 'left',
                      cursor: 'pointer',
                      color: 'inherit',
                      font: 'inherit',
                      borderColor: isOpen ? 'var(--cyan-accent)' : undefined,
                      background: isOpen ? 'rgba(79,53,214,0.06)' : undefined,
                    }}
                  >
                    <div className="admin-kicker admin-mono" style={{ color: 'var(--text-dim)' }}>{event.category.toUpperCase()}{event.legacy ? ' · REMOVED EVENT' : ''}</div>
                    <div style={{ fontWeight: 800, fontSize: 16, marginTop: 6 }}>{event.name}</div>
                    <div style={{ display: 'flex', gap: 18, marginTop: 12 }}>
                      <div>
          <div className="admin-metric" style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.04em' }}>{event.teamCount}</div>
          <div className="admin-mono" style={{ color: 'var(--cyan-accent)', fontSize: 11, fontWeight: 700 }}>TEAMS</div>
        </div>
        <div>
          <div className="admin-metric" style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.04em' }}>{event.studentCount}</div>
                        <div className="admin-mono" style={{ color: 'var(--cyan-accent)', fontSize: 11, fontWeight: 700 }}>STUDENTS</div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {openEvent && (
              <div style={{ marginTop: 18, display: 'grid', gap: 12 }}>
                <div className="admin-mono" style={{ fontWeight: 700, fontSize: 13 }}>
                  {openEvent.name}: {openEvent.teamCount} {openEvent.teamCount === 1 ? 'team' : 'teams'}, {openEvent.studentCount} {openEvent.studentCount === 1 ? 'student' : 'students'}
                </div>
                {openEvent.teams.length === 0 ? (
                  <div className="admin-detail-card" style={{ color: 'var(--text-dim)', fontSize: 13 }}>No teams in this event for the selected filter.</div>
                ) : (
                  openEvent.teams.map((team, index) => {
                    const status = getRegistrationReviewStatus({
                      technical_event: [],
                      is_ramco_team: team.is_ramco_team,
                      on_spot: team.on_spot,
                      payment_verified: team.payment_verified ?? undefined,
                    });
                    return (
                      <div key={team.id} className="admin-detail-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                          <div>
                            <div style={{ fontWeight: 800 }}>{index + 1}. {team.team_name}</div>
                            <div style={{ color: 'var(--text-dim)', fontSize: 12, marginTop: 4 }}>{team.college_name}</div>
                          </div>
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            <span className="admin-chip admin-mono">{team.member_count} {team.member_count === 1 ? 'STUDENT' : 'STUDENTS'}</span>
                            {team.on_spot && <span className="admin-chip admin-mono">ON SPOT</span>}
                            <span className="admin-chip admin-mono" style={{ color: status.color, background: status.bg, borderColor: status.border }}>{status.label}</span>
                          </div>
                        </div>
                        <div className="admin-detail-grid" style={{ marginTop: 12 }}>
                          {team.members.map((member) => (
                            <div key={member.index}>
                              <strong className="admin-mono">{member.index === 1 ? 'TEAM LEAD' : `MEMBER ${member.index}`}</strong>
                              <div style={{ fontWeight: 700 }}>{member.name}</div>
                              <div style={{ color: 'var(--text-dim)', marginTop: 4 }}>{member.college_id || 'No Register Number'}</div>
                              <div style={{ color: 'var(--text-dim)', marginTop: 2 }}>{member.phone || 'No phone'}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}

// Read-only data check: lists problems in saved registrations without changing anything.
function DataIntegrityReport({ token }: { token: string }) {
  const report = useQuery(api.registrations.getDataIntegrityReport, { token });
  const [open, setOpen] = useState(false);
  if (!report) return null;
  const issueCount = report.issues.length;

  return (
    <section className="admin-panel" style={{ marginBottom: 26 }}>
      <div className="admin-panel-content">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <div>
            <div className="admin-kicker admin-mono">DATA CHECK</div>
            <div style={{ marginTop: 6, fontWeight: 700 }}>
              {issueCount === 0 ? `No problems found in ${report.checked_teams} ${report.checked_teams === 1 ? 'team' : 'teams'}.` : `${issueCount} ${issueCount === 1 ? 'problem' : 'problems'} found in ${report.checked_teams} ${report.checked_teams === 1 ? 'team' : 'teams'}.`}
            </div>
            <div style={{ marginTop: 4, color: 'var(--text-dim)', fontSize: 13 }}>Checks team sizes, events, students listed in more than one team, and transaction IDs or payment screenshots used by more than one team. Nothing is changed automatically.</div>
          </div>
          {issueCount > 0 && (
            <button className="admin-filter-btn admin-mono" data-active={open} onClick={() => setOpen((value) => !value)}>
              {open ? 'HIDE DETAILS' : 'SHOW DETAILS'}
            </button>
          )}
        </div>
        {open && issueCount > 0 && (
          <div style={{ marginTop: 18, display: 'grid', gap: 10 }}>
            {report.issues.map((issue, index) => (
              <div key={`${issue.type}-${index}`} className="admin-detail-card">
                <div className="admin-mono" style={{ color: 'var(--warning-accent)', fontSize: 11, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase' }}>{issue.type}</div>
                <div style={{ fontWeight: 700, marginTop: 6 }}>{issue.teams.join(', ')}</div>
                <div style={{ color: 'var(--text-dim)', fontSize: 13, marginTop: 4 }}>{issue.detail}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function AdminPage({ adminEmail, token, onLogout }: { adminEmail: string; token: string; onLogout: () => void }) {
  const registrations = useQuery(api.registrations.getAllRegistrations, { token });
  const verifyPayment = useMutation(api.registrations.verifyPayment);
  const deleteRegistration = useMutation(api.registrations.deleteRegistration);
  const [search, setSearch] = useState('');
  const [collegeFilter, setCollegeFilter] = useState<'all' | 'internal' | 'external'>('all');
  const [editReg, setEditReg] = useState<Reg | null>(null);
  const [verifyingId, setVerifyingId] = useState<Id<'registrations'> | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean; download?: { href: string; filename: string } } | null>(null);
  const toastDownloadHref = toast?.download?.href;

  useEffect(() => () => {
    if (toastDownloadHref) window.URL.revokeObjectURL(toastDownloadHref);
  }, [toastDownloadHref]);

  // The server returns null when the login session is missing or expired.
  useEffect(() => {
    if (registrations === null) onLogout();
  }, [registrations, onLogout]);

  const items = registrations ?? [];
  const normalizedSearch = search.trim().toLowerCase();
  const filtered = items.filter((registration) => {
    const collegeCategory = getRegistrationCollegeCategory(registration);
    const matchesSearch = !normalizedSearch || getRegistrationSearchBlob(registration).includes(normalizedSearch);
    const matchesCollegeFilter = collegeFilter === 'all' || collegeFilter === collegeCategory.key;

    return matchesSearch && matchesCollegeFilter;
  });

  const totalMembers = items.reduce((sum, registration) => sum + getRegistrationMemberCount(registration), 0);
  const visibleMembers = filtered.reduce((sum, registration) => sum + getRegistrationMemberCount(registration), 0);
  const internalCollegeTeams = items.filter((registration) => getRegistrationCollegeCategory(registration).key === 'internal');
  const externalCollegeTeams = items.filter((registration) => getRegistrationCollegeCategory(registration).key === 'external');

  const stats = {
    total: items.length,
    totalMembers,
    verified: items.filter((registration) => getRegistrationReviewStatus(registration).key === 'verified').length,
    pending: items.filter((registration) => getRegistrationReviewStatus(registration).key === 'pending').length,
    internalCollegeTeams: internalCollegeTeams.length,
    internalCollegeMembers: internalCollegeTeams.reduce((sum, registration) => sum + getRegistrationMemberCount(registration), 0),
    externalCollegeTeams: externalCollegeTeams.length,
    externalCollegeMembers: externalCollegeTeams.reduce((sum, registration) => sum + getRegistrationMemberCount(registration), 0),
  };

  const acceptedRegistrations = items
    .filter((registration) => getRegistrationReviewStatus(registration).key === 'verified')
    .slice()
    .sort((left, right) => left.created_at - right.created_at);

  const handleDelete = async (id: Id<'registrations'>) => {
    if (!confirm('Delete this registration? This cannot be undone.')) return;
    try {
      await deleteRegistration({ id, token });
    } catch (err) {
      setToast({ msg: getAdminErrorMessage(err, 'Delete failed.'), ok: false });
      setTimeout(() => setToast(null), 4000);
    }
  };

  const handleVerify = async (id: Id<'registrations'>, verified: boolean) => {
    const label = verified ? 'VERIFY' : 'REJECT';
    if (!confirm(`${label} this team? An email will be sent to all listed team members.`)) return;
    setVerifyingId(id);
    try {
      await verifyPayment({ id, verified, token });
      setToast({ msg: `Team ${verified ? 'verified' : 'rejected'}.`, ok: true });
    } catch (err) {
      setToast({ msg: getAdminErrorMessage(err, 'Action failed.'), ok: false });
    } finally {
      setVerifyingId(null);
      setTimeout(() => setToast(null), 4000);
    }
  };

  const handleExportAcceptedPdf = async () => {
    if (registrations === undefined) {
      setToast({ msg: 'Registrations are still loading.', ok: false });
      setTimeout(() => setToast(null), 4000);
      return;
    }

    if (acceptedRegistrations.length === 0) {
      setToast({ msg: 'No accepted teams are available for export yet.', ok: false });
      setTimeout(() => setToast(null), 4000);
      return;
    }

    try {
      const pdfContent = await buildAcceptedRegistrationsPdfContent(acceptedRegistrations);
      const pdfBlob = new Blob([pdfContent], { type: 'application/pdf' });
      const objectUrl = window.URL.createObjectURL(pdfBlob);
      const exportDate = new Date().toISOString().slice(0, 10);
      setToast({
        msg: 'Attendance PDF is ready. Use Download PDF to save it or Open PDF to view it.',
        ok: true,
        download: { href: objectUrl, filename: `nexgen-attendance-sheet-${exportDate}.pdf` },
      });
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'PDF export failed.', ok: false });
      setTimeout(() => setToast(null), 4000);
    }
  };

  const handleExportStatsPdf = async () => {
    if (registrations === undefined) {
      setToast({ msg: 'Registrations are still loading.', ok: false });
      setTimeout(() => setToast(null), 4000);
      return;
    }

    try {
      setToast({ msg: 'Generating Statistics PDF...', ok: true });
      const pdfContent = await buildStatsPdfContent(items);
      const pdfBlob = new Blob([pdfContent], { type: 'application/pdf' });
      const objectUrl = window.URL.createObjectURL(pdfBlob);
      const exportDate = new Date().toISOString().slice(0, 10);
      setToast({
        msg: 'Statistics PDF is ready. Use Download PDF to save it or Open PDF to view it.',
        ok: true,
        download: { href: objectUrl, filename: `nexgen-statistics-report-${exportDate}.pdf` },
      });
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Statistics PDF export failed.', ok: false });
      setTimeout(() => setToast(null), 4000);
    }
  };

  return (
    <AdminTokenContext.Provider value={token}>
    <div className="admin-shell">
      <AdminThemeStyles />

      {toast && (
        <div style={{
          position: 'fixed', bottom: toast.download ? 88 : 28, right: 28, zIndex: 9999,
          background: toast.ok ? '#E3F5EE' : '#FBE9EA',
          border: `1px solid ${toast.ok ? 'rgba(18,128,92,0.35)' : 'rgba(200,50,60,0.35)'}`,
          color: toast.ok ? '#12805C' : '#C8323C',
          padding: '14px 22px', borderRadius: 14, fontFamily: 'inherit',
          fontSize: 13, fontWeight: 700, boxShadow: '0 1px 2px rgba(21,23,61,.06), 0 12px 32px -12px rgba(21,23,61,.25)',
          maxWidth: 380,
        }}>
          {toast.ok ? '✅' : '❌'} {toast.msg}
        </div>
      )}

      {toast?.download && (
        <div role="status" aria-live="polite" style={{ position: 'fixed', right: 16, bottom: 16, zIndex: 10000, display: 'flex', gap: 8, flexWrap: 'wrap', maxWidth: 'calc(100vw - 32px)', padding: 12, borderRadius: 14, background: '#E3F5EE', border: '1px solid rgba(18,128,92,0.35)', boxShadow: '0 12px 32px -12px rgba(21,23,61,.25)' }}>
          <a href={toast.download.href} download={toast.download.filename} className="admin-terminal-btn admin-mono" style={{ textDecoration: 'none' }}>
            DOWNLOAD PDF
          </a>
          <a href={toast.download.href} target="_blank" rel="noopener noreferrer" className="admin-terminal-btn admin-mono" style={{ textDecoration: 'none' }}>
            OPEN PDF
          </a>
          <button type="button" onClick={() => setToast(null)} className="admin-terminal-btn admin-mono">
            CLOSE
          </button>
        </div>
      )}

      <header className="admin-topbar">
        <div className="admin-topbar-inner">
          <div className="admin-brand">
            <div className="admin-brand-badge admin-mono">NX</div>
            <div>
              <div className="admin-kicker admin-mono">ADMIN GRID</div>
              <div style={{ fontWeight: 800, fontSize: 18, marginTop: 4 }}>NEXGEN AI 2K27 Registration Dashboard</div>
            </div>
          </div>
          <div className="admin-action-row">
            <span className="admin-chip admin-mono">{adminEmail}</span>
            <button
              onClick={handleExportStatsPdf}
              className="admin-terminal-btn admin-mono"
              disabled={registrations === undefined}
              style={{ opacity: registrations === undefined ? 0.55 : 1, cursor: registrations === undefined ? 'not-allowed' : 'pointer' }}
            >
              DOWNLOAD STATS PDF
            </button>
            <button
              onClick={handleExportAcceptedPdf}
              className="admin-terminal-btn admin-mono"
              disabled={registrations === undefined || acceptedRegistrations.length === 0}
              style={{ opacity: registrations === undefined || acceptedRegistrations.length === 0 ? 0.55 : 1, cursor: registrations === undefined || acceptedRegistrations.length === 0 ? 'not-allowed' : 'pointer' }}
            >
              DOWNLOAD ATTENDANCE PDF
            </button>
            <button onClick={onLogout} className="admin-terminal-btn admin-mono">LOG OUT</button>
          </div>
        </div>
      </header>

      <main className="admin-container">
        <section className="admin-hero">
          <div className="admin-panel">
            <div className="admin-panel-content">
              <div className="admin-kicker admin-mono">ADMIN DASHBOARD</div>
              <h1 className="admin-title">Team registrations</h1>
              <p className="admin-lead">Search, review, verify, and manage all registrations from one place.</p>
            </div>
          </div>

          <div className="admin-panel">
            <div className="admin-panel-content">
              <div className="admin-kicker admin-mono">LIVE STATUS</div>
              <div style={{ marginTop: 22, display: 'grid', gap: 12 }}>
                <div className="admin-detail-card"><strong className="admin-mono">Live Queue</strong><div>{stats.pending} registrations currently need review.</div></div>
                <div className="admin-detail-card"><strong className="admin-mono">Verified Coverage</strong><div>{stats.verified} teams are already approved by admin.</div></div>
              </div>
            </div>
          </div>
        </section>

        <section className="admin-stat-grid">
          <MetricCard label="TOTAL" value={String(stats.total)} detail={`${stats.totalMembers} MEMBERS`} subcopy="Total registrations currently stored in the event system." />
          <MetricCard label="VERIFIED" value={String(stats.verified)} subcopy="Teams with approved payment verification." />
          <MetricCard label="PENDING" value={String(stats.pending)} subcopy="Registrations waiting for admin review." />
          <MetricCard label="EXTERNAL COLLEGE" value={String(stats.externalCollegeTeams)} detail={`${stats.externalCollegeMembers} MEMBERS`} subcopy="Teams from colleges outside RIT." />
          <MetricCard label="INTERNAL COLLEGE" value={String(stats.internalCollegeTeams)} detail={`${stats.internalCollegeMembers} MEMBERS`} subcopy="Teams from RIT internal registrations." />
        </section>

        <EventWiseRegistrations token={token} />
        <DataIntegrityReport token={token} />

        <section className="admin-toolbar">
          <input className="admin-search" placeholder="Search any column: team, college, members, email, phone, events, transaction, on spot, date..." value={search} onChange={(event) => setSearch(event.target.value)} />
          <div style={{ display: 'grid', gap: 10, justifyItems: 'end' }}>
            <div>
              <div className="admin-kicker admin-mono" style={{ marginBottom: 6 }}>COLLEGE</div>
              <div className="admin-filters">
                {(['all', 'internal', 'external'] as const).map((value) => (
                  <button key={value} className="admin-filter-btn admin-mono" data-active={collegeFilter === value} onClick={() => setCollegeFilter(value)}>
                    {value === 'all' ? 'ALL COLLEGES' : value === 'internal' ? 'INTERNAL COLLEGE' : 'EXTERNAL COLLEGE'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="admin-data-shell">
          <div className="admin-data-head">
            <div>
              <div className="admin-kicker admin-mono">REGISTRATION STREAM</div>
              <div style={{ marginTop: 6, fontWeight: 700 }}>{filtered.length} visible teams</div>
              <div style={{ marginTop: 4, color: 'var(--text-dim)', fontSize: 13 }}>{visibleMembers} visible members</div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span className="admin-chip admin-mono">{acceptedRegistrations.length} ACCEPTED TEAMS READY</span>
              <span className="admin-chip admin-mono">CLICK A ROW TO EXPAND</span>
            </div>
          </div>
          <div className="admin-table-wrap">
            {registrations === undefined ? (
              <div className="admin-empty">Loading registrations...</div>
            ) : filtered.length === 0 ? (
              <div className="admin-empty">No registrations matched the current search or filter.</div>
            ) : (
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Team</th>
                    <th>Members</th>
                    <th>Events</th>
                    <th>On Spot</th>
                    <th>Status</th>
                    <th>Proof</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((registration) => (
                    <RegRow key={registration._id} reg={registration} onEdit={setEditReg} onDelete={handleDelete} onVerify={handleVerify} verifyingId={verifyingId} />
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </main>

      {editReg && <EditModal reg={editReg} onClose={() => setEditReg(null)} />}
    </div>
    </AdminTokenContext.Provider>
  );
}

export default function AdminRoot() {
  const adminSessionRaw = useSyncExternalStore(
    subscribeToAdminSession,
    getAdminSessionSnapshot,
    getAdminSessionServerSnapshot
  );

  const convex = useConvex();
  // A saved login from before session tokens (email only) is treated as logged out.
  const session = adminSessionRaw ? parseAdminSession(adminSessionRaw) : null;

  const handleLogin = (nextSession: AdminSession) => {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
    emitAdminSessionChange();
  };

  const handleLogout = useCallback(() => {
    const saved = parseAdminSession(window.localStorage.getItem(SESSION_KEY) || '');
    window.localStorage.removeItem(SESSION_KEY);
    emitAdminSessionChange();
    if (saved) void convex.mutation(api.registrations.logoutSession, { token: saved.token }).catch(() => undefined);
  }, [convex]);

  if (adminSessionRaw === null) return <AdminBootPage />;
  if (!session) return <LoginPage onLogin={handleLogin} />;

  return <AdminPage adminEmail={session.email} token={session.token} onLogout={handleLogout} />;
}
