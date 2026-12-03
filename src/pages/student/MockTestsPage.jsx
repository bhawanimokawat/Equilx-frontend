
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Search,
  FileText,
  Layers3,
  Headphones,
  BookOpen,
  PenLine,
  Mic,
  Clock,
  BarChart3,
  ArrowRight,
  ChevronDown,
  LockKeyhole,
  CheckCircle2,
  TrendingUp,
  CalendarDays,
  X,
  PlayCircle,
  Target,
  Sparkles,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import StudentLayout from "./StudentLayout";
import mockService from "../../services/student/mockService";

// =====================================================
// CONSTANTS
// =====================================================

const skillTabs = [
  { name: "All Tests", icon: FileText },
  { name: "Listening", icon: Headphones },
  { name: "Reading", icon: BookOpen },
  { name: "Writing", icon: PenLine },
  { name: "Speaking", icon: Mic },
];

// Original card images - preserved
const cardImages = [
  "https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=700&q=85",
  "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=700&q=85",
  "https://images.unsplash.com/photo-1453738773917-9c3eff1db985?auto=format&fit=crop&w=700&q=85",
  "https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=700&q=85",
  "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=700&q=85",
  "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=700&q=85",
  "https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=700&q=85",
  "https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=700&q=85",
  "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=700&q=85",
];

// Original permanent hero image - unchanged
const HERO_IMAGE =
  "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=1800&q=90";

const categories = [
  "All",
  "Cambridge IELTS",
  "Academic IELTS",
  "General Training",
  "Recent Tests",
];

const getData = (response) =>
  response?.data?.data ?? response?.data ?? response ?? {};

const getTestTitle = (test) => {
  if (!test) return "IELTS Mock Test";

  if (test.book?.title && test.testNumber) {
    return `${test.book.title} - Test ${test.testNumber}`;
  }

  return test.title || test.book?.title || "IELTS Mock Test";
};

const getDuration = (modules = []) => {
  const seconds = modules.reduce(
    (total, module) => total + (module.durationSeconds || 0),
    0
  );

  if (!seconds) return "Duration not specified";

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);

  if (hours && minutes) return `${hours} hours ${minutes} mins`;
  if (hours) return `${hours} hours`;
  return `${minutes} mins`;
};

const formatDate = (date) => {
  if (!date) return "Date unavailable";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Date unavailable";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getStatus = (status) => {
  const statuses = {
    IN_PROGRESS: "In progress",
    SUBMITTED: "Submitted",
    EVALUATED: "Completed",
    COMPLETED: "Completed",
    EXPIRED: "Expired",
  };

  return statuses[status] || status || "Unknown";
};

// =====================================================
// COMMON PANEL
// =====================================================

function Panel({ children, className = "" }) {
  return (
    <section
      className={`rounded-2xl border border-[#E8EAF0] bg-white p-4 text-[#252333] shadow-[0_3px_14px_rgba(20,20,40,0.035)] transition-colors dark:border-[#393440] dark:bg-[#211e27] dark:text-white sm:p-5 ${className}`}
    >
      {children}
    </section>
  );
}

// =====================================================
// MAIN COMPONENT
// =====================================================

