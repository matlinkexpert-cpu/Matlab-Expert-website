import "dotenv/config";
import express, { type Request, type Response, type NextFunction } from "express";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import JSZip from "jszip";
import { GoogleGenAI, Type } from "@google/genai";
import { servicesData } from "./src/data/services.ts";
import { projectsData } from "./src/data/projects.ts";
import { resourcesData } from "./src/data/resources.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ADMIN_EMAIL = "matlinkexpert@gmail.com";

const UPLOADS_DIR = path.resolve(__dirname, "uploads");
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const DATA_DIR = path.resolve(__dirname, "data");
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
const ADMIN_AUTH_FILE = path.resolve(DATA_DIR, "admin-auth.json");
const ENQUIRIES_FILE = path.resolve(DATA_DIR, "enquiries.json");

// Ephemeral fallback signing key in memory if ADMIN_SESSION_SECRET is not provided
const SESSION_SIGNING_SECRET =
  process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString("hex");

interface FirebaseAppletConfig {
  apiKey?: string;
  projectId?: string;
}

let firebaseApiKey = "";
try {
  const cfgPath = path.resolve(__dirname, "firebase-applet-config.json");
  if (fs.existsSync(cfgPath)) {
    const parsedCfg = JSON.parse(
      fs.readFileSync(cfgPath, "utf8")
    ) as FirebaseAppletConfig;
    firebaseApiKey = parsedCfg.apiKey || "";
  }
} catch (err) {
  console.error("Failed reading firebase-applet-config.json:", err);
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

interface StoredAdminHash {
  salt: string;
  hash: string;
  claimedAt: string;
}

function readClaimedAdminHash(): StoredAdminHash | null {
  try {
    if (!fs.existsSync(ADMIN_AUTH_FILE)) return null;
    const raw = JSON.parse(fs.readFileSync(ADMIN_AUTH_FILE, "utf8")) as Partial<StoredAdminHash>;
    if (typeof raw.salt === "string" && typeof raw.hash === "string") {
      return {
        salt: raw.salt,
        hash: raw.hash,
        claimedAt: raw.claimedAt || new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function getAdminAuthMode(): { configured: boolean; source: "env" | "claimed" | "unconfigured" } {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass && envPass.length > 0) {
    return { configured: true, source: "env" };
  }
  if (readClaimedAdminHash()) {
    return { configured: true, source: "claimed" };
  }
  return { configured: false, source: "unconfigured" };
}

function verifyPasscode(candidate: string): boolean {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass && envPass.length > 0) {
    const a = crypto.createHash("sha256").update(candidate).digest();
    const b = crypto.createHash("sha256").update(envPass).digest();
    return crypto.timingSafeEqual(a, b);
  }
  const claimed = readClaimedAdminHash();
  if (!claimed) return false;
  const derived = crypto.scryptSync(candidate, claimed.salt, 64);
  const stored = Buffer.from(claimed.hash, "hex");
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function signAdminSessionToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: "admin",
      exp: Date.now() + 12 * 60 * 60 * 1000,
      nonce: crypto.randomBytes(8).toString("hex"),
    })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", SESSION_SIGNING_SECRET)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

function verifyAdminSessionToken(token: string): boolean {
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac("sha256", SESSION_SIGNING_SECRET)
    .update(payloadB64)
    .digest("base64url");
  const sigBuf = Buffer.from(sigB64);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }
  try {
    const decoded = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as { role?: string; exp?: number };
    return decoded.role === "admin" && typeof decoded.exp === "number" && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

type EnquiryStatus = "new" | "in_review" | "responded";

interface StoredEnquiry {
  referenceId: string;
  mode: string;
  fullName: string;
  email: string;
  country: string;
  academicLevel: string;
  engineeringDomain: string;
  projectType: string;
  description: string;
  preferredContact: string;
  receivedAt: string;
  status: EnquiryStatus;
}

function loadEnquiriesFromDisk(): StoredEnquiry[] {
  try {
    if (!fs.existsSync(ENQUIRIES_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(ENQUIRIES_FILE, "utf8")) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is StoredEnquiry =>
          Boolean(item && typeof item === "object" && "referenceId" in item)
      )
      .map((item): StoredEnquiry => {
        const normalizedStatus: EnquiryStatus =
          item.status === "in_review" || item.status === "responded"
            ? item.status
            : "new";
        return {
          ...item,
          status: normalizedStatus,
        };
      })
      .slice(-2000);
  } catch (err) {
    console.error("Failed to read persisted enquiries:", err);
    return [];
  }
}

function saveEnquiriesToDisk(records: StoredEnquiry[]): void {
  try {
    fs.writeFileSync(ENQUIRIES_FILE, JSON.stringify(records, null, 2), {
      mode: 0o600,
    });
  } catch (err) {
    console.error("Failed to write persisted enquiries:", err);
  }
}

const enquiryStore: StoredEnquiry[] = loadEnquiriesFromDisk();
const newsletterSubscribers = new Set<string>();

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160;
}

function cleanString(val: unknown, maxLen: number): string {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}

function isSafeWebhookUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host === "169.254.169.254" ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function verifyAdminAccess(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const authHeader = req.headers.authorization || "";
    const bearer = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "";

    if (bearer && verifyAdminSessionToken(bearer)) {
      return next();
    }

    // Also allow verified Firebase admin ID token if passed
    const fbToken =
      (typeof req.headers["x-firebase-id-token"] === "string"
        ? req.headers["x-firebase-id-token"].trim()
        : "") || bearer;

    if (fbToken && firebaseApiKey && fbToken.length <= 8192) {
      const lookupRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
          firebaseApiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken: fbToken }),
          signal: AbortSignal.timeout(5000),
        }
      );

      if (lookupRes.ok) {
        const data = (await lookupRes.json()) as {
          users?: { localId?: string; email?: string; emailVerified?: boolean }[];
        };
        const user = data.users?.[0];
        if (
          user &&
          user.emailVerified &&
          user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
        ) {
          return next();
        }
      }
    }

    return res.status(401).json({
      error: "Admin passcode authentication required.",
    });
  } catch (err) {
    console.error("Admin verification error:", err);
    return res.status(401).json({ error: "Unable to verify admin session." });
  }
}

