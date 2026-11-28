
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";

import {
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Headphones,
  BookOpen,
  PenLine,
  Mic,
  Clock,
  Flame,
  Target,
  CheckCircle2,
  AlertCircle,
  CalendarDays,
  ChevronDown,
  BarChart3,
  Trophy,
  Activity,
  RefreshCw,
  X,
  FileText,
  Loader2,
  MessageSquareText,
  ClipboardCheck,
  CircleHelp,
} from "lucide-react";

import StudentLayout from "./StudentLayout";
import progressService from "../../services/student/resultService";

// =====================================================
// CONSTANTS
// =====================================================

const TARGET_SCORE = 7.5;

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=1200&q=90";

const skillDefinitions = [
  {
    name: "Listening",
    icon: Headphones,
    color: "#FF456C",
    bg: "bg-[#FFF0F3]",
  },
  {
    name: "Reading",
    icon: BookOpen,
    color: "#873BFA",
    bg: "bg-[#F3EAFF]",
  },
  {
    name: "Writing",
    icon: PenLine,
    color: "#1680E8",
    bg: "bg-[#EAF4FF]",
  },
  {
    name: "Speaking",
    icon: Mic,
    color: "#00A879",
    bg: "bg-[#E5F9F1]",
  },
];

// =====================================================
// GENERAL HELPERS
// =====================================================

const unwrap = (response) => {
  let value = response?.data?.data ?? response?.data ?? response ?? {};

  if (value?.data && !Array.isArray(value.data)) {
    value = value.data;
  }

  return value;
};

const getRows = (payload, keys = []) => {
  for (const key of keys) {
    if (Array.isArray(payload?.[key])) {
      return payload[key];
    }
  }

  return [];
};

const getDate = (date) => {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getBand = (...values) => {
  const value = values.find(
    (item) => item !== undefined && item !== null && item !== ""
  );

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
    totalQuestions: Number.isFinite(totalQuestions)
      ? totalQuestions
      : maximumScore,
    accuracy:
      maximumScore > 0
        ? Math.round((rawScore / maximumScore) * 100)
        : 0,
  };
};

const getOverallScore = (result, snapshot) =>
  getBand(
    result?.overallBand,
    result?.overall?.band,
    snapshot?.overallBand,
    snapshot?.overall?.band
  );

