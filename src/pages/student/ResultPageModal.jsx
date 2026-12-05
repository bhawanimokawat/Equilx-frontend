import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";

import {
  ArrowRight,
  Headphones,
  BookOpen,
  PenLine,
  Mic,
  Target,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  Activity,
  X,
  FileText,
  Loader2,
  MessageSquareText,
  ClipboardCheck,
  Lightbulb,
  Sparkles,
} from "lucide-react";

import progressService from "../../services/student/resultService";

// =====================================================
// CONSTANTS (exported, MyProgressPage uses them too)
// =====================================================

export const DEFAULT_TARGET = 7.5;
export const BRAND = "#FF456C";

export const SKILLS = [
  { name: "Listening", icon: Headphones, color: "#FF456C", bg: "bg-[#FFF0F3] dark:bg-[#38202B]" },
  { name: "Reading", icon: BookOpen, color: "#873BFA", bg: "bg-[#F4ECFF] dark:bg-[#2E2342]" },
  { name: "Writing", icon: PenLine, color: "#2784FF", bg: "bg-[#EAF3FF] dark:bg-[#1F2D44]" },
  { name: "Speaking", icon: Mic, color: "#00A879", bg: "bg-[#E5F9F1] dark:bg-[#183A31]" },
];

const SKILL_NAMES = SKILLS.map((s) => s.name);

export const TEXT_MAIN = "text-[#252333] dark:text-white";
export const TEXT_MUTED = "text-[#898394] dark:text-[#AAA5B4]";
export const TEXT_SOFT = "text-[#716A7B] dark:text-[#C6C0CD]";
export const BORDER = "border-[#E8EAF0] dark:border-[#393440]";
export const SURFACE = "bg-[#F8F7FA] dark:bg-[#292530]";

// highlight styles used inside feedback text
const MARK_BAD = "bg-[#FFE0E8] text-[#B4213F] dark:bg-[#4A2230] dark:text-[#FF9BAF]";
const MARK_GOOD = "bg-[#D5F6E8] text-[#006B4A] dark:bg-[#183A31] dark:text-[#9DE8C9]";
const MARK_WARN = "bg-[#FFEFD0] text-[#9A6410] dark:bg-[#443323] dark:text-[#F2C27A]";
const MARK_INFO = "bg-[#EFE3FF] text-[#6B21D6] dark:bg-[#2E2342] dark:text-[#C9A7FF]";

// =====================================================
// HELPERS
// =====================================================

export const unwrap = (response) => {
  let value = response?.data?.data ?? response?.data ?? response ?? {};

  if (value?.data && !Array.isArray(value.data) && typeof value.data === "object") {
    value = value.data;
  }

  return value;
};

export const getRows = (payload, keys = []) => {
  for (const key of keys) {
    if (Array.isArray(payload?.[key])) return payload[key];
  }
  return [];
};

export const getTime = (date) => {
  const time = new Date(date || 0).getTime();
  return Number.isFinite(time) ? time : 0;
};