function detectAssetType(
  buf: Buffer,
  filename: string
): { ext: string; kind: "image" | "gif" | "code" | "slx" } | null {
  const lower = filename.toLowerCase();

  // Binary image magic bytes
  if (buf.length >= 12) {
    if (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    ) {
      return { ext: ".png", kind: "image" };
    }
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
      return { ext: ".jpg", kind: "image" };
    }
    if (
      buf[0] === 0x47 &&
      buf[1] === 0x49 &&
      buf[2] === 0x46 &&
      buf[3] === 0x38
    ) {
      return { ext: ".gif", kind: "gif" };
    }
    if (
      buf[0] === 0x52 &&
      buf[1] === 0x49 &&
      buf[2] === 0x46 &&
      buf[3] === 0x46 &&
      buf[8] === 0x57 &&
      buf[9] === 0x45 &&
      buf[10] === 0x42 &&
      buf[11] === 0x50
    ) {
      return { ext: ".webp", kind: "image" };
    }
  }

  // .slx (ZIP archive magic PK\x03\x04)
  if (
    lower.endsWith(".slx") &&
    buf.length >= 4 &&
    buf[0] === 0x50 &&
    buf[1] === 0x4b &&
    buf[2] === 0x03 &&
    buf[3] === 0x04
  ) {
    return { ext: ".slx", kind: "slx" };
  }

  // .m MATLAB source file (UTF-8 text)
  if (lower.endsWith(".m") && buf.length > 0 && !buf.includes(0x00)) {
    return { ext: ".m", kind: "code" };
  }

  return null;
}

