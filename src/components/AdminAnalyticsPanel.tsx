import { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  AreaChart,
  Area,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  RefreshCw,
  TrendingUp,
  Inbox,
  Layers,
  Clock,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { projectsData, domainCatalogMeta } from "../data/projects";
import type {
  ProjectCategory,
  ProjectDomain,
  PublishedProjectRecord,
} from "../types/project";

export type EnquiryStatus = "new" | "in_review" | "responded";

export interface AdminEnquiryRecord {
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

export interface DailyEnquiryVolumePoint {
  date: string;
  label: string;
  total: number;
  consultation: number;
  contact: number;
}

export interface EnquiriesAnalyticsPayload {
  totalEnquiries: number;
  last30DaysCount: number;
  byStatus: { new: number; in_review: number; responded: number };
  byMode: { contact: number; consultation: number };
  dailyVolume30d: DailyEnquiryVolumePoint[];
  recentSubmissions: AdminEnquiryRecord[];
}

interface AdminAnalyticsPanelProps {
  existingProjects: PublishedProjectRecord[];
  analytics: EnquiriesAnalyticsPayload | null;
  loadingAnalytics: boolean;
  onRefreshAnalytics: () => void;
  onUpdateEnquiryStatus: (referenceId: string, status: EnquiryStatus) => void;
}

function mapCategoryToDomain(category: ProjectCategory): ProjectDomain {
  switch (category) {
    case "Electric Vehicles & BMS":
      return "EV, Power Electronics & Energy Systems";
    case "Motor Drives & Control":
      return "Motor Drives, Control & Electrical Machines";
    case "Power Electronics":
      return "Power Converters & Inverters";
    case "Renewable Energy & Microgrids":
      return "Renewable Energy & Smart Grid";
    case "AI & Intelligent Control":
      return "Control, Optimization & Advanced Methods";
    default:
      return category;
  }
}

function extractDateFromTimestamp(ts: unknown): Date | null {
  if (!ts) return null;
  if (ts instanceof Date) return ts;
  if (typeof ts === "string" || typeof ts === "number") {
    const parsed = new Date(ts);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  if (typeof ts === "object" && ts !== null) {
    const maybe = ts as { toDate?: () => Date; seconds?: number };
    if (typeof maybe.toDate === "function") {
      return maybe.toDate();
    }
    if (typeof maybe.seconds === "number") {
      return new Date(maybe.seconds * 1000);
    }
  }
  return null;
}

function buildFallback30DayDates(): DailyEnquiryVolumePoint[] {
  const now = new Date();
  const points: DailyEnquiryVolumePoint[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i)
    );
    points.push({
      date: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      }),
      total: 0,
      consultation: 0,
      contact: 0,
    });
  }
  return points;
}

