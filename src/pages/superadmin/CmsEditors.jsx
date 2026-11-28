import React, { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Trash2,
  X,
  Check,
  Code2,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Upload,
  ShieldCheck,
  Send,
  Circle,
  Eye,
} from "lucide-react";

/* =========================================================
   ANSWER FORMAT (change these two functions if your backend
   expects something different from option letters like "B")
========================================================= */

const letter = (i) => String.fromCharCode(65 + i);

// choice index -> value stored in acceptedAnswers
const toAcceptedAnswer = (index) => letter(index);

// value stored in acceptedAnswers -> choice index (-1 if unknown)
const fromAcceptedAnswer = (value, options) => {
  const text = String(value).trim();
  if (text.length === 1) {
    const i = text.toUpperCase().charCodeAt(0) - 65;
    if (i >= 0 && i < options.length) return i;
  }
  return options.findIndex((option) => option === text);
};

/* =========================================================
   QUESTION TYPES
========================================================= */

const TYPE_GROUPS = [
  {
    label: "Choose an answer",
    types: ["MULTIPLE_CHOICE", "MULTIPLE_SELECT", "TRUE_FALSE_NOT_GIVEN", "YES_NO_NOT_GIVEN"],
  },
  {
    label: "Type the answer",
    types: [
      "SHORT_ANSWER",
      "SENTENCE_COMPLETION",
      "SUMMARY_COMPLETION",
      "NOTE_COMPLETION",
      "FORM_COMPLETION",
      "TABLE_COMPLETION",
      "FLOW_CHART_COMPLETION",
      "GAP_FILL",
    ],
  },
  {
    label: "Matching and labelling",
    types: [
      "MATCHING",
      "MATCHING_HEADINGS",
      "MATCHING_INFORMATION",
      "MATCHING_FEATURES",
      "MAP_LABELING",
      "DIAGRAM_LABELING",
    ],
  },
  { label: "Writing and speaking", types: ["ESSAY", "LETTER", "REPORT", "SPEAKING_RESPONSE"] },
];

const FIXED_OPTIONS = {
  TRUE_FALSE_NOT_GIVEN: ["TRUE", "FALSE", "NOT GIVEN"],
  YES_NO_NOT_GIVEN: ["YES", "NO", "NOT GIVEN"],
};

const kindOf = (type) => {
  if (type === "MULTIPLE_CHOICE") return "choice";
  if (type === "MULTIPLE_SELECT") return "multi";
  if (FIXED_OPTIONS[type]) return "fixed";
  if (type.startsWith("MATCHING") || type === "MAP_LABELING" || type === "DIAGRAM_LABELING")
    return "match";
  if (["ESSAY", "LETTER", "REPORT"].includes(type)) return "writing";
  if (type === "SPEAKING_RESPONSE") return "speaking";
  return "text";
};

const NO_ANSWER_KEY = new Set(["ESSAY", "LETTER", "REPORT", "SPEAKING_RESPONSE"]);

const label = (value = "") =>
  String(value)
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());

/* =========================================================
   SHARED STYLES + PRIMITIVES
========================================================= */

const inputClass =
  "w-full rounded-xl border border-[#E4EAF8] bg-white px-3 py-2.5 text-sm font-normal outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-[#3B3441] dark:bg-[#19171E] dark:text-white dark:focus:ring-blue-950";
const btnGhost =
  "rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-[#506995] transition hover:bg-slate-50 disabled:opacity-50 dark:border-[#3B3441] dark:text-[#B0A5BD] dark:hover:bg-[#302A36]";
const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF2454] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-rose-600 disabled:opacity-50";

