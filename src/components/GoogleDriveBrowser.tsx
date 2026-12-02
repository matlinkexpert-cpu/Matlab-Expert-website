import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import {
  Folder,
  FileCode2,
  Box,
  Image as ImageIcon,
  FileText,
  Search,
  RefreshCw,
  Upload,
  FolderPlus,
  Trash2,
  Pencil,
  Download,
  ExternalLink,
  AlertTriangle,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  LogOut,
  ArrowDownToLine,
} from "lucide-react";
import { useFirebase } from "../context/FirebaseContext";
import { GoogleSignInButton } from "./GoogleSignInButton";
import {
  createDriveFolder,
  downloadDriveFileAsBlob,
  DriveAuthExpiredError,
  formatDriveFileSize,
  isSafeDriveExternalUrl,
  listDriveFiles,
  renameDriveFile,
  trashDriveFile,
  uploadFileToDrive,
  type DriveFileItem,
} from "../lib/googleDrive";

interface FolderCrumb {
  id: string;
  name: string;
}

type PendingConfirmation =
  | {
      type: "trash";
      file: DriveFileItem;
    }
  | {
      type: "rename";
      file: DriveFileItem;
      nextName: string;
    };

export interface GoogleDriveBrowserProps {
  mode?: "workspace" | "picker";
  onImportFile?: (payload: {
    file: File;
    driveItem: DriveFileItem;
  }) => Promise<void>;
  importingFileId?: string | null;
}

function getFileIcon(item: DriveFileItem) {
  if (item.mimeType === "application/vnd.google-apps.folder") {
    return <Folder className="w-4 h-4 text-[#F59E0B] shrink-0" />;
  }
  const lower = item.name.toLowerCase();
  if (lower.endsWith(".slx") || lower.endsWith(".mdl")) {
    return <Box className="w-4 h-4 text-[#287BFF] shrink-0" />;
  }
  if (lower.endsWith(".m") || lower.endsWith(".json") || lower.endsWith(".csv")) {
    return <FileCode2 className="w-4 h-4 text-[#10B981] shrink-0" />;
  }
  if (
    item.mimeType.startsWith("image/") ||
    /\.(png|jpe?g|gif|webp|svg)$/i.test(lower)
  ) {
    return <ImageIcon className="w-4 h-4 text-[#21D4FD] shrink-0" />;
  }
  return <FileText className="w-4 h-4 text-slate-400 shrink-0" />;
}

