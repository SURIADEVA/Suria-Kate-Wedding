import {
  buildRsvpEmailPayload,
  buildRsvpMailtoUrl,
  escapeHtml,
  generatePassCode,
  getDanceRoleLabel,
  RSVP_DEADLINE_LABEL,
  RSVP_FORMSUBMIT_URL,
  RSVP_HOST_EMAIL,
  validateRsvpInput,
  type DanceRole,
  type RsvpChoice,
  type RsvpRecord,
} from '../utils/weddingLogic';

type EmailDeliveryStatus = 'sent' | 'needs_activation' | 'failed';

interface StoredRsvpRecord extends RsvpRecord {
  emailStatus?: EmailDeliveryStatus;
}

const RSVP_STORAGE_KEY = 'suriadeva_katy_pass_2027';

export function readSavedRsvp(): StoredRsvpRecord | null {
  try {
    const raw = localStorage.getItem(RSVP_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredRsvpRecord>;
    if (!parsed.name || !parsed.choice) return null;
    return parsed as StoredRsvpRecord;
  } catch {
    return null;
  }
}

function saveRsvp(rec: StoredRsvpRecord): void {
  try {
    localStorage.setItem(RSVP_STORAGE_KEY, JSON.stringify(rec));
  } catch {
    // Ignore storage quota errors in restricted browsers.
  }
}

export interface RsvpMountOptions {
  container: HTMLElement;
  prefix: 'inline' | 'modal';
  onSaved?: (rec: RsvpRecord) => void;
  onDownloadIcs: () => void;
  onOpenDrive?: () => void;
}

export function renderRsvpMount(opts: RsvpMountOptions, forceEdit = false): void {
  const saved = readSavedRsvp();
  if (saved && !forceEdit) {
    renderPass(opts, saved);
  } else {
    renderForm(opts, saved);
  }
}

function renderForm(opts: RsvpMountOptions, prefill: RsvpRecord | null): void {
  const { container, prefix, onSaved, onDownloadIcs } = opts;
  let choice: RsvpChoice | null = prefill?.choice ?? null;
  const guestCount = prefill?.guests === '2' ? '2' : '1';
  const menuChoice = prefill?.menu ?? 'Classic Heritage Feast (Ayam, Lamb, Fish)';
  const danceRole: DanceRole = prefill?.danceRole ?? 'katy-floor';
  const savedEvents = Array.isArray(prefill?.events)
    ? prefill.events
    : ['3:30 pm · Photoshoot', '5:00 pm · Celebration & Dinner', '7:00 pm+ · Videos, Games & Dance'];

  const id = (name: string) => `${prefix}Rsvp${name}`;

  container.innerHTML = `
    <div class="rsvp-folio-header">
      <span class="rsvp-folio-eyebrow">LimaPulo Terrace · Kuala Lumpur</span>
      <h2 class="rsvp-folio-title">Kindly reply before ${RSVP_DEADLINE_LABEL}</h2>
      <p class="rsvp-folio-sub">Tell us how many plates of Bakwan Jagung to save, pick your menu, and choose your dance floor allegiance.</p>
      <p class="rsvp-folio-sub" style="margin-top:8px;padding:10px 14px;border-top:1px solid var(--line);border-bottom:1px solid var(--line);font-style:italic;color:var(--ink);">
        As this is an intimate, small-scale celebration in a cosy heritage dining hall with limited seating, we kindly limit each invitation to a maximum of <strong>2 guests</strong>. Our sincere apologies for the limitation — we truly appreciate your warmth and understanding.
      </p>
    </div>

    <form class="rsvp-inline-form" id="${id('Form')}" novalidate>
      <div class="rsvp-field-row">
        <div>
          <label class="rsvp-field-label" for="${id('Name')}">Your Full Name</label>
          <input class="contact-input" id="${id('Name')}" type="text" required placeholder="Your full name *" value="${escapeHtml(prefill?.name ?? '')}" />
        </div>
        <div>
          <label class="rsvp-field-label" for="${id('Email')}">Email Address</label>
          <input class="contact-input" id="${id('Email')}" type="email" required placeholder="you@example.com *" value="${escapeHtml(prefill?.email ?? '')}" />
        </div>
      </div>

      <div>
        <span class="rsvp-field-label">Attendance</span>
        <div class="rsvp-toggle-group">
          <button type="button" class="rsvp-toggle-btn ${choice === 'accept' ? 'selected' : ''}" data-rsvp-choice="accept">Joyfully Accepts</button>
          <button type="button" class="rsvp-toggle-btn ${choice === 'decline' ? 'selected' : ''}" data-rsvp-choice="decline">Regretfully Declines</button>
        </div>
      </div>

      <div id="${id('EventFields')}" style="${choice === 'decline' ? 'opacity:0.4;pointer-events:none;' : ''} display:flex; flex-direction:column; gap:16px;">
        <div>
          <span class="rsvp-field-label">Which Chapters Are You Joining?</span>
          <div class="rsvp-checks">
            <label><input type="checkbox" name="${prefix}_ev" value="3:30 pm · Photoshoot" ${savedEvents.includes('3:30 pm · Photoshoot') ? 'checked' : ''} /> 3:30 pm – 5:00 pm · Photoshoot Sessions</label>
            <label><input type="checkbox" name="${prefix}_ev" value="5:00 pm · Celebration & Dinner" ${savedEvents.includes('5:00 pm · Celebration & Dinner') ? 'checked' : ''} /> 5:00 pm – 7:00 pm · Celebration &amp; Dinner</label>
            <label><input type="checkbox" name="${prefix}_ev" value="7:00 pm+ · Videos, Games & Dance" ${savedEvents.includes('7:00 pm+ · Videos, Games & Dance') ? 'checked' : ''} /> After 7:00 pm · Videos, Games, Music &amp; Dance</label>
          </div>
        </div>

        <div class="rsvp-field-row">
          <div>
            <label class="rsvp-field-label" for="${id('Guests')}">Party Size (Max 2)</label>
            <select class="contact-select" id="${id('Guests')}">
              <option value="1" ${guestCount === '1' ? 'selected' : ''}>1 Guest</option>
              <option value="2" ${guestCount === '2' ? 'selected' : ''}>2 Guests (Me + 1)</option>
            </select>
          </div>
          <div>
            <label class="rsvp-field-label" for="${id('Menu')}">Dinner Table Choice</label>
            <select class="contact-select" id="${id('Menu')}">
              <option value="Classic Heritage Feast (Ayam, Lamb, Fish)" ${menuChoice.startsWith('Classic') ? 'selected' : ''}>Classic Feast (Ayam, Lamb &amp; Fish)</option>
              <option value="Vegetarian Set (Tofu Pongteh & Tempe)" ${menuChoice.startsWith('Vegetarian') ? 'selected' : ''}>Vegetarian Set (Pongteh &amp; Tempe)</option>
            </select>
          </div>
        </div>

        <div id="${id('PlusOneWrap')}" style="${guestCount === '2' ? 'display:block;' : 'display:none;'}">
          <label class="rsvp-field-label" for="${id('PlusOne')}">+1 Guest Full Name *</label>
          <input class="contact-input" id="${id('PlusOne')}" type="text" placeholder="Full name of your +1 guest *" value="${escapeHtml(prefill?.plusOneName ?? '')}" />
        </div>

        <div>
          <label class="rsvp-field-label" for="${id('Dance')}">After 7 PM Dance Floor Allegiance</label>
          <select class="contact-select" id="${id('Dance')}">
            <option value="katy-floor" ${danceRole === 'katy-floor' ? 'selected' : ''}>Team Katy — Dancing anytime, no excuses</option>
            <option value="suri-spectator" ${danceRole === 'suri-spectator' ? 'selected' : ''}>Team Suriadeva — Observing skills from a safe distance</option>
            <option value="lemon-tea-decides" ${danceRole === 'lemon-tea-decides' ? 'selected' : ''}>Wildcard — Depends on the free-flow iced lemon tea</option>
          </select>
        </div>

        <div>
          <label class="rsvp-field-label" for="${id('Note')}">Song Request, Dietary Note, or Funny Video Warning</label>
          <input class="contact-input" id="${id('Note')}" type="text" placeholder="e.g. No peanuts, need a chair by the door, or submitting blackmail video" value="${escapeHtml(prefill?.note ?? '')}" />
        </div>
      </div>

      <p id="${id('Err')}" role="alert" style="font-size:14px;color:#8E2C38;min-height:18px;"></p>

      <div class="rsvp-inline-footer">
        <button class="contact-submit" type="submit">Seal Response &amp; Issue Pass</button>
        <button type="button" class="inline-editorial-btn" id="${id('IcsBtn')}" style="font-size:14px;">Add 14 Feb 2027 to calendar (.ics)</button>
      </div>
    </form>
  `;

  container.querySelectorAll<HTMLButtonElement>('[data-rsvp-choice]').forEach((btn) => {
    btn.addEventListener('click', () => {
      choice = btn.dataset.rsvpChoice as RsvpChoice;
      container.querySelectorAll<HTMLButtonElement>('[data-rsvp-choice]').forEach((b) => {
        b.classList.toggle('selected', b === btn);
      });
      const fields = container.querySelector<HTMLElement>(`#${id('EventFields')}`);
      if (fields) {
        fields.style.opacity = choice === 'decline' ? '0.4' : '1';
        fields.style.pointerEvents = choice === 'decline' ? 'none' : 'auto';
      }
      const errEl = container.querySelector<HTMLElement>(`#${id('Err')}`);
      if (errEl) errEl.textContent = '';
    });
  });

  const guestsSelect = container.querySelector<HTMLSelectElement>(`#${id('Guests')}`);
  const plusOneWrap = container.querySelector<HTMLElement>(`#${id('PlusOneWrap')}`);
  guestsSelect?.addEventListener('change', () => {
    const show = guestsSelect.value === '2';
    if (plusOneWrap) plusOneWrap.style.display = show ? 'block' : 'none';
    const errEl = container.querySelector<HTMLElement>(`#${id('Err')}`);
    if (errEl) errEl.textContent = '';
  });

  container.querySelector(`#${id('IcsBtn')}`)?.addEventListener('click', onDownloadIcs);

  container.querySelector(`#${id('Form')}`)?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = (container.querySelector(`#${id('Name')}`) as HTMLInputElement).value.trim();
    const email = (container.querySelector(`#${id('Email')}`) as HTMLInputElement).value.trim();
    const guests = (container.querySelector(`#${id('Guests')}`) as HTMLSelectElement).value;
    const plusOneName = (container.querySelector(`#${id('PlusOne')}`) as HTMLInputElement).value.trim();
    const errEl = container.querySelector<HTMLElement>(`#${id('Err')}`);
    const submitBtn = container.querySelector<HTMLButtonElement>('button[type="submit"]');

    const validation = validateRsvpInput({
      name,
      email,
      choice,
      guests,
      plusOneName,
    });

    if (!validation.valid) {
      if (errEl) errEl.textContent = validation.error;
      return;
    }

    const events = Array.from(
      container.querySelectorAll<HTMLInputElement>(`input[name="${prefix}_ev"]:checked`)
    ).map((el) => el.value);

    const rec: StoredRsvpRecord = {
      name,
      email,
      choice: choice as RsvpChoice,
      guests,
      plusOneName: guests === '2' ? plusOneName : undefined,
      events,
      menu: (container.querySelector(`#${id('Menu')}`) as HTMLSelectElement).value,
      danceRole: (container.querySelector(`#${id('Dance')}`) as HTMLSelectElement).value as DanceRole,
      stairsAcknowledged: true,
      note: (container.querySelector(`#${id('Note')}`) as HTMLInputElement).value.trim(),
      passCode: generatePassCode(name, choice as RsvpChoice),
      submittedAt: new Date().toISOString(),
    };

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending RSVP…';
    }
    if (errEl) errEl.textContent = '';

    let emailStatus: EmailDeliveryStatus = 'failed';
    try {
      const res = await fetch(RSVP_FORMSUBMIT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(buildRsvpEmailPayload(rec)),
      });
      const data = (await res.json().catch(() => ({}))) as { success?: string | boolean; message?: string };
      const msg = String(data.message ?? '').toLowerCase();
      if (res.ok && String(data.success).toLowerCase() === 'true') {
        emailStatus = 'sent';
      } else if (msg.includes('activation') || msg.includes('activate')) {
        emailStatus = 'needs_activation';
      } else {
        emailStatus = 'failed';
      }
    } catch {
      emailStatus = 'failed';
    }

    rec.emailStatus = emailStatus;
    saveRsvp(rec);
    renderPass(opts, rec);
    onSaved?.(rec);
  });
}

