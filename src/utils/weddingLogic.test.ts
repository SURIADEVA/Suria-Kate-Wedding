import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildIcsContent,
  buildRsvpCsv,
  buildRsvpEmailPayload,
  buildRsvpMailtoUrl,
  computeCountdown,
  escapeHtml,
  formatDriveDate,
  formatFileSize,
  generatePassCode,
  getDanceRoleLabel,
  getDriveTypeLabel,
  isDriveFolder,
  RSVP_HOST_EMAIL,
  RSVP_WEB3FORMS_ACCESS_KEY,
  RSVP_WEB3FORMS_URL,
  validateRsvpInput,
} from './weddingLogic';

test('escapeHtml escapes dangerous HTML characters', () => {
  assert.equal(escapeHtml('<script>"test"&\'x\''), '&lt;script&gt;&quot;test&quot;&amp;&#39;x&#39;');
});

test('computeCountdown calculates remaining days, hours, minutes accurately', () => {
  const target = new Date('2027-02-14T15:30:00+08:00').getTime();
  const twoDaysThreeHoursTenMin = ((2 * 24 + 3) * 60 + 10) * 60000;
  const result = computeCountdown(target - twoDaysThreeHoursTenMin, target);
  assert.deepEqual(result, { days: 2, hours: 3, minutes: 10, isPast: false });
});

test('computeCountdown clamps past dates to zero', () => {
  const target = new Date('2027-02-14T15:30:00+08:00').getTime();
  assert.deepEqual(computeCountdown(target + 5000, target), {
    days: 0,
    hours: 0,
    minutes: 0,
    isPast: true,
  });
});

test('validateRsvpInput requires name, valid email, choice, max 2 guests, and +1 name', () => {
  assert.equal(
    validateRsvpInput({ name: '', email: 'a@b.com', choice: 'accept' }).valid,
    false
  );
  assert.equal(
    validateRsvpInput({ name: 'Mei', email: 'not-an-email', choice: 'accept' }).valid,
    false
  );
  assert.equal(
    validateRsvpInput({ name: 'Mei', email: 'mei@example.com', choice: null }).valid,
    false
  );
  assert.equal(
    validateRsvpInput({ name: 'Mei', email: 'mei@example.com', choice: 'accept', guests: '1' }).valid,
    true
  );
  assert.equal(
    validateRsvpInput({ name: 'Mei', email: 'mei@example.com', choice: 'accept', guests: '2', plusOneName: '' }).valid,
    false
  );
  assert.equal(
    validateRsvpInput({ name: 'Mei', email: 'mei@example.com', choice: 'accept', guests: '2', plusOneName: 'Darren' }).valid,
    true
  );
  assert.equal(
    validateRsvpInput({ name: 'Mei', email: 'mei@example.com', choice: 'accept', guests: '3' }).valid,
    false
  );
  assert.equal(
    validateRsvpInput({ name: 'Mei', email: 'mei@example.com', choice: 'decline', guests: '2', plusOneName: '' }).valid,
    true
  );
});

test('generatePassCode is deterministic and reflects attendance choice', () => {
  const acceptCode = generatePassCode('Katy & Suri', 'accept');
  const declineCode = generatePassCode('Katy & Suri', 'decline');
  assert.match(acceptCode, /^SK-L1-\d{3}$/);
  assert.match(declineCode, /^SK-WL-\d{3}$/);
  assert.equal(acceptCode, generatePassCode('katy & suri', 'accept'));
});

test('getDanceRoleLabel returns clear descriptions for all roles', () => {
  assert.match(getDanceRoleLabel('katy-floor'), /Katy/);
  assert.match(getDanceRoleLabel('suri-spectator'), /Suriadeva/);
  assert.match(getDanceRoleLabel('lemon-tea-decides'), /iced lemon tea/i);
});

test('buildIcsContent includes venue, date, and first-floor no-lift note', () => {
  const ics = buildIcsContent();
  assert.ok(ics.includes('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('LimaPulo Terrace'));
  assert.ok(ics.includes('No Lift'));
  assert.ok(ics.includes('Suriadeva & Katy Lee'));
});

test('buildRsvpCsv escapes commas and quotes and includes plus-one name', () => {
  const csv = buildRsvpCsv([
    {
      name: 'Mei, "Ling"',
      email: 'mei@example.com',
      choice: 'accept',
      guests: '2',
      plusOneName: 'Darren Tan',
      events: ['3:30 pm · Photoshoot', '5:00 pm · Celebration & Dinner'],
      menu: 'Classic Heritage Feast',
      danceRole: 'katy-floor',
      note: 'No peanuts, please',
      passCode: 'SK-L1-947',
      submittedAt: '2026-12-27T09:00:00.000Z',
    },
  ]);
  assert.ok(csv.includes('Pass Code,Name,Email,Status,Guests,+1 Guest Name'));
  assert.ok(csv.includes('"Mei, ""Ling"""'));
  assert.ok(csv.includes('Darren Tan'));
  assert.ok(csv.includes('"No peanuts, please"'));
});

test('Drive metadata formatting helpers handle folders, types, sizes, and dates', () => {
  assert.equal(formatFileSize(undefined), '—');
  assert.equal(formatFileSize('512'), '512 B');
  assert.equal(formatFileSize('2048'), '2.0 KB');
  assert.equal(formatFileSize('3145728'), '3.0 MB');
  assert.equal(isDriveFolder('application/vnd.google-apps.folder'), true);
  assert.equal(isDriveFolder('application/pdf'), false);
  assert.equal(getDriveTypeLabel('application/vnd.google-apps.spreadsheet'), 'Google Sheet');
  assert.equal(getDriveTypeLabel('application/pdf'), 'PDF');
  assert.equal(getDriveTypeLabel('image/jpeg'), 'Image');
  assert.equal(formatDriveDate('invalid'), '—');
  assert.match(formatDriveDate('2027-02-14T15:30:00+08:00'), /2027/);
});

test('buildRsvpEmailPayload and buildRsvpMailtoUrl target the host email with +1 details', () => {
  const rec = {
    name: 'Mei Ling',
    email: 'mei@example.com',
    choice: 'accept' as const,
    guests: '2',
    plusOneName: 'Darren Tan',
    events: ['5:00 pm · Celebration & Dinner'],
    menu: 'Classic Heritage Feast (Ayam, Lamb, Fish)',
    danceRole: 'katy-floor' as const,
    note: 'No peanuts',
    passCode: 'SK-L1-947',
    submittedAt: '2026-12-27T10:30:00.000Z',
  };
  const payload = buildRsvpEmailPayload(rec);
  assert.equal(payload.access_key, RSVP_WEB3FORMS_ACCESS_KEY);
  assert.equal(payload.replyto, 'mei@example.com');
  assert.equal(payload['+1 Guest Name'], 'Darren Tan');
  assert.ok(payload.subject.includes('Mei Ling'));
  assert.equal(RSVP_HOST_EMAIL, 'vannimuthusuriadeva@gmail.com');
  assert.equal(RSVP_WEB3FORMS_URL, 'https://api.web3forms.com/submit');

  const mailto = buildRsvpMailtoUrl(rec);
  assert.ok(mailto.startsWith('mailto:vannimuthusuriadeva@gmail.com?'));
  assert.ok(mailto.includes('Darren%20Tan'));
  assert.ok(mailto.includes('SK-L1-947'));
});