export const getDate = (date) => {
  if (!date) return "—";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export const getShortDate = (date) => {
  const parsed = new Date(date || 0);
  if (Number.isNaN(parsed.getTime()) || parsed.getTime() === 0) return "";

  return parsed.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

const getBand = (...values) => {
  const value = values.find((item) => item !== undefined && item !== null && item !== "");
  if (value === undefined) return 0;
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const getResultObject = (item) =>
  item?.mockScore || item?.practiceResult || item?.result || item?.score || {};

const getSkillScore = (result, snapshot, skill) => {
  const key = skill.toLowerCase();

  return getBand(
    result?.[`${key}Band`],
    result?.[key]?.band,
    snapshot?.[`${key}Band`],
    snapshot?.[key]?.band
  );
};

const getRawSectionScore = (result, snapshot, skill) => {
  const key = skill.toLowerCase();
  const section = snapshot?.[key] || result?.[key] || {};

  const rawScore = Number(section?.rawScore);
  const maximumScore = Number(section?.maximumScore);
  const totalQuestions = Number(section?.totalQuestions);

  if (
    section?.rawScore === undefined ||
    section?.rawScore === null ||
    section?.maximumScore === undefined ||
    section?.maximumScore === null ||
    !Number.isFinite(rawScore) ||
    !Number.isFinite(maximumScore)
  ) {
    return null;
  }

  return {
    rawScore,
    maximumScore,
    totalQuestions: Number.isFinite(totalQuestions) ? totalQuestions : maximumScore,
    accuracy: maximumScore > 0 ? Math.round((rawScore / maximumScore) * 100) : 0,
  };
};

const getOverallScore = (result, snapshot) =>
  getBand(
    result?.overallBand,
    result?.overall?.band,
    snapshot?.overallBand,
    snapshot?.overall?.band
  );

export const normalizeResult = (item) => {
  const result = getResultObject(item);
  const snapshot = result?.scoreSnapshot || {};
  const test = item?.test || item?.testVersion?.test || {};

  return {
    id: item?.attemptId || item?.id,
    usageType: item?.usageType,
    name: test?.title || item?.testTitle || "IELTS Test",
    date: item?.submittedAt || item?.completedAt || item?.startedAt || result?.completedAt,
    band: getOverallScore(result, snapshot),
    listening: getSkillScore(result, snapshot, "Listening"),
    reading: getSkillScore(result, snapshot, "Reading"),
    writing: getSkillScore(result, snapshot, "Writing"),
    speaking: getSkillScore(result, snapshot, "Speaking"),
    listeningRaw: getRawSectionScore(result, snapshot, "Listening"),
    readingRaw: getRawSectionScore(result, snapshot, "Reading"),
    status: item?.status || "COMPLETED",
    raw: item,
  };
};

export const isDone = (status) =>
  ["SUBMITTED", "AUTO_SUBMITTED", "COMPLETED"].includes(String(status || "").toUpperCase());

const formatStatus = (status) => String(status || "UNKNOWN").replaceAll("_", " ");

const getStatusStyle = (status) => {
  const value = String(status || "").toUpperCase();

  if (["COMPLETED", "SUBMITTED", "AUTO_SUBMITTED", "APPROVED", "SUCCESS"].includes(value)) {
    return "bg-[#DDF8EE] text-[#008A60] dark:bg-[#183A31] dark:text-[#7FE0BC]";
  }

  if (["FAILED", "REJECTED", "ERROR"].includes(value)) {
    return "bg-[#FFE8EE] text-[#E11D48] dark:bg-[#4A2230] dark:text-[#FF9BAF]";
  }

  if (["PROCESSING", "PENDING", "NEEDS_REVIEW", "IN_PROGRESS"].includes(value)) {
    return "bg-[#FFF4E5] text-[#B7791F] dark:bg-[#443323] dark:text-[#F2C27A]";
  }

  return "bg-[#F4F3F7] text-[#716A7B] dark:bg-[#292530] dark:text-[#C6C0CD]";
};

const displayAnswer = (value) => {
  if (value === null || value === undefined || value === "") return "Not answered";
  if (Array.isArray(value)) return value.map(displayAnswer).join(", ");
  if (typeof value === "object") return JSON.stringify(value, null, 2);
  return String(value);
};

const getQuestionSections = (review) => {
  const source = review?.sections || review?.review || review;

  if (Array.isArray(source)) return source;

  if (source && typeof source === "object") {
    return Object.entries(source)
      .filter(([, value]) => value && typeof value === "object")
      .map(([section, value]) => ({
        section,
        ...(Array.isArray(value) ? { questions: value } : value),
      }));
  }

  return [];
};

const getSectionQuestions = (section) =>
  section?.questions || section?.items || section?.answers || [];

const getStudentAnswer = (question) =>
  question?.studentAnswer ?? question?.submittedAnswer ?? question?.answer ?? null;

const getCorrectAnswers = (question) => {
  const answers =
    question?.correctAnswers ??
    question?.acceptedAnswers ??
    question?.answerKey?.acceptedAnswers;

  if (answers === undefined || answers === null) return [];
  return Array.isArray(answers) ? answers : [answers];
};

const getQuestionStatus = (question) => {
  const answer = getStudentAnswer(question);

  const empty =
    answer === null ||
    answer === undefined ||
    answer === "" ||
    (Array.isArray(answer) && answer.length === 0);

  if (empty) return "unanswered";
  if (question?.isCorrect === true) return "correct";
  if (question?.isCorrect === false) return "incorrect";
  return "pending";
};

const getStatusSections = (status) =>
  status?.sections || status?.evaluationStatus || status?.statuses || {};

const getStatusEntries = (status) => {
  const sections = getStatusSections(status);

  return Array.isArray(sections)
    ? sections.map((item) => [
        item?.section || item?.module || item?.name || "Section",
        item?.status || item?.evaluationStatus || "UNKNOWN",
      ])
    : Object.entries(sections).map(([name, value]) => [
        name,
        typeof value === "object" ? value?.status || value?.evaluationStatus : value,
      ]);
};

const hasPendingEvaluation = (status) => {
  const values = getStatusEntries(status).map(([, value]) => value);

  const overall = String(status?.overallStatus || status?.status || "").toUpperCase();

  return (
    overall === "PENDING" ||
    overall === "PROCESSING" ||
    values.some((value) => ["PENDING", "PROCESSING"].includes(String(value || "").toUpperCase()))
  );
};

export const getErrorMessage = (err, fallback) =>
  err?.response?.data?.message || err?.message || fallback;

const getCriterionAverage = (criteria) => {
  if (!criteria || typeof criteria !== "object") return null;

  const bands = Object.values(criteria)
    .map((item) => Number(item?.band))
    .filter((value) => Number.isFinite(value) && value >= 0 && value <= 9);

  if (!bands.length) return null;

  return Math.round((bands.reduce((sum, value) => sum + value, 0) / bands.length) * 2) / 2;
};

const getCriterionLabel = (label) => {
  const normalized = String(label || "").toLowerCase();

  if (normalized.includes("task achievement")) return "Task Achievement";
  if (normalized.includes("task response")) return "Task Response";
  if (normalized.includes("coherence") && normalized.includes("fluency")) return "Fluency & Coherence";
  if (normalized.includes("coherence")) return "Coherence & Cohesion";
  if (normalized.includes("lexical")) return "Lexical Resource";
  if (normalized.includes("grammatical") || normalized.includes("grammar")) return "Grammatical Range & Accuracy";
  if (normalized.includes("fluency")) return "Fluency & Coherence";
  if (normalized.includes("pronunciation")) return "Pronunciation";

  return label;
};

// =====================================================
// SHARED UI (exported, MyProgressPage uses them too)
// =====================================================

export function Panel({ children, className = "" }) {
  return (
    <section
      className={`min-w-0 rounded-2xl border bg-white p-4 shadow-[0_2px_12px_rgba(20,20,40,0.04)] dark:bg-[#211e27] sm:p-5 ${BORDER} ${className}`}
    >
      {children}
    </section>
  );
}

export function SectionTitle({ title, subtitle, action }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className={`text-base font-extrabold ${TEXT_MAIN}`}>{title}</h2>
        {subtitle && <p className={`mt-1 text-xs leading-5 ${TEXT_MUTED}`}>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function BandRing({ score = 0, size = 150, stroke = 11, label = "Current" }) {
  const radius = (100 - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(Math.max(score / 9, 0), 1);

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label}: IELTS band ${score} out of 9`}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="#EEEDF2"
          strokeWidth={stroke}
          className="dark:stroke-[#393440]"
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={BRAND}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${circumference * progress} ${circumference}`}
          className="transition-all duration-500"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`text-3xl font-black tracking-tight ${TEXT_MAIN}`}>
          {score > 0 ? Number(score).toFixed(1) : "—"}
        </span>
        <span className={`mt-0.5 text-[10px] ${TEXT_MUTED}`}>{label}</span>
      </div>
    </div>
  );
}

export function BandBadge({ score }) {
  let style = "bg-[#FFF4E5] text-[#D97706] dark:bg-[#443323] dark:text-[#F2C27A]";

  if (score <= 0) {
    style = "bg-[#F4F3F7] text-[#898394] dark:bg-[#292530] dark:text-[#AAA5B4]";
  } else if (score >= 6.5) {
    style = "bg-[#DDF8EE] text-[#008A60] dark:bg-[#183A31] dark:text-[#7FE0BC]";
  } else if (score >= 6) {
    style = "bg-[#E5F0FF] text-[#2466C2] dark:bg-[#1F2D44] dark:text-[#8DB8FF]";
  } else if (score < 5.5) {
    style = "bg-[#FFE8EE] text-[#E11D48] dark:bg-[#4A2230] dark:text-[#FF9BAF]";
  }

  return (
    <span className={`inline-flex min-w-10 justify-center rounded-lg px-2 py-1 text-[11px] font-extrabold ${style}`}>
      {score > 0 ? Number(score).toFixed(1) : "—"}
    </span>
  );
}

export function StatusBadge({ status }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-extrabold ${getStatusStyle(status)}`}>
      {formatStatus(status)}
    </span>
  );
}

export function LoadingState({ text = "Loading..." }) {
  return (
    <div className="flex min-h-[160px] flex-col items-center justify-center gap-3">
      <Loader2 className="animate-spin text-[#FF456C]" size={28} />
      <p className={`text-xs font-semibold ${TEXT_MUTED}`}>{text}</p>
    </div>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="flex min-h-[160px] flex-col items-center justify-center px-4 py-8 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF0F3] text-[#FF456C] dark:bg-[#38202B]">
        <FileText size={22} />
      </span>

      <h3 className={`mt-3 text-sm font-extrabold ${TEXT_MAIN}`}>{title}</h3>

      <p className={`mt-1 max-w-sm text-xs leading-5 ${TEXT_MUTED}`}>{description}</p>

      {action}
    </div>
  );
}

export function ErrorBox({ message }) {
  return (
    <div className="rounded-xl bg-[#FFF0F3] p-4 text-xs text-[#C12B4C] dark:bg-[#38202B] dark:text-[#FF9BAF]">
      {message}
    </div>
  );
}

export function MetricCard({ label, value, icon: Icon, color, bg }) {
  return (
    <Panel className="flex items-center gap-3 !p-4">
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${bg}`}
        style={{ color }}
      >
        <Icon size={20} />
      </span>
      <div className="min-w-0">
        <p className="text-xl font-black leading-none">{value}</p>
        <p className={`mt-1 truncate text-[11px] ${TEXT_MUTED}`}>{label}</p>
      </div>
    </Panel>
  );
}

// =====================================================
// ANSWER REVIEW (Listening + Reading)
// =====================================================

const ANSWER_STYLE = {
  correct: {
    label: "Correct",
    bar: "border-l-[#00A879]",
    pill: "bg-[#DDF8EE] text-[#008A60] dark:bg-[#183A31] dark:text-[#7FE0BC]",
  },
  incorrect: {
    label: "Incorrect",
    bar: "border-l-[#FF456C]",
    pill: "bg-[#FFE8EE] text-[#E11D48] dark:bg-[#4A2230] dark:text-[#FF9BAF]",
  },
  unanswered: {
    label: "Not answered",
    bar: "border-l-[#E9A23B]",
    pill: "bg-[#FFF4E5] text-[#B7791F] dark:bg-[#443323] dark:text-[#F2C27A]",
  },
  pending: {
    label: "Awaiting marking",
    bar: "border-l-[#898394]",
    pill: "bg-[#F4F3F7] text-[#716A7B] dark:bg-[#292530] dark:text-[#C6C0CD]",
  },
};