const normalizeResult = (item) => {
  const result = getResultObject(item);
  const snapshot = result?.scoreSnapshot || {};
  const test = item?.test || item?.testVersion?.test || {};

  return {
    id: item?.attemptId || item?.id,
    usageType: item?.usageType,
    name: test?.title || item?.testTitle || "IELTS Test",

    date:
      item?.submittedAt ||
      item?.completedAt ||
      item?.startedAt ||
      result?.completedAt,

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

const formatStatus = (status) =>
  String(status || "UNKNOWN").replaceAll("_", " ");

const getStatusStyle = (status) => {
  const value = String(status || "").toUpperCase();

  if (["COMPLETED", "SUBMITTED", "APPROVED", "SUCCESS"].includes(value)) {
    return "bg-[#DDF8EE] text-[#008A60]";
  }

  if (["FAILED", "REJECTED", "ERROR"].includes(value)) {
    return "bg-[#FFE8EE] text-[#E11D48]";
  }

  if (
    ["PROCESSING", "PENDING", "NEEDS_REVIEW", "IN_PROGRESS"].includes(value)
  ) {
    return "bg-[#FFF4E5] text-[#B7791F]";
  }

  return "bg-[#F4F7FD] text-[#506995] dark:bg-[#30232B] dark:text-[#C1B5C0]";
};

const getQuestionSections = (review) => {
  const source = review?.sections || review?.review || review;

  if (Array.isArray(source)) {
    return source;
  }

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
  section?.questions ||
  section?.items ||
  section?.answers ||
  [];

const getStudentAnswer = (question) =>
  question?.studentAnswer ??
  question?.submittedAnswer ??
  question?.answer ??
  null;

const getCorrectAnswers = (question) => {
  const answers =
    question?.correctAnswers ??
    question?.acceptedAnswers ??
    question?.answerKey?.acceptedAnswers;

  if (answers === undefined || answers === null) return [];

  return Array.isArray(answers) ? answers : [answers];
};

const displayAnswer = (value) => {
  if (value === null || value === undefined || value === "") {
    return "Not answered";
  }

  if (Array.isArray(value)) {
    return value.map(displayAnswer).join(", ");
  }

  if (typeof value === "object") {
    return JSON.stringify(value);
  }

  return String(value);
};

const getFeedbackSubmissions = (feedback, section) => {
  const key = section.toLowerCase();

  const direct =
    feedback?.[key] ||
    feedback?.[`${key}Submissions`] ||
    feedback?.[`${key}Feedback`];

  if (Array.isArray(direct)) return direct;

  if (Array.isArray(direct?.submissions)) return direct.submissions;

  return [];
};

const getEvaluationForSubmission = (submission) => {
  const evaluations = submission?.evaluations || [];

  if (!evaluations.length) return null;

  return (
    evaluations.find((item) => item?.isFinal) ||
    evaluations[0]
  );
};

const getEvaluationBand = (evaluation, field) => {
  if (!evaluation) return "—";

  const value = evaluation[field];

  if (value === undefined || value === null) return "—";

  const number = Number(value);

  return Number.isFinite(number) ? number.toFixed(1) : String(value);
};

// =====================================================
// COMMON PANEL
// =====================================================

function Panel({ children, className = "" }) {
  return (
    <section
      className={`
        min-w-0 rounded-2xl border border-[#E7ECF6]
        bg-white p-4 shadow-[0_3px_14px_rgba(16,38,95,0.035)]
        transition-all duration-200 ease-out
        hover:-translate-y-1 hover:border-[#FF9BAF]
        hover:shadow-[0_12px_28px_rgba(16,38,95,0.10)]
        dark:border-[#49333D] dark:bg-[#211e27]
        dark:hover:border-[#71404D] sm:p-5
        ${className}
      `}
    >
      {children}
    </section>
  );
}

// =====================================================
// SECTION TITLE
// =====================================================

function SectionTitle({ title, subtitle, action }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-base font-black text-[#10265F] dark:text-[#FFF8FA]">
          {title}
        </h2>

        {subtitle && (
          <p className="mt-1 text-xs leading-5 text-[#71809D] dark:text-[#BDB0BC]">
            {subtitle}
          </p>
        )}
      </div>

      {action}
    </div>
  );
}

// =====================================================
// BAND RING
// =====================================================

function BandRing({
  score = 0,
  size = 160,
  stroke = 11,
  label = "Current Score",
}) {
  const radius = (100 - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(Math.max(score / 9, 0), 1);
  const dash = circumference * progress;

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      aria-label={`${label}: IELTS band ${score} out of 9`}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="#E9EDF7"
          strokeWidth={stroke}
          className="dark:stroke-[#49333D]"
        />

        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="#FF456C"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          className="transition-all duration-500"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-black tracking-tight text-[#10265F] dark:text-[#FFF8FA]">
          {score > 0 ? score.toFixed(1) : "—"}
        </span>

        <span className="mt-1 text-center text-[10px] text-[#71809D] dark:text-[#BDB0BC]">
          {label}
        </span>
      </div>
    </div>
  );
}

// =====================================================
// BAND BADGE
// =====================================================

function BandBadge({ score }) {
  let style = "bg-[#FFF0E1] text-[#D97706]";

  if (score >= 6.5) {
    style = "bg-[#DDF8EE] text-[#008A60]";
  } else if (score >= 6) {
    style = "bg-[#E5F0FF] text-[#2466C2]";
  } else if (score < 5.5) {
    style = "bg-[#FFE8EE] text-[#E11D48]";
  }

  return (
    <span
      className={`inline-flex min-w-10 justify-center rounded-lg px-2 py-1 text-[11px] font-extrabold ${style}`}
    >
      {score > 0 ? Number(score).toFixed(1) : "—"}
    </span>
  );
}

// =====================================================
// STATUS BADGE
// =====================================================

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-extrabold ${getStatusStyle(status)}`}
    >
      {formatStatus(status)}
    </span>
  );
}

// =====================================================
// LOADING STATE
// =====================================================

function LoadingState() {
  return (
    <div className="flex min-h-[180px] flex-col items-center justify-center gap-3">
      <Loader2 className="animate-spin text-[#FF456C]" size={30} />

      <p className="text-xs font-semibold text-[#71809D] dark:text-[#BDB0BC]">
        Loading your progress...
      </p>
    </div>
  );
}

// =====================================================
// EMPTY STATE
// =====================================================

function EmptyState({ title, description, action }) {
  return (
    <div className="flex min-h-[180px] flex-col items-center justify-center px-4 py-8 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF0F3] text-[#FF456C] dark:bg-[#49232F]">
        <FileText size={22} />
      </span>

      <h3 className="mt-3 text-sm font-extrabold text-[#10265F] dark:text-white">
        {title}
      </h3>

      <p className="mt-1 max-w-sm text-xs leading-5 text-[#71809D] dark:text-[#BDB0BC]">
        {description}
      </p>

      {action}
    </div>
  );
}

// =====================================================
// ANSWER REVIEW
// =====================================================

function AnswerReview({ review, loading, error }) {
  if (loading) {
    return <LoadingState />;
  }

  if (error) {
    return (
      <div className="rounded-xl bg-[#FFF0F3] p-4 text-xs text-[#C12B4C] dark:bg-[#30232B] dark:text-[#FF9BAF]">
        {error}
      </div>
    );
  }

  const sections = getQuestionSections(review);

  if (!sections.length) {
    return (
      <EmptyState
        title="No answer review available"
        description="Objective answer review will appear here when the submitted attempt contains reviewable questions."
      />
    );
  }

  return (
    <div className="space-y-5">
      {sections.map((section, sectionIndex) => {
        const questions = getSectionQuestions(section);

        return (
          <div
            key={section?.section || section?.name || sectionIndex}
            className="space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-black text-[#10265F] dark:text-white">
                {formatStatus(section?.section || section?.name || "Section")}
              </h3>

              <span className="text-[11px] text-[#71809D] dark:text-[#BDB0BC]">
                {questions.length} questions
              </span>
            </div>

            {questions.length === 0 ? (
              <p className="rounded-xl bg-[#F4F7FD] p-3 text-xs text-[#71809D] dark:bg-[#30232B] dark:text-[#BDB0BC]">
                No questions available in this section.
              </p>
            ) : (
              questions.map((question, questionIndex) => {
                const studentAnswer = getStudentAnswer(question);
                const correctAnswers = getCorrectAnswers(question);
                const isCorrect = question?.isCorrect;
                const hasEvaluation =
                  isCorrect !== undefined && isCorrect !== null;

                return (
                  <div
                    key={question?.questionId || question?.id || questionIndex}
                    className="rounded-xl border border-[#E7ECF6] p-4 dark:border-[#49333D]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-black">
                        Question {question?.questionNumber || questionIndex + 1}
                      </p>

                      {hasEvaluation ? (
                        <StatusBadge
                          status={isCorrect ? "COMPLETED" : "FAILED"}
                        />
                      ) : (
                        <StatusBadge status="PENDING" />
                      )}
                    </div>

                    {question?.questionGroup?.title && (
                      <p className="mt-2 text-[11px] font-bold text-[#873BFA]">
                        {question.questionGroup.title}
                      </p>
                    )}

                    {question?.questionGroup?.passage && (
                      <div className="mt-2 rounded-lg bg-[#F4F7FD] p-3 text-xs leading-6 text-[#506995] dark:bg-[#30232B] dark:text-[#C1B5C0]">
                        {displayAnswer(question.questionGroup.passage)}
                      </div>
                    )}

                    <div className="mt-3 text-xs leading-6 text-[#506995] dark:text-[#C1B5C0]">
                      {question?.content?.question ||
                        question?.content?.text ||
                        question?.content?.prompt ||
                        (typeof question?.content === "string"
                          ? question.content
                          : "Question content")}
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div className="rounded-lg bg-[#F4F7FD] p-3 dark:bg-[#30232B]">
                        <p className="text-[10px] font-extrabold uppercase text-[#71809D] dark:text-[#BDB0BC]">
                          Your answer
                        </p>

                        <p className="mt-1 break-words text-xs font-semibold">
                          {displayAnswer(studentAnswer)}
                        </p>
                      </div>

                      <div className="rounded-lg bg-[#E5F9F1] p-3 dark:bg-[#203C34]">
                        <p className="text-[10px] font-extrabold uppercase text-[#008A60]">
                          Correct answer
                        </p>

                        <p className="mt-1 break-words text-xs font-semibold text-[#006B4A] dark:text-[#9DE8C9]">
                          {correctAnswers.length
                            ? displayAnswer(correctAnswers)
                            : "Not available"}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#71809D] dark:text-[#BDB0BC]">
                      <span>
                        Marks: {question?.awardedMarks ?? "—"} /{" "}
                        {question?.maximumMarks ?? question?.marks ?? "—"}
                      </span>

                      {question?.markingAvailable === false && (
                        <span>Marking unavailable</span>
                      )}
                    </div>

                    {question?.explanation && (
                      <div className="mt-3 rounded-lg border border-[#E7ECF6] p-3 dark:border-[#49333D]">
                        <p className="flex items-center gap-2 text-[11px] font-extrabold">
                          <MessageSquareText size={14} className="text-[#873BFA]" />
                          Explanation
                        </p>

                        <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-[#506995] dark:text-[#C1B5C0]">
                          {displayAnswer(question.explanation)}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        );
      })}
    </div>
  );
}

// =====================================================
// AI FEEDBACK
// =====================================================

function EvaluationCard({ evaluation, submission, section, index }) {
  const isWriting = section === "Writing";

  const criteria = isWriting
    ? [
        ["Task Response", "taskResponseBand"],
        ["Coherence & Cohesion", "coherenceBand"],
        ["Lexical Resource", "lexicalBand"],
        ["Grammar", "grammarBand"],
      ]
    : [
        ["Fluency & Coherence", "fluencyBand"],
        ["Lexical Resource", "lexicalBand"],
        ["Grammar", "grammarBand"],
        ["Pronunciation", "pronunciationBand"],
      ];

  const overallBand = getEvaluationBand(evaluation, "overallBand");

  return (
    <div
      key={evaluation?.id || index}
      className="rounded-xl border border-[#E7ECF6] p-4 dark:border-[#49333D]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-black">
            {isWriting
              ? `Writing Task ${submission?.taskNumber || index + 1}`
              : `Speaking Part ${submission?.partNumber || index + 1}`}
          </h4>

          <p className="mt-1 text-[10px] text-[#71809D] dark:text-[#BDB0BC]">
            Evaluated: {getDate(evaluation?.evaluatedAt || evaluation?.createdAt)}
          </p>
        </div>

        <div className="text-right">
          <p className="text-[10px] text-[#71809D] dark:text-[#BDB0BC]">
            Overall band
          </p>

          <p className="text-2xl font-black text-[#FF456C]">
            {overallBand}
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        {criteria.map(([label, field]) => (
          <div
            key={field}
            className="rounded-lg bg-[#F4F7FD] p-3 dark:bg-[#30232B]"
          >
            <p className="text-[10px] text-[#71809D] dark:text-[#BDB0BC]">
              {label}
            </p>

            <p className="mt-1 text-lg font-black">
              {getEvaluationBand(evaluation, field)}
            </p>
          </div>
        ))}
      </div>

      {isWriting && submission?.responseText && (
        <div className="mt-4">
          <p className="text-[11px] font-extrabold">Your submitted response</p>

          <div className="mt-2 max-h-52 overflow-y-auto whitespace-pre-wrap rounded-lg bg-[#F4F7FD] p-3 text-xs leading-6 text-[#506995] dark:bg-[#30232B] dark:text-[#C1B5C0]">
            {submission.responseText}
          </div>

          {submission?.wordCount !== undefined && (
            <p className="mt-1 text-[10px] text-[#71809D] dark:text-[#BDB0BC]">
              Word count: {submission.wordCount}
            </p>
          )}
        </div>
      )}

      {isWriting && submission?.taskResponse && (
        <div className="mt-4 rounded-lg bg-[#F4F7FD] p-3 dark:bg-[#30232B]">
          <p className="text-[11px] font-extrabold">Task response</p>
          <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-[#506995] dark:text-[#C1B5C0]">
            {displayAnswer(submission.taskResponse)}
          </p>
        </div>
      )}

      {!isWriting && submission?.transcript && (
        <div className="mt-4">
          <p className="text-[11px] font-extrabold">Transcript</p>

          <div className="mt-2 max-h-52 overflow-y-auto whitespace-pre-wrap rounded-lg bg-[#F4F7FD] p-3 text-xs leading-6 text-[#506995] dark:bg-[#30232B] dark:text-[#C1B5C0]">
            {submission.transcript}
          </div>
        </div>
      )}

      {evaluation?.feedback && (
        <div className="mt-4 rounded-lg border border-[#E7ECF6] p-3 dark:border-[#49333D]">
          <p className="flex items-center gap-2 text-[11px] font-extrabold">
            <MessageSquareText size={14} className="text-[#1680E8]" />
            AI Feedback
          </p>

          <div className="mt-2 whitespace-pre-wrap text-xs leading-6 text-[#506995] dark:text-[#C1B5C0]">
            {typeof evaluation.feedback === "string"
              ? evaluation.feedback
              : displayAnswer(evaluation.feedback)}
          </div>
        </div>
      )}

      {evaluation?.transcriptHighlights && (
        <div className="mt-3 rounded-lg bg-[#F4F7FD] p-3 dark:bg-[#30232B]">
          <p className="text-[11px] font-extrabold">Transcript highlights</p>
          <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-[#506995] dark:text-[#C1B5C0]">
            {displayAnswer(evaluation.transcriptHighlights)}
          </p>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <StatusBadge status={evaluation?.status || "PENDING"} />

        {evaluation?.isFinal && (
          <span className="rounded-full bg-[#DDF8EE] px-2.5 py-1 text-[10px] font-extrabold text-[#008A60]">
            Final evaluation
          </span>
        )}
      </div>
    </div>
  );
}

function FeedbackSection({ feedback, loading, error, section }) {
  if (loading) return <LoadingState />;

  if (error) {
    return (
      <div className="rounded-xl bg-[#FFF0F3] p-4 text-xs text-[#C12B4C] dark:bg-[#30232B] dark:text-[#FF9BAF]">
        {error}
      </div>
    );
  }

  const submissions = getFeedbackSubmissions(feedback, section);

  if (!submissions.length) {
    return (
      <EmptyState
        title={`No ${section.toLowerCase()} submission found`}
        description="Submitted responses and their AI evaluation details will appear here."
      />
    );
  }

  return (
    <div className="space-y-4">
      {submissions.map((submission, index) => {
        const evaluation = getEvaluationForSubmission(submission);

        return (
          <div
            key={submission?.id || index}
            className="space-y-3"
          >
            {!evaluation ? (
              <div className="rounded-xl border border-[#E7ECF6] p-4 dark:border-[#49333D]">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-black">
                    {section === "Writing"
                      ? `Writing Task ${submission?.taskNumber || index + 1}`
                      : `Speaking Part ${submission?.partNumber || index + 1}`}
                  </p>

                  <StatusBadge status="PENDING" />
                </div>

                <p className="mt-2 text-xs text-[#71809D] dark:text-[#BDB0BC]">
                  Your submission is available, but an evaluation has not been recorded yet.
                </p>
              </div>
            ) : (
              <EvaluationCard
                evaluation={evaluation}
                submission={submission}
                section={section}
                index={index}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

// =====================================================
// EVALUATION STATUS
// =====================================================

function EvaluationStatus({ status, loading, error }) {
  if (loading) return <LoadingState />;

  if (error) {
    return (
      <div className="rounded-xl bg-[#FFF0F3] p-4 text-xs text-[#C12B4C] dark:bg-[#30232B] dark:text-[#FF9BAF]">
        {error}
      </div>
    );
  }

  if (!status) {
    return (
      <EmptyState
        title="Evaluation status unavailable"
        description="Status information could not be loaded for this attempt."
      />
    );
  }

  const sections =
    status?.sections ||
    status?.evaluationStatus ||
    status?.statuses ||
    {};

  const entries = Array.isArray(sections)
    ? sections.map((item) => [
        item?.section || item?.module || item?.name || "Section",
        item?.status || item?.evaluationStatus || "UNKNOWN",
      ])
    : Object.entries(sections);

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-[#F4F7FD] p-4 dark:bg-[#30232B]">
        <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#71809D] dark:text-[#BDB0BC]">
          Overall evaluation
        </p>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <p className="text-lg font-black">
            {formatStatus(status?.overallStatus || status?.status || "UNKNOWN")}
          </p>

          <StatusBadge
            status={status?.overallStatus || status?.status}
          />
        </div>
      </div>

      {entries.length > 0 ? (
        <div className="space-y-2">
          {entries.map(([section, value]) => {
            const sectionStatus =
              typeof value === "object"
                ? value?.status || value?.evaluationStatus
                : value;

            return (
              <div
                key={section}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E7ECF6] p-4 dark:border-[#49333D]"
              >
                <div className="flex items-center gap-3">
                  {section.toUpperCase().includes("LISTENING") ? (
                    <Headphones size={18} className="text-[#FF456C]" />
                  ) : section.toUpperCase().includes("READING") ? (
                    <BookOpen size={18} className="text-[#873BFA]" />
                  ) : section.toUpperCase().includes("WRITING") ? (
                    <PenLine size={18} className="text-[#1680E8]" />
                  ) : (
                    <Mic size={18} className="text-[#00A879]" />
                  )}

                  <p className="text-xs font-extrabold">
                    {formatStatus(section)}
                  </p>
                </div>

                <StatusBadge status={sectionStatus} />
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-xs leading-5 text-[#71809D] dark:text-[#BDB0BC]">
          No individual section statuses were returned by the server.
        </p>
      )}
    </div>
  );
}

// =====================================================
// MAIN COMPONENT
// =====================================================

export default function MyProgressPage() {
  const navigate = useNavigate();

  const [period, setPeriod] = useState("Overview");
  const [testFilter, setTestFilter] = useState("All tests");
  const [selectedTest, setSelectedTest] = useState(null);
  const [activeHistoryTab, setActiveHistoryTab] = useState("Mock tests");

  const [tests, setTests] = useState([]);
  const [practiceHistory, setPracticeHistory] = useState([]);
  const [mockHistory, setMockHistory] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  // Detail API states

  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [activeDetailTab, setActiveDetailTab] = useState("Overview");

  const [reviewData, setReviewData] = useState(null);
  const [feedbackData, setFeedbackData] = useState(null);
  const [statusData, setStatusData] = useState(null);

  const [reviewLoading, setReviewLoading] = useState(false);
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);

  const [reviewError, setReviewError] = useState("");
  const [feedbackError, setFeedbackError] = useState("");
  const [statusError, setStatusError] = useState("");

  // =====================================================
  // LOAD PROGRESS
  // =====================================================

  const loadProgress = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const response = await progressService.getResults(1, 10);
      const payload = unwrap(response);

      const rows = getRows(payload, ["results", "items"]);

      const validRows = rows.filter(
        (item) => item?.attemptId || item?.id
      );

      const mockRows = validRows.filter(
        (item) => item?.usageType === "FULL_MOCK"
      );

      const practiceRows = validRows.filter(
        (item) => item?.usageType === "PRACTICE"
      );

      setTests(
        mockRows.map(normalizeResult).filter((item) => item.id)
      );

      setMockHistory(mockRows);
      setPracticeHistory(practiceRows);
    } catch (err) {
      setTests([]);
      setMockHistory([]);
      setPracticeHistory([]);

      setError(
        err?.response?.data?.message ||
        err?.message ||
        "Unable to load progress."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadProgress();
  }, [loadProgress]);

  // =====================================================
  // RESET DETAIL DATA
  // =====================================================

  const resetDetailData = () => {
    setReviewData(null);
    setFeedbackData(null);
    setStatusData(null);

    setReviewError("");
    setFeedbackError("");
    setStatusError("");

    setDetailError("");
    setActiveDetailTab("Overview");
  };

  // =====================================================
  // LOAD RESULT DETAILS + REVIEW + FEEDBACK + STATUS
  // =====================================================

  const handleViewTest = async (test) => {
    if (!test?.id) return;

    setSelectedTest(test);
    resetDetailData();

    setDetailLoading(true);
    setReviewLoading(true);
    setFeedbackLoading(true);
    setStatusLoading(true);

    const attemptId = test.id;

    // Overall result

    const resultPromise = progressService
      .getResultByAttemptId(attemptId)
      .then((response) => {
        const payload = unwrap(response);
        const normalized = normalizeResult(payload);

        setSelectedTest((current) => {
          if (!current || current.id !== attemptId) return current;

          return {
            ...current,
            ...normalized,
            detail: payload,
          };
        });
      })
      .catch((err) => {
        setDetailError(
          err?.response?.data?.message ||
          err?.message ||
          "Unable to load overall result."
        );
      })
      .finally(() => {
        setDetailLoading(false);
      });

    // Objective answer review

    const reviewPromise = progressService
      .getAttemptReview(attemptId)
      .then((response) => {
        setReviewData(unwrap(response));
      })
      .catch((err) => {
        setReviewError(
          err?.response?.data?.message ||
          err?.message ||
          "Unable to load answer review."
        );
      })
      .finally(() => {
        setReviewLoading(false);
      });

    // Writing and Speaking feedback

    const feedbackPromise = progressService
      .getAttemptFeedback(attemptId)
      .then((response) => {
        setFeedbackData(unwrap(response));
      })
      .catch((err) => {
        setFeedbackError(
          err?.response?.data?.message ||
          err?.message ||
          "Unable to load AI feedback."
        );
      })
      .finally(() => {
        setFeedbackLoading(false);
      });

    // Evaluation status

    const statusPromise = progressService
      .getAttemptStatus(attemptId)
      .then((response) => {
        setStatusData(unwrap(response));
      })
      .catch((err) => {
        setStatusError(
          err?.response?.data?.message ||
          err?.message ||
          "Unable to load evaluation status."
        );
      })
      .finally(() => {
        setStatusLoading(false);
      });

    await Promise.allSettled([
      resultPromise,
      reviewPromise,
      feedbackPromise,
      statusPromise,
    ]);
  };

  const closeDetails = () => {
    setSelectedTest(null);
    resetDetailData();
  };

  // =====================================================
  // FILTER TESTS
  // =====================================================

  const filteredTests = useMemo(() => {
    const rows = [...tests];

    if (testFilter === "Highest score") {
      rows.sort((a, b) => b.band - a.band);
    } else if (testFilter === "Oldest first") {
      rows.sort(
        (a, b) =>
          new Date(a.date || 0).getTime() -
          new Date(b.date || 0).getTime()
      );
    } else {
      rows.sort(
        (a, b) =>
          new Date(b.date || 0).getTime() -
          new Date(a.date || 0).getTime()
      );
    }

    return rows;
  }, [tests, testFilter]);

  // =====================================================
  // LATEST SCORE
  // =====================================================

  const latestTest = useMemo(() => {
    return [...tests].sort(
      (a, b) =>
        new Date(b.date || 0).getTime() -
        new Date(a.date || 0).getTime()
    )[0];
  }, [tests]);

  const overallScore = latestTest?.band || 0;

  const scoreDifference = Math.max(
    TARGET_SCORE - overallScore,
    0
  );

  // =====================================================
  // SKILL BREAKDOWN
  // =====================================================

  const skills = useMemo(() => {
    const sorted = [...tests].sort(
      (a, b) =>
        new Date(a.date || 0).getTime() -
        new Date(b.date || 0).getTime()
    );

    const previousTest =
      sorted.length > 1
        ? sorted[sorted.length - 2]
        : null;

    return skillDefinitions.map((skill) => {
      const key = skill.name.toLowerCase();

      return {
        ...skill,
        score: latestTest?.[key] || 0,
        previous: previousTest?.[key] || 0,
      };
    });
  }, [latestTest, tests]);

  // =====================================================
  // HISTORY COUNTS
  // =====================================================

  const completedMocks = mockHistory.filter((item) =>
    ["SUBMITTED", "AUTO_SUBMITTED"].includes(
      String(item?.status || "").toUpperCase()
    )
  );

  const completedPractice = practiceHistory.filter((item) =>
    ["SUBMITTED", "AUTO_SUBMITTED"].includes(
      String(item?.status || "").toUpperCase()
    )
  );

  const scoredTests = tests.filter((test) => test.band > 0);

  const averageBand = scoredTests.length
    ? (
        scoredTests.reduce((sum, test) => sum + test.band, 0) /
        scoredTests.length
      ).toFixed(1)
    : "—";

  // =====================================================
  // PERIOD DESCRIPTION
  // =====================================================

  const periodDescription =
    period === "Last 7 days"
      ? "Your progress over the last 7 days"
      : period === "Last 30 days"
        ? "Your progress over the last 30 days"
        : period === "Last 3 months"
          ? "Your progress over the last 3 months"
          : "Your overall IELTS performance";

  // =====================================================
  // HISTORY TAB
  // =====================================================

  const activeHistory =
    activeHistoryTab === "Mock tests"
      ? mockHistory
      : practiceHistory;

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <StudentLayout>
      <div className="progress-page mx-auto w-full max-w-[1800px] min-w-0 space-y-5 px-3 pb-8 text-[#10265F] sm:px-5 lg:px-6 dark:text-[#FFF8FA]">
        <style>{`
          html.dark .progress-page {
            color: #FFF8FA !important;
          }

          html.dark .progress-page [class*="bg-white"] {
            background-color: #211e27 !important;
          }

          html.dark .progress-page [class*="text-[#10265F]"],
          html.dark .progress-page [class*="text-[#506995]"] {
            color: #FFF8FA !important;
          }

          html.dark .progress-page [class*="text-[#71809D]"],
          html.dark .progress-page [class*="text-[#9AA8C2]"] {
            color: #BDB0BC !important;
          }

          html.dark .progress-page [class*="border-[#E7ECF6]"],
          html.dark .progress-page [class*="border-[#EDF0F8]"],
          html.dark .progress-page [class*="border-[#E2E8F5]"] {
            border-color: #49333D !important;
          }

          html.dark .progress-page .progress-hero {
            background: linear-gradient(
              110deg,
              #211B22,
              #292029 65%,
              #30232B
            ) !important;
          }

          html.dark .progress-page select {
            background-color: #30232B !important;
            color: #FFF8FA !important;
            border-color: #49333D !important;
          }

          html.dark .progress-page option {
            background: #211e27;
            color: #FFF8FA;
          }

          html.dark .progress-modal-content {
            background-color: #211e27 !important;
            color: #FFF8FA !important;
            border: 1px solid #49333D;
          }

          @media (prefers-reduced-motion: reduce) {
            .progress-page *,
            .progress-page *::before,
            .progress-page *::after {
              transition-duration: 0.01ms !important;
              animation-duration: 0.01ms !important;
            }
          }
        `}</style>

        {/* HERO */}

        <section className="progress-hero relative grid min-h-[150px] overflow-hidden rounded-2xl border border-[#E7ECF6] bg-gradient-to-r from-white via-[#F5F7FF] to-[#FFF0F4] dark:border-[#49333D] dark:from-[#211B22] dark:via-[#292029] dark:to-[#30232B] lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="relative z-10 p-5 sm:p-6">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#FF456C]">
              My progress
            </p>

            <h1 className="mt-2 text-2xl font-black leading-tight tracking-tight sm:text-4xl">
              Track your IELTS{" "}
              <span className="text-[#FF456C]">journey.</span>
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-[#506995] dark:text-[#C1B5C0]">
              See your performance, identify strengths and weaknesses,
              and keep improving.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {[
                "Overview",
                "Last 7 days",
                "Last 30 days",
                "Last 3 months",
              ].map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setPeriod(item)}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    period === item
                      ? "border-[#FF456C] bg-[#FF456C] text-white"
                      : "border-[#E2E8F5] bg-white/90 text-[#506995] hover:border-[#FF9BAF] dark:border-[#49333D] dark:bg-[#30232B] dark:text-[#C1B5C0]"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="relative hidden min-h-[150px] lg:block">
            <img
              src={HERO_IMAGE}
              alt="Books and study materials"
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover"
            />

            <div className="absolute inset-0 bg-gradient-to-r from-[#F5F7FF] via-[#F5F7FF]/20 to-transparent dark:from-[#211B22] dark:via-[#211B22]/30" />
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#71809D] dark:text-[#BDB0BC]">
            {periodDescription}
          </p>

          <button
            type="button"
            onClick={() => loadProgress(true)}
            disabled={loading || refreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E2E8F5] bg-white px-3 py-2 text-xs font-bold text-[#506995] transition hover:border-[#FF9BAF] hover:text-[#FF456C] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#49333D] dark:bg-[#211e27] dark:text-[#FFF8FA]"
          >
            <RefreshCw
              size={14}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* ERROR */}

        {error && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FFC7D2] bg-[#FFF0F3] px-4 py-3 text-xs text-[#C12B4C] dark:border-[#71404D] dark:bg-[#30232B] dark:text-[#FF9BAF]">
            <div className="flex items-center gap-2">
              <AlertCircle size={17} />
              {error}
            </div>

            <button
              type="button"
              onClick={() => loadProgress(true)}
              className="font-extrabold underline"
            >
              Try again
            </button>
          </div>
        )}

        {/* SCORE OVERVIEW */}

        {loading ? (
          <Panel>
            <LoadingState />
          </Panel>
        ) : (
          <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-[1.05fr_1fr_1fr]">
            <Panel>
              <SectionTitle
                title="Overall Band Score"
                subtitle="Your latest mock test performance"
              />

              <div className="flex flex-wrap items-center justify-center gap-5 sm:justify-start">
                <BandRing score={overallScore} size={150} />

                <div className="min-w-[145px] flex-1">
                  <p className="text-xs font-bold text-[#506995] dark:text-[#C1B5C0]">
                    Target Band Score
                  </p>

                  <p className="mt-1 text-3xl font-black">
                    {TARGET_SCORE.toFixed(1)}
                  </p>

                  <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#E9EDF7] dark:bg-[#49333D]">
                    <div
                      className="h-full rounded-full bg-[#FF456C] transition-all duration-500"
                      style={{
                        width: `${Math.min(
                          (overallScore / TARGET_SCORE) * 100,
                          100
                        )}%`,
                      }}
                    />
                  </div>

                  <p className="mt-2 text-xs leading-5 text-[#71809D] dark:text-[#BDB0BC]">
                    {overallScore
                      ? `You are ${scoreDifference.toFixed(1)} band away from your target.`
                      : "Complete a mock test to see your progress."}
                  </p>

                  {latestTest && (
                    <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#DDF8EE] px-2.5 py-1.5 text-[11px] font-extrabold text-[#008A60]">
                      <TrendingUp size={13} />
                      Latest result
                    </div>
                  )}
                </div>
              </div>

              {latestTest && (
                <div className="mt-4 flex items-center gap-2 border-t border-[#EDF0F8] pt-3 text-xs text-[#71809D] dark:border-[#49333D] dark:text-[#BDB0BC]">
                  <CalendarDays size={14} />
                  Last test: {getDate(latestTest.date)}
                </div>
              )}
            </Panel>

            <Panel>
              <SectionTitle
                title="Skill Performance"
                subtitle="Your latest skill-wise band scores"
              />

              <div className="space-y-4">
                {skills.map((skill) => {
                  const Icon = skill.icon;
                  const difference = skill.score - skill.previous;

                  return (
                    <div
                      key={skill.name}
                      className="flex items-center gap-3"
                    >
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${skill.bg}`}
                        style={{ color: skill.color }}
                      >
                        <Icon size={19} />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="mb-1 flex items-center justify-between gap-2">
                          <span className="text-xs font-bold">
                            {skill.name}
                          </span>

                          <span className="text-sm font-black">
                            {skill.score ? skill.score.toFixed(1) : "—"}
                          </span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-[#EDF0F8] dark:bg-[#49333D]">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${(skill.score / 9) * 100}%`,
                              backgroundColor: skill.color,
                            }}
                          />
                        </div>

                        {skill.score > 0 && skill.previous > 0 && (
                          <p className="mt-1 flex items-center gap-1 text-[10px] text-[#71809D] dark:text-[#BDB0BC]">
                            {difference >= 0 ? (
                              <TrendingUp size={11} className="text-[#00A879]" />
                            ) : (
                              <TrendingDown size={11} className="text-[#E11D48]" />
                            )}

                            {difference > 0 ? "+" : ""}
                            {difference.toFixed(1)} from previous test
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Panel>

            <Panel>
              <SectionTitle
                title="Your Statistics"
                subtitle="Based on your available test records"
              />

              <div className="grid grid-cols-2 gap-3">
                {[
                  {
                    label: "Scored tests",
                    value: tests.length,
                    icon: BarChart3,
                    bg: "bg-[#FFF0F3]",
                    color: "#FF456C",
                  },
                  {
                    label: "Average band",
                    value: averageBand,
                    icon: Activity,
                    bg: "bg-[#F3EAFF]",
                    color: "#873BFA",
                  },
                  {
                    label: "Completed mocks",
                    value: completedMocks.length,
                    icon: FileText,
                    bg: "bg-[#EAF4FF]",
                    color: "#1680E8",
                  },
                  {
                    label: "Completed practice",
                    value: completedPractice.length,
                    icon: CheckCircle2,
                    bg: "bg-[#E5F9F1]",
                    color: "#00A879",
                  },
                ].map((item) => {
                  const Icon = item.icon;

                  return (
                    <div
                      key={item.label}
                      className="rounded-xl bg-[#F4F7FD] p-3 dark:bg-[#30232B]"
                    >
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-xl bg-white dark:bg-[#211e27]`}
                        style={{ color: item.color }}
                      >
                        <Icon size={18} />
                      </span>

                      <p className="mt-3 text-xl font-black">
                        {item.value}
                      </p>

                      <p className="mt-1 text-[10px] font-semibold text-[#71809D] dark:text-[#BDB0BC]">
                        {item.label}
                      </p>
                    </div>
                  );
                })}
              </div>
            </Panel>
          </div>
        )}

        {/* LEARNING HISTORY */}

        <Panel>
          <SectionTitle
            title="Learning History"
            subtitle="Your mock test and practice activity"
          />

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {["Mock tests", "Practice"].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveHistoryTab(tab)}
                  className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                    activeHistoryTab === tab
                      ? "bg-[#FF456C] text-white"
                      : "border border-[#E2E8F5] text-[#506995] hover:border-[#FF9BAF] dark:border-[#49333D] dark:text-[#C1B5C0]"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <span className="text-xs font-bold text-[#71809D] dark:text-[#BDB0BC]">
              {activeHistory.length} records
            </span>
          </div>

          {loading ? (
            <LoadingState />
          ) : activeHistory.length === 0 ? (
            <EmptyState
              title={`No ${activeHistoryTab.toLowerCase()} history`}
              description="Your completed activities will appear here once you start practising."
              action={
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      activeHistoryTab === "Mock tests"
                        ? "/mock-tests"
                        : "/practice"
                    )
                  }
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#FF456C] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#E81745]"
                >
                  Start practising <ArrowRight size={14} />
                </button>
              }
            />
          ) : (
            <div className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {activeHistory.map((item, index) => {
                const title =
                  item?.test?.title ||
                  item?.testTitle ||
                  (activeHistoryTab === "Mock tests"
                    ? "IELTS Mock Test"
                    : "IELTS Practice");

                const date =
                  item?.submittedAt ||
                  item?.completedAt ||
                  item?.startedAt;

                const status = item?.status || "UNKNOWN";
                const result = getResultObject(item);
                const snapshot = result?.scoreSnapshot || {};

                return (
                  <div
                    key={item?.attemptId || item?.id || index}
                    className="rounded-xl border border-[#E7ECF6] p-4 transition-all duration-200 hover:-translate-y-1 hover:border-[#FF9BAF] hover:shadow-lg dark:border-[#49333D]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF0F3] text-[#FF456C] dark:bg-[#49232F]">
                        {activeHistoryTab === "Mock tests" ? (
                          <Trophy size={19} />
                        ) : (
                          <BookOpen size={19} />
                        )}
                      </span>

                      <StatusBadge status={status} />
                    </div>

                    <h3 className="mt-3 line-clamp-2 text-sm font-extrabold text-[#10265F] dark:text-white">
                      {title}
                    </h3>

                    <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-[#71809D] dark:text-[#BDB0BC]">
                      <span className="flex items-center gap-1">
                        <CalendarDays size={13} />
                        {getDate(date)}
                      </span>

                      <span className="flex items-center gap-1">
                        <Clock size={13} />
                        {formatStatus(status)}
                      </span>
                    </div>

                    {activeHistoryTab === "Practice" && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {["Listening", "Reading"].map((skill) => {
                          const score = getRawSectionScore(
                            result,
                            snapshot,
                            skill
                          );

                          if (!score) return null;

                          return (
                            <span
                              key={skill}
                              className="rounded-lg bg-[#F4F7FD] px-2.5 py-1.5 text-[10px] font-bold text-[#506995] dark:bg-[#30232B] dark:text-[#C1B5C0]"
                            >
                              {skill}: {score.rawScore}/{score.maximumScore} ({score.accuracy}%)
                            </span>
                          );
                        })}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => handleViewTest(normalizeResult(item))}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-[#FF9BAF] px-3 py-2 text-[11px] font-bold text-[#FF456C] transition hover:bg-[#FFF0F3] dark:border-[#71404D] dark:hover:bg-[#30232B]"
                    >
                      View result details <ArrowRight size={13} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>

        {/* MOCK TEST RESULTS TABLE */}

        <Panel>
          <SectionTitle
            title="Mock Test Results"
            subtitle="Your scored mock tests and skill-wise performance"
          />

          <div className="mb-3 flex justify-end">
            <div className="relative">
              <select
                value={testFilter}
                onChange={(event) => setTestFilter(event.target.value)}
                className="appearance-none rounded-lg border border-[#E2E8F5] bg-white py-2 pl-3 pr-8 text-[11px] font-bold outline-none focus:border-[#FF8199] dark:border-[#49333D] dark:bg-[#30232B] dark:text-[#FFF8FA]"
              >
                <option>All tests</option>
                <option>Highest score</option>
                <option>Oldest first</option>
              </select>

              <ChevronDown
                size={13}
                className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2"
              />
            </div>
          </div>

          {loading ? (
            <LoadingState />
          ) : filteredTests.length === 0 ? (
            <EmptyState
              title="No completed mock test results"
              description="Complete a full mock test to see your overall band and individual skill scores."
              action={
                <button
                  type="button"
                  onClick={() => navigate("/mock-tests")}
                  className="mt-4 rounded-xl bg-[#FF456C] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#E81745]"
                >
                  Explore mock tests
                </button>
              }
            />
          ) : (
            <div className="w-full overflow-x-auto rounded-xl">
              <table className="w-full min-w-[620px] border-collapse text-left">
                <thead>
                  <tr className="bg-[#F4F7FD] text-[11px] text-[#506995] dark:bg-[#30232B] dark:text-[#C1B5C0]">
                    <th className="rounded-l-lg px-3 py-3 font-extrabold">
                      Test name
                    </th>
                    <th className="px-3 py-3 font-extrabold">Date</th>
                    <th className="px-3 py-3 font-extrabold">Overall band</th>
                    <th className="px-3 py-3 font-extrabold">Skills</th>
                    <th className="rounded-r-lg px-3 py-3 font-extrabold">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredTests.map((test) => (
                    <tr
                      key={test.id}
                      className="border-b border-[#EDF0F8] text-xs last:border-b-0 dark:border-[#49333D]"
                    >
                      <td className="max-w-[180px] truncate px-3 py-3 font-bold">
                        {test.name}
                      </td>

                      <td className="whitespace-nowrap px-3 py-3 text-[#71809D] dark:text-[#BDB0BC]">
                        {getDate(test.date)}
                      </td>

                      <td className="px-3 py-3">
                        <BandBadge score={test.band} />
                      </td>

                      <td className="px-3 py-3">
                        <div className="flex gap-1">
                          <BandBadge score={test.listening} />
                          <BandBadge score={test.reading} />
                          <BandBadge score={test.writing} />
                          <BandBadge score={test.speaking} />
                        </div>
                      </td>

                      <td className="px-3 py-3">
                        <button
                          type="button"
                          onClick={() => handleViewTest(test)}
                          className="rounded-lg border border-[#FF9BAF] px-3 py-1.5 text-[11px] font-bold text-[#FF456C] transition hover:bg-[#FFF0F3] dark:border-[#71404D] dark:hover:bg-[#30232B]"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        {/* STRENGTHS AND NEXT STEPS */}

        <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-3">
          <Panel>
            <div className="mb-4 flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E5F9F1] text-[#00A879]">
                <Trophy size={19} />
              </span>

              <h3 className="text-sm font-extrabold">Strengths</h3>
            </div>

            <div className="space-y-3">
              {[
                "Review your highest-scoring skill.",
                "Maintain your performance through regular practice.",
                "Compare recent mock test results.",
                "Continue building exam confidence.",
              ].map((item) => (
                <div key={item} className="flex items-start gap-2.5">
                  <CheckCircle2
                    size={17}
                    className="mt-0.5 shrink-0 text-[#00A879]"
                  />

                  <p className="text-xs leading-5 text-[#506995] dark:text-[#C1B5C0]">
                    {item}
                  </p>
                </div>
              ))}
            </div>
          </Panel>

          <Panel>
            <div className="mb-4 flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF0F3] text-[#FF456C] dark:bg-[#49232F]">
                <Target size={19} />
              </span>

              <h3 className="text-sm font-extrabold">Areas to improve</h3>
            </div>

            <div className="space-y-3">
              {[
                "Review your lowest-scoring skill.",
                "Practise regularly under timed conditions.",
                "Analyse mistakes after each mock test.",
                "Track your band score over time.",
              ].map((item) => (
                <div key={item} className="flex items-start gap-2.5">
                  <AlertCircle
                    size={17}
                    className="mt-0.5 shrink-0 text-[#FF456C]"
                  />

                  <p className="text-xs leading-5 text-[#506995] dark:text-[#C1B5C0]">
                    {item}
                  </p>
                </div>
              ))}
            </div>
          </Panel>

          <Panel className="bg-gradient-to-br from-white to-[#FFF5F7] dark:from-[#211e27] dark:to-[#30232B]">
            <div className="mb-4 flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFE8C9] text-[#D97706]">
                <Target size={19} />
              </span>

              <h3 className="text-sm font-extrabold">Recommended next steps</h3>
            </div>

            <div className="space-y-3">
              {[
                {
                  text: "Practise Listening Section 3 questions",
                  path: "/practice",
                },
                {
                  text: "Work on Writing Task 2 essays",
                  path: "/ai-feedback",
                },
                {
                  text: "Learn advanced vocabulary for band 7+",
                  path: "/study-resources",
                },
                {
                  text: "Take another full IELTS mock test",
                  path: "/mock-tests",
                },
              ].map((item, index) => (
                <button
                  key={item.text}
                  type="button"
                  onClick={() => navigate(item.path)}
                  className="flex w-full items-start gap-3 text-left"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FFE0E7] text-[11px] font-black text-[#FF456C] dark:bg-[#49232F] dark:text-[#FF8CA5]">
                    {index + 1}
                  </span>

                  <span className="flex-1 text-xs leading-5 text-[#506995] transition hover:text-[#FF456C] dark:text-[#C1B5C0] dark:hover:text-[#FF8CA5]">
                    {item.text}
                  </span>

                  <ArrowRight
                    size={14}
                    className="mt-1 shrink-0 text-[#FF456C]"
                  />
                </button>
              ))}
            </div>
          </Panel>
        </div>

        {/* INSIGHT STRIP */}

        <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Mock tests completed",
              value: String(completedMocks.length),
              detail: "From mock history",
              icon: BarChart3,
              color: "#FF456C",
              bg: "bg-[#FFF0F3] dark:bg-[#49232F]",
            },
            {
              label: "Average band score",
              value: averageBand,
              detail: "Across scored tests",
              icon: Activity,
              color: "#873BFA",
              bg: "bg-[#F3EAFF] dark:bg-[#382747]",
            },
            {
              label: "Practice activities",
              value: String(practiceHistory.length),
              detail: "From practice history",
              icon: Flame,
              color: "#D97706",
              bg: "bg-[#FFF4E5] dark:bg-[#443323]",
            },
            {
              label: "Target band score",
              value: TARGET_SCORE.toFixed(1),
              detail: "Your selected target",
              icon: Target,
              color: "#00A879",
              bg: "bg-[#E5F9F1] dark:bg-[#203C34]",
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <Panel
                key={item.label}
                className="flex items-center gap-3"
              >
                <span
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${item.bg}`}
                  style={{ color: item.color }}
                >
                  <Icon size={22} />
                </span>

                <div className="min-w-0">
                  <p className="text-xs text-[#71809D] dark:text-[#BDB0BC]">
                    {item.label}
                  </p>

                  <p className="mt-1 text-xl font-black">{item.value}</p>

                  <p className="mt-1 text-[10px] text-[#71809D] dark:text-[#BDB0BC]">
                    {item.detail}
                  </p>
                </div>
              </Panel>
            );
          })}
        </div>

        <p className="pb-2 text-center text-[11px] text-[#9AA8C2] dark:text-[#807580]">
          Equilx IELTS · Your progress, one step at a time.
        </p>
      </div>

      {/* =====================================================
          RESULT DETAILS MODAL
      ===================================================== */}

      {selectedTest && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#081633]/60 p-3 backdrop-blur-sm sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeDetails();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="test-modal-title"
            className="progress-modal-content my-auto max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl dark:bg-[#211e27] sm:p-6"
          >
            {/* MODAL HEADER */}

            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#FF456C]">
                  {selectedTest.usageType === "PRACTICE"
                    ? "Practice result"
                    : "Mock test result"}
                </p>

                <h2
                  id="test-modal-title"
                  className="mt-2 break-words text-xl font-black"
                >
                  {selectedTest.name}
                </h2>

                <p className="mt-1 text-xs text-[#71809D] dark:text-[#BDB0BC]">
                  {getDate(selectedTest.date)}
                </p>
              </div>

              <button
                type="button"
                onClick={closeDetails}
                aria-label="Close result details"
                className="shrink-0 rounded-xl border border-[#E2E8F5] p-2 text-[#506995] transition hover:bg-[#FFF0F3] hover:text-[#FF456C] dark:border-[#49333D] dark:text-[#C1B5C0]"
              >
                <X size={17} />
              </button>
            </div>

            {/* DETAIL API ERRORS */}

            {detailError && (
              <div className="mt-4 rounded-xl border border-[#FFC7D2] bg-[#FFF0F3] px-3 py-2 text-xs text-[#C12B4C] dark:border-[#71404D] dark:bg-[#30232B] dark:text-[#FF9BAF]">
                {detailError}
              </div>
            )}

            {/* DETAIL NAVIGATION */}

            <div className="mt-5 flex flex-wrap gap-2 border-b border-[#E7ECF6] pb-4 dark:border-[#49333D]">
              {[
                { label: "Overview", icon: BarChart3 },
                { label: "Answer Review", icon: ClipboardCheck },
                { label: "AI Feedback", icon: MessageSquareText },
                { label: "Status", icon: Activity },
              ].map((tab) => {
                const Icon = tab.icon;

                return (
                  <button
                    key={tab.label}
                    type="button"
                    onClick={() => setActiveDetailTab(tab.label)}
                    className={`inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-[11px] font-extrabold transition ${
                      activeDetailTab === tab.label
                        ? "bg-[#FF456C] text-white"
                        : "border border-[#E7ECF6] text-[#506995] hover:border-[#FF9BAF] dark:border-[#49333D] dark:text-[#C1B5C0]"
                    }`}
                  >
                    <Icon size={14} />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* OVERVIEW TAB */}

            {activeDetailTab === "Overview" && (
              <div className="mt-5">
                {detailLoading && (
                  <div className="mb-4 flex items-center gap-2 text-xs font-semibold text-[#71809D] dark:text-[#BDB0BC]">
                    <Loader2 size={15} className="animate-spin text-[#FF456C]" />
                    Loading overall result...
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-5 rounded-2xl bg-gradient-to-r from-[#FFF0F3] to-[#F5F7FF] p-4 dark:from-[#30232B] dark:to-[#30232B]">
                  <BandRing
                    score={selectedTest.band}
                    size={115}
                    stroke={9}
                  />

                  <div>
                    <p className="text-xs text-[#71809D] dark:text-[#BDB0BC]">
                      Overall band score
                    </p>

                    <p className="mt-1 text-3xl font-black">
                      {selectedTest.band > 0
                        ? selectedTest.band.toFixed(1)
                        : "—"}
                    </p>

                    <p className="mt-1 text-xs text-[#506995] dark:text-[#C1B5C0]">
                      Target: {TARGET_SCORE.toFixed(1)}
                    </p>
                  </div>
                </div>

                <h3 className="mt-5 text-sm font-extrabold">
                  Skill breakdown
                </h3>

                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {skillDefinitions.map((skill) => {
                    const Icon = skill.icon;
                    const key = skill.name.toLowerCase();
                    const score = selectedTest[key] || 0;

                    const rawScore =
                      key === "listening"
                        ? selectedTest.listeningRaw
                        : key === "reading"
                          ? selectedTest.readingRaw
                          : null;

                    return (
                      <div
                        key={skill.name}
                        className="flex items-center gap-3 rounded-xl border border-[#E7ECF6] p-3 dark:border-[#49333D]"
                      >
                        <span
                          className={`flex h-10 w-10 items-center justify-center rounded-xl ${skill.bg}`}
                          style={{ color: skill.color }}
                        >
                          <Icon size={19} />
                        </span>

                        <div>
                          <p className="text-xs text-[#71809D] dark:text-[#BDB0BC]">
                            {skill.name}
                          </p>

                          <p className="mt-1 text-lg font-black">
                            {score > 0
                              ? score.toFixed(1)
                              : rawScore
                                ? `${rawScore.rawScore}/${rawScore.maximumScore}`
                                : "—"}
                          </p>

                          {rawScore && score <= 0 && (
                            <p className="text-[10px] text-[#71809D] dark:text-[#BDB0BC]">
                              {rawScore.accuracy}% accuracy
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ANSWER REVIEW TAB */}

            {activeDetailTab === "Answer Review" && (
              <div className="mt-5">
                <SectionTitle
                  title="Listening & Reading Answer Review"
                  subtitle="Compare your submitted answers with the correct answers and explanations."
                />

                <AnswerReview
                  review={reviewData}
                  loading={reviewLoading}
                  error={reviewError}
                />
              </div>
            )}

            {/* AI FEEDBACK TAB */}

            {activeDetailTab === "AI Feedback" && (
              <div className="mt-5 space-y-6">
                <div>
                  <SectionTitle
                    title="Writing Evaluation"
                    subtitle="Task responses, IELTS assessment criteria and AI feedback."
                  />

                  <FeedbackSection
                    feedback={feedbackData}
                    loading={feedbackLoading}
                    error={feedbackError}
                    section="Writing"
                  />
                </div>

                <div className="border-t border-[#E7ECF6] pt-5 dark:border-[#49333D]">
                  <SectionTitle
                    title="Speaking Evaluation"
                    subtitle="Speaking transcripts, assessment criteria and AI feedback."
                  />

                  <FeedbackSection
                    feedback={feedbackData}
                    loading={feedbackLoading}
                    error={feedbackError}
                    section="Speaking"
                  />
                </div>
              </div>
            )}

            {/* STATUS TAB */}

            {activeDetailTab === "Status" && (
              <div className="mt-5">
                <SectionTitle
                  title="Evaluation Status"
                  subtitle="Check the scoring and AI evaluation status of each IELTS module."
                />

                <EvaluationStatus
                  status={statusData}
                  loading={statusLoading}
                  error={statusError}
                />
              </div>
            )}

            {/* MODAL FOOTER */}

            <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-[#E7ECF6] pt-4 dark:border-[#49333D]">
              <button
                type="button"
                onClick={closeDetails}
                className="rounded-xl border border-[#E2E8F5] px-4 py-2.5 text-xs font-bold text-[#506995] transition hover:border-[#FF9BAF] dark:border-[#49333D] dark:text-[#C1B5C0]"
              >
                Close
              </button>

              {selectedTest.usageType === "FULL_MOCK" && (
                <button
                  type="button"
                  onClick={() => {
                    closeDetails();
                    navigate("/mock-tests");
                  }}
                  className="flex items-center gap-2 rounded-xl bg-[#FF456C] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#E81745]"
                >
                  Go to mock tests <ArrowRight size={14} />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </StudentLayout>
  );
}
