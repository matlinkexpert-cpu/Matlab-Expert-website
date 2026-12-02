import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import {
  Sparkles,
  LogOut,
  Trash2,
  Eye,
  CheckCircle2,
  AlertCircle,
  FileCode2,
  Image as ImageIcon,
  Activity,
  Box,
  Save,
  Globe,
  Plus,
  Lock,
  KeyRound,
  ShieldCheck,
  FileText,
  ExternalLink,
  HardDrive,
} from "lucide-react";
import { SeoHead } from "../components/SeoHead";
import { useFirebase } from "../context/FirebaseContext";
import {
  ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
  uploadAssetToFirebaseStorage,
} from "../lib/firebase";
import {
  DriveAuthExpiredError,
  uploadFileToDrive,
  type DriveFileItem,
} from "../lib/googleDrive";
import { GoogleDriveBrowser } from "../components/GoogleDriveBrowser";
import { GoogleSignInButton } from "../components/GoogleSignInButton";
import { LiveWaveformAnimator } from "../components/LiveWaveformAnimator";
import { SimulinkDiagramViewer } from "../components/SimulinkDiagramViewer";
import { MatlabCodeViewer } from "../components/MatlabCodeViewer";
import {
  AdminAnalyticsPanel,
  type EnquiriesAnalyticsPayload,
  type EnquiryStatus,
} from "../components/AdminAnalyticsPanel";
import {
  PROJECT_DOMAINS,
  type ProjectCategory,
  type ProjectEquation,
  type ProjectMediaItem,
  type ProjectMetricRow,
  type PublishedProjectRecord,
  type SlxTopology,
  type WaveformChannel,
} from "../types/project";

const CATEGORIES: readonly ProjectCategory[] = PROJECT_DOMAINS;

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Failed to read file."));
    reader.readAsDataURL(file);
  });
}

function isSafeDisplayUrl(url: string | undefined): boolean {
  if (!url) return false;
  return url.startsWith("https://") || url.startsWith("/uploads/");
}

const SAMPLE_RAW_TELEMETRY = `time_s,V_dc_V,I_inductor_A,Ref_V
0.000,382.0,4.2,400.0
0.005,389.4,7.8,400.0
0.010,396.2,9.6,400.0
0.015,401.8,9.1,400.0
0.020,403.5,8.0,400.0
0.025,402.1,7.4,400.0
0.030,400.6,7.6,400.0
0.035,399.8,7.9,400.0
0.040,400.1,8.0,400.0
0.045,400.0,8.0,400.0`;

interface PasscodeStatus {
  loading: boolean;
  configured: boolean;
  source: "env" | "claimed" | "unconfigured";
}