function decodeXmlAttr(val: string): string {
  return val
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

async function parseSlxArchive(buffer: Buffer, filename: string) {
  const zip = await JSZip.loadAsync(buffer);
  const xmlFiles = Object.keys(zip.files).filter(
    (f) => f.startsWith("simulink/") && f.endsWith(".xml")
  );

  let solver = "Variable-Step Auto";
  let stopTime = "10.0";
  const blocks: { name: string; blockType: string; path: string }[] = [];
  const connections: { src: string; dst: string }[] = [];

  for (const filePath of xmlFiles) {
    const content = await zip.files[filePath].async("string");

    const solverMatch = content.match(/<P Name="Solver">([^<]+)<\/P>/);
    if (solverMatch) solver = decodeXmlAttr(solverMatch[1]);

    const stopMatch = content.match(/<P Name="StopTime">([^<]+)<\/P>/);
    if (stopMatch) stopTime = decodeXmlAttr(stopMatch[1]);

    const blockRegex = /<Block\s+([^>]+)>/g;
    let m: RegExpExecArray | null;
    while ((m = blockRegex.exec(content)) !== null && blocks.length < 40) {
      const attrs = m[1];
      const typeM = attrs.match(/BlockType="([^"]+)"/);
      const nameM = attrs.match(/Name="([^"]+)"/);
      if (typeM && nameM) {
        blocks.push({
          name: decodeXmlAttr(nameM[1]),
          blockType: decodeXmlAttr(typeM[1]),
          path: `${filePath.replace("simulink/", "")}/${decodeXmlAttr(nameM[1])}`,
        });
      }
    }

    const lineRegex = /<Line>([\s\S]*?)<\/Line>/g;
    let lm: RegExpExecArray | null;
    while ((lm = lineRegex.exec(content)) !== null && connections.length < 40) {
      const inner = lm[1];
      const srcM = inner.match(/<P Name="Src">([^<]+)<\/P>/);
      const dstMatches = [...inner.matchAll(/<P Name="Dst">([^<]+)<\/P>/g)];
      if (srcM && dstMatches.length > 0) {
        const srcClean = decodeXmlAttr(srcM[1]).split("#")[0];
        for (const dm of dstMatches) {
          if (connections.length >= 40) break;
          connections.push({
            src: srcClean,
            dst: decodeXmlAttr(dm[1]).split("#")[0],
          });
        }
      }
    }
  }

  return {
    modelName: filename.replace(/\.slx$/i, ""),
    solver,
    stopTime,
    blocks,
    connections,
  };
}

const CHANNEL_COLORS = [
  "#21D4FD",
  "#8B9FFF",
  "#287BFF",
  "#10B981",
  "#F59E0B",
  "#F472B6",
];

