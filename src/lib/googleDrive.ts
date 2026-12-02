export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  webViewLink?: string;
  thumbnailLink?: string;
  parents?: string[];
  shared?: boolean;
}

export interface DriveListResult {
  files: DriveFileItem[];
  nextPageToken?: string;
}

export class DriveAuthExpiredError extends Error {
  constructor(message = "Google Drive session expired. Please sign in again.") {
    super(message);
    this.name = "DriveAuthExpiredError";
  }
}

export function isSafeDriveExternalUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function escapeDriveQueryValue(input: string): string {
  return input.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

async function handleDriveResponse(res: Response): Promise<Response> {
  if (res.status === 401) {
    throw new DriveAuthExpiredError();
  }
  if (!res.ok) {
    let message = `Google Drive API error (${res.status})`;
    try {
      const payload = (await res.json()) as {
        error?: { message?: string };
      };
      if (payload?.error?.message) {
        message = payload.error.message;
      }
    } catch {
      // keep default error text
    }
    throw new Error(message);
  }
  return res;
}

export async function listDriveFiles(
  accessToken: string,
  options?: {
    searchQuery?: string;
    folderId?: string;
    extensionFilter?: "all" | "engineering" | "images" | "folders";
    pageToken?: string;
    pageSize?: number;
  }
): Promise<DriveListResult> {
  const clauses: string[] = ["trashed = false"];

  if (options?.folderId) {
    clauses.push(`'${escapeDriveQueryValue(options.folderId)}' in parents`);
  }

  if (options?.searchQuery?.trim()) {
    const safeTerm = escapeDriveQueryValue(options.searchQuery.trim());
    clauses.push(`name contains '${safeTerm}'`);
  }

  if (options?.extensionFilter === "folders") {
    clauses.push("mimeType = 'application/vnd.google-apps.folder'");
  } else if (options?.extensionFilter === "images") {
    clauses.push(
      "(mimeType contains 'image/' or name contains '.png' or name contains '.jpg' or name contains '.gif' or name contains '.webp')"
    );
  } else if (options?.extensionFilter === "engineering") {
    clauses.push(
      "(name contains '.m' or name contains '.slx' or name contains '.csv' or name contains '.txt' or name contains '.json' or name contains '.mat')"
    );
  }

  const params = new URLSearchParams({
    q: clauses.join(" and "),
    pageSize: String(options?.pageSize ?? 30),
    orderBy: "folder,modifiedTime desc",
    fields:
      "nextPageToken,files(id,name,mimeType,size,modifiedTime,webViewLink,thumbnailLink,parents,shared)",
    supportsAllDrives: "true",
    includeItemsFromAllDrives: "true",
  });

  if (options?.pageToken) {
    params.set("pageToken", options.pageToken);
  }

  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  await handleDriveResponse(res);
  const data = (await res.json()) as {
    files?: DriveFileItem[];
    nextPageToken?: string;
  };
  return {
    files: data.files || [],
    nextPageToken: data.nextPageToken,
  };
}

export async function downloadDriveFileAsBlob(
  accessToken: string,
  file: Pick<DriveFileItem, "id" | "name" | "mimeType">
): Promise<{ blob: Blob; filename: string; mimeType: string }> {
  const isGoogleDoc = file.mimeType.startsWith("application/vnd.google-apps.");
  let url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
    file.id
  )}?alt=media&supportsAllDrives=true`;
  let outName = file.name;
  let outMime = file.mimeType || "application/octet-stream";

  if (isGoogleDoc) {
    if (file.mimeType === "application/vnd.google-apps.spreadsheet") {
      outMime = "text/csv";
      outName = file.name.endsWith(".csv") ? file.name : `${file.name}.csv`;
    } else {
      outMime = "text/plain";
      outName = file.name.endsWith(".txt") ? file.name : `${file.name}.txt`;
    }
    url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
      file.id
    )}/export?mimeType=${encodeURIComponent(outMime)}`;
  }

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  await handleDriveResponse(res);
  const blob = await res.blob();
  return {
    blob,
    filename: outName,
    mimeType: blob.type || outMime,
  };
}

export async function uploadFileToDrive(
  accessToken: string,
  params: {
    name: string;
    mimeType: string;
    content: Blob | string;
    parentId?: string;
  }
): Promise<DriveFileItem> {
  const metadata: Record<string, unknown> = {
    name: params.name,
    mimeType: params.mimeType,
  };
  if (params.parentId) {
    metadata.parents = [params.parentId];
  }

  const form = new FormData();
  form.append(
    "metadata",
    new Blob([JSON.stringify(metadata)], { type: "application/json" })
  );
  const contentBlob =
    typeof params.content === "string"
      ? new Blob([params.content], { type: params.mimeType })
      : params.content;
  form.append("file", contentBlob, params.name);

  const res = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,size,modifiedTime,webViewLink,parents",
    {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}` },
      body: form,
    }
  );
  await handleDriveResponse(res);
  return (await res.json()) as DriveFileItem;
}

export async function createDriveFolder(
  accessToken: string,
  folderName: string,
  parentId?: string
): Promise<DriveFileItem> {
  const metadata: Record<string, unknown> = {
    name: folderName,
    mimeType: "application/vnd.google-apps.folder",
  };
  if (parentId) {
    metadata.parents = [parentId];
  }

  const res = await fetch(
    "https://www.googleapis.com/drive/v3/files?fields=id,name,mimeType,modifiedTime,webViewLink,parents",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(metadata),
    }
  );
  await handleDriveResponse(res);
  return (await res.json()) as DriveFileItem;
}

export async function renameDriveFile(
  accessToken: string,
  fileId: string,
  newName: string
): Promise<DriveFileItem> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
      fileId
    )}?fields=id,name,mimeType,size,modifiedTime,webViewLink&supportsAllDrives=true`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name: newName }),
    }
  );
  await handleDriveResponse(res);
  return (await res.json()) as DriveFileItem;
}

export async function trashDriveFile(
  accessToken: string,
  fileId: string
): Promise<void> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
      fileId
    )}?supportsAllDrives=true`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ trashed: true }),
    }
  );
  await handleDriveResponse(res);
}

export function formatDriveFileSize(sizeStr?: string): string {
  if (!sizeStr) return "—";
  const bytes = Number(sizeStr);
  if (!Number.isFinite(bytes) || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