export default function MockTestsPage() {
  const navigate = useNavigate();

  // API states
  const [tests, setTests] = useState([]);
  const [recentTests, setRecentTests] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [error, setError] = useState("");
  const [historyError, setHistoryError] = useState("");

  // Filter states
  const [activeSkill, setActiveSkill] = useState("All Tests");
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("Latest");
  const [page, setPage] = useState(1);
  const [showAllRecent, setShowAllRecent] = useState(false);

  // Modal states
  const [selectedTest, setSelectedTest] = useState(null);
  const [testDetails, setTestDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState("");
  const [startedAttempt, setStartedAttempt] = useState(null);

  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  // =====================================================
  // API: FETCH MOCK TESTS
  // =====================================================

  const fetchTests = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await mockService.getTests(page, 10);
      const data = getData(response);

      setTests(Array.isArray(data.items) ? data.items : []);

      setPagination(
        data.pagination || {
          page,
          limit: 10,
          total: 0,
          totalPages: 0,
        }
      );
    } catch (err) {
      setError(err.message || "Unable to load mock tests.");
      setTests([]);
    } finally {
      setLoading(false);
    }
  }, [page]);

  // =====================================================
  // API: FETCH MOCK HISTORY
  // =====================================================

  const fetchHistory = useCallback(async () => {
    try {
      setHistoryLoading(true);
      setHistoryError("");

      const response = await mockService.getHistory(1, 50);
      const data = getData(response);

      setRecentTests(Array.isArray(data.items) ? data.items : []);
    } catch (err) {
      setHistoryError(err.message || "Unable to load mock history.");
      setRecentTests([]);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTests();
  }, [fetchTests]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  // =====================================================
  // MAP BACKEND DATA TO EXISTING CARD DESIGN
  // =====================================================

  const mappedTests = useMemo(() => {
    return tests.map((test, index) => {
      const categoryName =
        test.category === "ACADEMIC"
          ? "Academic IELTS"
          : test.category === "GENERAL_TRAINING"
            ? "General Training"
            : "IELTS Mock Test";

      return {
        ...test,
        title: getTestTitle(test),
        subtitle: `Complete IELTS ${categoryName} mock test with all four sections.`,
        category: categoryName,
        type: "Published",
        duration: "Full-length mock test",
        sections: 4,
        skill: "All Tests",
        image: cardImages[index % cardImages.length],
        popular: false,
      };
    });
  }, [tests]);

  // =====================================================
  // FILTER AND SORT
  // =====================================================

  const filteredTests = useMemo(() => {
    let result = [...mappedTests];

    if (search.trim()) {
      const term = search.toLowerCase();

      result = result.filter((test) =>
        [
          test.title,
          test.subtitle,
          test.category,
          test.book?.title,
        ]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(term))
      );
    }

    if (activeCategory === "Cambridge IELTS") {
      result = result.filter((test) => Boolean(test.book?.title));
    }

    if (activeCategory === "Academic IELTS") {
      result = result.filter(
        (test) => test.category === "Academic IELTS"
      );
    }

    if (activeCategory === "General Training") {
      result = result.filter(
        (test) => test.category === "General Training"
      );
    }

    if (activeCategory === "Recent Tests") {
      const recentIds = new Set(
        recentTests.map((item) => item.testVersion?.test?.id)
      );

      result = result.filter((test) => recentIds.has(test.id));
    }

    // The mock list endpoint returns full tests, not separate skill tests.
    // All four skills are included in each full mock test.
    if (activeSkill !== "All Tests") {
      result = [];
    }

    if (sortBy === "A-Z") {
      result.sort((a, b) => a.title.localeCompare(b.title));
    }

    if (sortBy === "Latest") {
      result.sort((a, b) => {
        const dateA = new Date(
          a.publishedVersion?.publishedAt || 0
        ).getTime();

        const dateB = new Date(
          b.publishedVersion?.publishedAt || 0
        ).getTime();

        return dateB - dateA;
      });
    }

    return result;
  }, [
    mappedTests,
    search,
    activeCategory,
    activeSkill,
    sortBy,
    recentTests,
  ]);

  // =====================================================
  // API: OPEN TEST DETAILS
  // =====================================================

  const openTestDetails = async (test) => {
    setSelectedTest(test);
    setTestDetails(null);
    setDetailsError("");
    setStartError("");
    setStartedAttempt(null);

    try {
      setDetailsLoading(true);

      const response = await mockService.getTestDetails(test.id);
      const data = getData(response);

      setTestDetails(data);
    } catch (err) {
      setDetailsError(err.message || "Unable to load test details.");
    } finally {
      setDetailsLoading(false);
    }
  };

  // =====================================================
  // API: START MOCK TEST
  // =====================================================

  
const continueTest = async () => {
  console.log("[START 1] Button clicked");

  if (!testDetails || starting) {
    console.log("[START BLOCKED]", {
      testDetails,
      starting,
    });
    return;
  }

  const versionId = testDetails.publishedVersion?.id;

  console.log("[START 2] Version ID:", versionId);

  if (!versionId) {
    setStartError("Published test version is not available.");
    return;
  }

  try {
    setStarting(true);
    setStartError("");

    console.log("[START 3] Calling startTest API");

    const response = await mockService.startTest(versionId, {
      usageType: "FULL_MOCK",
    });

    console.log("[START 4] API response:", response);

    const data = getData(response);
    const attempt = data?.attempt ?? data;

    console.log("[START 5] Attempt:", attempt);

    if (!attempt?.id) {
      throw new Error("Attempt ID was not returned.");
    }

    navigate(
      `/student/mock-test/attempt/${encodeURIComponent(attempt.id)}`,
      {
        state: {
          attemptId: attempt.id,
          testId: testDetails.id,
          testTitle: getTestTitle(testDetails),
          versionId,
        },
      }
    );
  } catch (err) {
    console.error("[START ERROR]", err);

    setStartError(
      err.response?.data?.message ||
      err.message ||
      "Unable to start mock test."
    );
  } finally {
    console.log("[START 6] Finally executed");
    setStarting(false);
  }
};


  const closeTestModal = () => {
    if (starting) return;

    setSelectedTest(null);
    setTestDetails(null);
    setDetailsError("");
    setStartError("");
    setStartedAttempt(null);
  };

  // =====================================================
  // PROGRESS FROM ACTUAL HISTORY
  // =====================================================

  const completedTests = recentTests.filter((test) =>
    ["SUBMITTED", "EVALUATED", "COMPLETED"].includes(test.status)
  );

  const inProgressTests = recentTests.filter(
    (test) => test.status === "IN_PROGRESS"
  );

  const latestScore = recentTests.find(
    (test) => test.mockScore?.overallBand != null
  );

  const latestBand = latestScore?.mockScore?.overallBand;

  const completedCount = completedTests.length;
  const inProgressCount = inProgressTests.length;
  const totalAttempts = recentTests.length;

  const visibleRecentTests = showAllRecent
    ? recentTests
    : recentTests.slice(0, 3);

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <StudentLayout>
      <main className="mx-auto w-full max-w-[1500px] space-y-6 text-[#252333] dark:text-white">
        {/* Page heading */}
        <header className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#FFF0F3] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#D92E55] dark:bg-[#38202B] dark:text-[#FF91A8]">
              Exam simulator
            </span>
            <span className="text-xs text-[#96909F] dark:text-[#898394]">
              Full-length IELTS mock tests
            </span>
          </div>
          <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
            IELTS Mock Tests
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-[#777184] dark:text-[#AAA5B4]">
            Take a complete exam-style test covering Listening, Reading,
            Writing and Speaking.
          </p>
        </header>

        {/* Compact performance overview */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Available tests", value: pagination.total || mappedTests.length, icon: FileText, tone: "pink" },
            { label: "Completed", value: completedCount, icon: CheckCircle2, tone: "navy" },
            { label: "In progress", value: inProgressCount, icon: Clock, tone: "pink" },
            { label: "Latest band", value: latestBand ?? "—", icon: BarChart3, tone: "navy" },
          ].map((stat) => {
            const Icon = stat.icon;
            const pink = stat.tone === "pink";
            return (
              <div
                key={stat.label}
                className="flex min-w-0 items-center gap-3 rounded-xl border border-[#E8EAF0] bg-white p-3 shadow-[0_2px_8px_rgba(37,35,51,0.035)] dark:border-[#393440] dark:bg-[#211e27] sm:p-4"
              >
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${pink ? "bg-[#FFF0F3] text-[#FF2454] dark:bg-[#38202B]" : "bg-[#EEF0FA] text-[#2B3467] dark:bg-[#2B2E45] dark:text-[#AEB8F0]"}`}>
                  <Icon size={19} />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-lg font-black tabular-nums">{stat.value}</span>
                  <span className="block truncate text-[11px] text-[#898394] dark:text-[#AAA5B4]">{stat.label}</span>
                </span>
              </div>
            );
          })}
        </section>

        {/* Test library */}
        <section className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-lg font-extrabold">Available mock tests</h2>
              <p className="mt-1 text-xs text-[#898394] dark:text-[#AAA5B4]">
                {filteredTests.length} {filteredTests.length === 1 ? "test" : "tests"} shown
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:w-auto sm:flex-row">
              <div className="relative sm:w-64">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#96909F]" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search mock tests..."
                  className="w-full rounded-xl border border-[#E8EAF0] bg-white py-2.5 pl-9 pr-3 text-sm outline-none transition placeholder:text-[#96909F] focus:border-[#FF829B] dark:border-[#393440] dark:bg-[#211e27] dark:text-white"
                />
              </div>
              <label className="relative flex items-center gap-2 rounded-xl border border-[#E8EAF0] bg-white px-3 dark:border-[#393440] dark:bg-[#211e27]">
                <span className="whitespace-nowrap text-xs text-[#898394]">Sort:</span>
                <select
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                  className="min-w-0 bg-transparent py-2.5 pr-1 text-xs font-bold text-[#252333] outline-none dark:text-white"
                >
                  <option value="Latest">Latest</option>
                  <option value="A-Z">Name A-Z</option>
                </select>
              </label>
            </div>
          </div>

          {/* Category filters */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {categories.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  aria-pressed={active}
                  className={`shrink-0 rounded-lg border px-3.5 py-2 text-xs font-bold transition ${
                    active
                      ? "border-[#FF2454] bg-[#FF2454] text-white shadow-sm"
                      : "border-[#E8EAF0] bg-white text-[#716A7B] hover:border-[#FF9BAF] dark:border-[#393440] dark:bg-[#211e27] dark:text-[#C6C0CD]"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          {loading ? (
            <div className="flex flex-col items-center rounded-2xl border border-[#E8EAF0] bg-white py-16 dark:border-[#393440] dark:bg-[#211e27]">
              <LoaderCircle size={28} className="animate-spin text-[#FF2454]" />
              <p className="mt-3 text-sm font-semibold text-[#777184] dark:text-[#AAA5B4]">Loading mock tests...</p>
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-12 text-center dark:border-red-900/50 dark:bg-red-950/20">
              <AlertCircle size={27} className="mx-auto text-red-500" />
              <h3 className="mt-3 text-base font-extrabold">Unable to load mock tests</h3>
              <p className="mt-1 text-sm text-red-600 dark:text-red-300">{error}</p>
              <button type="button" onClick={fetchTests} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#FF2454] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#E51F4B]">
                <RefreshCw size={14} /> Try again
              </button>
            </div>
          ) : filteredTests.length ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {filteredTests.map((test) => (
                <article
                  key={test.id}
                  className="group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#E8E3E9] bg-gradient-to-br from-white via-white to-[#FFFAFB] p-4 shadow-[0_2px_10px_rgba(37,35,51,0.04)] transition duration-200 hover:-translate-y-0.5 hover:border-[#FFB0C0] hover:shadow-[0_10px_24px_rgba(255,69,108,0.10)] dark:border-[#393440] dark:from-[#25212B] dark:via-[#211e27] dark:to-[#29222D] dark:hover:border-[#75404F]"
                >
                  <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#FF2454] via-[#B84C8B] to-[#2B3467]" />
                  <div className="flex items-start gap-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#FFE0E7] bg-[#FFF0F3] text-[#FF2454] dark:border-[#593543] dark:bg-[#38202B]">
                      <FileText size={22} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="line-clamp-2 text-sm font-extrabold leading-5 text-[#252333] dark:text-white">
                        {test.title}
                      </h3>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-[#FFF0F3] px-2 py-0.5 text-[10px] font-bold text-[#D83B60] dark:bg-[#38202B] dark:text-[#FF91A8]">
                          {test.category}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#00866F] dark:text-[#63CDB8]">
                          <CheckCircle2 size={12} /> Published
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="mt-3 text-xs leading-5 text-[#777184] dark:text-[#AAA5B4]">
                    Complete mock examination with all four IELTS skills.
                  </p>

                  <div className="my-4 grid grid-cols-2 gap-2">
                    <div className="flex items-center gap-2 rounded-xl border border-[#F0ECF1] bg-white/80 px-3 py-2.5 dark:border-[#393440] dark:bg-[#19171E]/60">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FFF0F3] text-[#FF2454] dark:bg-[#38202B]">
                        <Layers3 size={14} />
                      </span>
                      <span>
                        <span className="block text-xs font-bold">4 Skills</span>
                        <span className="block text-[10px] text-[#898394] dark:text-[#AAA5B4]">Full exam</span>
                      </span>
                    </div>
                    <div className="flex items-center gap-2 rounded-xl border border-[#F0ECF1] bg-white/80 px-3 py-2.5 dark:border-[#393440] dark:bg-[#19171E]/60">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EEF0FA] text-[#2B3467] dark:bg-[#2B2E45] dark:text-[#AEB8F0]">
                        <Clock size={14} />
                      </span>
                      <span>
                        <span className="block text-xs font-bold">Timed</span>
                        <span className="block text-[10px] text-[#898394] dark:text-[#AAA5B4]">Exam format</span>
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openTestDetails(test)}
                    className="mt-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#FF2454] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:-translate-y-px hover:bg-[#E51F4B] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF2454] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#211e27]"
                  >
                    View test details <ArrowRight size={16} />
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#DCE0E9] bg-white px-5 py-14 text-center dark:border-[#48434E] dark:bg-[#211e27]">
              <Search size={28} className="mx-auto text-[#898394]" />
              <h3 className="mt-3 text-base font-extrabold">
                {tests.length === 0 ? "No published mock tests available" : "No mock tests found"}
              </h3>
              <p className="mt-2 text-sm text-[#777184] dark:text-[#AAA5B4]">
                {tests.length === 0
                  ? "Published full mock tests will appear here when available."
                  : "Try another category or search term."}
              </p>
              <button
                type="button"
                onClick={() => { setSearch(""); setActiveCategory("All"); }}
                className="mt-4 rounded-lg bg-[#2B3467] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#222A56]"
              >
                Reset filters
              </button>
            </div>
          )}

          {!loading && !error && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between rounded-xl border border-[#E8EAF0] bg-white p-3 dark:border-[#393440] dark:bg-[#211e27]">
              <span className="text-xs text-[#777184] dark:text-[#AAA5B4]">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((value) => value - 1)}
                  className="rounded-lg border border-[#E8EAF0] px-3 py-2 text-xs font-bold disabled:opacity-40 dark:border-[#48434E]"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((value) => value + 1)}
                  className="rounded-lg border border-[#E8EAF0] px-3 py-2 text-xs font-bold disabled:opacity-40 dark:border-[#48434E]"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Recent attempts and score summary */}
        <section className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]">
          <div className="rounded-2xl border border-[#E8EAF0] bg-white p-4 dark:border-[#393440] dark:bg-[#211e27] sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-extrabold">Recent mock attempts</h2>
                <p className="mt-1 text-xs text-[#898394] dark:text-[#AAA5B4]">Your latest exam activity</p>
              </div>
              <button type="button" onClick={() => navigate("/progress")} className="inline-flex items-center gap-1 text-xs font-bold text-[#FF2454]">
                View progress <ArrowRight size={14} />
              </button>
            </div>

            {historyLoading ? (
              <div className="flex justify-center py-8"><LoaderCircle size={21} className="animate-spin text-[#FF2454]" /></div>
            ) : historyError ? (
              <p className="py-5 text-xs text-red-500">{historyError}</p>
            ) : visibleRecentTests.length === 0 ? (
              <p className="py-7 text-center text-xs text-[#898394]">No mock attempts yet. Start your first full mock test above.</p>
            ) : (
              <div className="mt-4 divide-y divide-[#ECECF1] dark:divide-[#393440]">
                {visibleRecentTests.map((attempt) => (
                  <div key={attempt.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF0FA] text-[#2B3467] dark:bg-[#2B2E45] dark:text-[#AEB8F0]">
                      <FileText size={17} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold">{getTestTitle(attempt.testVersion?.test)}</p>
                      <p className="mt-1 text-[10px] text-[#898394] dark:text-[#AAA5B4]">
                        {formatDate(attempt.submittedAt || attempt.startedAt)} · {getStatus(attempt.status)}
                      </p>
                    </div>
                    <span className="rounded-lg bg-[#FFF0F3] px-2.5 py-1.5 text-xs font-extrabold text-[#FF2454] dark:bg-[#38202B]">
                      {attempt.mockScore?.overallBand ?? "—"}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {recentTests.length > 3 && (
              <button type="button" onClick={() => setShowAllRecent((value) => !value)} className="mt-4 text-xs font-bold text-[#2B3467] dark:text-[#AEB8F0]">
                {showAllRecent ? "Show less" : "Show all attempts"}
              </button>
            )}
          </div>

          <div className="rounded-2xl border border-[#F1DDE2] bg-gradient-to-br from-white to-[#FFF5F7] p-4 dark:border-[#49333D] dark:from-[#211e27] dark:to-[#30232D] sm:p-5">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF0F3] text-[#FF2454] dark:bg-[#38202B]">
                <BarChart3 size={19} />
              </span>
              <div>
                <h2 className="text-sm font-extrabold">Latest band score</h2>
                <p className="text-[10px] text-[#898394] dark:text-[#AAA5B4]">From your latest evaluated mock</p>
              </div>
            </div>
            <div className="mt-4 flex items-end justify-between rounded-xl bg-white/80 p-4 dark:bg-[#292530]">
              <div>
                <p className="text-[11px] text-[#898394] dark:text-[#AAA5B4]">Overall band</p>
                <p className="mt-1 text-3xl font-black">{historyLoading ? "..." : latestBand ?? "—"}</p>
              </div>
              <TrendingUp size={25} className="mb-1 text-[#FF2454]" />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {[
                { label: "Listening", score: latestScore?.mockScore?.listeningBand, icon: Headphones },
                { label: "Reading", score: latestScore?.mockScore?.readingBand, icon: BookOpen },
                { label: "Writing", score: latestScore?.mockScore?.writingBand, icon: PenLine },
                { label: "Speaking", score: latestScore?.mockScore?.speakingBand, icon: Mic },
              ].map((skill) => {
                const Icon = skill.icon;
                return (
                  <div key={skill.label} className="flex items-center justify-between rounded-lg border border-[#F0E8ED] bg-white/80 px-3 py-2 dark:border-[#49333D] dark:bg-[#292530]">
                    <span className="flex items-center gap-2 text-[10px] font-semibold text-[#777184] dark:text-[#AAA5B4]">
                      <Icon size={13} className="text-[#FF2454]" /> {skill.label}
                    </span>
                    <span className="text-xs font-extrabold">{skill.score ?? "—"}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <p className="pb-2 text-center text-[11px] text-[#96909F] dark:text-[#777184]">
          Equilx IELTS · Prepare with purpose
        </p>
      </main>

      {/* TEST DETAILS MODAL - ORIGINAL IMAGE PRESERVED */}

      {selectedTest && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeTestModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="mock-test-title"
            className="my-auto w-full max-w-lg overflow-hidden rounded-2xl border border-[#E8EAF0] bg-white text-[#252333] shadow-2xl dark:border-[#393440] dark:bg-[#211e27] dark:text-white"
          >
            <div className="relative overflow-hidden border-b border-[#F1DDE2] bg-gradient-to-r from-[#FFF0F3] via-white to-[#EEF0FA] p-5 dark:border-[#49333D] dark:from-[#38202B] dark:via-[#211e27] dark:to-[#2B2E45] sm:p-6">
              <div className="absolute -right-8 -top-12 h-40 w-40 rounded-full bg-[#FF2454]/10 blur-2xl" />
              <button
                type="button"
                onClick={closeTestModal}
                disabled={starting}
                aria-label="Close test details"
                className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#252333] shadow-sm transition hover:bg-[#FFF0F3] disabled:opacity-50 dark:bg-[#292530] dark:text-white"
              >
                <X size={18} />
              </button>
              <div className="relative pr-10">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-white/90 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#00866F] dark:bg-[#203B33] dark:text-[#63CDB8]">
                  <CheckCircle2 size={12} /> Published mock test
                </span>
                <h2
                  id="mock-test-title"
                  className="mt-3 text-xl font-black leading-tight text-[#252333] dark:text-white"
                >
                  {getTestTitle(testDetails || selectedTest)}
                </h2>
                <p className="mt-1 text-xs text-[#777184] dark:text-[#AAA5B4]">
                  Full IELTS exam · Listening · Reading · Writing · Speaking
                </p>
              </div>
            </div>

            <div className="p-5 sm:p-6">
              {detailsLoading ? (
                <div className="flex flex-col items-center py-10">
                  <LoaderCircle
                    size={30}
                    className="animate-spin text-[#FF456C]"
                  />
                  <p className="mt-3 text-xs text-[#898394]">
                    Loading test details...
                  </p>
                </div>
              ) : detailsError ? (
                <div className="rounded-xl bg-red-50 p-4 text-xs text-red-600 dark:bg-red-950/30 dark:text-red-300">
                  <p>{detailsError}</p>
                  <button
                    type="button"
                    onClick={() => openTestDetails(selectedTest)}
                    className="mt-3 font-bold underline"
                  >
                    Try again
                  </button>
                </div>
              ) : startedAttempt ? (
                <div className="py-5 text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E5F9F1] text-[#009A69] dark:bg-[#203B33]">
                    <CheckCircle2 size={34} />
                  </div>

                  <h3 className="mt-4 text-lg font-black">
                    Mock attempt started!
                  </h3>

                  <p className="mt-2 text-xs text-[#777184] dark:text-[#AAA5B4]">
                    Your attempt has been created successfully.
                  </p>

                  <p className="mt-3 break-all rounded-lg bg-[#F6F6F9] p-3 text-xs font-semibold dark:bg-[#292530]">
                    Attempt ID: {startedAttempt.id}
                  </p>

                  <p className="mt-3 text-[10px] text-[#96909F]">
                    The attempt screen navigation will be connected when
                    its frontend route is confirmed.
                  </p>

                  <button
                    type="button"
                    onClick={closeTestModal}
                    className="mt-5 w-full rounded-xl bg-[#FF456C] px-4 py-3 text-sm font-bold text-white"
                  >
                    Close
                  </button>
                </div>
              ) : testDetails ? (
                <>
                  <p className="text-sm leading-6 text-[#777184] dark:text-[#C6C0CD]">
                    {testDetails.book?.title || testDetails.title}
                  </p>

                  <div className="mt-5 grid grid-cols-3 gap-3">
                    <div className="rounded-xl bg-[#F6F6F9] p-3 text-center dark:bg-[#292530]">
                      <FileText
                        size={19}
                        className="mx-auto text-[#FF456C]"
                      />
                      <p className="mt-2 text-sm font-extrabold">
                        {testDetails.publishedVersion?.modules?.length ?? 4}
                      </p>
                      <p className="mt-1 text-[10px] text-[#898394] dark:text-[#AAA5B4]">
                        Modules
                      </p>
                    </div>

                    <div className="rounded-xl bg-[#F6F6F9] p-3 text-center dark:bg-[#292530]">
                      <Clock
                        size={19}
                        className="mx-auto text-[#873BFA]"
                      />
                      <p className="mt-2 text-xs font-extrabold">
                        {getDuration(
                          testDetails.publishedVersion?.modules || []
                        )}
                      </p>
                      <p className="mt-1 text-[10px] text-[#898394] dark:text-[#AAA5B4]">
                        Duration
                      </p>
                    </div>

                    <div className="rounded-xl bg-[#F6F6F9] p-3 text-center dark:bg-[#292530]">
                      <Target
                        size={19}
                        className="mx-auto text-[#00A879]"
                      />
                      <p className="mt-2 text-sm font-extrabold">
                        Full
                      </p>
                      <p className="mt-1 text-[10px] text-[#898394] dark:text-[#AAA5B4]">
                        Mock test
                      </p>
                    </div>
                  </div>

                  <div className="mt-5">
                    <h3 className="text-xs font-extrabold">
                      Included modules
                    </h3>

                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {(testDetails.publishedVersion?.modules || []).map(
                        (module) => {
                          const moduleIcons = {
                            LISTENING: Headphones,
                            READING: BookOpen,
                            WRITING: PenLine,
                            SPEAKING: Mic,
                          };

                          const Icon =
                            moduleIcons[module.section] || FileText;

                          return (
                            <div
                              key={module.id}
                              className="flex items-center gap-2 rounded-xl border border-[#E8EAF0] p-3 dark:border-[#393440]"
                            >
                              <Icon
                                size={17}
                                className="text-[#FF456C]"
                              />
                              <span className="text-xs font-bold">
                                {module.section}
                              </span>
                            </div>
                          );
                        }
                      )}
                    </div>
                  </div>

                  {startError && (
                    <div className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-600 dark:bg-red-950/30 dark:text-red-300">
                      <AlertCircle size={16} className="shrink-0" />
                      {startError}
                    </div>
                  )}

                  <div className="mt-5 rounded-xl border border-[#F1DDE2] bg-[#FFF5F7] p-3 text-xs leading-5 text-[#716A7B] dark:border-[#49333D] dark:bg-[#30232D] dark:text-[#C6C0CD]">
                    <p className="font-extrabold text-[#252333] dark:text-white">
                      Before you begin
                    </p>
                    <p className="mt-1">
                      Find a quiet place and keep enough time to complete
                      your full mock test.
                    </p>
                  </div>

                  <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                    <button
                      type="button"
                      onClick={closeTestModal}
                      disabled={starting}
                      className="flex-1 rounded-xl border border-[#E8EAF0] px-4 py-3 text-sm font-bold text-[#716A7B] transition hover:bg-[#F6F6F9] disabled:opacity-50 dark:border-[#393440] dark:text-[#C6C0CD] dark:hover:bg-[#292530]"
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      onClick={continueTest}
                      disabled={
                        starting ||
                        !testDetails.publishedVersion?.id
                      }
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#FF2454] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#E51F4B] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {starting ? (
                        <>
                          <LoaderCircle
                            size={17}
                            className="animate-spin"
                          />
                          Starting...
                        </>
                      ) : (
                        <>
                          Start full mock test
                          <PlayCircle size={18} />
                        </>
                      )}
                    </button>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* UPGRADE MODAL */}

      {showUpgradeModal && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowUpgradeModal(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="upgrade-title"
            className="relative w-full max-w-md rounded-2xl border border-[#F1DDE2] bg-white p-6 text-[#252333] shadow-2xl dark:border-[#49333D] dark:bg-[#211e27] dark:text-white"
          >
            <button
              type="button"
              onClick={() => setShowUpgradeModal(false)}
              aria-label="Close upgrade dialog"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-[#F6F6F9] text-[#716A7B] transition hover:bg-[#FFF0F3] dark:bg-[#292530] dark:text-[#C6C0CD] dark:hover:bg-[#38202B]"
            >
              <X size={18} />
            </button>

            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFF0F3] text-[#FF456C] dark:bg-[#38202B]">
              <Sparkles size={28} />
            </div>

            <h2
              id="upgrade-title"
              className="mt-5 text-2xl font-black"
            >
              Explore more plans
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#777184] dark:text-[#C6C0CD]">
              Explore available plans and subscription options.
            </p>

            <div className="mt-5 space-y-3">
              {[
                "Access to available mock tests",
                "Detailed performance analysis",
                "Track your progress over time",
              ].map((feature) => (
                <div
                  key={feature}
                  className="flex items-center gap-2.5"
                >
                  <CheckCircle2
                    size={17}
                    className="shrink-0 text-[#00A879]"
                  />
                  <span className="text-sm text-[#716A7B] dark:text-[#C6C0CD]">
                    {feature}
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setShowUpgradeModal(false);
                navigate("/my-plan");
              }}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF2454] py-3.5 text-sm font-bold text-white transition hover:bg-[#E51F4B]"
            >
              View plans <ArrowRight size={17} />
            </button>
          </div>
        </div>
      )}
    </StudentLayout>
  );
}
