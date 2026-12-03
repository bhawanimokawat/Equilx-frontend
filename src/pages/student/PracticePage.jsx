import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  Headphones,
  PenLine,
  Mic,
  Clock3,
  FileText,
  Search,
  X,
  Loader2,
  AlertCircle,
  RefreshCw,
  Play,
  Layers3,
  ChevronRight,
  CheckCircle2,
} from "lucide-react";

import StudentLayout from "./StudentLayout";
import practiceService from "../../services/student/practiceService";

const SKILLS = [
  { name: "Listening", icon: Headphones },
  { name: "Reading", icon: BookOpen },
  { name: "Writing", icon: PenLine },
  { name: "Speaking", icon: Mic },
];

const CATEGORIES = [
  { value: "ACADEMIC", label: "Academic" },
  { value: "GENERAL_TRAINING", label: "General Training" },
];

const getPayload = (response) => response?.data ?? response ?? {};

const getList = (response) => {
  const data = getPayload(response);
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.items)) return data.items;
  if (Array.isArray(data.tests)) return data.tests;
  return [];
};

const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.message ||
  "Something went wrong. Please try again.";

const getSkillName = (module) => {
  const value = [
    module?.section,
    module?.name,
    module?.title,
    module?.type,
    module?.moduleType,
    module?.skill,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (value.includes("listen")) return "Listening";
  if (value.includes("read")) return "Reading";
  if (value.includes("writ")) return "Writing";
  if (value.includes("speak")) return "Speaking";
  return "Other";
};

const formatDuration = (seconds) => {
  if (!seconds || Number.isNaN(Number(seconds))) return "—";
  return `${Math.ceil(Number(seconds) / 60)} min`;
};

const getModules = (test) => {
  const modules = test?.publishedVersion?.modules;
  return Array.isArray(modules) ? modules : [];
};

const getVersion = (test) =>
  test?.publishedVersion || test?.test?.publishedVersion || null;

function LoadingState() {
  return (
    <div className="flex items-center justify-center gap-3 rounded-xl border border-[#E8EAF0] bg-white px-4 py-12 text-sm text-[#777184] dark:border-[#393440] dark:bg-[#211e27] dark:text-[#C6C0CD]">
      <Loader2 size={20} className="animate-spin text-[#FF456C]" />
      Loading practice tests...
    </div>
  );
}

function PracticeCard({ item, onTakeTest, onPracticeSection, starting }) {
  const Icon =
    SKILLS.find((skill) => skill.name === item.skill)?.icon || BookOpen;

  return (
    <article className="group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#E8E3E9] bg-gradient-to-br from-white via-white to-[#FFFAFB] p-4 shadow-[0_2px_10px_rgba(37,35,51,0.04)] transition duration-200 hover:-translate-y-0.5 hover:border-[#FFB0C0] hover:shadow-[0_10px_24px_rgba(255,69,108,0.10)] dark:border-[#393440] dark:from-[#25212B] dark:via-[#211e27] dark:to-[#29222D] dark:shadow-none dark:hover:border-[#75404F]">
      <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#FF456C] via-[#B84C8B] to-[#493B88] opacity-75" />

      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#FFE0E7] bg-gradient-to-br from-[#FFF0F3] to-[#FFE5EC] text-[#FF456C] shadow-sm dark:border-[#593543] dark:from-[#38202B] dark:to-[#30212D]">
          <Icon size={22} strokeWidth={2.1} />
        </span>

        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 text-[14px] font-extrabold leading-5 tracking-[-0.01em] text-[#252333] dark:text-white">
            {item.title}
          </h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span className="rounded-md bg-[#FFF0F3] px-2 py-0.5 text-[10px] font-bold text-[#D83B60] dark:bg-[#38202B] dark:text-[#FF91A8]">
              {item.categoryLabel}
            </span>
            <span className="text-[11px] font-medium text-[#898394] dark:text-[#AAA5B4]">
              {item.skill}
            </span>
          </div>
        </div>

        <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F8F5FA] text-[#493B88] transition group-hover:bg-[#F0EBFA] sm:flex dark:bg-[#302B38] dark:text-[#B7A8F0]">
          <ChevronRight size={17} />
        </span>
      </div>

      <div className="my-4 grid grid-cols-2 gap-2">
        <div className="flex min-w-0 items-center gap-2 rounded-xl border border-[#F0ECF1] bg-white/80 px-3 py-2.5 dark:border-[#393440] dark:bg-[#19171E]/60">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FFF0F3] text-[#FF456C] dark:bg-[#38202B]">
            <FileText size={14} />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-xs font-bold text-[#343044] dark:text-white">
              {item.questionCount ?? "—"}
            </span>
            <span className="block text-[10px] text-[#898394] dark:text-[#AAA5B4]">
              Questions
            </span>
          </span>
        </div>

        <div className="flex min-w-0 items-center gap-2 rounded-xl border border-[#F0ECF1] bg-white/80 px-3 py-2.5 dark:border-[#393440] dark:bg-[#19171E]/60">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F0EDFA] text-[#493B88] dark:bg-[#302B43] dark:text-[#B7A8F0]">
            <Clock3 size={14} />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-xs font-bold text-[#343044] dark:text-white">
              {formatDuration(item.durationSeconds)}
            </span>
            <span className="block text-[10px] text-[#898394] dark:text-[#AAA5B4]">
              Duration
            </span>
          </span>
        </div>
      </div>

      <div className="mt-auto grid grid-cols-1 gap-2.5">
        <button
          type="button"
          onClick={() => onTakeTest(item)}
          disabled={starting}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#FF2454] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:-translate-y-px hover:bg-[#E51F4B] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF2454] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:focus-visible:ring-offset-[#211e27]"
          ><Play size={15} fill="currentColor" />
          Take Test
        </button>

        <button
          type="button"
          onClick={() => onPracticeSection(item)}
          disabled={starting}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#2B3467] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:-translate-y-px hover:bg-[#222A56] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B3467] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:focus-visible:ring-offset-[#211e27]"
          ><Layers3 size={16} />
          Practice Section
        </button>
      </div>
    </article>
  );
}

export default function PracticePage() {
  const navigate = useNavigate();

  const [testCategory, setTestCategory] = useState("ACADEMIC");
  const [activeSkill, setActiveSkill] = useState("Reading");
  const [search, setSearch] = useState("");

  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedPractice, setSelectedPractice] = useState(null);
  const [testDetails, setTestDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [starting, setStarting] = useState(false);
  const [selectedPartId, setSelectedPartId] = useState("");
  const [modalError, setModalError] = useState("");

  const loadTests = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await practiceService.getTests(
        1,
        50,
        testCategory
      );

      setTests(getList(response));
    } catch (err) {
      setTests([]);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [testCategory]);

  useEffect(() => {
    loadTests();
  }, [loadTests]);

  // One display card is created for each test/module pair.
  // A test without the selected skill module is never shown.
  const practiceItems = useMemo(() => {
    const items = [];

    tests.forEach((test) => {
      const version = getVersion(test);
      const modules = getModules({ publishedVersion: version });

      modules.forEach((module) => {
        if (getSkillName(module) !== activeSkill || !module?.id) return;

        items.push({
          id: `${test.id}-${module.id}`,
          testId: test.id,
          title:
            test.title ||
            test.name ||
            version?.title ||
            "IELTS Practice Test",
          skill: activeSkill,
          categoryLabel:
            test.category === "GENERAL_TRAINING"
              ? "General Training"
              : "Academic",
          version,
          module,
          moduleId: module.id,
          durationSeconds: module.durationSeconds,
          questionCount:
            module.questionCount ??
            module.totalQuestions ??
            module.questions?.length ??
            null,
          test,
        });
      });
    });

    return items;
  }, [tests, activeSkill]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return practiceItems;

    return practiceItems.filter((item) =>
      `${item.title} ${item.categoryLabel} ${item.skill}`
        .toLowerCase()
        .includes(query)
    );
  }, [practiceItems, search]);

  const closePracticeSection = () => {
    if (starting) return;
    setSelectedPractice(null);
    setTestDetails(null);
    setSelectedPartId("");
    setModalError("");
    setDetailsLoading(false);
  };

  const startAttempt = async (item, selection) => {
    if (!item?.version?.id) {
      setModalError("Published test version ID is missing.");
      return;
    }

    try {
      setStarting(true);
      setModalError("");

      const response = await practiceService.startAttempt(
        item.version.id,
        selection
      );

      const data = getPayload(response);
      const attempt = data.attempt || data;
      const attemptId = attempt?.id || attempt?.attemptId;

      if (!attemptId) {
        throw new Error("Attempt ID was not returned by the server.");
      }

      setSelectedPractice(null);
      setTestDetails(null);
      setSelectedPartId("");
      navigate(`/practice/attempt/${encodeURIComponent(attemptId)}`);
    } catch (err) {
      setModalError(getErrorMessage(err));
    } finally {
      setStarting(false);
    }
  };

  // Take Test starts the complete selected skill module.
  const handleTakeTest = (item) => {
    startAttempt(item, { moduleId: item.moduleId });
  };

  // Practice Section loads the test's parts and lets the student
  // start one individual part using the existing partId attempt flow.
  const handlePracticeSection = async (item) => {
    setSelectedPractice(item);
    setTestDetails(null);
    setSelectedPartId("");
    setModalError("");
    setDetailsLoading(true);

    try {
      const response = await practiceService.getTestDetails(item.testId);
      const data = getPayload(response);
      const details = data.test || data;

      const detailVersion = getVersion(details) || item.version;
      const detailModules = Array.isArray(detailVersion?.modules)
        ? detailVersion.modules
        : [];

      const matchingModule = detailModules.find(
        (module) => module.id === item.moduleId
      );

      setTestDetails({
        ...details,
        resolvedVersion: detailVersion,
        resolvedModule: matchingModule || item.module,
      });

      const parts = matchingModule?.parts || item.module?.parts || [];
      if (parts.length === 1 && parts[0]?.id) {
        setSelectedPartId(parts[0].id);
      }
    } catch (err) {
      setModalError(getErrorMessage(err));
    } finally {
      setDetailsLoading(false);
    }
  };

  const selectedModule =
    testDetails?.resolvedModule || selectedPractice?.module || null;

  const practiceParts = useMemo(() => {
    if (!selectedModule) return [];
    const parts = selectedModule.parts;
    return Array.isArray(parts) ? parts : [];
  }, [selectedModule]);

  return (
    <StudentLayout>
      <main className="mx-auto w-full max-w-[1500px] space-y-5 text-[#252333] dark:text-white">
        <header>
          <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
            IELTS Practice
          </h1>
          <p className="mt-1 text-sm text-[#777184] dark:text-[#AAA5B4]">
            Choose your test type and skill to find the practice tests you need.
          </p>
        </header>

        {/* IELTS category selector */}
        <section className="grid grid-cols-2 gap-3">
          {CATEGORIES.map((category) => {
            const active = testCategory === category.value;

            return (
              <button
                key={category.value}
                type="button"
                onClick={() => {
                  setTestCategory(category.value);
                  setSearch("");
                }}
                aria-pressed={active}
                className={`flex min-h-14 items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-extrabold transition ${
                  active
                    ? "border-[#FF456C] bg-[#FFF0F3] text-[#D92E55] shadow-sm dark:border-[#A44A63] dark:bg-[#38202B] dark:text-[#FF8AA2]"
                    : "border-[#E8EAF0] bg-white text-[#716A7B] hover:border-[#FFB3C2] dark:border-[#393440] dark:bg-[#211e27] dark:text-[#C6C0CD]"
                }`}
              >
                <BookOpen size={18} />
                {category.label}
                {active && <CheckCircle2 size={17} />}
              </button>
            );
          })}
        </section>

        {/* Skill selector */}
        <section className="space-y-3">
          <div>
            <h2 className="text-base font-extrabold">Choose a skill</h2>
            <p className="mt-1 text-xs text-[#898394] dark:text-[#AAA5B4]">
              Only tests containing the selected skill will be displayed.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {SKILLS.map((skill) => {
              const Icon = skill.icon;
              const active = activeSkill === skill.name;

              return (
                <button
                  key={skill.name}
                  type="button"
                  onClick={() => setActiveSkill(skill.name)}
                  aria-pressed={active}
                  className={`flex min-h-12 items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-bold transition ${
                    active
                      ? "border-[#FF456C] bg-[#FF456C] text-white shadow-sm"
                      : "border-[#E8EAF0] bg-white text-[#716A7B] hover:border-[#FFB3C2] dark:border-[#393440] dark:bg-[#211e27] dark:text-[#C6C0CD]"
                  }`}
                >
                  <Icon size={17} />
                  {skill.name}
                </button>
              );
            })}
          </div>
        </section>

        {/* Search and test list */}
        <section className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-extrabold">
                {activeSkill} Tests
              </h2>
              <p className="mt-1 text-xs text-[#898394] dark:text-[#AAA5B4]">
                {testCategory === "ACADEMIC" ? "Academic" : "General Training"}{" "}
                · {filteredItems.length}{" "}
                {filteredItems.length === 1 ? "test" : "tests"}
              </p>
            </div>

            <div className="relative w-full sm:max-w-xs">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#96909F]"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={`Search ${activeSkill.toLowerCase()} tests`}
                className="w-full rounded-lg border border-[#E8EAF0] bg-white py-2.5 pl-9 pr-3 text-sm outline-none transition placeholder:text-[#96909F] focus:border-[#FF829B] dark:border-[#393440] dark:bg-[#211e27] dark:text-white"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/20 dark:text-red-300">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="font-bold">Unable to load practice tests</p>
                <p className="mt-1 text-xs">{error}</p>
                <button
                  type="button"
                  onClick={loadTests}
                  className="mt-3 inline-flex items-center gap-2 rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white"
                >
                  <RefreshCw size={13} />
                  Try again
                </button>
              </div>
            </div>
          )}

          {loading ? (
            <LoadingState />
          ) : filteredItems.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {filteredItems.map((item) => (
                <PracticeCard
                  key={item.id}
                  item={item}
                  onTakeTest={handleTakeTest}
                  onPracticeSection={handlePracticeSection}
                  starting={starting}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#D9D9D9] bg-white px-5 py-14 text-center dark:border-[#48434E] dark:bg-[#211e27]">
              <BookOpen
                size={28}
                className="mx-auto text-[#FF456C]"
              />
              <h3 className="mt-3 text-base font-extrabold">
                No {activeSkill.toLowerCase()} tests found
              </h3>
              <p className="mt-1 text-sm text-[#898394] dark:text-[#AAA5B4]">
                There are no published {activeSkill.toLowerCase()} tests in this
                category yet.
              </p>
            </div>
          )}
        </section>

        {/* Practice Section modal */}
        {selectedPractice && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                closePracticeSection();
              }
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="practice-section-title"
              className="my-auto w-full max-w-xl overflow-hidden rounded-2xl border border-[#E8EAF0] bg-white shadow-2xl dark:border-[#393440] dark:bg-[#211e27]"
            >
              <header className="flex items-start justify-between gap-4 border-b border-[#ECECF1] p-5 dark:border-[#393440]">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#FF456C]">
                    {selectedPractice.categoryLabel} · {selectedPractice.skill}
                  </p>
                  <h2
                    id="practice-section-title"
                    className="mt-1 text-lg font-extrabold"
                  >
                    Practice Section
                  </h2>
                  <p className="mt-1 text-xs text-[#898394] dark:text-[#AAA5B4]">
                    {selectedPractice.title}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closePracticeSection}
                  disabled={starting}
                  aria-label="Close"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F6F6F9] text-[#716A7B] hover:bg-[#FFF0F3] hover:text-[#FF456C] disabled:opacity-50 dark:bg-[#292530] dark:text-[#C6C0CD]"
                >
                  <X size={18} />
                </button>
              </header>

              <div className="max-h-[65vh] space-y-3 overflow-y-auto p-5">
                {detailsLoading ? (
                  <div className="flex items-center justify-center gap-2 py-10 text-sm text-[#777184] dark:text-[#C6C0CD]">
                    <Loader2
                      size={19}
                      className="animate-spin text-[#FF456C]"
                    />
                    Loading sections...
                  </div>
                ) : practiceParts.length > 0 ? (
                  <>
                    <p className="text-xs text-[#898394] dark:text-[#AAA5B4]">
                      Select the part you want to practise.
                    </p>

                    {practiceParts.map((part, index) => {
                      const partId = part.id;
                      const active = selectedPartId === partId;
                      const questionStart =
                        part.questionStart ??
                        part.startQuestion ??
                        part.startQuestionNumber;
                      const questionEnd =
                        part.questionEnd ??
                        part.endQuestion ??
                        part.endQuestionNumber;

                      return (
                        <label
                          key={partId || index}
                          className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${
                            active
                              ? "border-[#FF829B] bg-[#FFF5F7] dark:border-[#A44A63] dark:bg-[#38202B]"
                              : "border-[#E8EAF0] hover:border-[#FFB3C2] dark:border-[#393440]"
                          }`}
                        >
                          <input
                            type="radio"
                            name="practice-part"
                            value={partId}
                            checked={active}
                            onChange={() => setSelectedPartId(partId)}
                            className="h-4 w-4 accent-[#FF456C]"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold">
                              {part.title || part.name || `Part ${index + 1}`}
                            </p>
                            <p className="mt-1 text-xs text-[#898394] dark:text-[#AAA5B4]">
                              {questionStart && questionEnd
                                ? `Questions ${questionStart}–${questionEnd}`
                                : part.questionCount
                                  ? `${part.questionCount} questions`
                                  : `Part ${index + 1}`}
                              {part.durationSeconds
                                ? ` · ${formatDuration(part.durationSeconds)}`
                                : ""}
                            </p>
                          </div>
                          {active && (
                            <CheckCircle2
                              size={18}
                              className="text-[#FF456C]"
                            />
                          )}
                        </label>
                      );
                    })}
                  </>
                ) : (
                  <div className="rounded-xl bg-[#F8F7FA] px-4 py-8 text-center dark:bg-[#292530]">
                    <Layers3
                      size={25}
                      className="mx-auto text-[#898394]"
                    />
                    <p className="mt-2 text-sm font-bold">
                      No practice parts available
                    </p>
                    <p className="mt-1 text-xs text-[#898394] dark:text-[#AAA5B4]">
                      This module does not contain separately selectable parts.
                      You can use Take Test to practise the complete module.
                    </p>
                  </div>
                )}

                {modalError && (
                  <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/20 dark:text-red-300">
                    <AlertCircle size={16} className="mt-0.5 shrink-0" />
                    {modalError}
                  </div>
                )}
              </div>

              <footer className="flex flex-col-reverse gap-2 border-t border-[#ECECF1] p-5 sm:flex-row sm:justify-end dark:border-[#393440]">
                <button
                  type="button"
                  onClick={closePracticeSection}
                  disabled={starting}
                  className="rounded-lg border border-[#E8EAF0] px-5 py-2.5 text-sm font-bold text-[#716A7B] hover:bg-[#F6F6F9] disabled:opacity-50 dark:border-[#48434E] dark:text-[#C6C0CD] dark:hover:bg-[#292530]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() =>
                    startAttempt(selectedPractice, { partId: selectedPartId })
                  }
                  disabled={
                    starting ||
                    detailsLoading ||
                    !selectedPartId ||
                    practiceParts.length === 0
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#FF456C] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#E92E59] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {starting ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Starting...
                    </>
                  ) : (
                    <>
                      Start selected part
                      <ChevronRight size={17} />
                    </>
                  )}
                </button>
              </footer>
            </section>
          </div>
        )}
      </main>
    </StudentLayout>
  );
}