export function Modal({ title, description, onClose, children, footer, wide = false }) {
  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && onClose?.();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#10265F]/50 p-3 backdrop-blur-sm sm:p-5">
      <div
        className={`cms-modal flex max-h-[94vh] w-full flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ${
          wide ? "max-w-5xl" : "max-w-2xl"
        }`}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-[#3B3441]">
          <div>
            <h2 className="text-lg font-extrabold text-[#10265F] dark:text-white">{title}</h2>
            {description && (
              <p className="mt-1 text-xs text-[#8A9ABB] dark:text-[#B0A5BD]">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 dark:hover:bg-[#302A36]"
            aria-label="Close"
          >
            <X size={19} />
          </button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
        {footer && (
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-100 bg-[#FBFCFF] px-5 py-4 dark:border-[#3B3441] dark:bg-[#19171E]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

function Field({ label: text, hint, children, className = "" }) {
  return (
    <div className={className}>
      <div className="text-xs font-semibold text-[#10265F] dark:text-white">{text}</div>
      {hint && <p className="mt-0.5 text-[11px] text-[#8A9ABB] dark:text-[#B0A5BD]">{hint}</p>}
      <div className="mt-2">{children}</div>
    </div>
  );
}

function ErrorLine({ message }) {
  if (!message) return null;
  return (
    <p className="mt-4 flex items-start gap-2 rounded-xl border border-rose-100 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-400">
      <AlertCircle size={14} className="mt-0.5 shrink-0" />
      {message}
    </p>
  );
}

function ChipInput({ value, onChange, placeholder }) {
  const [draft, setDraft] = useState("");

  const add = () => {
    const text = draft.trim();
    if (!text) return;
    if (!value.includes(text)) onChange([...value, text]);
    setDraft("");
  };

  return (
    <div>
      {value.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-2">
          {value.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
            >
              {item}
              <button
                type="button"
                onClick={() => onChange(value.filter((x) => x !== item))}
                aria-label={`Remove ${item}`}
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <input
          className={inputClass}
          value={draft}
          placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
        />
        <button type="button" onClick={add} className={btnGhost}>
          Add
        </button>
      </div>
    </div>
  );
}

/* =========================================================
   TEXT HELPERS (instructions / passage stored as { text })
========================================================= */

const safeParse = (value) => {
  if (typeof value !== "string") return value ?? null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

const toText = (value) => {
  if (value == null || value === "") return "";
  if (typeof value === "string") {
    const parsed = safeParse(value);
    if (parsed && typeof parsed === "object") return parsed.text ?? value;
    return value;
  }
  if (typeof value === "object") return value.text ?? JSON.stringify(value, null, 2);
  return String(value);
};

const fromText = (text, empty = null) => (text?.trim() ? { text: text.trim() } : empty);

const wordCount = (text = "") => (text.trim() ? text.trim().split(/\s+/).length : 0);

/* =========================================================
   QUESTION EDITOR
========================================================= */

function hydrate(initial = {}) {
  const type = initial.questionType || "MULTIPLE_CHOICE";
  const kind = kindOf(type);
  const content = safeParse(initial.content) || {};
  const accepted = safeParse(initial.acceptedAnswers);
  const list = Array.isArray(accepted) ? accepted.map(String) : [];

  const { question, text, prompt, options, imageKey, minWords, ...extra } = content;
  let opts = Array.isArray(options)
    ? options.map((o) => (typeof o === "string" ? o : o?.text ?? ""))
    : [];
  if (!opts.length) opts = kind === "choice" || kind === "multi" ? ["", "", "", ""] : ["", ""];

  const correct =
    kind === "choice" || kind === "multi" || kind === "match"
      ? list.map((a) => fromAcceptedAnswer(a, opts)).filter((i) => i >= 0)
      : [];

  return {
    id: initial.id,
    partId: initial.partId,
    groupId: initial.groupId || "",
    answerKeyId: initial.answerKeyId || "",
    questionNumber: initial.questionNumber ?? 1,
    position: initial.position ?? initial.questionNumber ?? 1,
    marks: initial.marks ?? 1,
    questionType: type,
    prompt: question ?? text ?? prompt ?? "",
    options: opts,
    correct,
    fixedAnswer: kind === "fixed" ? list[0] || "" : "",
    answers: kind === "text" ? list : [],
    imageKey: imageKey || "",
    minWords: minWords ?? "",
    explanation: initial.explanation || "",
    extra,
    advanced: false,
    rawJson: "",
  };
}

function buildQuestion(f) {
  const kind = kindOf(f.questionType);
  const number = Number(f.questionNumber);
  if (!number || number < 1) return { error: "Enter a question number of 1 or more." };

  let content;
  if (f.advanced) {
    try {
      content = JSON.parse(f.rawJson);
    } catch {
      return { error: "The advanced JSON is not valid. Fix it or switch back to the form." };
    }
    if (!content || typeof content !== "object" || Array.isArray(content))
      return { error: "Advanced content must be a JSON object." };
  } else {
    if (!f.prompt.trim())
      return {
        error:
          kind === "writing" || kind === "speaking"
            ? "Write the task prompt students will see."
            : "Write the question text.",
      };
    content = { ...f.extra, question: f.prompt.trim() };

    if (kind === "choice" || kind === "multi" || kind === "match") {
      const options = f.options.map((o) => o.trim());
      if (options.length < 2) return { error: "Add at least two options." };
      if (options.some((o) => !o)) return { error: "Fill in every option or remove the empty ones." };
      content.options = options;
    }
    if (kind === "fixed") content.options = FIXED_OPTIONS[f.questionType];
    if (f.imageKey.trim()) content.imageKey = f.imageKey.trim();
    if (kind === "writing" && f.minWords) content.minWords = Number(f.minWords);
  }

  let accepted = null;
  if (kind === "choice" || kind === "match") {
    if (f.correct.length !== 1) return { error: "Mark the correct option." };
    accepted = [toAcceptedAnswer(f.correct[0])];
  } else if (kind === "multi") {
    if (f.correct.length < 2) return { error: "Mark at least two correct options." };
    accepted = [...f.correct].sort((a, b) => a - b).map(toAcceptedAnswer);
  } else if (kind === "fixed") {
    if (!f.fixedAnswer) return { error: "Pick the correct answer." };
    accepted = [f.fixedAnswer];
  } else if (kind === "text") {
    if (!f.answers.length) return { error: "Add at least one accepted answer." };
    accepted = f.answers;
  }

  return {
    question: {
      questionGroupId: f.groupId || null,
      questionNumber: number,
      questionType: f.questionType,
      content,
      marks: Number(f.marks) || 1,
      position: Number(f.position) || number,
    },
    key: accepted
      ? {
          acceptedAnswers: accepted,
          explanation: f.explanation.trim() ? { text: f.explanation.trim() } : null,
        }
      : null,
  };
}

function QuestionPreview({ f }) {
  const kind = kindOf(f.questionType);
  const options = kind === "fixed" ? FIXED_OPTIONS[f.questionType] : f.options;
  const parts = (f.prompt || "Your question will appear here.").split("___");

  return (
    <div className="rounded-2xl border border-[#E9EEFA] bg-[#F8FAFF] p-4 dark:border-[#3B3441] dark:bg-[#19171E]">
      <div className="flex items-center gap-2 text-[11px] font-semibold text-[#8A9ABB] dark:text-[#B0A5BD]">
        <Eye size={13} /> Student view
      </div>

      <div className="mt-3 flex gap-3">
        <span className="flex h-7 min-w-7 items-center justify-center rounded-lg bg-[#10265F] px-2 text-xs font-bold text-white dark:bg-blue-600">
          {f.questionNumber || "?"}
        </span>
        <p className="whitespace-pre-wrap text-sm leading-6 text-[#10265F] dark:text-white">
          {parts.map((part, i) => (
            <React.Fragment key={i}>
              {part}
              {i < parts.length - 1 && (
                <span className="mx-1 inline-block w-24 border-b-2 border-[#10265F]/40 align-baseline dark:border-white/40">
                  &nbsp;
                </span>
              )}
            </React.Fragment>
          ))}
        </p>
      </div>

      {(kind === "choice" || kind === "multi" || kind === "match" || kind === "fixed") && (
        <ul className="mt-3 space-y-2 pl-10">
          {options.map((option, i) => {
            const isCorrect =
              kind === "fixed" ? f.fixedAnswer === option : f.correct.includes(i);
            return (
              <li
                key={i}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                  isCorrect
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300"
                    : "border-[#E4EAF8] bg-white text-[#506995] dark:border-[#3B3441] dark:bg-[#211E27] dark:text-[#B0A5BD]"
                }`}
              >
                {kind !== "fixed" && <b>{letter(i)}</b>}
                <span className="flex-1">{option || "…"}</span>
                {isCorrect && <Check size={14} />}
              </li>
            );
          })}
        </ul>
      )}

      {kind === "text" && f.answers.length > 0 && (
        <p className="mt-3 pl-10 text-[11px] text-emerald-700 dark:text-emerald-400">
          Accepts: {f.answers.join(" · ")}
        </p>
      )}
      {(kind === "writing" || kind === "speaking") && (
        <p className="mt-3 pl-10 text-[11px] text-[#8A9ABB] dark:text-[#B0A5BD]">
          Open response — no answer key needed.
        </p>
      )}
    </div>
  );
}

export function QuestionModal({ initial, groups = [], saving, error, onClose, onSave }) {
  const [f, setF] = useState(() => hydrate(initial));
  const [localError, setLocalError] = useState("");
  const kind = kindOf(f.questionType);

  const set = (key, value) => setF((p) => ({ ...p, [key]: value }));

  const changeType = (type) => {
    setF((p) => {
      const nextKind = kindOf(type);
      let options = p.options;
      if ((nextKind === "choice" || nextKind === "multi") && options.length < 4)
        options = [...options, ...Array(4 - options.length).fill("")];
      return { ...p, questionType: type, options, correct: [], fixedAnswer: "", answers: [] };
    });
  };

  const toggleCorrect = (i) =>
    setF((p) => {
      if (kindOf(p.questionType) === "multi")
        return {
          ...p,
          correct: p.correct.includes(i) ? p.correct.filter((x) => x !== i) : [...p.correct, i],
        };
      return { ...p, correct: [i] };
    });

  const removeOption = (i) =>
    setF((p) => ({
      ...p,
      options: p.options.filter((_, idx) => idx !== i),
      correct: p.correct.filter((x) => x !== i).map((x) => (x > i ? x - 1 : x)),
    }));

  const toggleAdvanced = () => {
    if (f.advanced) return set("advanced", false);
    const draft = buildQuestionContentOnly(f);
    setF((p) => ({ ...p, advanced: true, rawJson: JSON.stringify(draft, null, 2) }));
  };

  const submit = (addAnother) => {
    const result = buildQuestion(f);
    if (result.error) return setLocalError(result.error);
    setLocalError("");
    onSave({ question: result.question, key: result.key, addAnother });
  };

  const isNew = !f.id;

  return (
    <Modal
      wide
      title={isNew ? "Add question" : `Edit question ${f.questionNumber}`}
      description="Fill in the form — the student view on the right updates as you type."
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={btnGhost}>
            Cancel
          </button>
          {isNew && (
            <button
              type="button"
              disabled={saving}
              onClick={() => submit(true)}
              className={`${btnGhost} border-[#FF2454]/40 text-[#FF2454]`}
            >
              Save and add next
            </button>
          )}
          <button type="button" disabled={saving} onClick={() => submit(false)} className={btnPrimary}>
            {saving && <Loader2 size={14} className="animate-spin" />}
            {saving ? "Saving…" : isNew ? "Save question" : "Save changes"}
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.25fr_1fr]">
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Field label="Number">
              <input
                type="number"
                min="1"
                className={inputClass}
                value={f.questionNumber}
                onChange={(e) => set("questionNumber", e.target.value)}
              />
            </Field>
            <Field label="Position">
              <input
                type="number"
                min="1"
                className={inputClass}
                value={f.position}
                onChange={(e) => set("position", e.target.value)}
              />
            </Field>
            <Field label="Marks">
              <input
                type="number"
                min="0.01"
                step="0.01"
                className={inputClass}
                value={f.marks}
                onChange={(e) => set("marks", e.target.value)}
              />
            </Field>
            <Field label="Group">
              <select
                className={inputClass}
                value={f.groupId}
                onChange={(e) => set("groupId", e.target.value)}
              >
                <option value="">None</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title || `Group ${g.position}`}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Question type">
            <select
              className={inputClass}
              value={f.questionType}
              onChange={(e) => changeType(e.target.value)}
            >
              {TYPE_GROUPS.map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {group.types.map((type) => (
                    <option key={type} value={type}>
                      {label(type)}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </Field>

          {f.advanced ? (
            <Field
              label="Question content (JSON)"
              hint="Advanced mode: this JSON is saved exactly as written."
            >
              <textarea
                rows={12}
                className={`${inputClass} font-mono text-xs`}
                value={f.rawJson}
                onChange={(e) => set("rawJson", e.target.value)}
              />
            </Field>
          ) : (
            <>
              <Field
                label={kind === "writing" || kind === "speaking" ? "Task prompt" : "Question"}
                hint={kind === "text" ? "Type ___ where the student should fill in the blank." : undefined}
              >
                <textarea
                  rows={kind === "writing" || kind === "speaking" ? 6 : 3}
                  className={inputClass}
                  value={f.prompt}
                  onChange={(e) => set("prompt", e.target.value)}
                  placeholder={
                    kind === "text"
                      ? "The library opens at ___ on weekdays."
                      : kind === "fixed"
                      ? "The writer believes that remote work improves productivity."
                      : "Write the question students will read"
                  }
                />
              </Field>

              {(kind === "choice" || kind === "multi" || kind === "match") && (
                <Field
                  label="Options"
                  hint={
                    kind === "multi"
                      ? "Tick every correct option (two or more)."
                      : "Tick the one correct option."
                  }
                >
                  <div className="space-y-2">
                    {f.options.map((option, i) => {
                      const on = f.correct.includes(i);
                      return (
                        <div key={i} className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleCorrect(i)}
                            title={on ? "Correct answer" : "Mark as correct"}
                            aria-pressed={on}
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border text-xs font-bold transition ${
                              on
                                ? "border-emerald-500 bg-emerald-500 text-white"
                                : "border-[#E4EAF8] text-[#506995] hover:border-emerald-400 dark:border-[#3B3441] dark:text-[#B0A5BD]"
                            }`}
                          >
                            {on ? <Check size={16} /> : letter(i)}
                          </button>
                          <input
                            className={inputClass}
                            value={option}
                            placeholder={`Option ${letter(i)}`}
                            onChange={(e) =>
                              set(
                                "options",
                                f.options.map((o, idx) => (idx === i ? e.target.value : o))
                              )
                            }
                          />
                          <button
                            type="button"
                            disabled={f.options.length <= 2}
                            onClick={() => removeOption(i)}
                            className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30 dark:hover:bg-rose-950/30"
                            aria-label={`Remove option ${letter(i)}`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => set("options", [...f.options, ""])}
                      className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400"
                    >
                      <Plus size={14} /> Add option
                    </button>
                  </div>
                </Field>
              )}

              {kind === "fixed" && (
                <Field label="Correct answer">
                  <div className="flex flex-wrap gap-2">
                    {FIXED_OPTIONS[f.questionType].map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => set("fixedAnswer", option)}
                        className={`rounded-xl border px-4 py-2.5 text-xs font-bold transition ${
                          f.fixedAnswer === option
                            ? "border-emerald-500 bg-emerald-500 text-white"
                            : "border-[#E4EAF8] text-[#506995] hover:border-emerald-400 dark:border-[#3B3441] dark:text-[#B0A5BD]"
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </Field>
              )}

              {kind === "text" && (
                <Field
                  label="Accepted answers"
                  hint="Type an answer and press Enter. Add every spelling or format you accept."
                >
                  <ChipInput
                    value={f.answers}
                    onChange={(v) => set("answers", v)}
                    placeholder="e.g. 9 a.m."
                  />
                </Field>
              )}

              {(kind === "match" || kind === "text") && (
                <Field label="Image or asset key (optional)" hint="For maps, diagrams and charts.">
                  <input
                    className={inputClass}
                    value={f.imageKey}
                    onChange={(e) => set("imageKey", e.target.value)}
                    placeholder="reading/diagram-12.png"
                  />
                </Field>
              )}

              {kind === "writing" && (
                <Field label="Minimum words">
                  <input
                    type="number"
                    min="0"
                    className={inputClass}
                    value={f.minWords}
                    onChange={(e) => set("minWords", e.target.value)}
                    placeholder="250"
                  />
                </Field>
              )}
            </>
          )}

          {kind !== "writing" && kind !== "speaking" && (
            <Field label="Explanation (optional)" hint="Shown to students after they finish the test.">
              <textarea
                rows={2}
                className={inputClass}
                value={f.explanation}
                onChange={(e) => set("explanation", e.target.value)}
                placeholder="Why this answer is correct…"
              />
            </Field>
          )}

          <button
            type="button"
            onClick={toggleAdvanced}
            className="flex items-center gap-1.5 text-[11px] font-semibold text-[#8A9ABB] hover:text-blue-600 dark:text-[#B0A5BD]"
          >
            <Code2 size={13} />
            {f.advanced ? "Back to the form" : "Edit raw JSON (advanced)"}
          </button>

          <ErrorLine message={localError || error} />
        </div>

        <div className="lg:sticky lg:top-0 lg:self-start">
          <QuestionPreview f={f} />
        </div>
      </div>
    </Modal>
  );
}

// content-only builder used to seed the advanced JSON editor
function buildQuestionContentOnly(f) {
  const kind = kindOf(f.questionType);
  const content = { ...f.extra, question: f.prompt };
  if (kind === "choice" || kind === "multi" || kind === "match") content.options = f.options;
  if (kind === "fixed") content.options = FIXED_OPTIONS[f.questionType];
  if (f.imageKey) content.imageKey = f.imageKey;
  if (f.minWords) content.minWords = Number(f.minWords);
  return content;
}

/* =========================================================
   MODULE / PART / GROUP EDITORS
========================================================= */

const SECTIONS = ["LISTENING", "READING", "WRITING", "SPEAKING"];
const DEFAULT_MINUTES = { LISTENING: 30, READING: 60, WRITING: 60, SPEAKING: 14 };

export function ModuleModal({ initial, saving, error, onClose, onSave }) {
  const [f, setF] = useState(() => ({
    id: initial.id,
    section: initial.section || "LISTENING",
    position: initial.position ?? 1,
    minutes: Math.round((initial.durationSeconds ?? 1800) / 60),
    instructions: toText(initial.instructions),
  }));
  const [localError, setLocalError] = useState("");
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));

  const submit = () => {
    if (!Number(f.minutes) || Number(f.minutes) < 1) return setLocalError("Enter the time limit in minutes.");
    onSave({
      section: f.section,
      position: Number(f.position) || 1,
      durationSeconds: Math.round(Number(f.minutes) * 60),
      instructions: fromText(f.instructions, {}),
    });
  };

  return (
    <Modal
      title={f.id ? "Edit section" : "Add section"}
      description="One IELTS section inside this test version."
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={btnGhost}>Cancel</button>
          <button type="button" disabled={saving} onClick={submit} className={btnPrimary}>
            {saving ? "Saving…" : f.id ? "Save changes" : "Add section"}
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field label="Section">
          <select
            className={inputClass}
            value={f.section}
            disabled={Boolean(f.id)}
            onChange={(e) => {
              set("section", e.target.value);
              set("minutes", DEFAULT_MINUTES[e.target.value]);
            }}
          >
            {SECTIONS.map((s) => (
              <option key={s} value={s}>{label(s)}</option>
            ))}
          </select>
        </Field>
        <Field label="Time limit (minutes)">
          <input type="number" min="1" className={inputClass} value={f.minutes} onChange={(e) => set("minutes", e.target.value)} />
        </Field>
        <Field label="Position">
          <input type="number" min="1" className={inputClass} value={f.position} onChange={(e) => set("position", e.target.value)} />
        </Field>
        <Field label="Instructions (optional)" className="sm:col-span-3" hint="Shown to students before this section starts.">
          <textarea rows={4} className={inputClass} value={f.instructions} onChange={(e) => set("instructions", e.target.value)} placeholder="Answer all questions. You will hear each recording once." />
        </Field>
      </div>
      <ErrorLine message={localError || error} />
    </Modal>
  );
}

export function PartModal({ initial, saving, error, onClose, onSave }) {
  const [f, setF] = useState(() => ({
    id: initial.id,
    title: initial.title || "",
    position: initial.position ?? 1,
    audioAssetKey: initial.audioAssetKey || "",
    instructions: toText(initial.instructions),
  }));
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));

  return (
    <Modal
      title={f.id ? "Edit part" : "Add part"}
      description="For example Listening Part 1 or Reading Passage 2."
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={btnGhost}>Cancel</button>
          <button
            type="button"
            disabled={saving}
            className={btnPrimary}
            onClick={() =>
              onSave({
                title: f.title.trim(),
                position: Number(f.position) || 1,
                audioAssetKey: f.audioAssetKey.trim() || null,
                instructions: fromText(f.instructions),
              })
            }
          >
            {saving ? "Saving…" : f.id ? "Save changes" : "Add part"}
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field label="Title" className="sm:col-span-2">
          <input className={inputClass} value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="Part 1 – Student accommodation" />
        </Field>
        <Field label="Position">
          <input type="number" min="1" className={inputClass} value={f.position} onChange={(e) => set("position", e.target.value)} />
        </Field>
        <Field label="Audio file key (optional)" className="sm:col-span-3" hint="Listening only. The storage key of the uploaded audio.">
          <input className={inputClass} value={f.audioAssetKey} onChange={(e) => set("audioAssetKey", e.target.value)} placeholder="listening/book22-test1-part1.mp3" />
        </Field>
        <Field label="Instructions (optional)" className="sm:col-span-3">
          <textarea rows={3} className={inputClass} value={f.instructions} onChange={(e) => set("instructions", e.target.value)} placeholder="Listen and answer questions 1–10." />
        </Field>
      </div>
      <ErrorLine message={error} />
    </Modal>
  );
}

export function GroupModal({ initial, saving, error, onClose, onSave }) {
  const [f, setF] = useState(() => ({
    id: initial.id,
    title: initial.title || "",
    position: initial.position ?? 1,
    passage: toText(initial.passage),
    instructions: toText(initial.instructions),
  }));
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));

  return (
    <Modal
      wide
      title={f.id ? "Edit question group" : "Add question group"}
      description="A passage and/or a block of questions that share instructions, like “Questions 1–5”."
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={btnGhost}>Cancel</button>
          <button
            type="button"
            disabled={saving}
            className={btnPrimary}
            onClick={() =>
              onSave({
                title: f.title.trim() || null,
                position: Number(f.position) || 1,
                instructions: fromText(f.instructions),
                passage: fromText(f.passage),
              })
            }
          >
            {saving ? "Saving…" : f.id ? "Save changes" : "Add group"}
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field label="Title" className="sm:col-span-2">
          <input className={inputClass} value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="Questions 1–5" />
        </Field>
        <Field label="Position">
          <input type="number" min="1" className={inputClass} value={f.position} onChange={(e) => set("position", e.target.value)} />
        </Field>
        <Field label="Instructions (optional)" className="sm:col-span-3">
          <textarea rows={2} className={inputClass} value={f.instructions} onChange={(e) => set("instructions", e.target.value)} placeholder="Choose the correct letter, A, B or C." />
        </Field>
        <Field
          label={`Passage (optional) · ${wordCount(f.passage)} words`}
          className="sm:col-span-3"
          hint="Paste the reading passage or listening transcript. Blank lines become paragraphs."
        >
          <textarea rows={12} className={`${inputClass} leading-6`} value={f.passage} onChange={(e) => set("passage", e.target.value)} />
        </Field>
      </div>
      <ErrorLine message={error} />
    </Modal>
  );
}

/* =========================================================
   BAND CONVERSION (table instead of JSON)
========================================================= */

export function BandModal({ saving, error, onClose, onSave }) {
  const [section, setSection] = useState("LISTENING");
  const [category, setCategory] = useState("ACADEMIC");
  const [rows, setRows] = useState([
    { minScore: "39", maxScore: "40", band: "9" },
    { minScore: "37", maxScore: "38", band: "8.5" },
  ]);
  const [localError, setLocalError] = useState("");

  const setRow = (i, k, v) => setRows((r) => r.map((row, idx) => (idx === i ? { ...row, [k]: v } : row)));

  const submit = () => {
    const mappings = rows.map((r) => ({
      minScore: Number(r.minScore),
      maxScore: Number(r.maxScore),
      band: Number(r.band),
    }));
    if (!mappings.length) return setLocalError("Add at least one row.");
    for (const [i, m] of mappings.entries()) {
      if ([m.minScore, m.maxScore, m.band].some((n) => Number.isNaN(n)) || rows[i].band === "")
        return setLocalError(`Row ${i + 1}: fill in all three numbers.`);
      if (m.minScore > m.maxScore) return setLocalError(`Row ${i + 1}: minimum is higher than maximum.`);
      if (m.band < 0 || m.band > 9 || (m.band * 2) % 1 !== 0)
        return setLocalError(`Row ${i + 1}: band must be 0–9 in steps of 0.5.`);
    }
    const sorted = [...mappings].sort((a, b) => a.minScore - b.minScore);
    for (let i = 1; i < sorted.length; i++)
      if (sorted[i].minScore <= sorted[i - 1].maxScore)
        return setLocalError("Score ranges overlap. Each raw score can map to one band only.");
    onSave({ section, category, mappings: sorted.reverse() });
  };

  return (
    <Modal
      title="Band conversion"
      description="Map raw scores to IELTS band scores."
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={btnGhost}>Cancel</button>
          <button type="button" disabled={saving} onClick={submit} className={btnPrimary}>
            {saving ? "Saving…" : "Save conversion"}
          </button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-4">
        <Field label="Section">
          <select className={inputClass} value={section} onChange={(e) => setSection(e.target.value)}>
            <option value="LISTENING">Listening</option>
            <option value="READING">Reading</option>
          </select>
        </Field>
        <Field label="Category">
          <select className={inputClass} value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="ACADEMIC">Academic</option>
            <option value="GENERAL_TRAINING">General Training</option>
          </select>
        </Field>
      </div>

      <div className="mt-5 space-y-2">
        <div className="grid grid-cols-[1fr_1fr_1fr_36px] gap-2 text-[11px] font-semibold text-[#8A9ABB] dark:text-[#B0A5BD]">
          <span>Raw score from</span><span>Raw score to</span><span>Band</span><span />
        </div>
        {rows.map((row, i) => (
          <div key={i} className="grid grid-cols-[1fr_1fr_1fr_36px] gap-2">
            {["minScore", "maxScore", "band"].map((k) => (
              <input key={k} type="number" step={k === "band" ? "0.5" : "1"} className={inputClass} value={row[k]} onChange={(e) => setRow(i, k, e.target.value)} />
            ))}
            <button type="button" onClick={() => setRows((r) => r.filter((_, idx) => idx !== i))} className="rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30" aria-label="Remove row">
              <Trash2 size={15} className="mx-auto" />
            </button>
          </div>
        ))}
        <button type="button" onClick={() => setRows((r) => [...r, { minScore: "", maxScore: "", band: "" }])} className="flex items-center gap-1.5 pt-1 text-xs font-semibold text-blue-600 dark:text-blue-400">
          <Plus size={14} /> Add row
        </button>
      </div>
      <ErrorLine message={localError || error} />
    </Modal>
  );
}

/* =========================================================
   BULK IMPORT (with live check)
========================================================= */

const countKey = (node, keys, found = {}) => {
  if (Array.isArray(node)) node.forEach((n) => countKey(n, keys, found));
  else if (node && typeof node === "object")
    Object.entries(node).forEach(([k, v]) => {
      if (keys.includes(k) && Array.isArray(v)) found[k] = (found[k] || 0) + v.length;
      countKey(v, keys, found);
    });
  return found;
};

export function BulkImportModal({ saving, error, onClose, onImport }) {
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");

  const parsed = useMemo(() => {
    if (!text.trim()) return { state: "empty" };
    try {
      const data = JSON.parse(text);
      return {
        state: "ok",
        data,
        counts: countKey(data, ["modules", "testModules", "parts", "questionGroups", "groups", "questions"]),
      };
    } catch (e) {
      return { state: "error", message: e.message };
    }
  }, [text]);

  const readFile = (file) => {
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => setText(String(reader.result || ""));
    reader.readAsText(file);
  };

  return (
    <Modal
      title="Import a full test"
      description="Upload a JSON file, we check it before anything is saved."
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={btnGhost}>Cancel</button>
          <button type="button" disabled={saving || parsed.state !== "ok"} onClick={() => onImport(parsed.data)} className={btnPrimary}>
            {saving ? "Importing…" : "Import test"}
          </button>
        </>
      }
    >
      <label
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          readFile(e.dataTransfer.files?.[0]);
        }}
        className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-[#DCE4F3] px-4 py-8 text-center transition hover:border-blue-300 dark:border-[#514657]"
      >
        <Upload size={22} className="text-blue-600 dark:text-blue-400" />
        <span className="text-sm font-semibold text-[#10265F] dark:text-white">
          {fileName || "Drop a .json file here or click to browse"}
        </span>
        <input type="file" accept="application/json,.json" className="hidden" onChange={(e) => readFile(e.target.files?.[0])} />
      </label>

      <Field label="Or paste JSON" className="mt-4">
        <textarea rows={8} className={`${inputClass} font-mono text-xs`} value={text} onChange={(e) => setText(e.target.value)} />
      </Field>

      {parsed.state === "ok" && (
        <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-xs text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-400">
          <p className="flex items-center gap-2 font-semibold"><CheckCircle2 size={14} /> Valid JSON</p>
          {Object.keys(parsed.counts).length > 0 && (
            <p className="mt-1">
              Found {Object.entries(parsed.counts).map(([k, v]) => `${v} ${k}`).join(", ")}.
            </p>
          )}
        </div>
      )}
      {parsed.state === "error" && <ErrorLine message={`This isn't valid JSON: ${parsed.message}`} />}
      <ErrorLine message={error} />
    </Modal>
  );
}

/* =========================================================
   PUBLISH READINESS (build → validate → publish)
========================================================= */

const EXPECTED = { LISTENING: 40, READING: 40, WRITING: 2, SPEAKING: 3 };
const arr = (v) => (Array.isArray(v) ? v : []);

const questionsOfModule = (module) => {
  const map = new Map();
  arr(module?.parts).forEach((part) => {
    [...arr(part.questions), ...arr(part.questionGroups || part.groups).flatMap((g) => arr(g.questions))].forEach(
      (q) => map.set(q.id ?? `${part.id}-${q.questionNumber}`, q)
    );
  });
  return [...map.values()];
};

// Next free question number inside the module that owns this part.
export function nextQuestionNumber(modules, partId) {
  const module = arr(modules).find((m) => arr(m.parts).some((p) => p.id === partId));
  const numbers = questionsOfModule(module).map((q) => Number(q.questionNumber) || 0);
  return (numbers.length ? Math.max(...numbers) : 0) + 1;
}

function analyse(modules) {
  return SECTIONS.map((section) => {
    const module = arr(modules).find((m) => m.section === section);
    const base = { section, exists: Boolean(module), expected: EXPECTED[section], total: 0, missingKeys: [], missingNumbers: [], duplicates: [] };
    if (!module) return { ...base, ready: false };

    const questions = questionsOfModule(module);
    const numbers = questions.map((q) => Number(q.questionNumber)).filter(Boolean).sort((a, b) => a - b);
    const duplicates = [...new Set(numbers.filter((n, i) => numbers.indexOf(n) !== i))];
    const missingNumbers = [];
    if (section === "LISTENING" || section === "READING")
      for (let n = numbers[0] || 1; n <= (numbers[numbers.length - 1] || 0); n++)
        if (!numbers.includes(n)) missingNumbers.push(n);

    const missingKeys = questions
      .filter((q) => !NO_ANSWER_KEY.has(q.questionType) && !(q.answerKey || q.hasAnswerKey))
      .map((q) => q.questionNumber);

    return {
      ...base,
      total: questions.length,
      missingKeys,
      missingNumbers,
      duplicates,
      ready: questions.length > 0 && !missingKeys.length && !missingNumbers.length && !duplicates.length,
    };
  });
}

export function PublishPanel({ modules, status, validationResult, saving, onValidate, onPublish }) {
  const report = useMemo(() => analyse(modules), [modules]);
  const allReady = report.every((r) => r.ready);
  const validated = validationResult?.valid === true;
  const published = status === "PUBLISHED";
  const archived = status === "ARCHIVED";

  const step = (n, title, done, children) => (
    <div className="flex gap-3">
      <div className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${done ? "bg-emerald-500 text-white" : "bg-[#E4EAF8] text-[#506995] dark:bg-[#3B3441] dark:text-[#B0A5BD]"}`}>
        {done ? <Check size={13} /> : n}
      </div>
      <div className="min-w-0 flex-1">
        <h4 className="text-sm font-bold text-[#10265F] dark:text-white">{title}</h4>
        {children}
      </div>
    </div>
  );

  return (
    <section className="rounded-2xl border border-[#E9EEFA] bg-white p-4 shadow-sm sm:p-5 dark:border-[#3B3441] dark:bg-[#211E27]">
      <h3 className="text-base font-bold text-[#10265F] dark:text-white">Ready to publish?</h3>
      <p className="mt-1 text-xs text-[#8A9ABB] dark:text-[#B0A5BD]">
        Three quick steps. Any edit to the test resets validation.
      </p>

      <div className="mt-5 space-y-6">
        {step(1, "Finish every section", allReady, (
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {report.map((r) => {
              const pct = Math.min(100, Math.round((r.total / r.expected) * 100));
              const issues = [];
              if (!r.exists) issues.push("Section not added yet");
              else if (!r.total) issues.push("No questions yet");
              if (r.missingKeys.length) issues.push(`No answer: Q${r.missingKeys.join(", Q")}`);
              if (r.missingNumbers.length) issues.push(`Missing numbers: ${r.missingNumbers.join(", ")}`);
              if (r.duplicates.length) issues.push(`Duplicate numbers: ${r.duplicates.join(", ")}`);
              if (r.exists && r.total && r.total < r.expected) issues.push(`Usually ${r.expected} questions`);
              return (
                <div key={r.section} className="rounded-xl border border-[#E9EEFA] p-3 dark:border-[#3B3441]">
                  <div className="flex items-center justify-between text-xs font-bold text-[#10265F] dark:text-white">
                    {label(r.section)}
                    {r.ready ? <CheckCircle2 size={16} className="text-emerald-500" /> : <Circle size={16} className="text-amber-500" />}
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#E9EEFA] dark:bg-[#3B3441]">
                    <div className={`h-full rounded-full ${r.ready ? "bg-emerald-500" : "bg-amber-400"}`} style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-2 text-[11px] text-[#8A9ABB] dark:text-[#B0A5BD]">
                    {r.total} of {r.expected} questions
                  </p>
                  {issues.map((issue) => (
                    <p key={issue} className="mt-1 text-[11px] text-amber-600 dark:text-amber-400">{issue}</p>
                  ))}
                </div>
              );
            })}
          </div>
        ))}

        {step(2, "Run validation", validated, (
          <div className="mt-2">
            <p className="text-xs text-[#8A9ABB] dark:text-[#B0A5BD]">
              {validated ? "Validation passed." : "The server checks the full test structure."}
            </p>
            <button type="button" onClick={onValidate} disabled={saving || published || archived} className="mt-2 inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 disabled:opacity-50 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-400">
              <ShieldCheck size={14} /> {validated ? "Validate again" : "Validate test"}
            </button>
          </div>
        ))}

        {step(3, "Publish", published, (
          <div className="mt-2">
            <p className="text-xs text-[#8A9ABB] dark:text-[#B0A5BD]">
              {published
                ? "This version is live for students."
                : archived
                ? "Archived versions can't be published."
                : validated
                ? "Everything checks out. Students will see this version once it's published."
                : "Publishing unlocks after validation passes."}
            </p>
            {!published && !archived && (
              <button type="button" onClick={onPublish} disabled={saving || !validated} className={`${btnPrimary} mt-2`}>
                <Send size={14} /> Publish version
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}