function renderPass(opts: RsvpMountOptions, rec: StoredRsvpRecord): void {
  const { container, onDownloadIcs } = opts;
  const partyLabel = rec.choice === 'accept' ? ` · ${escapeHtml(rec.guests)} Guest${rec.guests === '1' ? '' : 's'}` : '';
  const plusOneLabel =
    rec.choice === 'accept' && rec.guests === '2' && rec.plusOneName
      ? ` (+1: ${escapeHtml(rec.plusOneName)})`
      : '';
  const mailtoUrl = buildRsvpMailtoUrl(rec);

  const deliveryHtml =
    rec.emailStatus === 'sent'
      ? `<p class="rsvp-delivery-note rsvp-delivery-ok">Sent to <strong>${escapeHtml(RSVP_HOST_EMAIL)}</strong> — thank you for replying!</p>`
      : rec.emailStatus === 'needs_activation'
        ? `<p class="rsvp-delivery-note rsvp-delivery-warn">Your pass is saved here! Please ask the couple to click the one-time activation email sent to <strong>${escapeHtml(RSVP_HOST_EMAIL)}</strong>, or tap <em>Email RSVP Directly</em> below.</p>`
        : `<p class="rsvp-delivery-note rsvp-delivery-warn">Your pass is saved on this device. If the automatic email could not go through, tap <em>Email RSVP Directly</em> below to send it to <strong>${escapeHtml(RSVP_HOST_EMAIL)}</strong>.</p>`;

  container.innerHTML = `
    <div class="rsvp-folio-header">
      <span class="rsvp-folio-eyebrow">LimaPulo Terrace · Confirmed Guest Pass</span>
      <h2 class="rsvp-folio-title">${rec.choice === 'accept' ? 'See You at LimaPulo Terrace!' : 'Warmly Noted in Kuala Lumpur'}</h2>
      <p class="rsvp-folio-sub">${
        rec.choice === 'accept'
          ? 'Your seat, Bakwan Jagung, and free-flow iced lemon tea are officially reserved.'
          : 'We will raise a glass of iced lemon tea in your honour from Kuala Lumpur.'
      }</p>
    </div>

    <div class="rsvp-inline-pass" data-testid="guest-pass-card">
      <div class="rsvp-inline-pass-head">
        <span>Pass #${escapeHtml(rec.passCode)}</span>
        <span>14 · II · 2027 · KL</span>
      </div>
      <div><strong>Guest(s):</strong> ${escapeHtml(rec.name)}${plusOneLabel}${partyLabel}</div>
      <div><strong>Status:</strong> ${rec.choice === 'accept' ? 'Joyfully Accepts' : 'Sending Warm Wishes from Afar'}</div>
      ${
        rec.choice === 'accept'
          ? `
        <div><strong>Chapters:</strong> ${rec.events.length ? escapeHtml(rec.events.join(' · ')) : 'Main Celebration'}</div>
        <div><strong>Menu Table:</strong> ${escapeHtml(rec.menu)}</div>
        <div><strong>Dance Zone:</strong> ${escapeHtml(getDanceRoleLabel(rec.danceRole))}</div>
        ${rec.note ? `<div><strong>Notes:</strong> ${escapeHtml(rec.note)}</div>` : ''}
      `
          : `<div><strong>Note:</strong> You will be missed at Jalan Tong Shin.</div>`
      }
    </div>

    ${deliveryHtml}

    <div class="rsvp-pass-actions">
      <button type="button" class="contact-submit" data-pass-action="ics">Download .ICS Calendar</button>
      <a class="contact-submit contact-submit-outline" href="${escapeHtml(mailtoUrl)}">Email RSVP Directly</a>
      ${opts.onOpenDrive ? `<button type="button" class="contact-submit contact-submit-outline" data-pass-action="drive">Save to Google Drive</button>` : ''}
      <button type="button" class="contact-submit contact-submit-outline" data-pass-action="print">Print Pass</button>
      <button type="button" class="contact-submit contact-submit-outline" data-pass-action="edit">Edit Response</button>
    </div>
  `;

  container.querySelector('[data-pass-action="ics"]')?.addEventListener('click', onDownloadIcs);
  container.querySelector('[data-pass-action="drive"]')?.addEventListener('click', () => opts.onOpenDrive?.());
  container.querySelector('[data-pass-action="print"]')?.addEventListener('click', () => window.print());
  container.querySelector('[data-pass-action="edit"]')?.addEventListener('click', () => renderForm(opts, rec));
}