export function AdminAnalyticsPanel({
  existingProjects,
  analytics,
  loadingAnalytics,
  onRefreshAnalytics,
  onUpdateEnquiryStatus,
}: AdminAnalyticsPanelProps) {
  const [growthChartMode, setGrowthChartMode] = useState<"timeline" | "domains">(
    "timeline"
  );
  const [expandedRef, setExpandedRef] = useState<string | null>(null);

  const publishedCount = useMemo(
    () => existingProjects.filter((p) => p.status === "published").length,
    [existingProjects]
  );
  const draftCount = existingProjects.length - publishedCount;

  const enquiryVolumeSeries = useMemo(
    () => analytics?.dailyVolume30d || buildFallback30DayDates(),
    [analytics]
  );

  // Compute cumulative 30-day Firestore project growth
  const projectGrowthTimeline = useMemo(() => {
    const baseDates = buildFallback30DayDates();
    const firstWindowIso = baseDates[0]?.date || "";

    const projectDates = existingProjects.map((p) => {
      const dt =
        extractDateFromTimestamp(p.createdAt) ||
        extractDateFromTimestamp(p.updatedAt) ||
        new Date();
      return {
        iso: dt.toISOString().slice(0, 10),
        isPublished: p.status === "published",
      };
    });

    return baseDates.map((day) => {
      const cumulativePublished = projectDates.filter(
        (p) => p.isPublished && p.iso <= day.date
      ).length;
      const cumulativeDrafts = projectDates.filter(
        (p) => !p.isPublished && p.iso <= day.date
      ).length;
      const addedThatDay = projectDates.filter(
        (p) => p.iso === day.date && p.iso >= firstWindowIso
      ).length;

      return {
        label: day.label,
        date: day.date,
        published: cumulativePublished,
        drafts: cumulativeDrafts,
        totalCatalog: projectsData.length + cumulativePublished,
        addedThatDay,
      };
    });
  }, [existingProjects]);

  const domainBreakdownData = useMemo(() => {
    return domainCatalogMeta.map((meta) => {
      const livePub = existingProjects.filter(
        (p) =>
          mapCategoryToDomain(p.category) === meta.domain &&
          p.status === "published"
      ).length;
      const liveDraft = existingProjects.filter(
        (p) =>
          mapCategoryToDomain(p.category) === meta.domain &&
          p.status === "draft"
      ).length;
      const demoRef = projectsData.filter(
        (p) => p.category === meta.domain
      ).length;
      return {
        domain: meta.shortLabel,
        fullDomain: meta.domain,
        published: livePub,
        drafts: liveDraft,
        reference: demoRef,
      };
    });
  }, [existingProjects]);

  const recentSubmissions = analytics?.recentSubmissions || [];
  const total30d = analytics?.last30DaysCount ?? 0;
  const pendingCount =
    (analytics?.byStatus.new ?? 0) + (analytics?.byStatus.in_review ?? 0);

  return (
    <section className="space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-mono text-slate-500">
            <span>Enquiries (30d)</span>
            <Inbox className="w-4 h-4 text-[#287BFF]" />
          </div>
          <p className="font-display font-extrabold text-2xl tabular-nums text-[#0B1728]">
            {total30d}
          </p>
          <p className="text-[11px] font-mono text-slate-500">
            {analytics?.byMode.consultation ?? 0} consultations ·{" "}
            {analytics?.byMode.contact ?? 0} direct briefs
          </p>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-mono text-slate-500">
            <span>Live Published Models</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="font-display font-extrabold text-2xl tabular-nums text-[#0B1728]">
            {publishedCount}
          </p>
          <p className="text-[11px] font-mono text-slate-500">
            {draftCount} drafts in studio · {publishedCount + projectsData.length}{" "}
            public total
          </p>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-mono text-slate-500">
            <span>Enquiry Triage Queue</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="font-display font-extrabold text-2xl tabular-nums text-[#0B1728]">
            {pendingCount}
          </p>
          <p className="text-[11px] font-mono text-slate-500">
            {analytics?.byStatus.new ?? 0} new ·{" "}
            {analytics?.byStatus.responded ?? 0} responded
          </p>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-mono text-slate-500">
            <span>Reference Portfolio</span>
            <Layers className="w-4 h-4 text-[#287BFF]" />
          </div>
          <p className="font-display font-extrabold text-2xl tabular-nums text-[#0B1728]">
            {projectsData.length}
          </p>
          <p className="text-[11px] font-mono text-slate-500">
            Across 5 MATLAB &amp; Simulink domains
          </p>
        </div>
      </div>

      {/* Dual Recharts Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 30-Day Project Enquiries Volume Chart */}
        <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-6 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-mono text-[#287BFF]">
                Intake Telemetry · Last 30 Days
              </p>
              <h2 className="font-display font-bold text-lg text-[#0B1728]">
                Project Enquiries Volume
              </h2>
            </div>
            <button
              type="button"
              onClick={onRefreshAnalytics}
              disabled={loadingAnalytics}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B1728] bg-[#F5F8FC] hover:bg-slate-200 border border-slate-200 rounded-md disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  loadingAnalytics ? "animate-spin" : ""
                }`}
              />
              Refresh
            </button>
          </div>

          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={enquiryVolumeSeries}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="enquiryConsultGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#287BFF" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#287BFF" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="enquiryContactGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#21D4FD" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#21D4FD" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "#64748B" }}
                  tickLine={false}
                  interval={4}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#64748B" }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#07111F",
                    borderColor: "#1E3354",
                    borderRadius: "0.5rem",
                    fontSize: "12px",
                    color: "#F8FAFC",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Area
                  type="monotone"
                  dataKey="consultation"
                  name="Technical Consultations"
                  stroke="#287BFF"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#enquiryConsultGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="contact"
                  name="General Enquiries"
                  stroke="#0891B2"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#enquiryContactGrad)"
                />
                <Line
                  type="monotone"
                  dataKey="total"
                  name="Total Submissions"
                  stroke="#0B1728"
                  strokeWidth={2}
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          {total30d === 0 && (
            <p className="text-xs text-slate-500">
              No enquiries logged in the past 30 days yet. Briefs submitted from
              Contact or Consultation forms appear here automatically.
            </p>
          )}
        </div>

        {/* Project Growth & Domain Distribution Chart */}
        <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-6 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-mono text-emerald-600">
                Firestore Portfolio Metrics
              </p>
              <h2 className="font-display font-bold text-lg text-[#0B1728]">
                Project Growth
              </h2>
            </div>

            <div className="inline-flex rounded-md border border-slate-200 bg-[#F5F8FC] p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setGrowthChartMode("timeline")}
                className={`px-2.5 py-1 rounded ${
                  growthChartMode === "timeline"
                    ? "bg-[#07111F] text-white"
                    : "text-slate-600"
                }`}
              >
                30d Curve
              </button>
              <button
                type="button"
                onClick={() => setGrowthChartMode("domains")}
                className={`px-2.5 py-1 rounded ${
                  growthChartMode === "domains"
                    ? "bg-[#07111F] text-white"
                    : "text-slate-600"
                }`}
              >
                By Domain
              </button>
            </div>
          </div>

          <div className="h-64 w-full min-w-0">
            {growthChartMode === "timeline" ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={projectGrowthTimeline}
                  margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="projPubGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: "#64748B" }}
                    tickLine={false}
                    interval={5}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "#64748B" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#07111F",
                      borderColor: "#1E3354",
                      borderRadius: "0.5rem",
                      fontSize: "12px",
                      color: "#F8FAFC",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Area
                    type="monotone"
                    dataKey="published"
                    name="Live Published"
                    stroke="#10B981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#projPubGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="drafts"
                    name="Draft Pipeline"
                    stroke="#F59E0B"
                    strokeWidth={1.8}
                    fillOpacity={0.12}
                    fill="#F59E0B"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={domainBreakdownData}
                  margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    dataKey="domain"
                    tick={{ fontSize: 10, fill: "#64748B" }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "#64748B" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#07111F",
                      borderColor: "#1E3354",
                      borderRadius: "0.5rem",
                      fontSize: "12px",
                      color: "#F8FAFC",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar
                    dataKey="published"
                    name="Live Published"
                    stackId="a"
                    fill="#10B981"
                  />
                  <Bar
                    dataKey="drafts"
                    name="Drafts"
                    stackId="a"
                    fill="#F59E0B"
                  />
                  <Bar
                    dataKey="reference"
                    name="Reference Models"
                    stackId="a"
                    fill="#287BFF"
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Recent Enquiry Submissions Table */}
      <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-mono text-[#287BFF]">
              Client &amp; Scholar Intake
            </p>
            <h2 className="font-display font-bold text-lg text-[#0B1728]">
              Recent Submissions ({recentSubmissions.length})
            </h2>
          </div>
          <span className="text-xs font-mono text-slate-500">
            Total logged: {analytics?.totalEnquiries ?? 0}
          </span>
        </div>

        {recentSubmissions.length === 0 ? (
          <div className="rounded-lg bg-[#F5F8FC] border border-slate-200 p-5 text-sm text-slate-600">
            No project enquiries or consultations have been logged yet. New
            submissions from the Contact and Consultation pages will appear here
            with reference IDs and technical briefs.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {recentSubmissions.map((item) => {
              const isExpanded = expandedRef === item.referenceId;
              const formattedDate = new Date(item.receivedAt).toLocaleString(
                undefined,
                {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                }
              );

              return (
                <div key={item.referenceId} className="py-3.5 space-y-2">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                        <span className="font-semibold text-[#287BFF]">
                          {item.referenceId}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-600 capitalize">
                          {item.mode}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-500">{formattedDate}</span>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-600">{item.country}</span>
                      </div>
                      <p className="font-display font-bold text-sm text-[#0B1728]">
                        {item.fullName}{" "}
                        <span className="font-normal text-xs text-slate-500">
                          ({item.email} · {item.academicLevel})
                        </span>
                      </p>
                      <p className="text-xs text-slate-600">
                        {item.engineeringDomain} · {item.projectType} · Preferred:{" "}
                        {item.preferredContact}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        aria-label={`Status for ${item.referenceId}`}
                        value={item.status}
                        onChange={(e) =>
                          onUpdateEnquiryStatus(
                            item.referenceId,
                            e.target.value as EnquiryStatus
                          )
                        }
                        className="px-2.5 py-1.5 text-xs font-semibold rounded-md border border-slate-300 bg-[#F5F8FC] text-[#0B1728]"
                      >
                        <option value="new">New</option>
                        <option value="in_review">In Review</option>
                        <option value="responded">Responded</option>
                      </select>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedRef(isExpanded ? null : item.referenceId)
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md border border-slate-200 hover:bg-slate-50 text-slate-700"
                      >
                        Brief
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="rounded-lg bg-[#F5F8FC] border border-slate-200 p-3.5 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                      {item.description}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