function parseRawTelemetry(rawText: string) {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  let timeAxis: number[] = [];
  const rawSeries: { name: string; values: number[] }[] = [];

  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      if (
        Array.isArray(parsed) &&
        parsed.length > 1 &&
        typeof parsed[0] === "object" &&
        parsed[0] !== null
      ) {
        const keys = Object.keys(parsed[0] as Record<string, unknown>).filter(
          (k) => typeof (parsed[0] as Record<string, unknown>)[k] === "number"
        );
        if (keys.length >= 2) {
          const timeKey = keys[0];
          const valKeys = keys.slice(1, 7);
          timeAxis = parsed.map((row) =>
            Number((row as Record<string, unknown>)[timeKey])
          );
          for (const vk of valKeys) {
            rawSeries.push({
              name: vk,
              values: parsed.map((row) =>
                Number((row as Record<string, unknown>)[vk])
              ),
            });
          }
        }
      }
    } catch {
      // Fall through to delimited parser
    }
  }

  if (rawSeries.length === 0) {
    const lines = trimmed
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith("#") && !l.startsWith("%"));

    if (lines.length < 2) return null;

    const delimiter = lines[0].includes(",")
      ? /,/
      : lines[0].includes("\t")
      ? /\t/
      : /\s+/;

    const firstTokens = lines[0].split(delimiter).map((s) => s.trim());
    const hasHeader = firstTokens.some((tok) => Number.isNaN(Number(tok)));
    const dataStartIdx = hasHeader ? 1 : 0;

    const firstNumericRow = lines[dataStartIdx]
      ?.split(delimiter)
      .map((s) => Number(s.trim()));

    if (
      !firstNumericRow ||
      firstNumericRow.length < 1 ||
      firstNumericRow.some(Number.isNaN)
    ) {
      return null;
    }

    const colCount = Math.min(7, firstNumericRow.length);
    const headers = hasHeader
      ? firstTokens.slice(0, colCount)
      : Array.from({ length: colCount }, (_, idx) =>
          idx === 0 ? "Time (s)" : `Channel ${idx}`
        );

    const parsedRows: number[][] = [];
    for (let i = dataStartIdx; i < lines.length; i++) {
      const nums = lines[i]
        .split(delimiter)
        .slice(0, colCount)
        .map((s) => Number(s.trim()));
      if (nums.length === colCount && nums.every((n) => Number.isFinite(n))) {
        parsedRows.push(nums);
      }
    }

    if (parsedRows.length < 2) return null;

    if (colCount === 1) {
      timeAxis = parsedRows.map((_, idx) => idx * 0.01);
      rawSeries.push({
        name: headers[0] || "Signal 1",
        values: parsedRows.map((r) => r[0]),
      });
    } else {
      timeAxis = parsedRows.map((r) => r[0]);
      for (let c = 1; c < colCount; c++) {
        rawSeries.push({
          name: headers[c] || `Channel ${c}`,
          values: parsedRows.map((r) => r[c]),
        });
      }
    }
  }

  const total = timeAxis.length;
  const maxPts = 180;
  const step = total > maxPts ? total / maxPts : 1;
  const sampledIndices: number[] = [];
  if (step === 1) {
    for (let i = 0; i < total; i++) sampledIndices.push(i);
  } else {
    for (let i = 0; i < maxPts; i++) {
      sampledIndices.push(Math.min(total - 1, Math.floor(i * step)));
    }
  }

  return {
    waveformTimeAxis: sampledIndices.map((idx) =>
      Number(timeAxis[idx].toFixed(6))
    ),
    waveformChannels: rawSeries.map((ch, idx) => ({
      name: ch.name.slice(0, 48),
      unit: "",
      color: CHANNEL_COLORS[idx % CHANNEL_COLORS.length],
      points: sampledIndices.map((sIdx) => Number(ch.values[sIdx].toFixed(6))),
    })),
  };
}

