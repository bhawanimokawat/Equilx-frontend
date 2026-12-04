import React, { useCallback, useEffect, useMemo, useState } from "react";

import { useNavigate } from "react-router-dom";

import {
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Target,
  CheckCircle2,
  AlertCircle,
  CalendarDays,
  BarChart3,
  Trophy,
  Activity,
  RefreshCw,
  BookOpen,
  Minus,
  Plus,
  Lightbulb,
} from "lucide-react";

import StudentLayout from "./StudentLayout";
import progressService from "../../services/student/resultService";

import ResultPageModal, {
  BRAND,
  SKILLS,
  TEXT_MAIN,
  TEXT_MUTED,
  TEXT_SOFT,
  BORDER,
  SURFACE,
  unwrap,
  getRows,
  getTime,
  getDate,
  getShortDate,
  normalizeResult,
  isDone,
  getErrorMessage,
  Panel,
  SectionTitle,
  BandRing,
  BandBadge,
  StatusBadge,
  LoadingState,
  EmptyState,
  MetricCard,
} from "./ResultPageModal";

// =====================================================
// CONSTANTS
// =====================================================

const DEFAULT_TARGET = 7.5;
const TARGET_STORAGE_KEY = "ielts_target_band";
const PAGE_SIZE = 10;

const PERIODS = [
  { label: "All time", days: null },
  { label: "7 days", days: 7 },
  { label: "30 days", days: 30 },
  { label: "3 months", days: 90 },
];

// =====================================================
// TREND CHART
// =====================================================

function TrendChart({ points, color, target, showTarget, onOpen }) {
  const [hover, setHover] = useState(null);

  if (!points?.length) return null;

  const W = 640;
  const H = 240;
  const L = 34;
  const R = 18;
  const T = 22;
  const B = 30;

  const values = points.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values, showTarget ? target : 0);

  let hi = Math.min(9, Math.ceil(max) + 1);
  let lo = Math.max(0, Math.floor(min) - 1);

  if (hi - lo < 3) lo = Math.max(0, hi - 3);

  const n = points.length;
  const plotWidth = W - L - R;
  const plotHeight = H - T - B;

  const x = (index) =>
    n === 1 ? L + plotWidth / 2 : L + (index * plotWidth) / (n - 1);

  const y = (value) => T + ((hi - value) / (hi - lo)) * plotHeight;

  const ticks = [];
  for (let tick = lo; tick <= hi; tick += 1) ticks.push(tick);

  const line = points
    .map((point, index) => `${index ? "L" : "M"}${x(index)} ${y(point.value)}`)
    .join(" ");

  const area = `${line} L${x(n - 1)} ${y(lo)} L${x(0)} ${y(lo)} Z`;
  const activeIndex = hover ?? n - 1;
  const active = points[activeIndex];

  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label="Band score trend chart"
      >
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={L}
              x2={W - R}
              y1={y(tick)}
              y2={y(tick)}
              stroke="#E8EAF0"
              strokeWidth="1"
              className="dark:stroke-[#393440]"
            />
            <text x={L - 8} y={y(tick) + 4} textAnchor="end" fontSize="11" fill="#898394">
              {tick}
            </text>
          </g>
        ))}

        {showTarget && target >= lo && target <= hi && (
          <g>
            <line
              x1={L}
              x2={W - R}
              y1={y(target)}
              y2={y(target)}
              stroke={BRAND}
              strokeWidth="1.5"
              strokeDasharray="5 5"
              opacity="0.7"
            />
            <text
              x={W - R}
              y={y(target) - 6}
              textAnchor="end"
              fontSize="11"
              fontWeight="700"
              fill={BRAND}
            >
              Target {target.toFixed(1)}
            </text>
          </g>
        )}

        {n > 1 && <path d={area} fill={color} opacity="0.08" />}

        {n > 1 && (
          <path
            d={line}
            fill="none"
            stroke={color}
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {points.map((point, index) => {
          const isActive = index === activeIndex;

          return (
            <g key={point.id}>
              {(n <= 6 || isActive) && (
                <text
                  x={x(index)}
                  y={y(point.value) - 12}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="800"
                  fill={color}
                >
                  {point.value.toFixed(1)}
                </text>
              )}

              <circle
                cx={x(index)}
                cy={y(point.value)}
                r={isActive ? 7 : 5}
                fill={isActive ? color : "#FFFFFF"}
                stroke={color}
                strokeWidth="2.5"
              />

              {(n <= 6 || isActive || index === 0 || index === n - 1) && (
                <text x={x(index)} y={H - 8} textAnchor="middle" fontSize="10" fill="#898394">
                  {getShortDate(point.date)}
                </text>
              )}

              <circle
                cx={x(index)}
                cy={y(point.value)}
                r="16"
                fill="transparent"
                className="cursor-pointer"
                tabIndex={0}
                role="button"
                aria-label={`${point.name}, band ${point.value.toFixed(1)}`}
                onMouseEnter={() => setHover(index)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(index)}
                onBlur={() => setHover(null)}
                onClick={() => onOpen(point.test)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onOpen(point.test);
                  }
                }}
              />
            </g>
          );
        })}
      </svg>

      {active && (
        <div
          className={`mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2.5 ${SURFACE}`}
        >
          <p className={`min-w-0 truncate text-xs ${TEXT_SOFT}`}>
            <span className={`font-extrabold ${TEXT_MAIN}`}>{active.name}</span>
            {" · "}
            {getDate(active.date)}
            {" · "}
            <span className="font-extrabold" style={{ color }}>
              Band {active.value.toFixed(1)}
            </span>
          </p>
          <button
            type="button"
            onClick={() => onOpen(active.test)}
            className="text-xs font-bold text-[#FF456C] hover:underline"
          >
            View details
          </button>
        </div>
      )}
    </div>
  );
}

