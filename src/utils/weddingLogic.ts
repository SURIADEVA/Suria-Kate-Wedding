export type RsvpChoice = 'accept' | 'decline';
export type DanceRole = 'katy-floor' | 'suri-spectator' | 'lemon-tea-decides';

export interface RsvpRecord {
  name: string;
  email: string;
  choice: RsvpChoice;
  guests: string;
  plusOneName?: string;
  events: string[];
  menu: string;
  danceRole: DanceRole;
  stairsAcknowledged?: boolean;
  note: string;
  passCode: string;
  submittedAt: string;
}

export interface ValidationResult {
  valid: boolean;
  error: string;
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  isPast: boolean;
}

export const WEDDING_TARGET_ISO = '2027-02-14T15:30:00+08:00';
export const RSVP_DEADLINE_LABEL = 'January 7, 2027';
export const RSVP_HOST_EMAIL = 'vannimuthusuriadeva@gmail.com';
export const RSVP_WEB3FORMS_ACCESS_KEY = '7d894a49-ccfc-4f80-8b75-c41b469229a6';
export const RSVP_WEB3FORMS_URL = 'https://api.web3forms.com/submit';

export function escapeHtml(str: unknown): string {
  return String(str ?? '').replace(/[&<>"']/g, (ch) => {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return map[ch] || ch;
  });
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function computeCountdown(nowMs: number, targetMs: number = new Date(WEDDING_TARGET_ISO).getTime()): CountdownParts {
  const raw = targetMs - nowMs;
  if (raw <= 0) {
    return { days: 0, hours: 0, minutes: 0, isPast: true };
  }
  const days = Math.floor(raw / 86400000);
  const hours = Math.floor((raw % 86400000) / 3600000);
  const minutes = Math.floor((raw % 3600000) / 60000);
  return { days, hours, minutes, isPast: false };
}

export function validateRsvpInput(input: {
  name: string;
  email: string;
  choice: RsvpChoice | null;
  guests?: string;
  plusOneName?: string;
  stairsAcknowledged?: boolean;
}): ValidationResult {
  const name = input.name.trim();
  const email = input.email.trim();
  if (!name) {
    return { valid: false, error: 'Please tell us who is coming (or sending warm wishes from afar).' };
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { valid: false, error: 'Please enter a valid email address so we can keep your seat warm.' };
  }
  if (!input.choice) {
    return { valid: false, error: 'Please pick whether you joyfully accept or regretfully decline.' };
  }
  if (input.choice === 'accept') {
    if (input.guests && input.guests !== '1' && input.guests !== '2') {
      return { valid: false, error: 'Seats are limited to a maximum of 2 guests per invitation.' };
    }
    if (input.guests === '2' && !input.plusOneName?.trim()) {
      return { valid: false, error: 'Please include your +1 guest’s full name so we can save their seat.' };
    }
  }
  return { valid: true, error: '' };
}

export function generatePassCode(name: string, choice: RsvpChoice): string {
  const cleaned = name.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  let hash = 0;
  for (let i = 0; i < cleaned.length; i++) {
    hash = (hash * 31 + cleaned.charCodeAt(i)) % 900 + 100;
  }
  const prefix = choice === 'accept' ? 'SK-L1' : 'SK-WL';
  return `${prefix}-${hash || 214}`;
}

export function getDanceRoleLabel(role: DanceRole): string {
  switch (role) {
    case 'katy-floor':
      return 'Team Katy — Straight to the dance floor';
    case 'suri-spectator':
      return "Team Suriadeva — Respectfully admiring from the sidelines";
    case 'lemon-tea-decides':
      return 'Wildcard — Free-flow iced lemon tea will decide';
  }
}

export function buildIcsContent(): string {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SuriadevaAndKatyLee//LimaPuloKL2027//EN',
    'BEGIN:VEVENT',
    'UID:suriadeva-katy-union-2027@limapulo.kl',
    'DTSTAMP:20261227T000000Z',
    'DTSTART:20270214T073000Z',
    'DTEND:20270214T133000Z',
    'SUMMARY:Celebration of Union — Suriadeva & Katy Lee',
    'LOCATION:LimaPulo Terrace (1st Floor, No Lift), 27 Jalan Tong Shin, Bukit Bintang, Kuala Lumpur',
    'DESCRIPTION:3:30pm-5:00pm Photoshoot sessions | 5:00pm-7:00pm Celebration & Dinner | After 7:00pm Couple videos, games, music & dance! (Groom observes from a safe distance; Bride dances anytime.) First floor, vintage staircase only, no lift.',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildRsvpCsv(records: RsvpRecord[]): string {
  const headers = [
    'Pass Code',
    'Name',
    'Email',
    'Status',
    'Guests',
    '+1 Guest Name',
    'Chapters',
    'Menu',
    'Dance Role',
    'Notes',
    'Submitted At',
  ];
  const rows = records.map((rec) => [
    rec.passCode,
    rec.name,
    rec.email,
    rec.choice === 'accept' ? 'Joyfully Accepts' : 'Regretfully Declines',
    rec.choice === 'accept' ? rec.guests : '0',
    rec.choice === 'accept' && rec.guests === '2' ? rec.plusOneName ?? '' : '',
    rec.choice === 'accept' ? rec.events.join(' | ') : '',
    rec.choice === 'accept' ? rec.menu : '',
    rec.choice === 'accept' ? getDanceRoleLabel(rec.danceRole) : '',
    rec.note,
    rec.submittedAt,
  ]);
  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}

export function formatFileSize(size?: string | number): string {
  const bytes = Number(size);
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDriveDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function isDriveFolder(mimeType: string): boolean {
  return mimeType === 'application/vnd.google-apps.folder';
}

export function getDriveTypeLabel(mimeType: string): string {
  if (mimeType === 'application/vnd.google-apps.folder') return 'Folder';
  if (mimeType === 'application/vnd.google-apps.spreadsheet') return 'Google Sheet';
  if (mimeType === 'application/vnd.google-apps.document') return 'Google Doc';
  if (mimeType === 'application/vnd.google-apps.presentation') return 'Google Slides';
  if (mimeType === 'application/pdf') return 'PDF';
  if (mimeType.startsWith('image/')) return 'Image';
  if (mimeType.startsWith('video/')) return 'Video';
  if (mimeType === 'text/csv') return 'CSV Sheet';
  return 'File';
}

export function buildRsvpEmailPayload(rec: RsvpRecord): Record<string, string> {
  const statusLabel = rec.choice === 'accept' ? 'Joyfully Accepts' : 'Regretfully Declines';
  const guestsLabel =
    rec.choice === 'accept'
      ? rec.guests === '2' && rec.plusOneName
        ? `2 Guests (+1: ${rec.plusOneName})`
        : `${rec.guests} Guest${rec.guests === '1' ? '' : 's'}`
      : '0';

  return {
    access_key: RSVP_WEB3FORMS_ACCESS_KEY,
    subject: `Wedding RSVP: ${rec.name} — ${statusLabel} (${rec.passCode})`,
    from_name: 'Suriadeva & Katy Wedding RSVP',
    replyto: rec.email,
    'Pass Code': rec.passCode,
    'Guest Name': rec.name,
    'Guest Email': rec.email,
    Attendance: statusLabel,
    'Party Size': guestsLabel,
    '+1 Guest Name': rec.choice === 'accept' && rec.guests === '2' ? rec.plusOneName ?? '—' : '—',
    'Chapters Joining': rec.choice === 'accept' ? (rec.events.length ? rec.events.join(' | ') : 'Main Celebration') : '—',
    'Dinner Table Choice': rec.choice === 'accept' ? rec.menu : '—',
    'Dance Floor Allegiance': rec.choice === 'accept' ? getDanceRoleLabel(rec.danceRole) : '—',
    Notes: rec.note || '—',
    'Submitted At': rec.submittedAt,
  };
}

export function buildRsvpMailtoUrl(rec: RsvpRecord): string {
  const statusLabel = rec.choice === 'accept' ? 'Joyfully Accepts' : 'Regretfully Declines';
  const subject = `Wedding RSVP: ${rec.name} — ${statusLabel} (${rec.passCode})`;
  const lines = [
    `Pass Code: ${rec.passCode}`,
    `Guest Name: ${rec.name}`,
    `Email: ${rec.email}`,
    `Attendance: ${statusLabel}`,
  ];
  if (rec.choice === 'accept') {
    lines.push(`Party Size: ${rec.guests} Guest${rec.guests === '1' ? '' : 's'}`);
    if (rec.guests === '2' && rec.plusOneName) {
      lines.push(`+1 Guest Name: ${rec.plusOneName}`);
    }
    lines.push(`Chapters: ${rec.events.length ? rec.events.join(', ') : 'Main Celebration'}`);
    lines.push(`Menu: ${rec.menu}`);
    lines.push(`Dance Zone: ${getDanceRoleLabel(rec.danceRole)}`);
  }
  if (rec.note) {
    lines.push(`Notes: ${rec.note}`);
  }
  const params = new URLSearchParams({
    subject,
    body: lines.join('\n'),
  });
  return `mailto:${RSVP_HOST_EMAIL}?${params.toString().replace(/\+/g, '%20')}`;
}