function AnswerReview({ review, loading, error }) {
  const [filter, setFilter] = useState("all");

  const sections = useMemo(() => getQuestionSections(review), [review]);

  const counts = useMemo(() => {
    const result = { all: 0, correct: 0, incorrect: 0, unanswered: 0, pending: 0 };

    sections.forEach((section) => {
      getSectionQuestions(section).forEach((question) => {
        result.all += 1;
        result[getQuestionStatus(question)] += 1;
      });
    });

    return result;
  }, [sections]);

  if (loading) return <LoadingState text="Loading answer review..." />;
  if (error) return <ErrorBox message={error} />;

  if (!sections.length || counts.all === 0) {
    return (
      <EmptyState
        title="No answer review available"
        description="Answer review appears here when the attempt has Listening or Reading questions."
      />
    );
  }

  const filters = [
    { id: "all", label: "All" },
    { id: "correct", label: "Correct" },
    { id: "incorrect", label: "Incorrect" },
    { id: "unanswered", label: "Not answered" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${
                filter === item.id
                  ? "border-[#FF456C] bg-[#FF456C] text-white"
                  : `bg-white hover:border-[#FFB3C2] dark:bg-[#211e27] ${BORDER} ${TEXT_SOFT}`
              }`}
            >
              {item.label} ({counts[item.id]})
            </button>
          ))}
        </div>

        <p className={`text-xs font-semibold ${TEXT_MUTED}`}>
          {counts.correct} correct of {counts.all}
        </p>
      </div>

      {sections.map((section, sectionIndex) => {
        const questions = getSectionQuestions(section).filter(
          (question) => filter === "all" || getQuestionStatus(question) === filter
        );

        if (!questions.length) return null;

        return (
          <div key={section?.section || section?.name || sectionIndex} className="space-y-3">
            <h3 className={`text-sm font-extrabold ${TEXT_MAIN}`}>
              {formatStatus(section?.section || section?.name || "Section")}
            </h3>

            {questions.map((question, questionIndex) => {
              const status = getQuestionStatus(question);
              const style = ANSWER_STYLE[status];
              const correctAnswers = getCorrectAnswers(question);

              return (
                <div
                  key={question?.questionId || question?.id || questionIndex}
                  className={`rounded-xl border border-l-4 p-4 ${BORDER} ${style.bar}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className={`text-xs font-extrabold ${TEXT_MAIN}`}>
                      Question {question?.questionNumber || questionIndex + 1}
                    </p>
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${style.pill}`}>
                      {style.label}
                    </span>
                  </div>

                  {question?.questionGroup?.title && (
                    <p className="mt-2 text-[11px] font-bold text-[#873BFA]">
                      {question.questionGroup.title}
                    </p>
                  )}

                  <p className={`mt-2 text-xs leading-6 ${TEXT_SOFT}`}>
                    {question?.content?.question ||
                      question?.content?.text ||
                      question?.content?.prompt ||
                      (typeof question?.content === "string" ? question.content : "Question content")}
                  </p>

                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className={`rounded-lg p-3 ${SURFACE}`}>
                      <p className={`text-[10px] font-extrabold uppercase ${TEXT_MUTED}`}>Your answer</p>
                      <p className={`mt-1 break-words text-xs font-semibold ${TEXT_MAIN}`}>
                        {displayAnswer(getStudentAnswer(question))}
                      </p>
                    </div>

                    <div className="rounded-lg bg-[#E5F9F1] p-3 dark:bg-[#183A31]">
                      <p className="text-[10px] font-extrabold uppercase text-[#008A60] dark:text-[#7FE0BC]">
                        Correct answer
                      </p>
                      <p className="mt-1 break-words text-xs font-semibold text-[#006B4A] dark:text-[#9DE8C9]">
                        {correctAnswers.length ? displayAnswer(correctAnswers) : "Not available"}
                      </p>
                    </div>
                  </div>

                  {question?.explanation && (
                    <details className={`mt-3 rounded-lg border p-3 ${BORDER}`}>
                      <summary className="flex cursor-pointer items-center gap-2 text-[11px] font-extrabold text-[#873BFA]">
                        <MessageSquareText size={14} />
                        Explanation
                      </summary>
                      <p className={`mt-2 whitespace-pre-wrap text-xs leading-5 ${TEXT_SOFT}`}>
                        {displayAnswer(question.explanation)}
                      </p>
                    </details>
                  )}

                  {question?.questionGroup?.passage && (
                    <details className={`mt-3 rounded-lg border p-3 ${BORDER}`}>
                      <summary className={`cursor-pointer text-[11px] font-extrabold ${TEXT_SOFT}`}>
                        Show passage
                      </summary>
                      <p className={`mt-2 whitespace-pre-wrap text-xs leading-6 ${TEXT_SOFT}`}>
                        {displayAnswer(question.questionGroup.passage)}
                      </p>
                    </details>
                  )}

                  <p className={`mt-3 text-[11px] ${TEXT_MUTED}`}>
                    Marks: {question?.awardedMarks ?? "—"} /{" "}
                    {question?.maximumMarks ?? question?.marks ?? "—"}
                  </p>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

// =====================================================
// AI FEEDBACK HELPERS (writing + speaking)
// =====================================================

const parseJson = (value) => {
  if (value && typeof value === "object") return value;
  if (typeof value !== "string") return null;

  const text = value
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();

  if (!text.startsWith("{")) return null;

  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

const plain = (v) =>
  typeof v === "string"
    ? v
    : v && typeof v === "object"
      ? Object.values(v).filter((x) => typeof x === "string").join(" — ")
      : String(v ?? "");

const toList = (v) =>
  Array.isArray(v) ? v.map(plain).filter(Boolean) : typeof v === "string" && v ? [v] : [];

const countWords = (text) => String(text || "").trim().split(/\s+/).filter(Boolean).length;

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const BAND_FIELDS = [
  ["Task Achievement", "taskAchievementBand"],
  ["Task Response", "taskResponseBand"],
  ["Coherence and Cohesion", "coherenceBand"],
  ["Fluency and Coherence", "fluencyBand"],
  ["Lexical Resource", "lexicalBand"],
  ["Grammatical Range and Accuracy", "grammarBand"],
  ["Pronunciation", "pronunciationBand"],
];

const normalizeCriteria = (data) => {
  const raw = data.criteria || data.criteriaScores;

  if (Array.isArray(raw)) {
    return raw.map((i) => [
      i?.name || i?.criterion || "Criterion",
      { band: i?.band ?? i?.score, feedback: plain(i?.feedback || i?.comment) },
    ]);
  }

  if (raw && typeof raw === "object") {
    return Object.entries(raw).map(([name, v]) =>
      v && typeof v === "object"
        ? [name, { band: v.band ?? v.score, feedback: plain(v.feedback || v.comment) }]
        : [name, { band: v }]
    );
  }

  return BAND_FIELDS.filter(([, f]) => data[f] != null).map(([name, f]) => [
    name,
    { band: data[f], feedback: plain(data[f.replace("Band", "Feedback")]) },
  ]);
};

const normalizeEvaluation = (evaluation, submission) => {
  const fb = parseJson(evaluation?.feedback);
  const data = { ...(evaluation || {}), ...(fb || {}) };
  const criteria = normalizeCriteria(data);

  const names = criteria.map(([n]) => n.toLowerCase()).join(" ");
  const part = data.partNumber ?? submission?.partNumber;
  const isSpeaking = /fluency|pronunciation/.test(names) || part != null;

  const overall = Number(data.overallBand);
  const band =
    Number.isFinite(overall) && overall > 0
      ? overall
      : getCriterionAverage(Object.fromEntries(criteria));

  const summary = fb
    ? plain(data.summary || data.overallFeedback)
    : typeof evaluation?.feedback === "string"
      ? evaluation.feedback
      : plain(data.summary || data.overallFeedback);

  return {
    isSpeaking,
    criteria,
    band,
    summary,
    task: data.taskNumber ?? submission?.taskNumber,
    part,
    official: data.isOfficialIELTSResult === true,
    question: submission?.question || submission?.prompt || data.question || "",
    audioUrl:
      submission?.audioUrl ||
      submission?.recordingUrl ||
      submission?.audio?.url ||
      data.audioUrl ||
      "",
    original: isSpeaking
      ? submission?.transcript || data.transcript || ""
      : submission?.responseText || data.responseText || data.originalResponse || "",
    improved: plain(data.improvedResponse || data.improvedResponseText || data.improvedAnswer),
    strengths: toList(data.strengths),
    improvements: toList(data.improvements),
    corrections: Array.isArray(data.sentenceCorrections) ? data.sentenceCorrections : [],
    imageDescription: plain(data.imageDescription || data.visualDescription),
  };
};

// Finds the evaluations for "Writing" or "Speaking" in whatever shape the API returns.
const collectItems = (feedback, section) => {
  if (!feedback || typeof feedback !== "object") return [];

  const key = section.toLowerCase();
  const out = [];

  const pick = (s) =>
    (s?.evaluations || []).find((e) => e?.isFinal) ||
    s?.evaluations?.[0] ||
    s?.evaluation ||
    (s?.criteria || s?.feedback ? s : null);

  const add = (list) => list.forEach((s) => out.push({ submission: s, evaluation: pick(s) }));

  const direct = feedback[key] ?? feedback[`${key}Submissions`] ?? feedback[`${key}Feedback`];

  if (Array.isArray(direct)) add(direct);
  else if (Array.isArray(direct?.submissions)) add(direct.submissions);
  else if (direct && typeof direct === "object") {
    out.push({
      submission: direct.submission || null,
      evaluation: direct.evaluation || direct,
    });
  }

  if (!out.length && Array.isArray(feedback.submissions)) {
    add(
      feedback.submissions.filter((s) => {
        const tag = String(s?.section || s?.module || s?.skill || s?.type || "").toUpperCase();
        if (tag) return tag.includes(section.toUpperCase());
        return section === "Writing"
          ? s?.taskNumber != null || s?.responseText
          : s?.partNumber != null || s?.transcript || s?.audioUrl;
      })
    );
  }

  // A single evaluation object at the top level.
  if (!out.length) {
    const single = feedback.evaluation || feedback.data || feedback;

    if (
      single?.criteria ||
      single?.strengths ||
      single?.improvements ||
      single?.improvedResponse ||
      single?.sentenceCorrections
    ) {
      out.push({ submission: feedback.submission || null, evaluation: single, direct: true });
    }
  }

  return out;
};

// Writing / Speaking items with their normalised evaluation, filtered to the right section.
const buildFeedbackItems = (feedback, section) =>
  collectItems(feedback, section)
    .map((item) => ({
      ...item,
      data: item.evaluation ? normalizeEvaluation(item.evaluation, item.submission) : null,
    }))
    // A single top-level evaluation belongs to Writing or Speaking, not both.
    .filter((item) => !item.direct || item.data?.isSpeaking === (section === "Speaking"));

const STOP_WORDS = new Set([
  "about", "after", "again", "also", "because", "before", "between", "could",
  "during", "their", "there", "these", "they", "this", "those", "through",
  "were", "what", "when", "where", "which", "while", "with", "would", "chart",
  "table", "graph", "shows", "think", "really",
]);

const findRepeatedWords = (text) => {
  const counts = {};

  String(text || "")
    .toLowerCase()
    .match(/[a-z']+/g)
    ?.forEach((w) => {
      if (w.length < 5 || STOP_WORDS.has(w)) return;
      counts[w] = (counts[w] || 0) + 1;
    });

  return Object.entries(counts)
    .filter(([, c]) => c >= 3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);
};

const FILLER_REGEX = /(?<![A-Za-z])(um+|uh+|er+|erm|you know|i mean)(?![A-Za-z])/gi;

const getBandTone = (value) => {
  const band = Number(value);

  if (!Number.isFinite(band) || band <= 0) {
    return { label: "Not scored", text: "text-[#716A7B] dark:text-[#C6C0CD]", chip: "bg-[#F4F3F7] dark:bg-[#292530]", bar: "#898394" };
  }
  if (band >= 7) {
    return { label: "Strong", text: "text-[#008A60] dark:text-[#7FE0BC]", chip: "bg-[#DDF8EE] dark:bg-[#183A31]", bar: "#00A879" };
  }
  if (band >= 6) {
    return { label: "Good", text: "text-[#2466C2] dark:text-[#8DB8FF]", chip: "bg-[#E5F0FF] dark:bg-[#1F2D44]", bar: "#2784FF" };
  }
  if (band >= 5) {
    return { label: "Needs work", text: "text-[#B7791F] dark:text-[#F2C27A]", chip: "bg-[#FFF4E5] dark:bg-[#443323]", bar: "#E9A23B" };
  }
  return { label: "Priority", text: "text-[#E11D48] dark:text-[#FF9BAF]", chip: "bg-[#FFE8EE] dark:bg-[#4A2230]", bar: "#FF456C" };
};

// =====================================================
// HIGHLIGHT HELPERS
// =====================================================

// Wraps every phrase in `marks` ({ text, className }) found inside `text`.
function Highlight({ text, marks = [] }) {
  if (!text) return null;

  const valid = marks.filter((m) => m?.text && String(m.text).trim().length > 2);
  if (!valid.length) return <>{text}</>;

  const map = new Map(valid.map((m) => [String(m.text).trim().toLowerCase(), m.className]));
  const pattern = [...map.keys()]
    .sort((a, b) => b.length - a.length)
    .map(escapeRegex)
    .join("|");

  let regex;
  try {
    regex = new RegExp(`(?<![A-Za-z])(${pattern})(?![A-Za-z])`, "gi");
  } catch {
    return <>{text}</>;
  }

  return text.split(regex).map((part, i) => {
    const cls = map.get(String(part).toLowerCase());
    return cls ? (
      <mark key={i} className={`rounded px-1 py-0.5 font-bold ${cls}`}>
        {part}
      </mark>
    ) : (
      <span key={i}>{part}</span>
    );
  });
}

// Bolds anything the AI put inside quotes, e.g. 'decline of 15 percentage points'.
function QuotedText({ text }) {
  if (!text) return null;

  const parts = String(text).split(/((?<!\w)'[^']{3,70}'(?!\w)|"[^"]{3,70}")/g);

  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <mark key={i} className={`rounded px-1 py-0.5 font-bold ${MARK_INFO}`}>
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

// Splits criterion feedback into "what the AI saw" and "how to improve".
function CriterionFeedback({ text }) {
  if (!text) return null;

  const value = String(text);
  const index = value.search(/\bTo improve\b/i);
  const assessment = index > 0 ? value.slice(0, index).trim() : value.trim();
  const tip = index > 0 ? value.slice(index).replace(/^To improve[,:]?\s*/i, "").trim() : "";

  return (
    <div className="mt-4 space-y-3">
      <div>
        <p className={`mb-1 text-[10px] font-extrabold uppercase tracking-wider ${TEXT_MUTED}`}>
          Assessment
        </p>
        <p className={`text-xs leading-6 ${TEXT_SOFT}`}>
          <QuotedText text={assessment} />
        </p>
      </div>

      {tip && (
        <div className="rounded-lg bg-[#FFF8E8] p-3 dark:bg-[#3A2E20]">
          <p className="mb-1 flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#B7791F] dark:text-[#F2C27A]">
            <Lightbulb size={12} />
            How to improve
          </p>
          <p className={`text-xs leading-6 ${TEXT_SOFT}`}>
            <QuotedText text={tip} />
          </p>
        </div>
      )}
    </div>
  );
}

// =====================================================
// AI FEEDBACK UI
// =====================================================

function CriteriaCard({ name, band, feedback, isFocus }) {
  const score = Number(band);
  const valid = Number.isFinite(score);
  const tone = getBandTone(score);

  return (
    <div className={`flex min-w-0 flex-col rounded-2xl border p-4 sm:p-5 ${BORDER}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`text-sm font-extrabold leading-5 ${TEXT_MAIN}`}>{getCriterionLabel(name)}</p>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${tone.chip} ${tone.text}`}>
              {tone.label}
            </span>
            {isFocus && (
              <span className="rounded-full bg-[#FFF0F3] px-2 py-0.5 text-[10px] font-extrabold text-[#FF456C] dark:bg-[#38202B]">
                Work on this first
              </span>
            )}
          </div>
        </div>

        <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-2xl font-black ${tone.chip} ${tone.text}`}>
          {valid ? score.toFixed(1) : "—"}
        </span>
      </div>

      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#EEEDF2] dark:bg-[#393440]">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${valid ? Math.min((score / 9) * 100, 100) : 0}%`, backgroundColor: tone.bar }}
        />
      </div>

      <CriterionFeedback text={feedback} />
    </div>
  );
}