async function startServer() {
  const app = express();
  app.disable("x-powered-by");

  // Serve uploaded assets safely with nosniff
  app.use(
    "/uploads",
    (_req, res, next) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
      next();
    },
    express.static(UPLOADS_DIR)
  );

  // Admin Passcode Auth Endpoints
  app.get("/api/admin/auth/status", (_req, res) => {
    const status = getAdminAuthMode();
    res.json(status);
  });

  app.post("/api/admin/auth/setup", express.json({ limit: "16kb" }), (req, res) => {
    const mode = getAdminAuthMode();
    if (mode.configured) {
      return res.status(409).json({
        error: "Admin passcode is already configured.",
      });
    }

    const passcode = typeof req.body?.passcode === "string" ? req.body.passcode.trim() : "";
    if (passcode.length < 8 || passcode.length > 128) {
      return res.status(400).json({
        error: "Passcode must be between 8 and 128 characters.",
      });
    }

    const salt = crypto.randomBytes(16).toString("hex");
    const hash = crypto.scryptSync(passcode, salt, 64).toString("hex");
    const record: StoredAdminHash = {
      salt,
      hash,
      claimedAt: new Date().toISOString(),
    };
    fs.writeFileSync(ADMIN_AUTH_FILE, JSON.stringify(record, null, 2), {
      mode: 0o600,
    });

    const token = signAdminSessionToken();
    return res.status(201).json({
      ok: true,
      token,
      message: "Admin studio passcode configured.",
    });
  });

  app.post("/api/admin/auth/login", express.json({ limit: "16kb" }), (req, res) => {
    const mode = getAdminAuthMode();
    if (!mode.configured) {
      return res.status(409).json({
        error: "Admin passcode has not been claimed yet.",
      });
    }
    const passcode = typeof req.body?.passcode === "string" ? req.body.passcode.trim() : "";
    if (!passcode || !verifyPasscode(passcode)) {
      return res.status(401).json({
        error: "Invalid admin passcode.",
      });
    }
    const token = signAdminSessionToken();
    return res.json({ ok: true, token });
  });

  app.post("/api/admin/auth/verify", express.json({ limit: "8kb" }), (req, res) => {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (token && verifyAdminSessionToken(token)) {
      return res.json({ valid: true });
    }
    return res.status(401).json({ valid: false });
  });

  // Fallback asset storage endpoint (used if Firebase Storage bucket rules reject direct browser upload)
  app.post(
    "/api/admin/upload-media",
    express.json({ limit: "15mb" }),
    verifyAdminAccess,
    (req, res) => {
      try {
        const filename = cleanString(req.body?.filename, 140) || "asset.bin";
        const rawBase64 = cleanString(req.body?.dataBase64, 14 * 1024 * 1024);
        if (!rawBase64) {
          return res.status(400).json({ error: "Asset payload is required." });
        }
        const stripped = rawBase64.replace(/^data:[^;]+;base64,/, "");
        const buffer = Buffer.from(stripped, "base64");
        if (buffer.length > 10 * 1024 * 1024) {
          return res.status(413).json({ error: "File exceeds 10 MB upload limit." });
        }

        const detected = detectAssetType(buffer, filename);
        if (!detected) {
          return res.status(400).json({
            error:
              "Unsupported file format. Allowed: PNG, JPG, WEBP, GIF, .m, or .slx.",
          });
        }

        const safeName = `${crypto.randomUUID()}${detected.ext}`;
        const destPath = path.resolve(UPLOADS_DIR, safeName);
        if (!destPath.startsWith(UPLOADS_DIR + path.sep)) {
          return res.status(400).json({ error: "Invalid destination path." });
        }
        fs.writeFileSync(destPath, buffer);
        return res.status(201).json({
          ok: true,
          url: `/uploads/${safeName}`,
          mediaType: detected.kind === "gif" ? "gif" : "image",
          kind: detected.kind,
        });
      } catch (err) {
        console.error("Asset upload error:", err);
        return res.status(500).json({ error: "Failed to store uploaded asset." });
      }
    }
  );

  // Admin artifact parser (.slx Simulink ZIP + raw CSV/TXT/JSON waveform telemetry)
  app.post(
    "/api/admin/parse-artifacts",
    express.json({ limit: "15mb" }),
    verifyAdminAccess,
    async (req, res) => {
      try {
        const result: {
          slxTopology?: Awaited<ReturnType<typeof parseSlxArchive>>;
          waveform?: ReturnType<typeof parseRawTelemetry>;
        } = {};

        const slxBase64 = cleanString(req.body?.slxBase64, 14 * 1024 * 1024);
        const slxFilename = cleanString(req.body?.slxFilename, 120) || "model.slx";
        if (slxBase64) {
          const stripped = slxBase64.replace(/^data:[^;]+;base64,/, "");
          const slxBuf = Buffer.from(stripped, "base64");
          result.slxTopology = await parseSlxArchive(slxBuf, slxFilename);
        }

        const rawDataText = cleanString(req.body?.rawDataText, 2 * 1024 * 1024);
        if (rawDataText) {
          const parsedWave = parseRawTelemetry(rawDataText);
          if (!parsedWave) {
            return res.status(400).json({
              error:
                "Could not parse raw data. Provide multi-column CSV, TSV, space-delimited numeric data, or JSON array.",
            });
          }
          result.waveform = parsedWave;
        }

        return res.json({ ok: true, ...result });
      } catch (err) {
        console.error("Artifact parse error:", err);
        return res.status(400).json({
          error:
            err instanceof Error
              ? `Artifact parsing failed: ${err.message}`
              : "Failed to parse Simulink or telemetry file.",
        });
      }
    }
  );

  // Admin Gemini AI Content Formatter (Project Card + Engineering Documentation)
  app.post(
    "/api/admin/format-project",
    express.json({ limit: "1mb" }),
    verifyAdminAccess,
    async (req, res) => {
      try {
        if (!process.env.GEMINI_API_KEY) {
          return res.status(503).json({
            error: "GEMINI_API_KEY is not configured in Settings > Secrets.",
          });
        }

        const rawExplanation = cleanString(req.body?.rawExplanation, 12000);
        const matlabCode = cleanString(req.body?.matlabCode, 30000);
        const slxSummary = cleanString(req.body?.slxSummary, 6000);
        const waveformSummary = cleanString(req.body?.waveformSummary, 3000);
        const desiredTitle = cleanString(req.body?.desiredTitle, 180);

        if (!rawExplanation && !matlabCode && !slxSummary) {
          return res.status(400).json({
            error:
              "Provide raw explanation notes, MATLAB code, or Simulink model metadata before running AI formatting.",
          });
        }

        const prompt = [
          "You are a senior principal control & simulation engineer writing for MATLAB Expert, an international MATLAB & Simulink engineering consultancy.",
          "Parse the raw engineering notes, MATLAB (.m) code, Simulink (.slx) topology, and waveform channels into:",
          "1) A structured Project Card containing: title, category, shortSummary, technicalOverview (overview), challenges, and solution.",
          "2) Comprehensive formatted Engineering Documentation (engineeringDocumentation) written in clear, structured technical prose with numbered sections covering System Scope, Mathematical Basis, Subsystem Topology, Verification Setup, and Deliverables.",
          "3) Structured mathematical equations, architecture blocks, Simulink implementation steps, simulation results, performance metrics table, and technical conclusions.",
          "Never fabricate client names, university endorsements, or unverified metrics.",
          desiredTitle ? `Preferred Title Hint: ${desiredTitle}` : "",
          rawExplanation ? `Raw Explanation Notes:\n${rawExplanation}` : "",
          matlabCode ? `MATLAB (.m) Code Excerpt:\n${matlabCode.slice(0, 8000)}` : "",
          slxSummary ? `Simulink (.slx) Extracted Topology:\n${slxSummary}` : "",
          waveformSummary ? `Uploaded Waveform Telemetry Summary:\n${waveformSummary}` : "",
        ]
          .filter(Boolean)
          .join("\n\n");

        const response = await ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: prompt,
          config: {
            systemInstruction:
              "Format raw engineering notes into a structured Project Card (title, technicalOverview, challenges, solution) and professional Engineering Documentation JSON.",
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                category: {
                  type: Type.STRING,
                  enum: [
                    "EV, Power Electronics & Energy Systems",
                    "Motor Drives, Control & Electrical Machines",
                    "Power Converters & Inverters",
                    "Renewable Energy & Smart Grid",
                    "Power Systems & Transmission",
                    "Control, Optimization & Advanced Methods",
                    "Thermal, Mechanical & Multi-Domain Systems",
                    "Biomedical & Industrial Applications",
                    "Industrial, Academic & Miscellaneous",
                  ],
                },
                shortSummary: { type: Type.STRING },
                technicalOverview: { type: Type.STRING },
                challenges: { type: Type.STRING },
                solution: { type: Type.STRING },
                engineeringDocumentation: { type: Type.STRING },
                mathematicalSummary: { type: Type.STRING },
                equations: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      label: { type: Type.STRING },
                      expression: { type: Type.STRING },
                    },
                  },
                },
                architectureDescription: { type: Type.STRING },
                architectureBlocks: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                simulinkImplementation: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                simulationResults: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                technicalConclusions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                performanceMetrics: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      parameter: { type: Type.STRING },
                      targetSpec: { type: Type.STRING },
                      outcome: { type: Type.STRING },
                    },
                  },
                },
                toolsUsed: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                waveformTitle: { type: Type.STRING },
              },
              required: [
                "title",
                "category",
                "shortSummary",
                "technicalOverview",
                "challenges",
                "solution",
                "engineeringDocumentation",
              ],
            },
          },
        });

        const formattedText = (response.text || "{}").trim();
        const formatted = JSON.parse(formattedText);
        return res.json({ ok: true, formatted });
      } catch (err) {
        console.error("Gemini format error:", err);
        const msg = err instanceof Error ? err.message : String(err);
        return res.status(502).json({
          error: `AI formatting error: ${msg}`,
        });
      }
    }
  );

  // Default tight JSON parser for public routes
  app.use(express.json({ limit: "64kb" }));

  // Health Check
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "matlab-expert-web" });
  });

  // Admin Enquiries Summary & 30-Day Volume Analytics
  app.get("/api/admin/enquiries", verifyAdminAccess, (_req, res) => {
    const now = new Date();
    const days: {
      date: string;
      label: string;
      total: number;
      consultation: number;
      contact: number;
    }[] = [];

    const dayIndexMap = new Map<string, number>();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i)
      );
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      });
      dayIndexMap.set(iso, days.length);
      days.push({ date: iso, label, total: 0, consultation: 0, contact: 0 });
    }

    let last30DaysCount = 0;
    const byStatus = { new: 0, in_review: 0, responded: 0 };
    const byMode = { contact: 0, consultation: 0 };

    for (const item of enquiryStore) {
      if (item.status === "in_review") byStatus.in_review++;
      else if (item.status === "responded") byStatus.responded++;
      else byStatus.new++;

      if (item.mode === "consultation") byMode.consultation++;
      else byMode.contact++;

      const dateKey = (item.receivedAt || "").slice(0, 10);
      const bucketIdx = dayIndexMap.get(dateKey);
      if (bucketIdx !== undefined) {
        last30DaysCount++;
        days[bucketIdx].total++;
        if (item.mode === "consultation") {
          days[bucketIdx].consultation++;
        } else {
          days[bucketIdx].contact++;
        }
      }
    }

    const recentSubmissions = [...enquiryStore]
      .sort(
        (a, b) =>
          new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime()
      )
      .slice(0, 25);

    return res.json({
      ok: true,
      totalEnquiries: enquiryStore.length,
      last30DaysCount,
      byStatus,
      byMode,
      dailyVolume30d: days,
      recentSubmissions,
    });
  });

  app.patch(
    "/api/admin/enquiries/:referenceId",
    verifyAdminAccess,
    (req, res) => {
      const refId = cleanString(req.params.referenceId, 60);
      const nextStatus = req.body?.status;
      if (
        nextStatus !== "new" &&
        nextStatus !== "in_review" &&
        nextStatus !== "responded"
      ) {
        return res.status(400).json({ error: "Invalid enquiry status." });
      }
      const match = enquiryStore.find((e) => e.referenceId === refId);
      if (!match) {
        return res.status(404).json({ error: "Enquiry not found." });
      }
      match.status = nextStatus;
      saveEnquiriesToDisk(enquiryStore);
      return res.json({ ok: true, enquiry: match });
    }
  );

  // Contact & Consultation Enquiry Endpoint
  app.post("/api/enquiries", async (req, res) => {
    const body = req.body || {};
    const mode = body.mode === "consultation" ? "consultation" : "contact";
    const fullName = cleanString(body.fullName, 120);
    const email = cleanString(body.email, 160).toLowerCase();
    const country = cleanString(body.country, 100);
    const academicLevel = cleanString(body.academicLevel, 120);
    const engineeringDomain = cleanString(body.engineeringDomain, 160);
    const projectType = cleanString(body.projectType, 160);
    const description = cleanString(body.description, 4000);
    const preferredContact = cleanString(body.preferredContact, 40);

    if (fullName.length < 2) {
      return res.status(400).json({ error: "Please provide your full name." });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: "Please provide a valid email address." });
    }
    if (!country) {
      return res.status(400).json({ error: "Please specify your country or region." });
    }
    if (description.length < 20) {
      return res.status(400).json({
        error:
          "Please include at least 20 characters describing your technical requirements.",
      });
    }

    const dateTag = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const suffix = crypto.randomBytes(2).toString("hex").toUpperCase();
    const referenceId = `ME-${dateTag}-${suffix}`;

    const record: StoredEnquiry = {
      referenceId,
      mode,
      fullName,
      email,
      country,
      academicLevel,
      engineeringDomain,
      projectType,
      description,
      preferredContact,
      receivedAt: new Date().toISOString(),
      status: "new",
    };

    if (enquiryStore.length >= 2000) {
      enquiryStore.shift();
    }
    enquiryStore.push(record);
    saveEnquiriesToDisk(enquiryStore);

    const webhookUrl = process.env.ENQUIRY_WEBHOOK_URL;
    if (webhookUrl && isSafeWebhookUrl(webhookUrl)) {
      try {
        await fetch(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(record),
          signal: AbortSignal.timeout(4000),
        });
      } catch (err) {
        console.error("Enquiry webhook forwarding error:", err);
      }
    }

    return res.status(201).json({
      ok: true,
      referenceId,
      message:
        "Thank you. Your technical brief has been logged for engineering review.",
    });
  });

  // Newsletter / Technical Notes Subscription Endpoint
  app.post("/api/newsletter", (req, res) => {
    const email = cleanString(req.body?.email, 160).toLowerCase();
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }
    if (newsletterSubscribers.has(email)) {
      return res.status(200).json({
        ok: true,
        message: "This email is already registered for technical notes.",
      });
    }
    newsletterSubscribers.add(email);
    return res.status(201).json({
      ok: true,
      message: "Subscribed to MATLAB Expert technical notes.",
    });
  });

  // Dynamic robots.txt
  app.get("/robots.txt", (req, res) => {
    const baseUrl =
      process.env.APP_URL && process.env.APP_URL !== "MY_APP_URL"
        ? process.env.APP_URL.replace(/\/$/, "")
        : `${req.protocol}://${req.get("host")}`;

    res.type("text/plain");
    res.send(`User-agent: *\nAllow: /\n\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  // Dynamic XML Sitemap
  app.get("/sitemap.xml", (req, res) => {
    const baseUrl =
      process.env.APP_URL && process.env.APP_URL !== "MY_APP_URL"
        ? process.env.APP_URL.replace(/\/$/, "")
        : `${req.protocol}://${req.get("host")}`;

    const staticRoutes = [
      "/",
      "/about",
      "/services",
      "/research-domains",
      "/projects",
      "/resources",
      "/contact",
      "/consultation",
      "/privacy-policy",
      "/terms",
    ];

    const dynamicRoutes = [
      ...servicesData.map((s) => `/services/${s.slug}`),
      ...projectsData.map((p) => `/projects/${p.slug}`),
      ...resourcesData.map((r) => `/resources/${r.slug}`),
    ];

    const allUrls = [...staticRoutes, ...dynamicRoutes];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allUrls
  .map(
    (route) => `  <url>
    <loc>${baseUrl}${route}</loc>
    <changefreq>${route === "/" ? "weekly" : "monthly"}</changefreq>
  </url>`
  )
  .join("\n")}
</urlset>`;

    res.type("application/xml");
    res.send(xml);
  });

  // Vite Middleware (dev) or Static Dist (prod)
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`MATLAB Expert server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
