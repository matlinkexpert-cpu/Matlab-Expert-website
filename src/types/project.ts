export const PROJECT_DOMAINS = [
  "EV, Power Electronics & Energy Systems",
  "Motor Drives, Control & Electrical Machines",
  "Power Converters & Inverters",
  "Renewable Energy & Smart Grid",
  "Power Systems & Transmission",
  "Control, Optimization & Advanced Methods",
  "Thermal, Mechanical & Multi-Domain Systems",
  "Biomedical & Industrial Applications",
  "Industrial, Academic & Miscellaneous",
] as const;

export type ProjectDomain = (typeof PROJECT_DOMAINS)[number];

export type LegacyProjectCategory =
  | "Power Electronics"
  | "Electric Vehicles & BMS"
  | "Renewable Energy & Microgrids"
  | "Motor Drives & Control"
  | "AI & Intelligent Control";

export type ProjectCategory = ProjectDomain | LegacyProjectCategory;

export interface ProjectMediaItem {
  url: string;
  caption: string;
  mediaType: "image" | "gif";
  storageBackend?: "firebase-storage" | "server-fallback";
}

export interface ProjectEquation {
  label: string;
  expression: string;
}

export interface ProjectMetricRow {
  parameter: string;
  targetSpec: string;
  outcome: string;
}

export interface SlxBlockNode {
  name: string;
  blockType: string;
  path: string;
}

export interface SlxConnection {
  src: string;
  dst: string;
}

export interface SlxTopology {
  modelName: string;
  solver: string;
  stopTime: string;
  blocks: SlxBlockNode[];
  connections: SlxConnection[];
}

export interface WaveformChannel {
  name: string;
  unit: string;
  color: string;
  points: number[];
}

export interface PublishedProjectRecord {
  id: string;
  authorUid: string;
  status: "draft" | "published";
  title: string;
  category: ProjectCategory;
  shortSummary: string;
  overview: string;
  engineeringProblem: string;
  challenges?: string;
  solution?: string;
  engineeringDocumentation?: string;
  mathematicalSummary?: string;
  equations?: ProjectEquation[];
  architectureDescription?: string;
  architectureBlocks?: string[];
  simulinkImplementation?: string[];
  simulationResults?: string[];
  technicalConclusions?: string[];
  performanceMetrics?: ProjectMetricRow[];
  toolsUsed?: string[];
  mediaGallery?: ProjectMediaItem[];
  matlabCode?: string;
  matlabFilename?: string;
  matlabFileUrl?: string;
  slxFilename?: string;
  slxFileUrl?: string;
  slxTopology?: SlxTopology;
  waveformTitle?: string;
  waveformTimeAxis?: number[];
  waveformChannels?: WaveformChannel[];
  isAnimatedWaveform?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}