// =====================================================
// MAIN PAGE
// =====================================================

export default function MyProgressPage() {
  const navigate = useNavigate();

  const [period, setPeriod] = useState("All time");
  const [metric, setMetric] = useState("Overall");
  const [historyTab, setHistoryTab] = useState("Mock tests");
  const [sortBy, setSortBy] = useState("Newest first");
  const [target, setTarget] = useState(DEFAULT_TARGET);

  const [mockHistory, setMockHistory] = useState([]);
  const [practiceHistory, setPracticeHistory] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // The result modal loads and polls its own data.
  const [selectedTest, setSelectedTest] = useState(null);

  const handleViewTest = useCallback((test) => {
    if (test?.id) setSelectedTest(test);
  }, []);

  const closeDetails = useCallback(() => setSelectedTest(null), []);

  // ---------------------------------------------------
  // Target band
  // ---------------------------------------------------

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(TARGET_STORAGE_KEY));

      if (Number.isFinite(saved) && saved >= 4 && saved <= 9) {
        setTarget(saved);
      }
    } catch {
      // Keep default target.
    }
  }, []);

  const changeTarget = (delta) => {
    setTarget((current) => {
      const next = Math.min(9, Math.max(4, current + delta));

      try {
        localStorage.setItem(TARGET_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors.
      }

      return next;
    });
  };

  // ---------------------------------------------------
  // Progress loading
  // ---------------------------------------------------

  const loadProgress = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    setError("");

    try {
      const response = await progressService.getResults(1, PAGE_SIZE);
      const payload = unwrap(response);

      const rows = getRows(payload, ["results", "items"]).filter(
        (item) => item?.attemptId || item?.id
      );

      setMockHistory(rows.filter((item) => item?.usageType === "FULL_MOCK"));
      setPracticeHistory(rows.filter((item) => item?.usageType === "PRACTICE"));
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load progress."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadProgress();
  }, [loadProgress]);

  // ---------------------------------------------------
  // Derived progress data
  // ---------------------------------------------------

  const mockRows = useMemo(
    () => mockHistory.map(normalizeResult).filter((row) => row.id),
    [mockHistory]
  );

  const practiceRows = useMemo(
    () => practiceHistory.map(normalizeResult).filter((row) => row.id),
    [practiceHistory]
  );

  const periodDays = PERIODS.find((item) => item.label === period)?.days ?? null;

  const inPeriod = useCallback(
    (row) => {
      if (!periodDays) return true;

      const time = getTime(row.date);

      return time > 0 && time >= Date.now() - periodDays * 86400000;
    },
    [periodDays]
  );

  const periodMock = useMemo(() => mockRows.filter(inPeriod), [mockRows, inPeriod]);

  const periodPractice = useMemo(
    () => practiceRows.filter(inPeriod),
    [practiceRows, inPeriod]
  );

  const scoredMock = useMemo(
    () =>
      periodMock
        .filter((row) => row.band > 0)
        .sort((a, b) => getTime(a.date) - getTime(b.date)),
    [periodMock]
  );

  const latestTest = scoredMock[scoredMock.length - 1] || null;
  const overallScore = latestTest?.band || 0;
  const gap = Math.max(target - overallScore, 0);

  const skills = useMemo(
    () =>
      SKILLS.map((skill) => {
        const key = skill.name.toLowerCase();

        const series = scoredMock.map((row) => row[key]).filter((value) => value > 0);

        return {
          ...skill,
          score: series[series.length - 1] || 0,
          previous: series.length > 1 ? series[series.length - 2] : 0,
        };
      }),
    [scoredMock]
  );

  const chartPoints = useMemo(() => {
    const key = metric.toLowerCase();

    return scoredMock
      .map((row) => ({
        id: row.id,
        name: row.name,
        date: row.date,
        value: metric === "Overall" ? row.band : row[key],
        test: row,
      }))
      .filter((point) => point.value > 0);
  }, [scoredMock, metric]);

  const chartColor = SKILLS.find((skill) => skill.name === metric)?.color || BRAND;

  const completedMocks = periodMock.filter((row) => isDone(row.status));
  const completedPractice = periodPractice.filter((row) => isDone(row.status));

  const averageBand = scoredMock.length
    ? (scoredMock.reduce((sum, row) => sum + row.band, 0) / scoredMock.length).toFixed(1)
    : "—";

  const bestBand = scoredMock.length
    ? Math.max(...scoredMock.map((row) => row.band)).toFixed(1)
    : "—";

  const scoredSkills = skills.filter((skill) => skill.score > 0);

  const strongest = scoredSkills.length
    ? scoredSkills.reduce((a, b) => (b.score > a.score ? b : a))
    : null;

  const weakest = scoredSkills.length
    ? scoredSkills.reduce((a, b) => (b.score < a.score ? b : a))
    : null;

  const hasSpread =
    strongest &&
    weakest &&
    strongest.name !== weakest.name &&
    strongest.score !== weakest.score;

  const nextSteps = useMemo(() => {
    const steps = [];

    if (hasSpread) {
      steps.push({
        text: `Practise ${weakest.name} — your lowest skill at ${weakest.score.toFixed(1)}`,
        path: "/practice",
      });

      if (["Writing", "Speaking"].includes(weakest.name)) {
        steps.push({
          text: `Get AI feedback on your ${weakest.name}`,
          path: "/ai-feedback",
        });
      }
    } else {
      steps.push({
        text: "Practise a skill to find what to improve",
        path: "/practice",
      });
    }

    steps.push({ text: "Take another full mock test", path: "/mock-tests" });
    steps.push({ text: "Browse study resources", path: "/study-resources" });

    return steps.slice(0, 3);
  }, [hasSpread, weakest]);

  const historyRows = useMemo(() => {
    const rows = [...(historyTab === "Mock tests" ? periodMock : periodPractice)];

    if (sortBy === "Highest score") {
      rows.sort((a, b) => b.band - a.band);
    } else if (sortBy === "Oldest first") {
      rows.sort((a, b) => getTime(a.date) - getTime(b.date));
    } else {
      rows.sort((a, b) => getTime(b.date) - getTime(a.date));
    }

    return rows;
  }, [historyTab, periodMock, periodPractice, sortBy]);

  // ---------------------------------------------------
  // Render
  // ---------------------------------------------------

  return (
    <StudentLayout>
      <div
        className={`mx-auto w-full min-w-0 max-w-[1400px] space-y-6 px-3 pb-8 sm:px-5 lg:px-6 ${TEXT_MAIN}`}
      >
        {/* PAGE HEADER */}

        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[#FF456C]">
              <Activity size={16} />
              <span className="text-[11px] font-extrabold uppercase tracking-wider">
                Performance dashboard
              </span>
            </div>

            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">My progress</h1>

            <p className={`mt-1 text-sm ${TEXT_MUTED}`}>
              Understand your performance and plan your next improvement.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label="Time period"
              className={`flex rounded-xl border bg-white p-1 dark:bg-[#211e27] ${BORDER}`}
            >
              {PERIODS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  role="tab"
                  aria-selected={period === item.label}
                  onClick={() => setPeriod(item.label)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    period === item.label
                      ? "bg-[#FF456C] text-white"
                      : `${TEXT_SOFT} hover:bg-[#F8F7FA] dark:hover:bg-[#292530]`
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => loadProgress(true)}
              disabled={loading || refreshing}
              aria-label="Refresh progress"
              className={`flex h-9 w-9 items-center justify-center rounded-xl border bg-white transition hover:border-[#FFB3C2] hover:text-[#FF456C] disabled:opacity-50 dark:bg-[#211e27] ${BORDER} ${TEXT_SOFT}`}
            >
              <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
            </button>
          </div>
        </header>

        {error && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FFC7D2] bg-[#FFF0F3] px-4 py-3 text-xs text-[#C12B4C] dark:border-[#71404D] dark:bg-[#38202B] dark:text-[#FF9BAF]">
            <span className="flex items-center gap-2">
              <AlertCircle size={17} />
              {error}
            </span>

            <button
              type="button"
              onClick={() => loadProgress(true)}
              className="font-extrabold underline"
            >
              Try again
            </button>
          </div>
        )}

        {loading ? (
          <Panel>
            <LoadingState text="Loading your progress..." />
          </Panel>
        ) : (
          <>
            {/* OVERALL SCORE + SKILLS */}

            <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
              <Panel>
                <SectionTitle
                  title="Overall band"
                  subtitle={
                    latestTest
                      ? `Latest mock test · ${getDate(latestTest.date)}`
                      : "Complete a mock test to see your band"
                  }
                />

                <div className="flex flex-wrap items-center gap-5">
                  <BandRing score={overallScore} />

                  <div className="min-w-[140px] flex-1">
                    <p className={`text-xs font-bold ${TEXT_SOFT}`}>Target band</p>

                    <div className="mt-1 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => changeTarget(-0.5)}
                        disabled={target <= 4}
                        aria-label="Lower target band"
                        className={`flex h-7 w-7 items-center justify-center rounded-lg border transition hover:border-[#FFB3C2] hover:text-[#FF456C] disabled:opacity-40 ${BORDER}`}
                      >
                        <Minus size={14} />
                      </button>

                      <span className="min-w-[2.5rem] text-center text-2xl font-black">
                        {target.toFixed(1)}
                      </span>

                      <button
                        type="button"
                        onClick={() => changeTarget(0.5)}
                        disabled={target >= 9}
                        aria-label="Raise target band"
                        className={`flex h-7 w-7 items-center justify-center rounded-lg border transition hover:border-[#FFB3C2] hover:text-[#FF456C] disabled:opacity-40 ${BORDER}`}
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#EEEDF2] dark:bg-[#393440]">
                      <div
                        className="h-full rounded-full bg-[#FF456C] transition-all duration-500"
                        style={{ width: `${Math.min((overallScore / target) * 100, 100)}%` }}
                      />
                    </div>

                    <p className={`mt-2 text-xs leading-5 ${TEXT_MUTED}`}>
                      {!overallScore
                        ? "No scored mock test in this period."
                        : gap > 0
                          ? `${gap.toFixed(1)} band to go.`
                          : "You have reached your target."}
                    </p>
                  </div>
                </div>
              </Panel>

              <Panel>
                <SectionTitle
                  title="Skill performance"
                  subtitle="Select a skill to explore its progress trend."
                />

                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                  {skills.map((skill) => {
                    const Icon = skill.icon;
                    const active = metric === skill.name;
                    const difference = skill.score - skill.previous;
                    const hasChange = skill.score > 0 && skill.previous > 0;

                    return (
                      <button
                        key={skill.name}
                        type="button"
                        onClick={() => setMetric(active ? "Overall" : skill.name)}
                        aria-pressed={active}
                        className={`rounded-xl border p-3 text-left transition hover:border-[#FFB3C2] ${
                          active ? "" : BORDER
                        }`}
                        style={
                          active
                            ? {
                                borderColor: skill.color,
                                boxShadow: `0 0 0 3px ${skill.color}22`,
                              }
                            : undefined
                        }
                      >
                        <span
                          className={`flex h-9 w-9 items-center justify-center rounded-lg ${skill.bg}`}
                          style={{ color: skill.color }}
                        >
                          <Icon size={18} />
                        </span>

                        <p className={`mt-3 text-xs font-bold ${TEXT_SOFT}`}>{skill.name}</p>

                        <p className="mt-0.5 text-2xl font-black">
                          {skill.score ? skill.score.toFixed(1) : "—"}
                        </p>

                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#EEEDF2] dark:bg-[#393440]">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${(skill.score / 9) * 100}%`,
                              backgroundColor: skill.color,
                            }}
                          />
                        </div>

                        <p className={`mt-2 flex h-4 items-center gap-1 text-[10px] ${TEXT_MUTED}`}>
                          {hasChange && (
                            <>
                              {difference >= 0 ? (
                                <TrendingUp size={11} className="text-[#00A879]" />
                              ) : (
                                <TrendingDown size={11} className="text-[#E11D48]" />
                              )}
                              {difference > 0 ? "+" : ""}
                              {difference.toFixed(1)} vs previous
                            </>
                          )}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </Panel>
            </div>

            {/* QUICK STATS */}

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <MetricCard
                label="Mock tests done"
                value={completedMocks.length}
                icon={Trophy}
                color="#FF456C"
                bg="bg-[#FFF0F3] dark:bg-[#38202B]"
              />
              <MetricCard
                label="Average band"
                value={averageBand}
                icon={Activity}
                color="#873BFA"
                bg="bg-[#F4ECFF] dark:bg-[#2E2342]"
              />
              <MetricCard
                label="Best band"
                value={bestBand}
                icon={BarChart3}
                color="#2784FF"
                bg="bg-[#EAF3FF] dark:bg-[#1F2D44]"
              />
              <MetricCard
                label="Practice completed"
                value={completedPractice.length}
                icon={CheckCircle2}
                color="#00A879"
                bg="bg-[#E5F9F1] dark:bg-[#183A31]"
              />
            </div>

            {/* TREND + FOCUS */}

            <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
              <Panel>
                <SectionTitle
                  title={`${metric} trend`}
                  subtitle="Select a point to open its result."
                  action={
                    <div className="flex flex-wrap gap-1">
                      {["Overall", ...SKILLS.map((skill) => skill.name)].map((name) => (
                        <button
                          key={name}
                          type="button"
                          onClick={() => setMetric(name)}
                          className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                            metric === name
                              ? "bg-[#FF456C] text-white"
                              : `${SURFACE} ${TEXT_SOFT} hover:text-[#FF456C]`
                          }`}
                        >
                          {name}
                        </button>
                      ))}
                    </div>
                  }
                />

                {chartPoints.length === 0 ? (
                  <EmptyState
                    title="No scores to chart yet"
                    description={
                      period === "All time"
                        ? "Complete a mock test to see how your band changes over time."
                        : "No scored tests in this period. Try a longer period."
                    }
                  />
                ) : (
                  <TrendChart
                    points={chartPoints}
                    color={chartColor}
                    target={target}
                    showTarget={metric === "Overall"}
                    onOpen={handleViewTest}
                  />
                )}
              </Panel>

              <Panel>
                <SectionTitle title="Your focus" subtitle="Based on your latest mock test." />

                {hasSpread ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-3 rounded-xl bg-[#E5F9F1] p-3 dark:bg-[#183A31]">
                      <Trophy size={18} className="shrink-0 text-[#00A879]" />
                      <p className={`text-xs ${TEXT_SOFT}`}>
                        Strongest:{" "}
                        <span className={`font-extrabold ${TEXT_MAIN}`}>
                          {strongest.name} ({strongest.score.toFixed(1)})
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-3 rounded-xl bg-[#FFF0F3] p-3 dark:bg-[#38202B]">
                      <Target size={18} className="shrink-0 text-[#FF456C]" />
                      <p className={`text-xs ${TEXT_SOFT}`}>
                        Improve:{" "}
                        <span className={`font-extrabold ${TEXT_MAIN}`}>
                          {weakest.name} ({weakest.score.toFixed(1)})
                        </span>
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className={`rounded-xl p-3 text-xs leading-5 ${SURFACE} ${TEXT_MUTED}`}>
                    Your strongest and weakest skills will appear here once more than one
                    skill has a score.
                  </p>
                )}

                <p className={`mb-2 mt-5 flex items-center gap-2 text-xs font-extrabold ${TEXT_MAIN}`}>
                  <Lightbulb size={15} className="text-[#E9A23B]" />
                  Recommended next steps
                </p>

                <div className="space-y-1">
                  {nextSteps.map((step) => (
                    <button
                      key={step.text}
                      type="button"
                      onClick={() => navigate(step.path)}
                      className="group flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition hover:bg-[#FFF0F3] dark:hover:bg-[#38202B]"
                    >
                      <span className={`flex-1 text-xs leading-5 ${TEXT_SOFT} group-hover:text-[#FF456C]`}>
                        {step.text}
                      </span>
                      <ArrowRight size={14} className="shrink-0 text-[#FF456C]" />
                    </button>
                  ))}
                </div>
              </Panel>
            </div>

            {/* HISTORY */}

            <Panel>
              <SectionTitle
                title="Test history"
                subtitle="Open any attempt to view scores, answer review and AI feedback."
              />

              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-2">
                  {["Mock tests", "Practice"].map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => {
                        setHistoryTab(tab);
                        setSortBy("Newest first");
                      }}
                      className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                        historyTab === tab
                          ? "bg-[#FF456C] text-white"
                          : `border hover:border-[#FFB3C2] ${BORDER} ${TEXT_SOFT}`
                      }`}
                    >
                      {tab}
                      <span className="ml-1.5 opacity-70">
                        {tab === "Mock tests" ? periodMock.length : periodPractice.length}
                      </span>
                    </button>
                  ))}
                </div>

                <select
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                  aria-label="Sort history"
                  className={`rounded-lg border bg-white px-3 py-2 text-[11px] font-bold outline-none focus:border-[#FF829B] dark:bg-[#211e27] dark:text-white ${BORDER}`}
                >
                  <option>Newest first</option>
                  <option>Oldest first</option>
                  {historyTab === "Mock tests" && <option>Highest score</option>}
                </select>
              </div>

              {historyRows.length === 0 ? (
                <EmptyState
                  title={`No ${historyTab.toLowerCase()} yet`}
                  description={
                    period === "All time"
                      ? "Completed attempts will appear here."
                      : "Nothing in this period. Try a longer period."
                  }
                  action={
                    <button
                      type="button"
                      onClick={() =>
                        navigate(historyTab === "Mock tests" ? "/mock-tests" : "/practice")
                      }
                      className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#FF456C] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#E92E59]"
                    >
                      {historyTab === "Mock tests" ? "Explore mock tests" : "Start practising"}
                      <ArrowRight size={14} />
                    </button>
                  }
                />
              ) : (
                <ul className="space-y-2">
                  {historyRows.map((row) => (
                    <li key={row.id}>
                      <div
                        className={`flex flex-wrap items-center gap-3 rounded-xl border p-3 transition hover:border-[#FFB3C2] ${BORDER}`}
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF0F3] text-[#FF456C] dark:bg-[#38202B]">
                          {historyTab === "Mock tests" ? <Trophy size={18} /> : <BookOpen size={18} />}
                        </span>

                        <div className="min-w-0 flex-1 basis-48">
                          <p className="truncate text-sm font-extrabold">{row.name}</p>

                          <p className={`mt-1 flex flex-wrap items-center gap-2 text-[11px] ${TEXT_MUTED}`}>
                            <span className="flex items-center gap-1">
                              <CalendarDays size={12} />
                              {getDate(row.date)}
                            </span>
                            <StatusBadge status={row.status} />
                          </p>
                        </div>

                        {historyTab === "Mock tests" ? (
                          <div className="flex items-center gap-1.5">
                            {SKILLS.map((skill) => (
                              <span
                                key={skill.name}
                                title={skill.name}
                                className="flex flex-col items-center gap-0.5"
                              >
                                <BandBadge score={row[skill.name.toLowerCase()]} />
                                <span
                                  className="h-1 w-full rounded-full"
                                  style={{ backgroundColor: skill.color }}
                                />
                              </span>
                            ))}

                            <span className="mx-1 h-6 w-px bg-[#E8EAF0] dark:bg-[#393440]" />

                            <span title="Overall band" className="flex flex-col items-center gap-0.5">
                              <BandBadge score={row.band} />
                              <span className="h-1 w-full rounded-full bg-[#252333] dark:bg-white" />
                            </span>
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {[
                              ["Listening", row.listeningRaw],
                              ["Reading", row.readingRaw],
                            ].map(([name, score]) =>
                              score ? (
                                <span
                                  key={name}
                                  className={`rounded-lg px-2.5 py-1.5 text-[10px] font-bold ${SURFACE} ${TEXT_SOFT}`}
                                >
                                  {name}: {score.rawScore}/{score.maximumScore} ({score.accuracy}%)
                                </span>
                              ) : null
                            )}
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => handleViewTest(row)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#FFB3C2] px-3 py-2 text-[11px] font-bold text-[#FF456C] transition hover:bg-[#FFF0F3] dark:border-[#71404D] dark:hover:bg-[#38202B]"
                        >
                          View
                          <ArrowRight size={13} />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {historyTab === "Mock tests" && historyRows.length > 0 && (
                <div className={`mt-3 flex flex-wrap items-center gap-4 text-[10px] ${TEXT_MUTED}`}>
                  {SKILLS.map((skill) => (
                    <span key={skill.name} className="flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: skill.color }}
                      />
                      {skill.name}
                    </span>
                  ))}

                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#252333] dark:bg-white" />
                    Overall
                  </span>
                </div>
              )}
            </Panel>
          </>
        )}

        <p className={`pb-2 text-center text-[11px] ${TEXT_MUTED}`}>
          Equilx IELTS · Your progress, one step at a time.
        </p>
      </div>

      {/* RESULT DETAILS MODAL */}

      {selectedTest && (
        <ResultPageModal
          key={selectedTest.id}
          attemptId={selectedTest.id}
          initialTest={selectedTest}
          target={target}
          onClose={closeDetails}
        />
      )}
    </StudentLayout>
  );
}