export function AdminDashboardPage() {
  const {
    user,
    authReady,
    isAdmin,
    driveAccessToken,
    invalidateDriveToken,
    signIn,
    signOut,
  } = useFirebase();

  // Passcode token held strictly in React state (never localStorage/sessionStorage)
  const [passcodeToken, setPasscodeToken] = useState<string | null>(null);
  const [passcodeStatus, setPasscodeStatus] = useState<PasscodeStatus>({
    loading: true,
    configured: true,
    source: "unconfigured",
  });
  const [passcodeInput, setPasscodeInput] = useState("");
  const [confirmPasscodeInput, setConfirmPasscodeInput] = useState("");
  const [authGateError, setAuthGateError] = useState<string | null>(null);
  const [authGateBusy, setAuthGateBusy] = useState(false);

  const [existingProjects, setExistingProjects] = useState<
    PublishedProjectRecord[]
  >([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Raw inputs & uploaded assets
  const [rawExplanation, setRawExplanation] = useState("");
  const [rawDataInput, setRawDataInput] = useState("");
  const [mediaGallery, setMediaGallery] = useState<ProjectMediaItem[]>([]);
  const [matlabCode, setMatlabCode] = useState("");
  const [matlabFilename, setMatlabFilename] = useState("");
  const [matlabFileUrl, setMatlabFileUrl] = useState("");
  const [slxFilename, setSlxFilename] = useState("");
  const [slxFileUrl, setSlxFileUrl] = useState("");
  const [slxTopology, setSlxTopology] = useState<SlxTopology | undefined>(
    undefined
  );
  const [waveformTitle, setWaveformTitle] = useState("Live Simulation Telemetry");
  const [waveformTimeAxis, setWaveformTimeAxis] = useState<number[]>([]);
  const [waveformChannels, setWaveformChannels] = useState<WaveformChannel[]>(
    []
  );
  const [isAnimatedWaveform, setIsAnimatedWaveform] = useState(true);

  // Structured Project Card & Engineering Documentation fields
  const [projectId, setProjectId] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<ProjectCategory>(
    "EV, Power Electronics & Energy Systems"
  );
  const [shortSummary, setShortSummary] = useState("");
  const [overview, setOverview] = useState("");
  const [challenges, setChallenges] = useState("");
  const [solution, setSolution] = useState("");
  const [engineeringProblem, setEngineeringProblem] = useState("");
  const [engineeringDocumentation, setEngineeringDocumentation] = useState("");
  const [mathematicalSummary, setMathematicalSummary] = useState("");
  const [equations, setEquations] = useState<ProjectEquation[]>([]);
  const [architectureDescription, setArchitectureDescription] = useState("");
  const [architectureBlocks, setArchitectureBlocks] = useState<string[]>([]);
  const [simulinkImplementation, setSimulinkImplementation] = useState<string[]>(
    []
  );
  const [simulationResults, setSimulationResults] = useState<string[]>([]);
  const [technicalConclusions, setTechnicalConclusions] = useState<string[]>(
    []
  );
  const [performanceMetrics, setPerformanceMetrics] = useState<
    ProjectMetricRow[]
  >([]);
  const [toolsUsed, setToolsUsed] = useState<string[]>([]);

  // Operation feedback & analytics
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null);
  const [enquiriesAnalytics, setEnquiriesAnalytics] =
    useState<EnquiriesAnalyticsPayload | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [drivePickerOpen, setDrivePickerOpen] = useState(false);
  const [importingDriveFileId, setImportingDriveFileId] = useState<string | null>(
    null
  );

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/auth/status")
      .then((res) => res.json())
      .then((data: { configured?: boolean; source?: "env" | "claimed" | "unconfigured" }) => {
        if (!cancelled) {
          setPasscodeStatus({
            loading: false,
            configured: Boolean(data.configured),
            source: data.source || "unconfigured",
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPasscodeStatus({
            loading: false,
            configured: true,
            source: "unconfigured",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!passcodeToken || !authReady || !isAdmin) return;
    const colPath = "published_projects";
    const unsubscribe = onSnapshot(
      collection(db, colPath),
      (snap) => {
        const docs = snap.docs.map((d) => ({
          ...(d.data() as PublishedProjectRecord),
          id: d.id,
        }));
        setExistingProjects(docs);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, colPath);
      }
    );
    return () => unsubscribe();
  }, [passcodeToken, authReady, isAdmin]);

  const fetchEnquiriesAnalytics = async () => {
    if (!passcodeToken || !authReady || !isAdmin) return;
    setLoadingAnalytics(true);
    try {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${passcodeToken}`,
      };
      if (user) {
        headers["X-Firebase-Id-Token"] = await user.getIdToken();
      }
      const res = await fetch("/api/admin/enquiries", { headers });
      if (res.ok) {
        const data = (await res.json()) as EnquiriesAnalyticsPayload;
        setEnquiriesAnalytics(data);
      }
    } catch {
      // Non-blocking background analytics fetch
    } finally {
      setLoadingAnalytics(false);
    }
  };

  useEffect(() => {
    if (!passcodeToken || !authReady || !isAdmin) return;
    void fetchEnquiriesAnalytics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [passcodeToken, authReady, isAdmin]);

  const handleUpdateEnquiryStatus = async (
    referenceId: string,
    status: EnquiryStatus
  ) => {
    if (!passcodeToken) return;
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${passcodeToken}`,
      };
      if (user) {
        headers["X-Firebase-Id-Token"] = await user.getIdToken();
      }
      const res = await fetch(
        `/api/admin/enquiries/${encodeURIComponent(referenceId)}`,
        {
          method: "PATCH",
          headers,
          body: JSON.stringify({ status }),
        }
      );
      if (res.ok) {
        void fetchEnquiriesAnalytics();
      }
    } catch {
      // Ignore transient update failure
    }
  };

  const handlePasscodeSetup = async (e: FormEvent) => {
    e.preventDefault();
    setAuthGateError(null);
    const trimmed = passcodeInput.trim();
    if (trimmed.length < 8) {
      setAuthGateError("Passcode must be at least 8 characters.");
      return;
    }
    if (trimmed !== confirmPasscodeInput.trim()) {
      setAuthGateError("Passcodes do not match.");
      return;
    }
    setAuthGateBusy(true);
    try {
      const res = await fetch("/api/admin/auth/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to configure passcode.");
      }
      setPasscodeToken(data.token);
      setPasscodeStatus({
        loading: false,
        configured: true,
        source: "claimed",
      });
      setPasscodeInput("");
      setConfirmPasscodeInput("");
    } catch (err) {
      setAuthGateError(
        err instanceof Error ? err.message : "Passcode setup failed."
      );
    } finally {
      setAuthGateBusy(false);
    }
  };

  const handlePasscodeLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthGateError(null);
    const trimmed = passcodeInput.trim();
    if (!trimmed) {
      setAuthGateError("Enter your administrator passcode.");
      return;
    }
    setAuthGateBusy(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Invalid passcode.");
      }
      setPasscodeToken(data.token);
      setPasscodeInput("");
    } catch (err) {
      setAuthGateError(
        err instanceof Error ? err.message : "Authentication failed."
      );
    } finally {
      setAuthGateBusy(false);
    }
  };

  const handleLockStudio = () => {
    setPasscodeToken(null);
    setPasscodeInput("");
    setConfirmPasscodeInput("");
    setAuthGateError(null);
  };

  const resetEditor = () => {
    setEditingId(null);
    setProjectId("");
    setTitle("");
    setCategory("EV, Power Electronics & Energy Systems");
    setShortSummary("");
    setOverview("");
    setChallenges("");
    setSolution("");
    setEngineeringProblem("");
    setEngineeringDocumentation("");
    setMathematicalSummary("");
    setEquations([]);
    setArchitectureDescription("");
    setArchitectureBlocks([]);
    setSimulinkImplementation([]);
    setSimulationResults([]);
    setTechnicalConclusions([]);
    setPerformanceMetrics([]);
    setToolsUsed([]);
    setMediaGallery([]);
    setMatlabCode("");
    setMatlabFilename("");
    setMatlabFileUrl("");
    setSlxFilename("");
    setSlxFileUrl("");
    setSlxTopology(undefined);
    setWaveformTitle("Live Simulation Telemetry");
    setWaveformTimeAxis([]);
    setWaveformChannels([]);
    setRawExplanation("");
    setRawDataInput("");
    setUploadProgress(null);
    setBannerError(null);
    setBannerSuccess(null);
  };

  const loadProjectForEdit = (p: PublishedProjectRecord) => {
    setEditingId(p.id);
    setProjectId(p.id);
    setTitle(p.title);
    setCategory(p.category);
    setShortSummary(p.shortSummary);
    setOverview(p.overview);
    setChallenges(p.challenges || p.engineeringProblem || "");
    setSolution(p.solution || "");
    setEngineeringProblem(p.engineeringProblem);
    setEngineeringDocumentation(p.engineeringDocumentation || "");
    setMathematicalSummary(p.mathematicalSummary || "");
    setEquations(p.equations || []);
    setArchitectureDescription(p.architectureDescription || "");
    setArchitectureBlocks(p.architectureBlocks || []);
    setSimulinkImplementation(p.simulinkImplementation || []);
    setSimulationResults(p.simulationResults || []);
    setTechnicalConclusions(p.technicalConclusions || []);
    setPerformanceMetrics(p.performanceMetrics || []);
    setToolsUsed(p.toolsUsed || []);
    setMediaGallery(p.mediaGallery || []);
    setMatlabCode(p.matlabCode || "");
    setMatlabFilename(p.matlabFilename || "");
    setMatlabFileUrl(p.matlabFileUrl || "");
    setSlxFilename(p.slxFilename || "");
    setSlxFileUrl(p.slxFileUrl || "");
    setSlxTopology(p.slxTopology);
    setWaveformTitle(p.waveformTitle || "Live Simulation Telemetry");
    setWaveformTimeAxis(p.waveformTimeAxis || []);
    setWaveformChannels(p.waveformChannels || []);
    setIsAnimatedWaveform(p.isAnimatedWaveform ?? true);
    setBannerError(null);
    setBannerSuccess(`Loaded "${p.title}" for editing.`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const getAdminAuthHeaders = async (): Promise<Record<string, string>> => {
    if (!passcodeToken) {
      throw new Error("Admin studio passcode unlock required.");
    }
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${passcodeToken}`,
    };
    if (user) {
      const fbToken = await user.getIdToken();
      headers["X-Firebase-Id-Token"] = fbToken;
    }
    return headers;
  };

  const uploadWithFirebaseOrFallback = async (
    file: File,
    folder: string
  ): Promise<{
    url: string;
    storageBackend: "firebase-storage" | "server-fallback";
    mediaType: "image" | "gif";
  }> => {
    try {
      setUploadProgress(5);
      const url = await uploadAssetToFirebaseStorage(file, folder, (pct) => {
        setUploadProgress(pct);
      });
      setUploadProgress(null);
      return {
        url,
        storageBackend: "firebase-storage",
        mediaType: file.type === "image/gif" || file.name.toLowerCase().endsWith(".gif")
          ? "gif"
          : "image",
      };
    } catch {
      setUploadProgress(null);
      const headers = await getAdminAuthHeaders();
      const dataBase64 = await fileToBase64(file);
      const res = await fetch("/api/admin/upload-media", {
        method: "POST",
        headers,
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type,
          dataBase64,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Asset upload failed.");
      }
      return {
        url: data.url,
        storageBackend: "server-fallback",
        mediaType: data.mediaType === "gif" ? "gif" : "image",
      };
    }
  };

  const handleMediaUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setBannerError(null);
    setBusyAction("Uploading media to Firebase Storage...");
    try {
      const folder = slugify(projectId || title) || "drafts";
      let usedFirebase = false;
      for (const file of Array.from(files)) {
        const uploaded = await uploadWithFirebaseOrFallback(file, `${folder}/media`);
        if (uploaded.storageBackend === "firebase-storage") {
          usedFirebase = true;
        }
        setMediaGallery((prev) =>
          [
            ...prev,
            {
              url: uploaded.url,
              caption: file.name.replace(/\.[^.]+$/, ""),
              mediaType: uploaded.mediaType,
              storageBackend: uploaded.storageBackend,
            },
          ].slice(0, 10)
        );
      }
      setBannerSuccess(
        usedFirebase
          ? "Media uploaded to Firebase Storage and attached to gallery."
          : "Media uploaded securely and attached to gallery."
      );
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : "Upload error.");
    } finally {
      setUploadProgress(null);
      setBusyAction(null);
      e.target.value = "";
    }
  };

  const handleMatlabFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBannerError(null);
    setBusyAction(`Uploading ${file.name}...`);
    try {
      const text = await file.text();
      setMatlabFilename(file.name);
      setMatlabCode(text.slice(0, 118000));

      const folder = slugify(projectId || title) || "drafts";
      const uploaded = await uploadWithFirebaseOrFallback(file, `${folder}/code`);
      setMatlabFileUrl(uploaded.url);

      setBannerSuccess(
        `Loaded MATLAB script (${file.name}) and stored asset (${uploaded.storageBackend === "firebase-storage" ? "Firebase Storage" : "secure storage"}).`
      );
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : "MATLAB upload error.");
    } finally {
      setUploadProgress(null);
      setBusyAction(null);
      e.target.value = "";
    }
  };

  const handleSlxUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBannerError(null);
    setBusyAction("Inspecting & storing .slx Simulink model...");
    try {
      const headers = await getAdminAuthHeaders();
      const slxBase64 = await fileToBase64(file);
      const parseRes = await fetch("/api/admin/parse-artifacts", {
        method: "POST",
        headers,
        body: JSON.stringify({
          slxBase64,
          slxFilename: file.name,
        }),
      });
      const parseData = await parseRes.json();
      if (!parseRes.ok) {
        throw new Error(parseData.error || "Failed to parse .slx file.");
      }

      const folder = slugify(projectId || title) || "drafts";
      const uploaded = await uploadWithFirebaseOrFallback(file, `${folder}/models`);

      setSlxFilename(file.name);
      setSlxFileUrl(uploaded.url);
      setSlxTopology(parseData.slxTopology);

      setBannerSuccess(
        `Extracted ${parseData.slxTopology?.blocks?.length || 0} blocks and ${
          parseData.slxTopology?.connections?.length || 0
        } signal lines from ${file.name}.`
      );
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : "SLX parse error.");
    } finally {
      setUploadProgress(null);
      setBusyAction(null);
      e.target.value = "";
    }
  };

  const parseTelemetryText = async (textToParse: string) => {
    if (!textToParse.trim()) return;
    setBannerError(null);
    setBusyAction("Parsing waveform telemetry...");
    try {
      const headers = await getAdminAuthHeaders();
      const res = await fetch("/api/admin/parse-artifacts", {
        method: "POST",
        headers,
        body: JSON.stringify({ rawDataText: textToParse }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to parse telemetry.");
      if (data.waveform) {
        setWaveformTimeAxis(data.waveform.waveformTimeAxis);
        setWaveformChannels(data.waveform.waveformChannels);
        setBannerSuccess(
          `Loaded ${data.waveform.waveformChannels.length} animated channels (${data.waveform.waveformTimeAxis.length} samples).`
        );
      }
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : "Telemetry error.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleTelemetryFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRawDataInput(text);
    await parseTelemetryText(text);
    e.target.value = "";
  };

  const handleImportFromGoogleDrive = async ({
    file,
    driveItem,
  }: {
    file: File;
    driveItem: DriveFileItem;
  }) => {
    const lower = file.name.toLowerCase();
    setImportingDriveFileId(driveItem.id);
    setBannerError(null);
    setBannerSuccess(null);
    try {
      const folder = slugify(projectId || title) || "drafts";

      if (lower.endsWith(".slx")) {
        setBusyAction(`Parsing Drive Simulink model (${file.name})...`);
        const headers = await getAdminAuthHeaders();
        const slxBase64 = await fileToBase64(file);
        const parseRes = await fetch("/api/admin/parse-artifacts", {
          method: "POST",
          headers,
          body: JSON.stringify({ slxBase64, slxFilename: file.name }),
        });
        const parseData = await parseRes.json();
        if (!parseRes.ok) {
          throw new Error(parseData.error || "Failed to parse .slx file.");
        }
        const uploaded = await uploadWithFirebaseOrFallback(
          file,
          `${folder}/models`
        );
        setSlxFilename(file.name);
        setSlxFileUrl(uploaded.url);
        setSlxTopology(parseData.slxTopology);
        setBannerSuccess(
          `Imported "${file.name}" from Google Drive and extracted ${
            parseData.slxTopology?.blocks?.length || 0
          } Simulink blocks.`
        );
        return;
      }

      if (lower.endsWith(".m")) {
        setBusyAction(`Importing MATLAB script (${file.name})...`);
        const text = await file.text();
        setMatlabFilename(file.name);
        setMatlabCode(text.slice(0, 118000));
        const uploaded = await uploadWithFirebaseOrFallback(
          file,
          `${folder}/code`
        );
        setMatlabFileUrl(uploaded.url);
        setBannerSuccess(
          `Imported MATLAB code "${file.name}" from Google Drive into studio.`
        );
        return;
      }

      if (
        lower.endsWith(".csv") ||
        lower.endsWith(".tsv") ||
        lower.endsWith(".txt") ||
        lower.endsWith(".json")
      ) {
        const text = await file.text();
        setRawDataInput(text);
        await parseTelemetryText(text);
        setBannerSuccess(
          `Imported telemetry "${file.name}" from Google Drive and generated animated waveforms.`
        );
        return;
      }

      if (
        file.type.startsWith("image/") ||
        /\.(png|jpe?g|gif|webp)$/i.test(lower)
      ) {
        setBusyAction(`Attaching image (${file.name}) from Google Drive...`);
        const uploaded = await uploadWithFirebaseOrFallback(
          file,
          `${folder}/media`
        );
        setMediaGallery((prev) =>
          [
            ...prev,
            {
              url: uploaded.url,
              caption: file.name.replace(/\.[^.]+$/, ""),
              mediaType: uploaded.mediaType,
              storageBackend: uploaded.storageBackend,
            },
          ].slice(0, 10)
        );
        setBannerSuccess(
          `Imported image "${file.name}" from Google Drive to project gallery.`
        );
        return;
      }

      throw new Error(
        `Unsupported file format "${file.name}". Supported Drive imports: .m, .slx, .csv/.txt/.json, and PNG/JPG/WEBP/GIF.`
      );
    } catch (err) {
      setBannerError(
        err instanceof Error ? err.message : "Google Drive import failed."
      );
    } finally {
      setImportingDriveFileId(null);
      setBusyAction(null);
      setUploadProgress(null);
    }
  };

  const handleSaveDocumentationToDrive = async () => {
    setBannerError(null);
    setBannerSuccess(null);
    let token = driveAccessToken;
    if (!token) {
      try {
        const res = await signIn();
        token = res.accessToken;
      } catch (err) {
        setBannerError(
          err instanceof Error ? err.message : "Google Drive authorization failed."
        );
        return;
      }
    }
    if (!token) {
      setBannerError(
        "Google Drive token unavailable. Reconnect your Google account to save to Drive."
      );
      return;
    }

    const slug = slugify(projectId || title) || "matlab-expert-project";
    const docMarkdown = [
      `# ${title || "MATLAB Expert Engineering Project"}`,
      `Domain: ${category}`,
      "",
      "## Short Summary",
      shortSummary || "—",
      "",
      "## Technical Overview",
      overview || "—",
      "",
      "## Engineering Challenges",
      challenges || engineeringProblem || "—",
      "",
      "## Engineered Solution",
      solution || "—",
      "",
      "## Engineering Documentation",
      engineeringDocumentation || "—",
      "",
      matlabCode ? "## MATLAB Script\n```matlab\n" + matlabCode + "\n```" : "",
    ].join("\n");

    setBusyAction("Saving documentation package to Google Drive...");
    try {
      const savedDoc = await uploadFileToDrive(token, {
        name: `${slug}_documentation.md`,
        mimeType: "text/markdown",
        content: docMarkdown,
      });
      if (matlabCode.trim()) {
        await uploadFileToDrive(token, {
          name: matlabFilename || `${slug}.m`,
          mimeType: "text/plain",
          content: matlabCode,
        });
      }
      setBannerSuccess(
        `Saved "${savedDoc.name}"${
          matlabCode.trim() ? " and MATLAB script" : ""
        } to your Google Drive.`
      );
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        invalidateDriveToken();
      }
      setBannerError(
        err instanceof Error ? err.message : "Failed to save to Google Drive."
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleAiFormat = async () => {
    setBannerError(null);
    setBannerSuccess(null);
    setBusyAction("Formatting project card & engineering documentation with Gemini AI...");
    try {
      const headers = await getAdminAuthHeaders();
      const slxSummary = slxTopology
        ? `Model: ${slxTopology.modelName}, Solver: ${slxTopology.solver}, StopTime: ${
            slxTopology.stopTime
          }, Blocks: ${slxTopology.blocks
            .slice(0, 25)
            .map((b) => `${b.name} (${b.blockType})`)
            .join(", ")}`
        : "";
      const waveformSummary =
        waveformChannels.length > 0
          ? `Channels: ${waveformChannels.map((c) => c.name).join(", ")}, Samples: ${
              waveformTimeAxis.length
            }`
          : "";

      const res = await fetch("/api/admin/format-project", {
        method: "POST",
        headers,
        body: JSON.stringify({
          desiredTitle: title,
          rawExplanation,
          matlabCode,
          slxSummary,
          waveformSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "AI formatting failed.");
      const f = data.formatted;

      const nextTitle = f.title || title || "MATLAB Engineering Simulation";
      setTitle(nextTitle);
      if (!editingId) {
        setProjectId(slugify(nextTitle));
      }
      if (CATEGORIES.includes(f.category)) {
        setCategory(f.category);
      }
      setShortSummary(f.shortSummary || "");
      const parsedOverview = f.technicalOverview || f.overview || "";
      const parsedChallenges = f.challenges || f.engineeringProblem || "";
      const parsedSolution = f.solution || "";

      setOverview(parsedOverview);
      setChallenges(parsedChallenges);
      setEngineeringProblem(parsedChallenges);
      setSolution(parsedSolution);
      setEngineeringDocumentation(f.engineeringDocumentation || "");
      setMathematicalSummary(f.mathematicalSummary || "");
      setEquations(Array.isArray(f.equations) ? f.equations.slice(0, 12) : []);
      setArchitectureDescription(f.architectureDescription || "");
      setArchitectureBlocks(
        Array.isArray(f.architectureBlocks) ? f.architectureBlocks.slice(0, 24) : []
      );
      setSimulinkImplementation(
        Array.isArray(f.simulinkImplementation)
          ? f.simulinkImplementation.slice(0, 16)
          : []
      );
      setSimulationResults(
        Array.isArray(f.simulationResults) ? f.simulationResults.slice(0, 16) : []
      );
      setTechnicalConclusions(
        Array.isArray(f.technicalConclusions)
          ? f.technicalConclusions.slice(0, 16)
          : []
      );
      setPerformanceMetrics(
        Array.isArray(f.performanceMetrics)
          ? f.performanceMetrics.slice(0, 12)
          : []
      );
      setToolsUsed(Array.isArray(f.toolsUsed) ? f.toolsUsed.slice(0, 12) : []);
      if (f.waveformTitle) setWaveformTitle(f.waveformTitle);

      setBannerSuccess(
        "Gemini AI structured your project card (title, overview, challenges, solution) and engineering documentation. Review below and click Publish Live."
      );
    } catch (err) {
      setBannerError(
        err instanceof Error ? err.message : "AI formatting failed."
      );
    } finally {
      setBusyAction(null);
    }
  };

  const saveProjectToFirestore = async (targetStatus: "draft" | "published") => {
    if (!user) return;
    setBannerError(null);
    setBannerSuccess(null);

    const finalId = slugify(projectId || title);
    if (finalId.length < 2) {
      setBannerError("Provide a valid project title or slug ID.");
      return;
    }
    const effectiveProblem = (engineeringProblem || challenges).trim();
    if (
      shortSummary.trim().length < 5 ||
      overview.trim().length < 5 ||
      effectiveProblem.length < 5
    ) {
      setBannerError(
        "Short Summary, Technical Overview, and Challenges / Problem Statement are required. Click Format with Gemini AI to populate them automatically."
      );
      return;
    }

    setBusyAction(
      targetStatus === "published" ? "Publishing live to Firestore..." : "Saving draft..."
    );

    const docPath = `published_projects/${finalId}`;
    try {
      const existing = existingProjects.find((p) => p.id === finalId);
      const payload: Record<string, unknown> = {
        id: finalId,
        authorUid: existing?.authorUid || user.uid,
        status: targetStatus,
        title: title.trim().slice(0, 180),
        category,
        shortSummary: shortSummary.trim().slice(0, 500),
        overview: overview.trim().slice(0, 4000),
        engineeringProblem: effectiveProblem.slice(0, 3000),
        challenges: (challenges || effectiveProblem).trim().slice(0, 3000),
        solution: solution.trim().slice(0, 4000),
        engineeringDocumentation: engineeringDocumentation.trim().slice(0, 16000),
        mathematicalSummary: mathematicalSummary.trim().slice(0, 3000),
        equations: equations.slice(0, 12),
        architectureDescription: architectureDescription.trim().slice(0, 3000),
        architectureBlocks: architectureBlocks.slice(0, 24),
        simulinkImplementation: simulinkImplementation.slice(0, 16),
        simulationResults: simulationResults.slice(0, 16),
        technicalConclusions: technicalConclusions.slice(0, 16),
        performanceMetrics: performanceMetrics.slice(0, 12),
        toolsUsed: toolsUsed.slice(0, 12),
        mediaGallery: mediaGallery.slice(0, 10),
        matlabCode: matlabCode.slice(0, 120000),
        matlabFilename: matlabFilename.slice(0, 120),
        slxFilename: slxFilename.slice(0, 120),
        waveformTitle: waveformTitle.slice(0, 200),
        waveformTimeAxis: waveformTimeAxis.slice(0, 250),
        waveformChannels: waveformChannels.slice(0, 6),
        isAnimatedWaveform,
        createdAt: existing?.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (matlabFileUrl) {
        payload.matlabFileUrl = matlabFileUrl.slice(0, 1000);
      }
      if (slxFileUrl) {
        payload.slxFileUrl = slxFileUrl.slice(0, 1000);
      }
      if (slxTopology) {
        payload.slxTopology = slxTopology;
      }

      if (existing) {
        await updateDoc(doc(db, "published_projects", finalId), payload);
      } else {
        await setDoc(doc(db, "published_projects", finalId), payload);
      }

      setEditingId(finalId);
      setProjectId(finalId);
      setBannerSuccess(
        targetStatus === "published"
          ? `Published live! View at /projects/${finalId}`
          : `Saved draft "${title}".`
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, docPath);
      } catch (wrapped) {
        setBannerError(
          wrapped instanceof Error ? wrapped.message : "Firestore write failed."
        );
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleStatus = async (p: PublishedProjectRecord) => {
    const nextStatus = p.status === "published" ? "draft" : "published";
    const docPath = `published_projects/${p.id}`;
    try {
      await updateDoc(doc(db, "published_projects", p.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, docPath);
    }
  };

  const handleDeleteProject = async (id: string) => {
    const docPath = `published_projects/${id}`;
    try {
      await deleteDoc(doc(db, "published_projects", id));
      if (editingId === id) resetEditor();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, docPath);
    }
  };

  if (!authReady || passcodeStatus.loading) {
    return (
      <div className="min-h-[70vh] bg-[#07111F] text-[#F8FAFC] flex items-center justify-center pt-24">
        <p className="text-sm font-mono text-[#A9B7CC]">
          Initializing protected admin studio...
        </p>
      </div>
    );
  }

  // GATE 1: Password / Passcode Protection
  if (!passcodeToken) {
    return (
      <section className="min-h-[82vh] bg-[#07111F] text-[#F8FAFC] engineering-grid-dark flex items-center justify-center px-4 pt-24 pb-16">
        <SeoHead
          title="Protected Admin Studio – MATLAB Expert"
          description="Password-protected engineering uploader and Gemini AI documentation studio for MATLAB Expert."
        />
        <div className="max-w-md w-full rounded-xl bg-[#0B1728] border border-[#1E3354] p-8 space-y-6">
          <div className="space-y-2 text-center">
            <div className="w-11 h-11 rounded-lg bg-[#07111F] border border-[#1E3354] flex items-center justify-center mx-auto text-[#21D4FD]">
              <Lock className="w-5 h-5" />
            </div>
            <p className="text-xs font-mono text-[#21D4FD]">
              Step 1 of 2 · Passcode Authentication
            </p>
            <h1 className="font-display font-bold text-2xl">
              {passcodeStatus.configured
                ? "Unlock Admin Project Studio"
                : "Set Initial Admin Passcode"}
            </h1>
            <p className="text-xs sm:text-sm text-[#A9B7CC] leading-relaxed">
              {passcodeStatus.configured
                ? "Enter your administrator passcode to access asset uploads, Gemini AI formatting, and live simulation publishing."
                : "First-run setup: claim an administrator passcode (minimum 8 characters) to lock this publishing workspace."}
            </p>
          </div>

          {authGateError && (
            <div
              role="alert"
              className="rounded-lg bg-rose-950/60 border border-rose-500/40 px-3.5 py-2.5 text-xs text-rose-200 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{authGateError}</span>
            </div>
          )}

          {passcodeStatus.configured ? (
            <form onSubmit={handlePasscodeLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-passcode-input"
                  className="block text-xs font-medium text-[#A9B7CC] mb-1.5"
                >
                  Administrator Passcode
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#A9B7CC] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="admin-passcode-input"
                    type="password"
                    autoComplete="current-password"
                    value={passcodeInput}
                    onChange={(e) => setPasscodeInput(e.target.value)}
                    placeholder="Enter studio passcode"
                    className="w-full pl-9 pr-3.5 py-2.5 text-sm rounded-lg bg-[#07111F] border border-[#1E3354] text-white focus:outline-none focus:border-[#287BFF]"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={authGateBusy}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#287BFF] hover:bg-[#1E68E6] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                {authGateBusy ? "Verifying..." : "Unlock Studio"}
              </button>
            </form>
          ) : (
            <form onSubmit={handlePasscodeSetup} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-setup-passcode"
                  className="block text-xs font-medium text-[#A9B7CC] mb-1.5"
                >
                  Create Passcode (min. 8 characters)
                </label>
                <input
                  id="admin-setup-passcode"
                  type="password"
                  autoComplete="new-password"
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Enter new passcode"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#07111F] border border-[#1E3354] text-white focus:outline-none focus:border-[#287BFF]"
                />
              </div>
              <div>
                <label
                  htmlFor="admin-confirm-passcode"
                  className="block text-xs font-medium text-[#A9B7CC] mb-1.5"
                >
                  Confirm Passcode
                </label>
                <input
                  id="admin-confirm-passcode"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPasscodeInput}
                  onChange={(e) => setConfirmPasscodeInput(e.target.value)}
                  placeholder="Re-enter passcode"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#07111F] border border-[#1E3354] text-white focus:outline-none focus:border-[#287BFF]"
                />
              </div>
              <button
                type="submit"
                disabled={authGateBusy}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#287BFF] hover:bg-[#1E68E6] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                {authGateBusy ? "Claiming Passcode..." : "Set Passcode & Continue"}
              </button>
            </form>
          )}
        </div>
      </section>
    );
  }

  // GATE 2: Google Account Verification for Firebase Storage & Firestore rules
  if (!user) {
    return (
      <section className="min-h-[82vh] bg-[#07111F] text-[#F8FAFC] engineering-grid-dark flex items-center justify-center px-4 pt-24 pb-16">
        <SeoHead
          title="Admin Google Authorization – MATLAB Expert"
          description="Verify your Firebase administrator identity to access Firestore and Firebase Storage."
        />
        <div className="max-w-md w-full rounded-xl bg-[#0B1728] border border-[#1E3354] p-8 space-y-5 text-center">
          <div className="w-11 h-11 rounded-lg bg-[#07111F] border border-emerald-500/40 flex items-center justify-center mx-auto text-emerald-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <p className="text-xs font-mono text-[#21D4FD]">
            Step 2 of 2 · Firebase Cloud Authorization
          </p>
          <h1 className="font-display font-bold text-2xl">
            Verify Admin Firebase Account
          </h1>
          <p className="text-sm text-[#A9B7CC] leading-relaxed">
            Passcode verified. Sign in with{" "}
            <span className="font-mono text-white">{ADMIN_EMAIL}</span> to
            authorize direct uploads to Firebase Storage and publishing to
            Firestore.
          </p>
          <div className="flex justify-center">
            <GoogleSignInButton
              onClick={() => void signIn()}
              className="w-full"
              label="Sign in with Google"
            />
          </div>
          <button
            type="button"
            onClick={handleLockStudio}
            className="text-xs text-[#A9B7CC] hover:text-white underline"
          >
            Lock Studio &amp; Return to Passcode Gate
          </button>
        </div>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section className="min-h-[80vh] bg-[#07111F] text-[#F8FAFC] flex items-center justify-center px-4 pt-24 pb-16">
        <div className="max-w-md w-full rounded-xl bg-[#0B1728] border border-rose-500/40 p-8 space-y-4 text-center">
          <h1 className="font-display font-bold text-xl text-rose-400">
            Unauthorized Account
          </h1>
          <p className="text-sm text-[#A9B7CC]">
            Signed in as <span className="font-mono text-white">{user.email}</span>.
            Publishing access is restricted to{" "}
            <span className="font-mono text-[#21D4FD]">{ADMIN_EMAIL}</span>.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1E3354] hover:bg-[#284570] rounded-lg"
            >
              <LogOut className="w-4 h-4" />
              Switch Account
            </button>
            <button
              type="button"
              onClick={handleLockStudio}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-[#A9B7CC] border border-[#1E3354] rounded-lg"
            >
              <Lock className="w-4 h-4" />
              Lock Studio
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="bg-[#F5F8FC] text-[#0B1728] min-h-screen pb-20">
      <SeoHead
        title="Admin Project Studio – MATLAB Expert"
        description="Upload MATLAB scripts, Simulink .slx models, animated GIFs, and raw waveform telemetry with Gemini AI formatting."
      />

      {/* Top Studio Header */}
      <section className="bg-[#07111F] text-[#F8FAFC] pt-24 pb-10 border-b border-[#182B49]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-[#21D4FD] flex flex-wrap items-center gap-2">
              <span>Passcode Unlocked</span>
              <span aria-hidden="true">·</span>
              <span>Admin: {user.email}</span>
            </p>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl mt-1">
              AI Project Uploader &amp; Live Simulation Studio
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/drive"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#0B1728] border border-[#1E3354] text-[#21D4FD] hover:bg-[#11223B]"
            >
              <HardDrive className="w-3.5 h-3.5" />
              Drive Workspace
            </Link>
            <button
              type="button"
              onClick={resetEditor}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#0B1728] border border-[#1E3354] text-[#F8FAFC] hover:bg-[#11223B]"
            >
              <Plus className="w-3.5 h-3.5" />
              New Project
            </button>
            <button
              type="button"
              onClick={handleLockStudio}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#1E3354] text-[#A9B7CC] hover:text-white"
            >
              <Lock className="w-3.5 h-3.5" />
              Lock Studio
            </button>
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#1E3354] text-[#A9B7CC] hover:text-white"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {bannerError && (
          <div
            role="alert"
            className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 flex items-start gap-2.5 text-sm text-rose-700"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{bannerError}</span>
          </div>
        )}

        {bannerSuccess && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-start justify-between gap-3 text-sm text-emerald-800">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{bannerSuccess}</span>
            </div>
            {editingId && (
              <Link
                to={`/projects/${editingId}`}
                className="text-xs font-semibold underline shrink-0"
              >
                Open Live Page &rarr;
              </Link>
            )}
          </div>
        )}

        {uploadProgress !== null && (
          <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono text-[#0B1728]">
              <span>Uploading asset to Firebase Storage...</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#287BFF] transition-all duration-150"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* VISUAL ANALYTICS SUMMARY (30-DAY ENQUIRIES + PROJECT GROWTH + RECENT SUBMISSIONS) */}
        <AdminAnalyticsPanel
          existingProjects={existingProjects}
          analytics={enquiriesAnalytics}
          loadingAnalytics={loadingAnalytics}
          onRefreshAnalytics={() => void fetchEnquiriesAnalytics()}
          onUpdateEnquiryStatus={(refId, status) =>
            void handleUpdateEnquiryStatus(refId, status)
          }
        />

        {/* MAIN STUDIO GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT COLUMN: UPLOADS & RAW CONTENT */}
          <div className="lg:col-span-6 space-y-6">
            <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display font-bold text-lg">
                    1. Upload Engineering Assets &amp; Raw Data
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Upload from local disk or import directly from Google Drive
                    (.m, .slx, telemetry, images).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrivePickerOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#07111F] text-[#21D4FD] hover:bg-[#11223B] transition-colors whitespace-nowrap shrink-0"
                >
                  <HardDrive className="w-3.5 h-3.5" />
                  {drivePickerOpen ? "Hide Google Drive" : "Import from Google Drive"}
                </button>
              </div>

              {drivePickerOpen && (
                <GoogleDriveBrowser
                  mode="picker"
                  onImportFile={handleImportFromGoogleDrive}
                  importingFileId={importingDriveFileId}
                />
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Images & GIFs */}
                <label className="rounded-lg border border-dashed border-slate-300 hover:border-[#287BFF] bg-[#F5F8FC] p-4 cursor-pointer transition-colors block">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#0B1728]">
                    <ImageIcon className="w-4 h-4 text-[#287BFF]" />
                    <span>Upload Images / Animated GIFs</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    PNG, JPG, WEBP, or animated GIF captures
                  </p>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    multiple
                    onChange={handleMediaUpload}
                    className="sr-only"
                  />
                </label>

                {/* .slx Simulink File */}
                <label className="rounded-lg border border-dashed border-slate-300 hover:border-[#287BFF] bg-[#F5F8FC] p-4 cursor-pointer transition-colors block">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#0B1728]">
                    <Box className="w-4 h-4 text-[#287BFF]" />
                    <span>Upload Simulink (.slx) Model</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Stores .slx &amp; extracts blocks/solver topology
                  </p>
                  <input
                    type="file"
                    accept=".slx"
                    onChange={handleSlxUpload}
                    className="sr-only"
                  />
                </label>

                {/* .m Code File */}
                <label className="rounded-lg border border-dashed border-slate-300 hover:border-[#287BFF] bg-[#F5F8FC] p-4 cursor-pointer transition-colors block">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#0B1728]">
                    <FileCode2 className="w-4 h-4 text-[#287BFF]" />
                    <span>Upload MATLAB (.m) Code</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Stores .m script &amp; informs Gemini AI formatter
                  </p>
                  <input
                    type="file"
                    accept=".m,.txt"
                    onChange={handleMatlabFileUpload}
                    className="sr-only"
                  />
                </label>

                {/* Raw Data Telemetry */}
                <label className="rounded-lg border border-dashed border-slate-300 hover:border-[#287BFF] bg-[#F5F8FC] p-4 cursor-pointer transition-colors block">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#0B1728]">
                    <Activity className="w-4 h-4 text-[#287BFF]" />
                    <span>Upload Raw Data (.csv / .txt / .json)</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Animates multi-channel waveforms on the site
                  </p>
                  <input
                    type="file"
                    accept=".csv,.tsv,.txt,.json"
                    onChange={handleTelemetryFileUpload}
                    className="sr-only"
                  />
                </label>
              </div>

              {/* Stored File Links Summary */}
              {(matlabFileUrl || slxFileUrl) && (
                <div className="rounded-lg bg-[#F5F8FC] border border-slate-200 p-3 space-y-1.5 text-xs">
                  <p className="font-semibold text-[#0B1728]">
                    Stored Engineering Files
                  </p>
                  {slxFileUrl && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-slate-600 truncate">
                        .slx: {slxFilename || "model.slx"}
                      </span>
                      {isSafeDisplayUrl(slxFileUrl) && (
                        <a
                          href={slxFileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#287BFF] hover:underline shrink-0"
                        >
                          Asset Link <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  )}
                  {matlabFileUrl && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-slate-600 truncate">
                        .m: {matlabFilename || "script.m"}
                      </span>
                      {isSafeDisplayUrl(matlabFileUrl) && (
                        <a
                          href={matlabFileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#287BFF] hover:underline shrink-0"
                        >
                          Asset Link <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Media Gallery Preview */}
              {mediaGallery.length > 0 && (
                <div className="space-y-2 pt-2">
                  <p className="text-xs font-semibold text-slate-700">
                    Uploaded Media Gallery ({mediaGallery.length})
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {mediaGallery.map((m, i) => (
                      <div
                        key={`${m.url}-${i}`}
                        className="rounded-lg border border-slate-200 overflow-hidden bg-[#07111F]"
                      >
                        <img
                          src={m.url}
                          alt={m.caption}
                          className="w-full h-24 object-cover"
                        />
                        <div className="p-2 bg-white flex items-center justify-between gap-1">
                          <input
                            type="text"
                            value={m.caption}
                            onChange={(e) => {
                              const next = [...mediaGallery];
                              next[i] = { ...next[i], caption: e.target.value };
                              setMediaGallery(next);
                            }}
                            className="text-[11px] text-[#0B1728] w-full min-w-0 border-b border-transparent focus:border-[#287BFF] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setMediaGallery(
                                mediaGallery.filter((_, idx) => idx !== i)
                              )
                            }
                            aria-label="Remove image"
                            className="text-rose-500 hover:text-rose-700 p-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Raw Data Paste & Parse */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="raw-telemetry-paste"
                    className="text-xs font-semibold text-[#0B1728]"
                  >
                    Raw Simulation Data (CSV / Space-Delimited / JSON)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setRawDataInput(SAMPLE_RAW_TELEMETRY);
                      void parseTelemetryText(SAMPLE_RAW_TELEMETRY);
                    }}
                    className="text-[11px] font-semibold text-[#287BFF] hover:underline"
                  >
                    Load Sample Telemetry
                  </button>
                </div>
                <textarea
                  id="raw-telemetry-paste"
                  rows={4}
                  value={rawDataInput}
                  onChange={(e) => setRawDataInput(e.target.value)}
                  placeholder="time_s,V_dc,I_L&#10;0.000,382.0,4.2&#10;0.005,396.4,8.9"
                  className="w-full rounded-lg border border-slate-300 bg-[#F5F8FC] p-3 text-xs font-mono text-[#0B1728] focus:outline-none focus:border-[#287BFF]"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={isAnimatedWaveform}
                      onChange={(e) => setIsAnimatedWaveform(e.target.checked)}
                      className="accent-[#287BFF]"
                    />
                    Auto-animate waveform sweep on live project page
                  </label>
                  <button
                    type="button"
                    disabled={Boolean(busyAction) || !rawDataInput.trim()}
                    onClick={() => void parseTelemetryText(rawDataInput)}
                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#07111F] hover:bg-[#11223B] disabled:opacity-50 rounded-md"
                  >
                    Parse &amp; Animate Raw Data
                  </button>
                </div>
              </div>

              {/* MATLAB Code Paste */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label
                  htmlFor="matlab-code-editor"
                  className="block text-xs font-semibold text-[#0B1728]"
                >
                  MATLAB Code (.m) {matlabFilename ? `— ${matlabFilename}` : ""}
                </label>
                <textarea
                  id="matlab-code-editor"
                  rows={5}
                  value={matlabCode}
                  onChange={(e) => setMatlabCode(e.target.value)}
                  placeholder="% Paste or upload MATLAB (.m) script here..."
                  className="w-full rounded-lg border border-slate-300 bg-[#07111F] p-3 text-xs font-mono text-[#E2E8F0] focus:outline-none focus:border-[#287BFF]"
                />
              </div>
            </div>

            {/* STEP 2: RAW EXPLANATION + GEMINI AI AUTO-FORMAT */}
            <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
              <h2 className="font-display font-bold text-lg">
                2. Content Explanation &amp; Gemini AI Auto-Formatting
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Paste rough notes describing the simulation objectives, issues
                solved, and parameters. Gemini AI automatically parses your input
                and uploaded <code className="font-mono">.m</code> /{" "}
                <code className="font-mono">.slx</code> / telemetry files into a
                structured Project Card (title, technical overview, challenges,
                solution) and professional engineering documentation.
              </p>

              <textarea
                rows={6}
                value={rawExplanation}
                onChange={(e) => setRawExplanation(e.target.value)}
                placeholder="Example: Designed a 5 kW bidirectional Dual Active Bridge converter in Simulink with Extended Phase Shift modulation to eliminate reactive circulating current and maintain ZVS from 25% to 100% load..."
                className="w-full rounded-lg border border-slate-300 bg-[#F5F8FC] p-3.5 text-sm text-[#0B1728] focus:outline-none focus:border-[#287BFF]"
              />

              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() => void handleAiFormat()}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#287BFF] hover:bg-[#1E68E6] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                {busyAction || "Format Project Card & Docs with Gemini AI"}
              </button>
            </div>

            {/* LIVE TELEMETRY & CODE WIDGET PREVIEWS */}
            {waveformChannels.length > 0 && (
              <LiveWaveformAnimator
                title={waveformTitle}
                timeAxis={waveformTimeAxis}
                channels={waveformChannels}
                autoAnimate={isAnimatedWaveform}
              />
            )}

            {slxTopology && (
              <SimulinkDiagramViewer
                topology={slxTopology}
                filename={slxFilename}
              />
            )}

            {matlabCode && (
              <MatlabCodeViewer
                code={matlabCode}
                filename={matlabFilename || "model_script.m"}
              />
            )}
          </div>

          {/* RIGHT COLUMN: STRUCTURED PROJECT CARD + ENGINEERING DOCS EDITOR */}
          <div className="lg:col-span-6 space-y-6">
            {/* Live Structured Project Card Preview */}
            {(title || overview || challenges || solution) && (
              <div className="rounded-xl bg-[#07111F] text-[#F8FAFC] border border-[#1E3354] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#21D4FD]">
                  <span>Structured Project Card Preview</span>
                  <span>{category}</span>
                </div>
                <h3 className="font-display font-bold text-xl text-white">
                  {title || "Untitled Simulation Project"}
                </h3>
                {overview && (
                  <div className="space-y-1">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[#8B9FFF]">
                      Technical Overview
                    </p>
                    <p className="text-xs sm:text-sm text-[#A9B7CC] leading-relaxed">
                      {overview}
                    </p>
                  </div>
                )}
                {(challenges || solution) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#182B49]">
                    <div className="rounded-lg bg-[#0B1728] border border-[#1E3354] p-3.5 space-y-1">
                      <p className="text-[11px] font-mono text-amber-300">
                        Challenges
                      </p>
                      <p className="text-xs text-[#CBD5E1] leading-relaxed">
                        {challenges || "—"}
                      </p>
                    </div>
                    <div className="rounded-lg bg-[#0B1728] border border-[#1E3354] p-3.5 space-y-1">
                      <p className="text-[11px] font-mono text-emerald-300">
                        Solution
                      </p>
                      <p className="text-xs text-[#CBD5E1] leading-relaxed">
                        {solution || "—"}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Structured Website Metadata & Publish Controls */}
            <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
              <h2 className="font-display font-bold text-lg">
                3. Review Project Card, Documentation &amp; Publish
              </h2>

              <div className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Project Card Title *
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (!editingId) setProjectId(slugify(e.target.value));
                    }}
                    placeholder="Project title"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      URL Slug ID *
                    </label>
                    <input
                      type="text"
                      value={projectId}
                      disabled={Boolean(editingId)}
                      onChange={(e) => setProjectId(slugify(e.target.value))}
                      placeholder="my-simulink-project"
                      className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 disabled:bg-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Domain Category *
                    </label>
                    <select
                      value={category}
                      onChange={(e) =>
                        setCategory(e.target.value as ProjectCategory)
                      }
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Short Summary (Catalog Card Teaser) *
                  </label>
                  <textarea
                    rows={2}
                    value={shortSummary}
                    onChange={(e) => setShortSummary(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Technical Overview *
                  </label>
                  <textarea
                    rows={3}
                    value={overview}
                    onChange={(e) => setOverview(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Engineering Challenges *
                    </label>
                    <textarea
                      rows={3}
                      value={challenges}
                      onChange={(e) => {
                        setChallenges(e.target.value);
                        setEngineeringProblem(e.target.value);
                      }}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Engineered Solution *
                    </label>
                    <textarea
                      rows={3}
                      value={solution}
                      onChange={(e) => setSolution(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold">
                      <FileText className="w-3.5 h-3.5 text-[#287BFF]" />
                      Formatted Engineering Documentation
                    </label>
                    <span className="text-[11px] font-mono text-slate-400">
                      {engineeringDocumentation.length} / 16000 chars
                    </span>
                  </div>
                  <textarea
                    rows={7}
                    value={engineeringDocumentation}
                    onChange={(e) =>
                      setEngineeringDocumentation(e.target.value)
                    }
                    placeholder="Formatted engineering specification, mathematical basis, solver setup, and verification notes..."
                    className="w-full px-3 py-2.5 text-xs font-mono leading-relaxed rounded-lg border border-slate-300 bg-[#F5F8FC]"
                  />
                </div>

                {equations.length > 0 && (
                  <div className="rounded-lg bg-[#F5F8FC] border border-slate-200 p-3 space-y-1.5">
                    <p className="text-[11px] font-mono text-[#287BFF]">
                      Extracted Governing Equations ({equations.length})
                    </p>
                    {equations.map((eq, i) => (
                      <p key={i} className="text-xs font-mono text-[#0B1728]">
                        <strong>{eq.label}:</strong> {eq.expression}
                      </p>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-200 flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={() => void handleSaveDocumentationToDrive()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#0B1728] bg-white hover:bg-slate-50 border border-slate-300 rounded-lg"
                >
                  <HardDrive className="w-3.5 h-3.5 text-[#287BFF]" />
                  Save Docs to Drive
                </button>
                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={() => void saveProjectToFirestore("draft")}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#0B1728] bg-[#F5F8FC] hover:bg-slate-200 border border-slate-300 rounded-lg"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save Draft
                </button>
                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={() => void saveProjectToFirestore("published")}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-[#10B981] hover:bg-[#059669] disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  <Globe className="w-3.5 h-3.5" />
                  Publish Live to Website
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* UPLOADED PROJECTS DIRECTORY */}
        <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg">
              Uploaded &amp; Published Projects ({existingProjects.length})
            </h2>
          </div>

          {existingProjects.length === 0 ? (
            <p className="text-sm text-slate-500">
              No uploaded projects saved yet. Upload assets above, run Gemini AI
              formatting, and publish your first live engineering project.
            </p>
          ) : (
            <div className="divide-y divide-slate-200">
              {existingProjects.map((p) => (
                <div
                  key={p.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs font-mono">
                      <span
                        className={
                          p.status === "published"
                            ? "text-emerald-600 font-semibold"
                            : "text-amber-600 font-semibold"
                        }
                      >
                        {p.status === "published" ? "Published" : "Draft"}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-600">{p.category}</span>
                    </div>
                    <h3 className="font-display font-bold text-base text-[#0B1728]">
                      {p.title}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => loadProjectForEdit(p)}
                      className="px-3 py-1.5 rounded-md border border-slate-300 hover:bg-slate-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleToggleStatus(p)}
                      className="px-3 py-1.5 rounded-md border border-slate-300 hover:bg-slate-50"
                    >
                      {p.status === "published" ? "Move to Draft" : "Publish"}
                    </button>
                    {p.status === "published" && (
                      <Link
                        to={`/projects/${p.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#07111F] text-white"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        View
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleDeleteProject(p.id)}
                      aria-label={`Delete ${p.title}`}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