export function GoogleDriveBrowser({
  mode = "workspace",
  onImportFile,
  importingFileId = null,
}: GoogleDriveBrowserProps) {
  const {
    user,
    authReady,
    driveAccessToken,
    needsDriveAuth,
    signIn,
    signOut,
    invalidateDriveToken,
  } = useFirebase();

  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [nextPageToken, setNextPageToken] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [extensionFilter, setExtensionFilter] = useState<
    "all" | "engineering" | "images" | "folders"
  >(mode === "picker" ? "all" : "all");
  const [breadcrumbs, setBreadcrumbs] = useState<FolderCrumb[]>([
    { id: "root", name: "My Drive" },
  ]);

  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [renameDraft, setRenameDraft] = useState<{
    file: DriveFileItem;
    name: string;
  } | null>(null);
  const [pendingConfirm, setPendingConfirm] =
    useState<PendingConfirmation | null>(null);
  const [previewText, setPreviewText] = useState<{
    filename: string;
    content: string;
  } | null>(null);

  const activeFolder = breadcrumbs[breadcrumbs.length - 1];

  const handleDriveError = useCallback(
    (err: unknown) => {
      if (err instanceof DriveAuthExpiredError) {
        invalidateDriveToken();
        setErrorMsg(
          "Your Google Drive access token expired. Click Sign in with Google to reconnect."
        );
        return;
      }
      setErrorMsg(
        err instanceof Error ? err.message : "Google Drive request failed."
      );
    },
    [invalidateDriveToken]
  );

  const fetchFiles = useCallback(
    async (opts?: { append?: boolean; pageToken?: string }) => {
      if (!driveAccessToken) return;
      setLoading(true);
      setErrorMsg(null);
      try {
        const result = await listDriveFiles(driveAccessToken, {
          searchQuery,
          folderId: searchQuery.trim() ? undefined : activeFolder.id,
          extensionFilter,
          pageToken: opts?.pageToken,
          pageSize: mode === "picker" ? 20 : 30,
        });
        setFiles((prev) =>
          opts?.append ? [...prev, ...result.files] : result.files
        );
        setNextPageToken(result.nextPageToken);
      } catch (err) {
        handleDriveError(err);
      } finally {
        setLoading(false);
      }
    },
    [
      driveAccessToken,
      searchQuery,
      activeFolder.id,
      extensionFilter,
      mode,
      handleDriveError,
    ]
  );

  useEffect(() => {
    if (driveAccessToken) {
      void fetchFiles();
    } else {
      setFiles([]);
      setNextPageToken(undefined);
    }
  }, [driveAccessToken, fetchFiles]);

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setBusyMessage("Authorizing Google Drive access...");
    try {
      const res = await signIn();
      if (!res.accessToken) {
        setErrorMsg(
          "Google sign-in succeeded, but Drive permission was not granted. Please retry and accept Google Drive permissions."
        );
      } else {
        setStatusMsg("Connected to Google Drive.");
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Google sign-in failed."
      );
    } finally {
      setBusyMessage(null);
    }
  };

  const handleOpenFolder = (folder: DriveFileItem) => {
    setSearchQuery("");
    setBreadcrumbs((prev) => [...prev, { id: folder.id, name: folder.name }]);
  };

  const handleCrumbClick = (idx: number) => {
    setSearchQuery("");
    setBreadcrumbs((prev) => prev.slice(0, idx + 1));
  };

  const handleUploadToDrive = async (e: ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files;
    if (!selected || selected.length === 0 || !driveAccessToken) return;
    setErrorMsg(null);
    setStatusMsg(null);
    setBusyMessage(`Uploading ${selected.length} file(s) to Google Drive...`);
    try {
      for (const file of Array.from(selected)) {
        await uploadFileToDrive(driveAccessToken, {
          name: file.name,
          mimeType: file.type || "application/octet-stream",
          content: file,
          parentId: activeFolder.id === "root" ? undefined : activeFolder.id,
        });
      }
      setStatusMsg(`Uploaded ${selected.length} file(s) to ${activeFolder.name}.`);
      await fetchFiles();
    } catch (err) {
      handleDriveError(err);
    } finally {
      setBusyMessage(null);
      e.target.value = "";
    }
  };

  const handleCreateFolder = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed || !driveAccessToken) return;
    setErrorMsg(null);
    setBusyMessage(`Creating folder "${trimmed}"...`);
    try {
      await createDriveFolder(
        driveAccessToken,
        trimmed,
        activeFolder.id === "root" ? undefined : activeFolder.id
      );
      setNewFolderName("");
      setNewFolderOpen(false);
      setStatusMsg(`Created folder "${trimmed}".`);
      await fetchFiles();
    } catch (err) {
      handleDriveError(err);
    } finally {
      setBusyMessage(null);
    }
  };

  const handleDownloadOrPreview = async (
    item: DriveFileItem,
    intent: "download" | "preview" | "import"
  ) => {
    if (!driveAccessToken) return;
    setErrorMsg(null);
    setBusyMessage(
      intent === "import"
        ? `Downloading ${item.name} from Google Drive...`
        : `Fetching ${item.name}...`
    );
    try {
      const { blob, filename, mimeType } = await downloadDriveFileAsBlob(
        driveAccessToken,
        item
      );

      if (intent === "import" && onImportFile) {
        const fileObj = new File([blob], filename, { type: mimeType });
        await onImportFile({ file: fileObj, driveItem: item });
        return;
      }

      if (intent === "preview") {
        const text = await blob.text();
        setPreviewText({
          filename,
          content: text.slice(0, 60000),
        });
        return;
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      handleDriveError(err);
    } finally {
      setBusyMessage(null);
    }
  };

  const executeConfirmedAction = async () => {
    if (!pendingConfirm || !driveAccessToken) return;
    const action = pendingConfirm;
    setPendingConfirm(null);
    setErrorMsg(null);

    if (action.type === "trash") {
      setBusyMessage(`Moving "${action.file.name}" to Google Drive Trash...`);
      try {
        await trashDriveFile(driveAccessToken, action.file.id);
        setStatusMsg(`Moved "${action.file.name}" to Google Drive Trash.`);
        await fetchFiles();
      } catch (err) {
        handleDriveError(err);
      } finally {
        setBusyMessage(null);
      }
      return;
    }

    if (action.type === "rename") {
      setBusyMessage(`Renaming "${action.file.name}"...`);
      try {
        await renameDriveFile(
          driveAccessToken,
          action.file.id,
          action.nextName
        );
        setRenameDraft(null);
        setStatusMsg(`Renamed file to "${action.nextName}".`);
        await fetchFiles();
      } catch (err) {
        handleDriveError(err);
      } finally {
        setBusyMessage(null);
      }
    }
  };

  if (!authReady) {
    return (
      <div className="rounded-xl bg-white border border-slate-200 p-6 text-center text-xs font-mono text-slate-500">
        Checking Google Workspace session...
      </div>
    );
  }

  if (needsDriveAuth || !driveAccessToken) {
    return (
      <div className="rounded-xl bg-[#07111F] text-[#F8FAFC] border border-[#1E3354] p-6 space-y-4">
        <div className="space-y-1.5">
          <p className="text-xs font-mono text-[#21D4FD]">
            Google Drive Integration
          </p>
          <h3 className="font-display font-bold text-lg text-white">
            {user
              ? "Authorize Google Drive Session"
              : "Connect Your Google Drive Account"}
          </h3>
          <p className="text-xs sm:text-sm text-[#A9B7CC] leading-relaxed">
            {user
              ? `Signed in as ${user.email}. Grant or refresh your in-memory Google Drive access token to browse .m, .slx, telemetry CSVs, and images.`
              : "Sign in with Google to browse MATLAB scripts (.m), Simulink models (.slx), datasets, and engineering screenshots directly from Google Drive."}
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg bg-rose-950/60 border border-rose-500/40 px-3.5 py-2.5 text-xs text-rose-200 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <GoogleSignInButton
            onClick={() => void handleGoogleLogin()}
            disabled={Boolean(busyMessage)}
            label={
              busyMessage
                ? "Connecting..."
                : user
                ? "Reconnect Google Drive"
                : "Sign in with Google"
            }
          />
          {user && (
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#A9B7CC] border border-[#1E3354] hover:text-white rounded-md"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
      {/* Header Bar */}
      <div className="bg-[#07111F] text-[#F8FAFC] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#182B49]">
        <div className="space-y-0.5">
          <p className="text-[11px] font-mono text-[#21D4FD]">
            Google Drive Connected · {user?.email}
          </p>
          <h3 className="font-display font-bold text-base text-white">
            {mode === "picker"
              ? "Import Engineering Assets from Google Drive"
              : "MATLAB Expert · Google Drive File Workspace"}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#287BFF] hover:bg-[#1E68E6] text-white rounded-md cursor-pointer whitespace-nowrap shrink-0">
            <Upload className="w-3.5 h-3.5" />
            Upload to Drive
            <input
              type="file"
              multiple
              onChange={handleUploadToDrive}
              className="sr-only"
            />
          </label>
          <button
            type="button"
            onClick={() => setNewFolderOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#0B1728] border border-[#1E3354] text-[#F8FAFC] hover:bg-[#11223B] rounded-md whitespace-nowrap shrink-0"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            New Folder
          </button>
          <button
            type="button"
            onClick={() => void fetchFiles()}
            disabled={loading}
            aria-label="Refresh Google Drive files"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-[#1E3354] text-[#A9B7CC] hover:text-white rounded-md"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Feedback & Inline Folder Creation */}
      <div className="p-4 sm:p-5 space-y-4">
        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {statusMsg && (
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-800 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{statusMsg}</span>
          </div>
        )}

        {busyMessage && (
          <div className="rounded-lg bg-[#F5F8FC] border border-slate-200 px-3.5 py-2 text-xs font-mono text-[#0B1728]">
            {busyMessage}
          </div>
        )}

        {newFolderOpen && (
          <form
            onSubmit={handleCreateFolder}
            className="flex flex-wrap items-center gap-2 rounded-lg bg-[#F5F8FC] border border-slate-200 p-3"
          >
            <input
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="New folder name (e.g., EV_Simulink_Models)"
              className="flex-1 min-w-[200px] px-3 py-1.5 text-xs rounded-md border border-slate-300 bg-white text-[#0B1728]"
            />
            <button
              type="submit"
              disabled={!newFolderName.trim() || Boolean(busyMessage)}
              className="px-3.5 py-1.5 text-xs font-semibold bg-[#07111F] text-white rounded-md disabled:opacity-50"
            >
              Create
            </button>
            <button
              type="button"
              onClick={() => setNewFolderOpen(false)}
              className="px-3 py-1.5 text-xs text-slate-600 hover:text-[#0B1728]"
            >
              Cancel
            </button>
          </form>
        )}

        {/* Search, Filter Tabs, and Breadcrumbs */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Drive files (.m, .slx, csv, png)..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 bg-[#F5F8FC] text-[#0B1728] focus:outline-none focus:border-[#287BFF]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ["all", "All Files"],
                ["engineering", "MATLAB / Simulink / Data"],
                ["images", "Images / GIFs"],
                ["folders", "Folders"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setExtensionFilter(val)}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  extensionFilter === val
                    ? "bg-[#07111F] text-white"
                    : "bg-[#F5F8FC] text-slate-600 hover:text-[#0B1728]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Folder Breadcrumbs */}
        {!searchQuery.trim() && (
          <nav
            aria-label="Google Drive folders"
            className="flex flex-wrap items-center gap-1 text-xs text-slate-600"
          >
            {breadcrumbs.map((crumb, idx) => (
              <span key={crumb.id} className="inline-flex items-center gap-1">
                {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
                <button
                  type="button"
                  onClick={() => handleCrumbClick(idx)}
                  className={`hover:underline ${
                    idx === breadcrumbs.length - 1
                      ? "font-semibold text-[#0B1728]"
                      : "text-[#287BFF]"
                  }`}
                >
                  {crumb.name}
                </button>
              </span>
            ))}
          </nav>
        )}

        {/* File Table */}
        {loading && files.length === 0 ? (
          <p className="py-8 text-center text-xs font-mono text-slate-500">
            Loading files from Google Drive...
          </p>
        ) : files.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
            No matching files found in this folder. Upload a `.m`, `.slx`, CSV,
            or image file to Google Drive above.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
            {files.map((item) => {
              const isFolder =
                item.mimeType === "application/vnd.google-apps.folder";
              const isTextPreviewable =
                !isFolder &&
                /\.(m|csv|txt|json|tsv|md)$/i.test(item.name);

              return (
                <div
                  key={item.id}
                  className="px-3.5 py-2.5 bg-white hover:bg-[#F5F8FC] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {getFileIcon(item)}
                    <div className="min-w-0">
                      {isFolder ? (
                        <button
                          type="button"
                          onClick={() => handleOpenFolder(item)}
                          className="text-xs sm:text-sm font-semibold text-[#0B1728] hover:text-[#287BFF] truncate block text-left"
                        >
                          {item.name}
                        </button>
                      ) : (
                        <p className="text-xs sm:text-sm font-medium text-[#0B1728] truncate">
                          {item.name}
                        </p>
                      )}
                      <p className="text-[11px] font-mono text-slate-400">
                        {isFolder ? "Folder" : formatDriveFileSize(item.size)}
                        {item.modifiedTime
                          ? ` · Updated ${item.modifiedTime.slice(0, 10)}`
                          : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {mode === "picker" && !isFolder && onImportFile && (
                      <button
                        type="button"
                        disabled={
                          Boolean(importingFileId) || Boolean(busyMessage)
                        }
                        onClick={() =>
                          void handleDownloadOrPreview(item, "import")
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-[#10B981] hover:bg-[#059669] text-white rounded-md disabled:opacity-50"
                      >
                        <ArrowDownToLine className="w-3.5 h-3.5" />
                        {importingFileId === item.id
                          ? "Importing..."
                          : "Import to Project"}
                      </button>
                    )}

                    {isTextPreviewable && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleDownloadOrPreview(item, "preview")
                        }
                        className="px-2.5 py-1 text-xs font-medium border border-slate-200 rounded-md text-[#0B1728] hover:bg-slate-100"
                      >
                        Inspect
                      </button>
                    )}

                    {!isFolder && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleDownloadOrPreview(item, "download")
                        }
                        aria-label={`Download ${item.name}`}
                        className="p-1.5 text-slate-600 hover:text-[#287BFF] rounded-md hover:bg-slate-100"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {isSafeDriveExternalUrl(item.webViewLink) && (
                      <a
                        href={item.webViewLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${item.name} in Google Drive`}
                        className="p-1.5 text-slate-600 hover:text-[#287BFF] rounded-md hover:bg-slate-100"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        setRenameDraft({ file: item, name: item.name })
                      }
                      aria-label={`Rename ${item.name}`}
                      className="p-1.5 text-slate-600 hover:text-[#0B1728] rounded-md hover:bg-slate-100"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setPendingConfirm({ type: "trash", file: item })
                      }
                      aria-label={`Move ${item.name} to trash`}
                      className="p-1.5 text-rose-500 hover:text-rose-700 rounded-md hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {nextPageToken && (
          <div className="text-center pt-1">
            <button
              type="button"
              disabled={loading}
              onClick={() =>
                void fetchFiles({ append: true, pageToken: nextPageToken })
              }
              className="px-4 py-1.5 text-xs font-semibold text-[#287BFF] border border-slate-200 rounded-md hover:bg-[#F5F8FC]"
            >
              {loading ? "Loading..." : "Load More Files"}
            </button>
          </div>
        )}

        {/* Inline Rename Prompt (triggers confirmation dialog before executing mutation) */}
        {renameDraft && (
          <div className="rounded-lg bg-[#F5F8FC] border border-slate-300 p-3.5 space-y-2">
            <p className="text-xs font-semibold text-[#0B1728]">
              Rename &ldquo;{renameDraft.file.name}&rdquo; in Google Drive
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={renameDraft.name}
                onChange={(e) =>
                  setRenameDraft({ ...renameDraft, name: e.target.value })
                }
                className="flex-1 min-w-[200px] px-3 py-1.5 text-xs rounded-md border border-slate-300 bg-white text-[#0B1728]"
              />
              <button
                type="button"
                disabled={
                  !renameDraft.name.trim() ||
                  renameDraft.name.trim() === renameDraft.file.name
                }
                onClick={() =>
                  setPendingConfirm({
                    type: "rename",
                    file: renameDraft.file,
                    nextName: renameDraft.name.trim(),
                  })
                }
                className="px-3.5 py-1.5 text-xs font-semibold bg-[#287BFF] text-white rounded-md disabled:opacity-50"
              >
                Review &amp; Confirm
              </button>
              <button
                type="button"
                onClick={() => setRenameDraft(null)}
                className="px-3 py-1.5 text-xs text-slate-600"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Text/Script Preview Panel */}
        {previewText && (
          <div className="rounded-lg border border-[#1E3354] bg-[#07111F] text-[#F8FAFC] overflow-hidden">
            <div className="px-4 py-2.5 bg-[#0B1728] border-b border-[#1E3354] flex items-center justify-between text-xs font-mono">
              <span className="text-[#21D4FD]">{previewText.filename}</span>
              <button
                type="button"
                onClick={() => setPreviewText(null)}
                className="text-[#A9B7CC] hover:text-white"
              >
                Close Preview
              </button>
            </div>
            <pre className="p-4 text-xs font-mono overflow-x-auto max-h-72 leading-relaxed">
              <code>{previewText.content}</code>
            </pre>
          </div>
        )}
      </div>

      {/* Explicit Confirmation Modal for Drive File Mutations / Deletions */}
      {pendingConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="drive-confirm-title"
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full rounded-xl bg-white border border-slate-200 p-6 shadow-2xl space-y-4 text-[#0B1728]">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4
                  id="drive-confirm-title"
                  className="font-display font-bold text-base"
                >
                  {pendingConfirm.type === "trash"
                    ? "Move Google Drive File to Trash?"
                    : "Confirm Google Drive File Rename?"}
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {pendingConfirm.type === "trash"
                    ? `This will move "${pendingConfirm.file.name}" to your Google Drive Trash. You can restore it from Drive Trash if needed.`
                    : `This will rename "${pendingConfirm.file.name}" to "${pendingConfirm.nextName}" directly in your Google Drive.`}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setPendingConfirm(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void executeConfirmedAction()}
                className={`px-4 py-2 text-xs font-semibold text-white rounded-lg ${
                  pendingConfirm.type === "trash"
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-[#287BFF] hover:bg-[#1E68E6]"
                }`}
              >
                {pendingConfirm.type === "trash"
                  ? "Confirm Move to Trash"
                  : "Confirm Rename"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