function PointList({ title, items, good }) {
  if (!items.length) return null;

  return (
    <div className={`rounded-xl border p-4 ${BORDER}`}>
      <h4 className={`flex items-center gap-2 text-sm font-extrabold ${TEXT_MAIN}`}>
        {good ? <CheckCircle2 size={16} className="text-[#00A879]" /> : <Target size={16} className="text-[#FF456C]" />}
        {title}
      </h4>

      <ul className="mt-3 space-y-3">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-2.5">
            <span
              className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-black ${
                good
                  ? "bg-[#DDF8EE] text-[#008A60] dark:bg-[#183A31] dark:text-[#7FE0BC]"
                  : "bg-[#FFF0F3] text-[#FF456C] dark:bg-[#38202B]"
              }`}
            >
              {i + 1}
            </span>
            <p className={`text-xs leading-6 ${TEXT_SOFT}`}>
              <QuotedText text={item} />
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Legend({ items }) {
  if (!items.length) return null;

  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      {items.map(([label, cls]) => (
        <span key={label} className={`rounded px-2 py-0.5 text-[10px] font-bold ${cls}`}>
          {label}
        </span>
      ))}
    </div>
  );
}

function TextBox({ title, text, good, marks }) {
  return (
    <div className={`min-w-0 rounded-xl border p-4 ${BORDER} ${good ? "bg-[#F3FCF8] dark:bg-[#152B25]" : SURFACE}`}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className={`text-[11px] font-extrabold ${good ? "text-[#008A60] dark:text-[#7FE0BC]" : TEXT_MAIN}`}>{title}</p>
        <p className={`text-[10px] font-semibold ${TEXT_MUTED}`}>{countWords(text)} words</p>
      </div>
      <p className={`whitespace-pre-wrap break-words text-xs leading-7 ${TEXT_SOFT}`}>
        <Highlight text={text} marks={marks} />
      </p>
    </div>
  );
}

function ResponseCompare({ original, improved, originalLabel, originalMarks, improvedMarks, legend }) {
  const both = Boolean(original && improved);
  const [mode, setMode] = useState(both ? "compare" : original ? "original" : "improved");

  if (!original && !improved) return null;

  const modes = [
    original && ["original", originalLabel],
    improved && ["improved", "Improved answer"],
    both && ["compare", "Side by side"],
  ].filter(Boolean);

  return (
    <div>
      <SectionTitle
        title="Your answer vs improved version"
        subtitle="Highlighted parts show what to fix and how the improved answer fixes it."
        action={
          <div className={`flex rounded-xl border p-1 ${BORDER}`}>
            {modes.map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setMode(id)}
                className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition ${mode === id ? "bg-[#FF456C] text-white" : TEXT_SOFT}`}
              >
                {label}
              </button>
            ))}
          </div>
        }
      />

      <Legend items={legend} />

      {mode === "original" && <TextBox title={originalLabel} text={original} marks={originalMarks} />}
      {mode === "improved" && <TextBox title="Improved answer" text={improved} good marks={improvedMarks} />}
      {mode === "compare" && (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <TextBox title={originalLabel} text={original} marks={originalMarks} />
          <TextBox title="Improved answer" text={improved} good marks={improvedMarks} />
        </div>
      )}
    </div>
  );
}

