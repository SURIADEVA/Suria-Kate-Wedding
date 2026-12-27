export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  size?: string;
  webViewLink?: string;
  iconLink?: string;
  parents?: string[];
}

export class DriveApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'DriveApiError';
    this.status = status;
  }
}

export const WEDDING_FOLDER_NAME = 'Suriadeva & Katy Lee — Wedding 2027';
const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';
const FOLDER_MIME = 'application/vnd.google-apps.folder';

async function parseDriveResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = `Google Drive request failed (${res.status}).`;
    try {
      const body = (await res.json()) as { error?: { message?: string } };
      if (body?.error?.message) message = body.error.message;
    } catch {
      // Keep generic message.
    }
    throw new DriveApiError(message, res.status);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

function escapeDriveQueryValue(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

export async function ensureWeddingFolder(accessToken: string): Promise<DriveFileItem> {
  const q = `mimeType='${FOLDER_MIME}' and name='${escapeDriveQueryValue(WEDDING_FOLDER_NAME)}' and trashed=false`;
  const params = new URLSearchParams({
    q,
    fields: 'files(id,name,mimeType,webViewLink,modifiedTime)',
    pageSize: '1',
    spaces: 'drive',
  });
  const existing = await parseDriveResponse<{ files: DriveFileItem[] }>(
    await fetch(`${DRIVE_API_BASE}/files?${params.toString()}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
  );

  if (existing.files && existing.files.length > 0) {
    return existing.files[0];
  }

  return parseDriveResponse<DriveFileItem>(
    await fetch(`${DRIVE_API_BASE}/files?fields=id,name,mimeType,webViewLink,modifiedTime`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: WEDDING_FOLDER_NAME,
        mimeType: FOLDER_MIME,
      }),
    })
  );
}

export async function listDriveFiles(
  accessToken: string,
  options: { folderId?: string; query?: string; pageSize?: number } = {}
): Promise<DriveFileItem[]> {
  const clauses = ['trashed=false'];
  if (options.folderId) {
    clauses.push(`'${escapeDriveQueryValue(options.folderId)}' in parents`);
  }
  const trimmedQuery = options.query?.trim();
  if (trimmedQuery) {
    clauses.push(`name contains '${escapeDriveQueryValue(trimmedQuery)}'`);
  }

  const params = new URLSearchParams({
    q: clauses.join(' and '),
    fields: 'files(id,name,mimeType,modifiedTime,size,webViewLink,iconLink,parents)',
    orderBy: 'modifiedTime desc',
    pageSize: String(options.pageSize ?? 25),
    spaces: 'drive',
  });

  const data = await parseDriveResponse<{ files?: DriveFileItem[] }>(
    await fetch(`${DRIVE_API_BASE}/files?${params.toString()}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
  );

  return data.files ?? [];
}

export async function uploadBlobToDrive(
  accessToken: string,
  params: {
    name: string;
    mimeType: string;
    content: Blob;
    folderId?: string;
    convertToSheet?: boolean;
  }
): Promise<DriveFileItem> {
  const metadata: Record<string, unknown> = {
    name: params.name,
  };
  if (params.convertToSheet) {
    metadata.mimeType = 'application/vnd.google-apps.spreadsheet';
  }
  if (params.folderId) {
    metadata.parents = [params.folderId];
  }

  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  form.append('file', params.content, params.name);

  return parseDriveResponse<DriveFileItem>(
    await fetch(`${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,mimeType,modifiedTime,size,webViewLink`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      body: form,
    })
  );
}

export async function renameDriveFile(
  accessToken: string,
  fileId: string,
  newName: string
): Promise<DriveFileItem> {
  return parseDriveResponse<DriveFileItem>(
    await fetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,modifiedTime,size,webViewLink`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: newName }),
    })
  );
}

export async function deleteDriveFile(accessToken: string, fileId: string): Promise<void> {
  await parseDriveResponse<void>(
    await fetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    })
  );
}
