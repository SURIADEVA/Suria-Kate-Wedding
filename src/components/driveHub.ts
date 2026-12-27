import type { User } from 'firebase/auth';
import {
  clearCachedAccessToken,
  getAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from '../utils/googleAuth';
import {
  deleteDriveFile,
  DriveApiError,
  ensureWeddingFolder,
  listDriveFiles,
  renameDriveFile,
  uploadBlobToDrive,
  WEDDING_FOLDER_NAME,
  type DriveFileItem,
} from '../services/googleDrive';
import {
  buildRsvpCsv,
  escapeHtml,
  formatDriveDate,
  formatFileSize,
  getDriveTypeLabel,
  isDriveFolder,
} from '../utils/weddingLogic';
import { INVITATION_PDF_URL } from '../data/weddingData';
import { readSavedRsvp } from './rsvp';

const GOOGLE_G_ICON_SVG = `
<svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style="display:block;width:18px;height:18px;">
  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
  <path fill="none" d="M0 0h48v48H0z"></path>
</svg>
`;

interface ConfirmState {
  kind: 'delete' | 'rename';
  file: DriveFileItem;
  draftName: string;
}

export interface DriveHubState {
  isCheckingAuth: boolean;
  needsAuth: boolean;
  isSigningIn: boolean;
  user: User | null;
  authNotice: string | null;
  scope: 'wedding' | 'all';
  query: string;
  weddingFolder: DriveFileItem | null;
  files: DriveFileItem[];
  isLoadingFiles: boolean;
  busyAction: string | null;
  statusMessage: { tone: 'success' | 'error'; text: string } | null;
  needsReauth: boolean;
  confirm: ConfirmState | null;
}

export function mountDriveHub(container: HTMLElement): { onOpen: () => void; destroy: () => void } {
  const state: DriveHubState = {
    isCheckingAuth: true,
    needsAuth: true,
    isSigningIn: false,
    user: null,
    authNotice: null,
    scope: 'wedding',
    query: '',
    weddingFolder: null,
    files: [],
    isLoadingFiles: false,
    busyAction: null,
    statusMessage: null,
    needsReauth: false,
    confirm: null,
  };

  let initialized = false;
  let hasLoadedOnce = false;
  let unsubscribeAuth: (() => void) | null = null;

  function setStatus(tone: 'success' | 'error', text: string): void {
    state.statusMessage = { tone, text };
    render();
  }

  function handleDriveError(err: unknown): void {
    if (err instanceof DriveApiError && err.status === 401) {
      clearCachedAccessToken();
      state.needsReauth = true;
      state.needsAuth = true;
      state.authNotice = 'Your Google Drive session expired. Please sign in again to continue.';
      state.statusMessage = null;
      return;
    }
    const msg = err instanceof Error ? err.message : 'Something went wrong with Google Drive.';
    state.statusMessage = { tone: 'error', text: msg };
  }

  async function refreshFiles(ensureFolderFirst = false): Promise<void> {
    const token = getAccessToken();
    if (!token) {
      state.needsAuth = true;
      render();
      return;
    }

    state.isLoadingFiles = true;
    state.needsReauth = false;
    render();

    try {
      if (ensureFolderFirst || !state.weddingFolder) {
        state.weddingFolder = await ensureWeddingFolder(token);
      }
      const folderId = state.scope === 'wedding' ? state.weddingFolder.id : undefined;
      state.files = await listDriveFiles(token, {
        folderId,
        query: state.query,
        pageSize: 30,
      });
      hasLoadedOnce = true;
    } catch (err) {
      handleDriveError(err);
    } finally {
      state.isLoadingFiles = false;
      render();
    }
  }

  async function handleSignIn(): Promise<void> {
    state.isSigningIn = true;
    state.authNotice = null;
    state.statusMessage = null;
    render();

    try {
      const { user } = await googleSignIn();
      state.user = user;
      state.needsAuth = false;
      state.isCheckingAuth = false;
      state.needsReauth = false;
      render();
      await refreshFiles(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in was cancelled or blocked.';
      state.authNotice = msg.includes('popup')
        ? 'Sign-in pop-up was closed or blocked. Please allow pop-ups and try again.'
        : 'Sign-in was cancelled or could not finish. Please try again.';
    } finally {
      state.isSigningIn = false;
      render();
    }
  }

  async function handleSignOut(): Promise<void> {
    try {
      await logout();
    } finally {
      state.user = null;
      state.needsAuth = true;
      state.weddingFolder = null;
      state.files = [];
      state.statusMessage = null;
      state.authNotice = null;
      state.confirm = null;
      hasLoadedOnce = false;
      render();
    }
  }

  async function handleSaveRsvpSheet(): Promise<void> {
    const token = getAccessToken();
    if (!token) {
      state.needsAuth = true;
      render();
      return;
    }
    const saved = readSavedRsvp();
    if (!saved) {
      setStatus(
        'error',
        'No RSVP found on this device yet. Submit an RSVP response on the Invitation page first, then save it to Google Drive.'
      );
      return;
    }

    state.busyAction = 'rsvp';
    state.statusMessage = null;
    render();

    try {
      if (!state.weddingFolder) {
        state.weddingFolder = await ensureWeddingFolder(token);
      }
      const csv = buildRsvpCsv([saved]);
      const safeName = saved.name.replace(/[^a-zA-Z0-9 _-]+/g, '').trim() || 'Guest';
      const file = await uploadBlobToDrive(token, {
        name: `RSVP — ${safeName} (${saved.passCode})`,
        mimeType: 'text/csv',
        content: new Blob([csv], { type: 'text/csv;charset=utf-8' }),
        folderId: state.weddingFolder.id,
        convertToSheet: true,
      });
      state.statusMessage = {
        tone: 'success',
        text: `Saved "${file.name}" as a Google Sheet inside your wedding Drive folder.`,
      };
      await refreshFiles(false);
    } catch (err) {
      handleDriveError(err);
    } finally {
      state.busyAction = null;
      render();
    }
  }

  async function handleBackupPdf(): Promise<void> {
    const token = getAccessToken();
    if (!token) {
      state.needsAuth = true;
      render();
      return;
    }

    state.busyAction = 'pdf';
    state.statusMessage = null;
    render();

    try {
      if (!state.weddingFolder) {
        state.weddingFolder = await ensureWeddingFolder(token);
      }
      const res = await fetch(INVITATION_PDF_URL);
      if (!res.ok) {
        throw new Error('Could not load the local A5 invitation PDF.');
      }
      const pdfBlob = await res.blob();
      const uploaded = await uploadBlobToDrive(token, {
        name: 'Suriadeva & Katy Lee — Invitation A5.pdf',
        mimeType: 'application/pdf',
        content: pdfBlob,
        folderId: state.weddingFolder.id,
      });
      state.statusMessage = {
        tone: 'success',
        text: `Backed up "${uploaded.name}" to your Google Drive folder.`,
      };
      await refreshFiles(false);
    } catch (err) {
      handleDriveError(err);
    } finally {
      state.busyAction = null;
      render();
    }
  }

  async function handleFileUpload(file: File): Promise<void> {
    const token = getAccessToken();
    if (!token) {
      state.needsAuth = true;
      render();
      return;
    }

    state.busyAction = 'upload';
    state.statusMessage = null;
    render();

    try {
      if (!state.weddingFolder) {
        state.weddingFolder = await ensureWeddingFolder(token);
      }
      const uploaded = await uploadBlobToDrive(token, {
        name: file.name,
        mimeType: file.type || 'application/octet-stream',
        content: file,
        folderId: state.weddingFolder.id,
      });
      state.statusMessage = {
        tone: 'success',
        text: `Uploaded "${uploaded.name}" to your wedding Drive folder.`,
      };
      await refreshFiles(false);
    } catch (err) {
      handleDriveError(err);
    } finally {
      state.busyAction = null;
      render();
    }
  }

  async function executeConfirm(): Promise<void> {
    if (!state.confirm) return;
    const token = getAccessToken();
    if (!token) {
      state.confirm = null;
      state.needsAuth = true;
      render();
      return;
    }

    const { kind, file, draftName } = state.confirm;
    if (kind === 'rename' && !draftName.trim()) {
      setStatus('error', 'Please enter a valid file name before confirming.');
      return;
    }

    state.busyAction = kind;
    state.statusMessage = null;
    render();

    try {
      if (kind === 'delete') {
        await deleteDriveFile(token, file.id);
        state.statusMessage = {
          tone: 'success',
          text: `Deleted "${file.name}" from Google Drive.`,
        };
      } else {
        const updated = await renameDriveFile(token, file.id, draftName.trim());
        state.statusMessage = {
          tone: 'success',
          text: `Renamed file to "${updated.name}".`,
        };
      }
      state.confirm = null;
      await refreshFiles(false);
    } catch (err) {
      state.confirm = null;
      handleDriveError(err);
    } finally {
      state.busyAction = null;
      render();
    }
  }

  function renderLoading(): string {
    return `
      <div class="drive-panel drive-centered">
        <div class="drive-spinner" aria-hidden="true"></div>
        <p class="margin-note">Checking Google Drive connection&hellip;</p>
      </div>
    `;
  }

  function renderSignedOut(): string {
    return `
      <div class="drive-panel drive-connect-card">
        <span class="section-kicker">Google Drive &middot; Private Couple &amp; Guest Storage</span>
        <h3 class="drive-card-title">Connect Google Drive</h3>
        <p class="drive-card-desc">
          Sign in with your Google account to create a <strong>${escapeHtml(WEDDING_FOLDER_NAME)}</strong> folder in your own Drive. Save RSVP responses straight into a Google Sheet, back up the original A5 invitation PDF, upload couple videos or photos, and browse or organize your files — all with your permission.
        </p>

        <ul class="drive-capability-list">
          <li>Save RSVP responses directly as a spreadsheet-ready Google Sheet</li>
          <li>Back up the A5 digital invitation PDF to your Drive folder</li>
          <li>Upload &amp; browse wedding photos, videos, and planning docs</li>
        </ul>

        ${state.authNotice ? `<p class="drive-notice drive-notice-error" role="alert">${escapeHtml(state.authNotice)}</p>` : ''}

        <div class="drive-connect-actions">
          <button type="button" class="gsi-material-button" id="driveSignInBtn" ${state.isSigningIn ? 'disabled' : ''}>
            <div class="gsi-material-button-state"></div>
            <div class="gsi-material-button-content-wrapper">
              <div class="gsi-material-button-icon">${GOOGLE_G_ICON_SVG}</div>
              <span class="gsi-material-button-contents">${state.isSigningIn ? 'Connecting…' : 'Sign in with Google'}</span>
            </div>
          </button>
        </div>

        <p class="drive-hosting-note">
          <strong>Heads up on publishing for free:</strong> Google Drive can store your PDF, photos, videos, and RSVP sheets, but it cannot host a live interactive website. To share a free live invitation link with guests, publish directly from AI Studio or host the built site free on GitHub Pages, Netlify, Cloudflare Pages, or Vercel.
        </p>
      </div>
    `;
  }

  function renderFilesArea(): string {
    if (state.isLoadingFiles) {
      return `
        <div class="drive-skeleton-list" aria-busy="true" aria-label="Loading Google Drive files">
          <div class="drive-skeleton-row"></div>
          <div class="drive-skeleton-row"></div>
          <div class="drive-skeleton-row"></div>
        </div>
      `;
    }

    if (state.files.length === 0) {
      const emptyCopy = state.query.trim()
        ? `No files match “${escapeHtml(state.query.trim())}”.`
        : state.scope === 'wedding'
          ? 'Your wedding folder is empty right now. Save an RSVP sheet, back up the A5 PDF, or upload a photo or video above.'
          : 'No files found in your Google Drive.';
      return `
        <div class="drive-empty-state">
          <p>${emptyCopy}</p>
        </div>
      `;
    }

    return `
      <div class="drive-file-table" role="table" aria-label="Google Drive files">
        ${state.files
          .map(
            (file) => `
          <div class="drive-file-row" role="row">
            <div class="drive-file-main" role="cell">
              <span class="drive-file-type">${escapeHtml(getDriveTypeLabel(file.mimeType))}</span>
              ${
                file.webViewLink
                  ? `<a class="drive-file-name" href="${escapeHtml(file.webViewLink)}" target="_blank" rel="noopener">${escapeHtml(file.name)}</a>`
                  : `<span class="drive-file-name">${escapeHtml(file.name)}</span>`
              }
            </div>
            <div class="drive-file-meta" role="cell">
              <span>${escapeHtml(formatDriveDate(file.modifiedTime))}</span>
              <span>${escapeHtml(isDriveFolder(file.mimeType) ? 'Folder' : formatFileSize(file.size))}</span>
            </div>
            <div class="drive-file-actions" role="cell">
              ${
                file.webViewLink
                  ? `<a class="drive-row-btn" href="${escapeHtml(file.webViewLink)}" target="_blank" rel="noopener">Open &nearr;</a>`
                  : ''
              }
              <button type="button" class="drive-row-btn" data-drive-rename="${escapeHtml(file.id)}">Rename</button>
              <button type="button" class="drive-row-btn drive-row-btn-danger" data-drive-delete="${escapeHtml(file.id)}">Delete</button>
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  }

  function renderConfirmDialog(): string {
    if (!state.confirm) return '';
    const isDelete = state.confirm.kind === 'delete';
    return `
      <div class="drive-confirm-backdrop" role="dialog" aria-modal="true" aria-label="${isDelete ? 'Confirm file deletion' : 'Confirm file rename'}">
        <div class="drive-confirm-card">
          <span class="section-kicker">${isDelete ? 'Confirm Deletion' : 'Confirm Rename'}</span>
          <h4 class="drive-confirm-title">
            ${isDelete ? `Delete “${escapeHtml(state.confirm.file.name)}” from Google Drive?` : `Rename “${escapeHtml(state.confirm.file.name)}”?`}
          </h4>
          ${
            isDelete
              ? `<p class="margin-note">This permanently removes the file from your Google Drive. You cannot undo this action from here.</p>`
              : `
                <label class="rsvp-field-label" for="driveRenameInput">New File Name</label>
                <input id="driveRenameInput" class="contact-input" type="text" value="${escapeHtml(state.confirm.draftName)}" />
              `
          }
          <div class="drive-confirm-actions">
            <button type="button" class="contact-submit contact-submit-outline" id="driveConfirmCancelBtn">Cancel</button>
            <button type="button" class="contact-submit ${isDelete ? 'drive-btn-danger' : ''}" id="driveConfirmProceedBtn" ${state.busyAction ? 'disabled' : ''}>
              ${state.busyAction ? 'Working…' : isDelete ? 'Delete File' : 'Save New Name'}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function renderAuthenticated(): string {
    const email = state.user?.email ?? 'Connected Google Account';
    const savedRsvp = readSavedRsvp();
    const busy = Boolean(state.busyAction);

    return `
      <div class="drive-panel">
        <div class="drive-topbar">
          <div>
            <span class="section-kicker">Connected to Google Drive</span>
            <p class="drive-account-email">${escapeHtml(email)}</p>
          </div>
          <div class="drive-topbar-right">
            ${
              state.weddingFolder?.webViewLink
                ? `<a class="drive-row-btn" href="${escapeHtml(state.weddingFolder.webViewLink)}" target="_blank" rel="noopener">Open Wedding Folder &nearr;</a>`
                : ''
            }
            <button type="button" class="drive-row-btn" id="driveSignOutBtn">Sign Out</button>
          </div>
        </div>

        <div class="drive-quick-actions">
          <button type="button" class="btn-primary-rustic" id="driveSaveRsvpBtn" ${busy ? 'disabled' : ''}>
            ${state.busyAction === 'rsvp' ? 'Saving Sheet…' : savedRsvp ? `Save ${escapeHtml(savedRsvp.name)}’s RSVP as Sheet` : 'Save RSVP as Google Sheet'}
          </button>
          <button type="button" class="contact-submit contact-submit-outline" id="driveBackupPdfBtn" ${busy ? 'disabled' : ''}>
            ${state.busyAction === 'pdf' ? 'Backing Up…' : 'Backup Invitation PDF'}
          </button>
          <label class="contact-submit contact-submit-outline drive-upload-label" for="driveFileInput">
            ${state.busyAction === 'upload' ? 'Uploading…' : 'Upload File to Folder'}
          </label>
          <input id="driveFileInput" type="file" style="display:none;" ${busy ? 'disabled' : ''} />
        </div>

        ${
          state.statusMessage
            ? `<p class="drive-notice ${state.statusMessage.tone === 'error' ? 'drive-notice-error' : 'drive-notice-success'}" role="status">${escapeHtml(state.statusMessage.text)}</p>`
            : ''
        }

        <div class="drive-toolbar">
          <div class="drive-scope-tabs" role="tablist" aria-label="Google Drive scope">
            <button type="button" class="menu-tab-btn ${state.scope === 'wedding' ? 'active' : ''}" role="tab" aria-selected="${state.scope === 'wedding'}" data-drive-scope="wedding">Wedding Folder</button>
            <button type="button" class="menu-tab-btn ${state.scope === 'all' ? 'active' : ''}" role="tab" aria-selected="${state.scope === 'all'}" data-drive-scope="all">All Drive Files</button>
          </div>
          <form class="drive-search-form" id="driveSearchForm">
            <input type="search" class="contact-input drive-search-input" id="driveSearchInput" placeholder="Search Drive files…" aria-label="Search Drive files" value="${escapeHtml(state.query)}" />
            <button type="submit" class="drive-row-btn">Search</button>
            <button type="button" class="drive-row-btn" id="driveRefreshBtn">Refresh</button>
          </form>
        </div>

        ${renderFilesArea()}

        <p class="drive-hosting-note" style="margin-top:20px;">
          <strong>Note on publishing for free:</strong> Google Drive keeps your wedding files safe and shareable, while your live invitation link should be hosted on AI Studio Publish, GitHub Pages, Netlify, Cloudflare Pages, or Vercel.
        </p>
      </div>
      ${renderConfirmDialog()}
    `;
  }

  function bindEvents(): void {
    container.querySelector('#driveSignInBtn')?.addEventListener('click', () => {
      void handleSignIn();
    });
    container.querySelector('#driveSignOutBtn')?.addEventListener('click', () => {
      void handleSignOut();
    });
    container.querySelector('#driveSaveRsvpBtn')?.addEventListener('click', () => {
      void handleSaveRsvpSheet();
    });
    container.querySelector('#driveBackupPdfBtn')?.addEventListener('click', () => {
      void handleBackupPdf();
    });
    container.querySelector('#driveRefreshBtn')?.addEventListener('click', () => {
      void refreshFiles(false);
    });

    const fileInput = container.querySelector<HTMLInputElement>('#driveFileInput');
    fileInput?.addEventListener('change', () => {
      const file = fileInput.files?.[0];
      if (file) void handleFileUpload(file);
      fileInput.value = '';
    });

    container.querySelectorAll<HTMLButtonElement>('[data-drive-scope]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextScope = btn.dataset.driveScope as 'wedding' | 'all';
        if (nextScope === state.scope) return;
        state.scope = nextScope;
        void refreshFiles(false);
      });
    });

    container.querySelector('#driveSearchForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = container.querySelector<HTMLInputElement>('#driveSearchInput');
      state.query = input?.value ?? '';
      void refreshFiles(false);
    });

    container.querySelectorAll<HTMLButtonElement>('[data-drive-rename]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.driveRename;
        const file = state.files.find((f) => f.id === id);
        if (!file) return;
        state.confirm = { kind: 'rename', file, draftName: file.name };
        render();
        container.querySelector<HTMLInputElement>('#driveRenameInput')?.focus();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-drive-delete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.driveDelete;
        const file = state.files.find((f) => f.id === id);
        if (!file) return;
        state.confirm = { kind: 'delete', file, draftName: file.name };
        render();
      });
    });

    container.querySelector('#driveRenameInput')?.addEventListener('input', (e) => {
      if (state.confirm) {
        state.confirm.draftName = (e.target as HTMLInputElement).value;
      }
    });

    container.querySelector('#driveConfirmCancelBtn')?.addEventListener('click', () => {
      state.confirm = null;
      render();
    });
    container.querySelector('#driveConfirmProceedBtn')?.addEventListener('click', () => {
      void executeConfirm();
    });
  }

  function render(): void {
    if (state.isCheckingAuth) {
      container.innerHTML = renderLoading();
    } else if (state.needsAuth) {
      container.innerHTML = renderSignedOut();
    } else {
      container.innerHTML = renderAuthenticated();
    }
    bindEvents();
  }

  function ensureInitialized(): void {
    if (initialized) return;
    initialized = true;
    render();
    unsubscribeAuth = initAuth(
      (user) => {
        state.user = user;
        state.needsAuth = false;
        state.isCheckingAuth = false;
        render();
        if (!hasLoadedOnce) {
          void refreshFiles(true);
        }
      },
      () => {
        state.user = null;
        state.needsAuth = true;
        state.isCheckingAuth = false;
        render();
      }
    );
  }

  // Start checking immediately so signed-out landing is ready right away.
  ensureInitialized();

  return {
    onOpen: () => {
      ensureInitialized();
      if (!state.needsAuth && !hasLoadedOnce && !state.isLoadingFiles) {
        void refreshFiles(true);
      } else {
        render();
      }
    },
    destroy: () => {
      unsubscribeAuth?.();
      unsubscribeAuth = null;
    },
  };
}