function Corrections({ items }) {
  if (!items.length) return null;

  return (
    <div>
      <h4 className={`mb-3 flex items-center gap-2 text-sm font-extrabold ${TEXT_MAIN}`}>
        <MessageSquareText size={16} className="text-[#2784FF]" />
        Sentence corrections ({items.length})
      </h4>

      <div className="space-y-3">
        {items.map((item, i) => (
          <div key={i} className={`rounded-xl border p-4 ${BORDER}`}>
            <p className="rounded-lg bg-[#FFF0F3] p-3 text-xs leading-6 text-[#B93A56] dark:bg-[#38202B] dark:text-[#FFB0C0]">
              <span className="font-extrabold">Before: </span>
              <span className="line-through decoration-[#FF456C]/60">{item?.original || "—"}</span>
            </p>
            <p className="mt-2 rounded-lg bg-[#E5F9F1] p-3 text-xs leading-6 text-[#006B4A] dark:bg-[#183A31] dark:text-[#9DE8C9]">
              <span className="font-extrabold">After: </span>
              <span className="font-semibold">{item?.corrected || "—"}</span>
            </p>
            {item?.explanation && (
              <p className={`mt-3 text-xs leading-6 ${TEXT_MUTED}`}>
                <span className={`font-extrabold ${TEXT_MAIN}`}>Why: </span>
                <QuotedText text={item.explanation} />
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function StatChip({ label, value, tone }) {
  return (
    <div className={`rounded-xl px-3 py-2 ${tone || "bg-white dark:bg-[#211e27]"}`}>
      <p className={`text-[10px] font-bold ${TEXT_MUTED}`}>{label}</p>
      <p className={`text-sm font-black ${TEXT_MAIN}`}>{value}</p>
    </div>
  );
}

function AiEvaluation({ data }) {
  const tone = getBandTone(data.band);
  const speaking = data.isSpeaking;

  const repeated = useMemo(() => findRepeatedWords(data.original), [data.original]);

  const fillerCount = useMemo(
    () => (speaking ? (String(data.original).match(FILLER_REGEX) || []).length : 0),
    [data.original, speaking]
  );

  const lowest = useMemo(() => {
    const scored = data.criteria
      .map(([name, v]) => ({ name, band: Number(v?.band) }))
      .filter((c) => Number.isFinite(c.band));

    if (scored.length < 2) return null;

    const min = scored.reduce((a, b) => (b.band < a.band ? b : a));
    return scored.every((c) => c.band === min.band) ? null : min.name;
  }, [data.criteria]);

  // phrases highlighted inside the user's own answer
  const originalMarks = useMemo(() => {
    const marks = [];

    data.corrections.forEach((c) => {
      if (c?.original) marks.push({ text: c.original, className: MARK_BAD });
    });

    repeated.forEach(([word]) => marks.push({ text: word, className: MARK_WARN }));

    if (speaking) {
      (String(data.original).match(FILLER_REGEX) || []).forEach((f) =>
        marks.push({ text: f, className: MARK_WARN })
      );
    }

    return marks;
  }, [data.corrections, data.original, repeated, speaking]);

  // phrases highlighted inside the improved answer
  const improvedMarks = useMemo(
    () =>
      data.corrections
        .filter((c) => c?.corrected)
        .map((c) => ({ text: c.corrected, className: MARK_GOOD })),
    [data.corrections]
  );

  const legend = [
    data.corrections.length > 0 && ["Needs correction", MARK_BAD],
    (repeated.length > 0 || fillerCount > 0) && [speaking ? "Repeated / filler words" : "Repeated words", MARK_WARN],
    data.corrections.length > 0 && ["Corrected version", MARK_GOOD],
  ].filter(Boolean);

  const title = speaking ? `Speaking Part ${data.part ?? 1}` : `Writing Task ${data.task ?? 1}`;

  return (
    <div className="space-y-6">
      {/* Band header */}
      <div className="rounded-2xl bg-[#FFF0F3] p-4 dark:bg-[#38202B] sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-xs font-extrabold text-[#FF456C]">
              <Sparkles size={15} />
              AI {speaking ? "speaking" : "writing"} assessment
            </p>
            <p className={`mt-2 text-lg font-black ${TEXT_MAIN}`}>{title}</p>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-[11px] font-bold text-[#B93A56] dark:text-[#FFB0C0]">Estimated band</p>
              <p className={`text-[10px] font-bold ${tone.text}`}>{tone.label}</p>
            </div>
            <span className={`flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-3xl font-black dark:bg-[#211e27] ${tone.text}`}>
              {data.band ? Number(data.band).toFixed(1) : "—"}
            </span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <StatChip label={speaking ? "Transcript words" : "Words written"} value={countWords(data.original) || "—"} />
          <StatChip label="Criteria scored" value={data.criteria.length || "—"} />
          <StatChip label="Corrections" value={data.corrections.length} />
          <StatChip
            label={speaking ? "Filler words" : "Repeated words"}
            value={speaking ? fillerCount : repeated.length}
          />
        </div>

        <p className="mt-4 flex items-start gap-2 text-[10px] leading-5 text-[#9C5365] dark:text-[#DFA4B1]">
          <AlertCircle size={13} className="mt-0.5 shrink-0" />
          {data.official
            ? "Official IELTS result."
            : "AI estimate based on the criteria below. It is not an official IELTS score."}
        </p>
      </div>

      {data.question && (
        <div className={`rounded-xl p-4 ${SURFACE}`}>
          <p className={`text-[11px] font-extrabold ${TEXT_MAIN}`}>Question</p>
          <p className={`mt-1 whitespace-pre-wrap text-xs leading-6 ${TEXT_SOFT}`}>{data.question}</p>
        </div>
      )}

      {speaking && data.audioUrl && (
        <div className={`rounded-xl border p-4 ${BORDER}`}>
          <p className={`mb-2 text-[11px] font-extrabold ${TEXT_MAIN}`}>Your recording</p>
          <audio controls src={data.audioUrl} className="w-full" />
        </div>
      )}

      {/* Criteria */}
      <div>
        <SectionTitle
          title="Score breakdown"
          subtitle="Each IELTS criterion with your band, what the AI noticed and how to improve it."
        />

        {data.criteria.length ? (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {data.criteria.map(([name, v]) => (
              <CriteriaCard key={name} name={name} band={v?.band} feedback={v?.feedback} isFocus={name === lowest} />
            ))}
          </div>
        ) : (
          <EmptyState title="No criterion scores" description="Criterion scores were not returned for this evaluation." />
        )}
      </div>

      {data.summary && (
        <div className={`rounded-xl border p-4 ${BORDER}`}>
          <p className={`flex items-center gap-2 text-sm font-extrabold ${TEXT_MAIN}`}>
            <MessageSquareText size={16} className="text-[#2784FF]" />
            Overall feedback
          </p>
          <p className={`mt-2 whitespace-pre-wrap text-xs leading-6 ${TEXT_SOFT}`}>
            <QuotedText text={data.summary} />
          </p>
        </div>
      )}

      {(data.strengths.length > 0 || data.improvements.length > 0) && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <PointList title="What you did well" items={data.strengths} good />
          <PointList title="How to improve" items={data.improvements} />
        </div>
      )}

      {repeated.length > 0 && (
        <div className={`rounded-xl border p-4 ${BORDER}`}>
          <h4 className={`flex items-center gap-2 text-sm font-extrabold ${TEXT_MAIN}`}>
            <Lightbulb size={16} className="text-[#E9A23B]" />
            Words you repeated
          </h4>
          <p className={`mt-1 text-[11px] ${TEXT_MUTED}`}>Try synonyms to show a wider vocabulary.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {repeated.map(([word, count]) => (
              <span key={word} className={`rounded-lg px-3 py-1.5 text-xs font-bold ${MARK_WARN}`}>
                {word} ×{count}
              </span>
            ))}
          </div>
        </div>
      )}

      <ResponseCompare
        original={data.original}
        improved={data.improved}
        originalLabel={speaking ? "Your transcript" : "Your answer"}
        originalMarks={originalMarks}
        improvedMarks={improvedMarks}
        legend={legend}
      />

      <Corrections items={data.corrections} />

      {data.imageDescription && (
        <details className={`overflow-hidden rounded-xl border ${BORDER}`}>
          <summary className={`flex cursor-pointer items-center gap-2 p-4 text-xs font-extrabold ${TEXT_MAIN}`}>
            <FileText size={15} className="text-[#2784FF]" />
            How the AI read the chart or image
          </summary>
          <p className={`whitespace-pre-wrap border-t p-4 text-xs leading-6 ${BORDER} ${TEXT_SOFT}`}>
            {data.imageDescription}
          </p>
        </details>
      )}
    </div>
  );
}

// One section = Writing OR Speaking. Task / part pills switch between submissions.
function FeedbackSection({ feedback, loading, error, section }) {
  const [selected, setSelected] = useState(0);

  const items = useMemo(() => buildFeedbackItems(feedback, section), [feedback, section]);

  if (loading) return <LoadingState text="Loading feedback..." />;
  if (error) return <ErrorBox message={error} />;

  if (!items.length) {
    return (
      <EmptyState
        title={`No ${section.toLowerCase()} submission`}
        description="Your response and its AI evaluation will appear here."
      />
    );
  }

  const index = Math.min(selected, items.length - 1);
  const current = items[index];

  const labelFor = (item, i) =>
    section === "Writing"
      ? `Task ${item.data?.task ?? item.submission?.taskNumber ?? i + 1}`
      : `Part ${item.data?.part ?? item.submission?.partNumber ?? i + 1}`;

  return (
    <div className="space-y-5">
      {items.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {items.map((item, i) => {
            const band = item.data?.band;

            return (
              <button
                key={item.submission?.id || i}
                type="button"
                onClick={() => setSelected(i)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-[11px] font-extrabold transition ${
                  i === index
                    ? "border-[#FF456C] bg-[#FF456C] text-white"
                    : `bg-white hover:border-[#FFB3C2] dark:bg-[#211e27] ${BORDER} ${TEXT_SOFT}`
                }`}
              >
                {labelFor(item, i)}
                {band ? (
                  <span className={`rounded-md px-1.5 py-0.5 text-[10px] ${i === index ? "bg-white/25" : "bg-[#F4F3F7] dark:bg-[#292530]"}`}>
                    {Number(band).toFixed(1)}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      )}

      {current.data ? (
        <AiEvaluation key={current.submission?.id || index} data={current.data} />
      ) : (
        <div className={`rounded-xl border p-4 ${BORDER}`}>
          <div className="flex items-center justify-between gap-2">
            <p className={`text-sm font-extrabold ${TEXT_MAIN}`}>
              {section === "Writing" ? "Writing" : "Speaking"} {labelFor(current, index)}
            </p>
            <StatusBadge status="PENDING" />
          </div>
          <p className={`mt-2 text-xs ${TEXT_MUTED}`}>
            Your submission is saved. Its evaluation is not ready yet.
          </p>
        </div>
      )}
    </div>
  );
}

// =====================================================
// EVALUATION STATUS
// =====================================================

function EvaluationStatus({ status, loading, error, isPolling, visibleSkills }) {
  if (loading) return <LoadingState text="Checking status..." />;
  if (error) return <ErrorBox message={error} />;

  if (!status) {
    return (
      <EmptyState
        title="Status unavailable"
        description="Status information could not be loaded for this attempt."
      />
    );
  }

  const allEntries = getStatusEntries(status);

  // Practice attempts only show the module that was taken.
  const filtered = allEntries.filter(([section]) =>
    visibleSkills.some((skill) => String(section).toUpperCase().includes(skill.toUpperCase()))
  );
  const entries = filtered.length ? filtered : allEntries;

  return (
    <div className="space-y-4">
      <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl p-4 ${SURFACE}`}>
        <div>
          <p className={`text-[10px] font-extrabold uppercase tracking-wider ${TEXT_MUTED}`}>
            Overall evaluation
          </p>
          <p className={`mt-1 text-lg font-black ${TEXT_MAIN}`}>
            {formatStatus(status?.overallStatus || status?.status || "UNKNOWN")}
          </p>

          {isPolling && (
            <p className="mt-2 flex items-center gap-2 text-[11px] font-semibold text-[#2784FF]">
              <Loader2 size={13} className="animate-spin" />
              Automatically checking every 5 seconds...
            </p>
          )}

          {!isPolling && String(status?.overallStatus || "").toUpperCase() === "COMPLETED" && (
            <p className="mt-2 flex items-center gap-2 text-[11px] font-semibold text-[#00A879]">
              <CheckCircle2 size={13} />
              All applicable evaluations completed.
            </p>
          )}
        </div>

        <StatusBadge status={status?.overallStatus || status?.status} />
      </div>

      {entries.length ? (
        <div className="space-y-2">
          {entries.map(([section, sectionStatus]) => {
            const upper = String(section).toUpperCase();

            const Icon = upper.includes("LISTENING")
              ? Headphones
              : upper.includes("READING")
                ? BookOpen
                : upper.includes("WRITING")
                  ? PenLine
                  : Mic;

            const iconColor = upper.includes("LISTENING")
              ? "text-[#FF456C]"
              : upper.includes("READING")
                ? "text-[#873BFA]"
                : upper.includes("WRITING")
                  ? "text-[#2784FF]"
                  : "text-[#00A879]";

            return (
              <div
                key={section}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${BORDER}`}
              >
                <div className="flex items-center gap-3">
                  <Icon size={18} className={iconColor} />
                  <p className={`text-xs font-extrabold ${TEXT_MAIN}`}>{formatStatus(section)}</p>
                </div>
                <StatusBadge status={sectionStatus} />
              </div>
            );
          })}
        </div>
      ) : (
        <p className={`text-xs leading-5 ${TEXT_MUTED}`}>No section statuses were returned by the server.</p>
      )}
    </div>
  );
}

// =====================================================
// WHICH MODULES TO SHOW
// =====================================================
//
// MOCK test      -> always all 4 modules.
// PRACTICE test  -> only the module the student actually took.

const NOT_TAKEN = ["NOT_APPLICABLE", "NOT_STARTED", "SKIPPED", "NONE", "N/A"];

const skillFromText = (value) => {
  const upper = String(value || "").toUpperCase();
  return SKILL_NAMES.find((name) => upper.includes(name.toUpperCase())) || null;
};

const getVisibleSkills = (test, isPractice, reviewData, feedbackData, statusData) => {
  if (!isPractice) return SKILL_NAMES;

  // 1. Explicit module field on the attempt / result
  const raw = test?.raw || {};
  const detail = test?.detail || {};

  const candidates = [
    raw.module, raw.section, raw.skill, raw.moduleType, raw.practiceModule, raw.testType,
    raw.test?.module, raw.test?.skill, raw.test?.section, raw.test?.type,
    raw.testVersion?.test?.module, raw.testVersion?.test?.skill,
    detail.module, detail.section, detail.skill, detail.moduleType, detail.practiceModule,
    detail.test?.module, detail.test?.skill, detail.test?.section, detail.test?.type,
  ];

  const explicit = candidates.map(skillFromText).filter(Boolean);
  if (explicit.length) return SKILL_NAMES.filter((name) => explicit.includes(name));

  // 2. Infer from the data we actually have
  const found = new Set();

  SKILL_NAMES.forEach((name) => {
    const key = name.toLowerCase();
    if (Number(test?.[key]) > 0) found.add(name);
  });

  if (test?.listeningRaw) found.add("Listening");
  if (test?.readingRaw) found.add("Reading");

  getQuestionSections(reviewData).forEach((section) => {
    const name = skillFromText(section?.section || section?.name);
    if (name && getSectionQuestions(section).length) found.add(name);
  });

  if (buildFeedbackItems(feedbackData, "Writing").length) found.add("Writing");
  if (buildFeedbackItems(feedbackData, "Speaking").length) found.add("Speaking");

  // 3. Status entries, only when the server marks other modules as not applicable
  const statusEntries = getStatusEntries(statusData);
  const hasSkipped = statusEntries.some(([, value]) => NOT_TAKEN.includes(String(value || "").toUpperCase()));

  if (hasSkipped) {
    statusEntries.forEach(([section, value]) => {
      const name = skillFromText(section);
      if (name && !NOT_TAKEN.includes(String(value || "").toUpperCase())) found.add(name);
    });
  }

  const result = SKILL_NAMES.filter((name) => found.has(name));
  return result.length ? result : SKILL_NAMES;
};

// =====================================================
// RESULT MODAL (used by the Exam page and the Progress page)
// =====================================================
//
// Props:
//   attemptId     - required, the attempt to show
//   initialTest   - optional, row already known (Progress page passes it)
//   target        - target band shown in the overview
//   onClose       - called on X, Close, backdrop click and Esc
//   showGoButton  - show the "Go to mock tests / practice" button (default true)

export default function ResultPageModal({
  attemptId,
  initialTest = null,
  target = DEFAULT_TARGET,
  onClose,
  showGoButton = true,
}) {
  const navigate = useNavigate();

  const [test, setTest] = useState(
    initialTest || { id: attemptId, name: "IELTS Test", band: 0 }
  );
  const [activeTab, setActiveTab] = useState("Overview");

  const [detailLoading, setDetailLoading] = useState(true);
  const [detailError, setDetailError] = useState("");

  const [reviewData, setReviewData] = useState(null);
  const [feedbackData, setFeedbackData] = useState(null);
  const [statusData, setStatusData] = useState(null);

  const [reviewLoading, setReviewLoading] = useState(true);
  const [feedbackLoading, setFeedbackLoading] = useState(true);
  const [statusLoading, setStatusLoading] = useState(true);

  const [reviewError, setReviewError] = useState("");
  const [feedbackError, setFeedbackError] = useState("");
  const [statusError, setStatusError] = useState("");

  const [isPolling, setIsPolling] = useState(false);

  const activeRef = useRef(attemptId);
  const finalRefreshRef = useRef(null);

  // ---------- initial load ----------
  useEffect(() => {
    activeRef.current = attemptId;
    finalRefreshRef.current = null;

    const isCurrent = () => activeRef.current === attemptId;

    progressService
      .getResultByAttemptId(attemptId)
      .then((response) => {
        if (!isCurrent()) return;
        const payload = unwrap(response);
        setTest((current) => ({ ...current, ...normalizeResult(payload), detail: payload }));
      })
      .catch((err) => isCurrent() && setDetailError(getErrorMessage(err, "Unable to load overall result.")))
      .finally(() => isCurrent() && setDetailLoading(false));

    progressService
      .getAttemptReview(attemptId)
      .then((response) => isCurrent() && setReviewData(unwrap(response)))
      .catch((err) => isCurrent() && setReviewError(getErrorMessage(err, "Unable to load answer review.")))
      .finally(() => isCurrent() && setReviewLoading(false));

    progressService
      .getAttemptFeedback(attemptId)
      .then((response) => isCurrent() && setFeedbackData(unwrap(response)))
      .catch((err) => isCurrent() && setFeedbackError(getErrorMessage(err, "Unable to load AI feedback.")))
      .finally(() => isCurrent() && setFeedbackLoading(false));

    progressService
      .getAttemptStatus(attemptId)
      .then((response) => isCurrent() && setStatusData(unwrap(response)))
      .catch((err) => isCurrent() && setStatusError(getErrorMessage(err, "Unable to load evaluation status.")))
      .finally(() => isCurrent() && setStatusLoading(false));

    return () => {
      activeRef.current = null;
    };
  }, [attemptId]);

  // ---------- poll while evaluation is pending ----------
  useEffect(() => {
    if (!statusData || !hasPendingEvaluation(statusData)) {
      setIsPolling(false);
      return undefined;
    }

    setIsPolling(true);

    const timer = setTimeout(async () => {
      try {
        const response = await progressService.getAttemptStatus(attemptId);
        if (activeRef.current !== attemptId) return;
        setStatusData(unwrap(response));
        setStatusError("");
      } catch (err) {
        if (activeRef.current !== attemptId) return;
        setStatusError(getErrorMessage(err, "Unable to refresh evaluation status."));
        // Re-trigger the next polling cycle.
        setStatusData((current) => (current ? { ...current } : current));
      }
    }, 5000);

    return () => clearTimeout(timer);
  }, [attemptId, statusData]);

  // ---------- refresh result + feedback once evaluation finishes ----------
  useEffect(() => {
    if (!statusData || hasPendingEvaluation(statusData)) return;
    if (finalRefreshRef.current === attemptId) return;

    finalRefreshRef.current = attemptId;

    setIsPolling(false);
    setDetailLoading(true);
    setFeedbackLoading(true);
    setDetailError("");
    setFeedbackError("");

    Promise.allSettled([
      progressService.getResultByAttemptId(attemptId),
      progressService.getAttemptFeedback(attemptId),
    ])
      .then(([resultRes, feedbackRes]) => {
        if (activeRef.current !== attemptId) return;

        if (resultRes.status === "fulfilled") {
          const payload = unwrap(resultRes.value);
          setTest((current) => ({ ...current, ...normalizeResult(payload), detail: payload }));
        } else {
          setDetailError(getErrorMessage(resultRes.reason, "Unable to refresh overall result."));
        }

        if (feedbackRes.status === "fulfilled") {
          setFeedbackData(unwrap(feedbackRes.value));
        } else {
          setFeedbackError(getErrorMessage(feedbackRes.reason, "Unable to refresh AI feedback."));
        }
      })
      .finally(() => {
        if (activeRef.current !== attemptId) return;
        setDetailLoading(false);
        setFeedbackLoading(false);
      });
  }, [attemptId, statusData]);

  // ---------- Esc key + lock body scroll ----------
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose?.();
    };

    document.addEventListener("keydown", onKey);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const isPractice = test.usageType === "PRACTICE";

  // Mock = all 4 modules. Practice = only the module that was taken.
  const visibleSkills = useMemo(
    () => getVisibleSkills(test, isPractice, reviewData, feedbackData, statusData),
    [test, isPractice, reviewData, feedbackData, statusData]
  );

  const visibleSkillCards = SKILLS.filter((skill) => visibleSkills.includes(skill.name));
  const singleSkill = visibleSkillCards.length === 1 ? visibleSkillCards[0] : null;

  const tabs = [
    { label: "Overview", icon: BarChart3 },
    (visibleSkills.includes("Listening") || visibleSkills.includes("Reading")) && {
      label: "Answer Review",
      icon: ClipboardCheck,
    },
    visibleSkills.includes("Writing") && { label: "Writing Feedback", icon: PenLine },
    visibleSkills.includes("Speaking") && { label: "Speaking Feedback", icon: Mic },
    { label: "Status", icon: Activity },
  ].filter(Boolean);

  const currentTab = tabs.some((t) => t.label === activeTab) ? activeTab : "Overview";

  // ring shows the module band for a single-module practice, otherwise the overall band
  const ringScore = singleSkill ? test[singleSkill.name.toLowerCase()] || 0 : test.band || 0;
  const ringLabel = singleSkill ? singleSkill.name : "Overall";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/60 p-3 backdrop-blur-sm sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="test-modal-title"
        className={`my-auto max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-2xl border bg-white p-4 text-[#252333] shadow-2xl dark:bg-[#211e27] dark:text-white sm:p-6 ${BORDER}`}
      >
        {/* HEADER */}
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold text-[#FF456C]">
              {isPractice
                ? `Practice result${singleSkill ? ` · ${singleSkill.name}` : ""}`
                : "Mock test result · 4 modules"}
            </p>
            <h2 id="test-modal-title" className="mt-1 break-words text-xl font-black">
              {test.name}
            </h2>
            <p className={`mt-1 text-xs ${TEXT_MUTED}`}>{getDate(test.date)}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close result details"
            className={`shrink-0 rounded-xl border p-2 transition hover:bg-[#FFF0F3] hover:text-[#FF456C] dark:hover:bg-[#38202B] ${BORDER} ${TEXT_SOFT}`}
          >
            <X size={17} />
          </button>
        </div>

        {detailError && (
          <div className="mt-4">
            <ErrorBox message={detailError} />
          </div>
        )}

        {/* TABS */}
        <div className={`mt-5 flex flex-wrap gap-2 border-b pb-4 ${BORDER}`}>
          {tabs.map((tab) => {
            const Icon = tab.icon;

            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => setActiveTab(tab.label)}
                className={`inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-[11px] font-extrabold transition ${
                  currentTab === tab.label
                    ? "bg-[#FF456C] text-white"
                    : `border hover:border-[#FFB3C2] ${BORDER} ${TEXT_SOFT}`
                }`}
              >
                <Icon size={14} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* OVERVIEW */}
        {currentTab === "Overview" && (
          <div className="mt-5">
            {detailLoading && (
              <p className={`mb-4 flex items-center gap-2 text-xs font-semibold ${TEXT_MUTED}`}>
                <Loader2 size={15} className="animate-spin text-[#FF456C]" />
                Loading overall result...
              </p>
            )}

            <div className="flex flex-wrap items-center gap-5 rounded-2xl bg-[#FFF0F3] p-4 dark:bg-[#38202B]">
              <BandRing score={ringScore} size={110} stroke={9} label={ringLabel} />

              <div>
                <p className={`text-xs ${TEXT_MUTED}`}>
                  {singleSkill ? `${singleSkill.name} band` : "Overall band"}
                </p>
                <p className="mt-1 text-3xl font-black">
                  {ringScore > 0 ? Number(ringScore).toFixed(1) : "—"}
                </p>
                <p className={`mt-1 text-xs ${TEXT_SOFT}`}>Target: {target.toFixed(1)}</p>
              </div>
            </div>

            <h3 className="mt-5 text-sm font-extrabold">
              {singleSkill ? "Module result" : "Skill breakdown"}
            </h3>

            <div
              className={`mt-3 grid grid-cols-1 gap-3 ${singleSkill ? "" : "sm:grid-cols-2"}`}
            >
              {visibleSkillCards.map((skill) => {
                const Icon = skill.icon;
                const key = skill.name.toLowerCase();
                const score = test[key] || 0;

                const rawScore =
                  key === "listening"
                    ? test.listeningRaw
                    : key === "reading"
                      ? test.readingRaw
                      : null;

                return (
                  <div key={skill.name} className={`flex items-center gap-3 rounded-xl border p-3 ${BORDER}`}>
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${skill.bg}`}
                      style={{ color: skill.color }}
                    >
                      <Icon size={19} />
                    </span>

                    <div>
                      <p className={`text-xs ${TEXT_MUTED}`}>{skill.name}</p>
                      <p className="mt-0.5 text-lg font-black">
                        {score > 0
                          ? score.toFixed(1)
                          : rawScore
                            ? `${rawScore.rawScore}/${rawScore.maximumScore}`
                            : "—"}
                      </p>

                      {rawScore && (
                        <p className={`text-[10px] ${TEXT_MUTED}`}>
                          {rawScore.rawScore}/{rawScore.maximumScore} correct · {rawScore.accuracy}% accuracy
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ANSWER REVIEW */}
        {currentTab === "Answer Review" && (
          <div className="mt-5">
            <SectionTitle
              title={
                visibleSkills.includes("Listening") && visibleSkills.includes("Reading")
                  ? "Listening & Reading review"
                  : `${visibleSkills.includes("Listening") ? "Listening" : "Reading"} review`
              }
              subtitle="Compare your answers with the correct ones."
            />
            <AnswerReview review={reviewData} loading={reviewLoading} error={reviewError} />
          </div>
        )}

        {/* WRITING FEEDBACK */}
        {currentTab === "Writing Feedback" && (
          <div className="mt-5">
            <SectionTitle
              title="Writing feedback"
              subtitle="Band score for each criterion, strengths, improvements and a corrected version of your answer."
            />
            <FeedbackSection
              feedback={feedbackData}
              loading={feedbackLoading}
              error={feedbackError}
              section="Writing"
            />
          </div>
        )}

        {/* SPEAKING FEEDBACK */}
        {currentTab === "Speaking Feedback" && (
          <div className="mt-5">
            <SectionTitle
              title="Speaking feedback"
              subtitle="Band score for each criterion, your transcript with highlights and how to sound stronger."
            />
            <FeedbackSection
              feedback={feedbackData}
              loading={feedbackLoading}
              error={feedbackError}
              section="Speaking"
            />
          </div>
        )}

        {/* STATUS */}
        {currentTab === "Status" && (
          <div className="mt-5">
            <SectionTitle
              title="Evaluation status"
              subtitle="Scoring and AI evaluation progress for each module."
            />
            <EvaluationStatus
              status={statusData}
              loading={statusLoading}
              error={statusError}
              isPolling={isPolling}
              visibleSkills={visibleSkills}
            />
          </div>
        )}

        {/* FOOTER */}
        <div className={`mt-6 flex flex-wrap justify-end gap-2 border-t pt-4 ${BORDER}`}>
          <button
            type="button"
            onClick={onClose}
            className={`rounded-xl border px-4 py-2.5 text-xs font-bold transition hover:border-[#FFB3C2] ${BORDER} ${TEXT_SOFT}`}
          >
            Close
          </button>

          {showGoButton && (
            <button
              type="button"
              onClick={() => {
                onClose?.();
                navigate(isPractice ? "/practice" : "/mock-tests");
              }}
              className="flex items-center gap-2 rounded-xl bg-[#FF456C] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#E92E59]"
            >
              {isPractice ? "Go to practice" : "Go to mock tests"}
              <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}