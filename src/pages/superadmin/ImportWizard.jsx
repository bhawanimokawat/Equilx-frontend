import React, { useMemo, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, Check, CheckCircle2, AlertCircle, Code2, Copy, FolderOpen,
  Headphones, BookOpen, FileText, Volume2, Lightbulb, Loader2, Plus, Trash2, Upload,
  UploadCloud, Eye, Pencil, X,
} from "lucide-react";

/* =========================================================
   CONSTANTS + HELPERS
========================================================= */

const SECTIONS = ["LISTENING", "READING", "WRITING", "SPEAKING"];
const SECTION_ICON = { LISTENING: Headphones, READING: BookOpen, WRITING: FileText, SPEAKING: Volume2 };
const SECTION_MINUTES = { LISTENING: 30, READING: 60, WRITING: 60, SPEAKING: 14 };

const TYPE_GROUPS = [
  { label: "Choose an answer", types: ["MULTIPLE_CHOICE", "MULTIPLE_SELECT", "TRUE_FALSE_NOT_GIVEN", "YES_NO_NOT_GIVEN"] },
  { label: "Type the answer", types: ["SHORT_ANSWER", "SENTENCE_COMPLETION", "SUMMARY_COMPLETION", "NOTE_COMPLETION", "FORM_COMPLETION", "TABLE_COMPLETION"] },
  { label: "Matching", types: ["MATCHING", "MATCHING_HEADINGS", "MATCHING_INFORMATION", "MATCHING_FEATURES"] },
  { label: "Writing and speaking", types: ["ESSAY", "LETTER", "REPORT", "SPEAKING_RESPONSE"] },
];
const FIXED = { TRUE_FALSE_NOT_GIVEN: ["TRUE", "FALSE", "NOT GIVEN"], YES_NO_NOT_GIVEN: ["YES", "NO", "NOT GIVEN"] };

const kindOf = (t) => {
  if (t === "MULTIPLE_CHOICE" || t.startsWith("MATCHING")) return "choice";
  if (t === "MULTIPLE_SELECT") return "multi";
  if (FIXED[t]) return "fixed";
  if (["ESSAY", "LETTER", "REPORT"].includes(t)) return "writing";
  if (t === "SPEAKING_RESPONSE") return "speaking";
  return "text";
};
const isOpen = (t) => ["writing", "speaking"].includes(kindOf(t));

const letter = (i) => String.fromCharCode(65 + i);
const nice = (v = "") =>
  String(v).replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

let counter = 0;
const uid = () => `q${Date.now().toString(36)}${counter++}`;

const defaultType = (section) =>
  section === "WRITING" ? "ESSAY" : section === "SPEAKING" ? "SPEAKING_RESPONSE" : "MULTIPLE_CHOICE";

const emptyQ = (section, number = 1, part = 1) => ({
  id: uid(), number, part, type: defaultType(section), prompt: "",
  options: ["", "", "", ""], correct: [], fixed: "", answers: [],
  marks: 1, explanation: "", minWords: "",
});

const emptyDraft = () => ({
  title: "", testNumber: 1, category: "ACADEMIC",
  sections: { LISTENING: [], READING: [], WRITING: [], SPEAKING: [] },
});

/* ---------- validation ---------- */

const validateQ = (q) => {
  const k = kindOf(q.type);
  if (!q.prompt.trim()) return isOpen(q.type) ? "Write the task prompt." : "Write the question text.";
  if (k === "choice" || k === "multi") {
    if (q.options.some((o) => !o.trim())) return "Fill every option or remove empty ones.";
    if (k === "choice" && q.correct.length !== 1) return "Mark the correct option.";
    if (k === "multi" && q.correct.length < 2) return "Mark at least two correct options.";
  }
  if (k === "fixed" && !q.fixed) return "Pick the correct answer.";
  if (k === "text" && !q.answers.length) return "Add at least one accepted answer.";
  return "";
};

/* ---------- parsers: TXT / JSON -> draft ---------- */

const finalize = (q, raw) => {
  const ans = (raw || "").trim();
  const up = ans.toUpperCase();
  if (q.options.length >= 2) {
    const idx = up.split(/[,&\s]+/).filter(Boolean).map((l) => l.charCodeAt(0) - 65)
      .filter((i) => i >= 0 && i < q.options.length);
    q.correct = idx;
    q.type = idx.length > 1 ? "MULTIPLE_SELECT" : "MULTIPLE_CHOICE";
  } else if (["TRUE", "FALSE", "NOT GIVEN"].includes(up)) {
    q.type = "TRUE_FALSE_NOT_GIVEN"; q.fixed = up;
  } else if (["YES", "NO"].includes(up)) {
    q.type = "YES_NO_NOT_GIVEN"; q.fixed = up;
  } else {
    q.type = "SHORT_ANSWER";
    q.answers = ans ? ans.split("/").map((s) => s.trim()).filter(Boolean) : [];
  }
  return q;
};

export function parseText(text) {
  const draft = emptyDraft();
  let section = "LISTENING", part = 1, cur = null, raw = "";
  const flush = () => {
    if (cur) draft.sections[cur.section].push(finalize(cur.q, raw));
    cur = null; raw = "";
  };
  text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).forEach((line) => {
    let m;
    if ((m = line.match(/^(listening|reading|writing|speaking)\b[:\s-]*$/i))) { flush(); section = m[1].toUpperCase(); part = 1; return; }
    if ((m = line.match(/^part\s*(\d)/i))) { part = Number(m[1]); return; }
    if ((m = line.match(/^(?:answer|ans|key)\s*[:\-]\s*(.+)/i))) { raw = m[1]; return; }
    if ((m = line.match(/^(?:Q\s*)?(\d+)[.)]\s+(.+)/i))) {
      flush();
      const q = emptyQ(section, Number(m[1]), part);
      q.prompt = m[2]; q.options = [];
      if (section === "WRITING") q.type = "ESSAY";
      if (section === "SPEAKING") q.type = "SPEAKING_RESPONSE";
      cur = { section, q };
      return;
    }
    if (cur && (m = line.match(/^\(?([A-H])[.)]\s+(.+)/))) { cur.q.options.push(m[2]); return; }
    if (cur && !cur.q.options.length) cur.q.prompt += `\n${line}`;
  });
  flush();
  SECTIONS.forEach((s) => {
    draft.sections[s] = draft.sections[s].map((q) =>
      isOpen(q.type) ? q : { ...q, options: q.options.length ? q.options : ["", "", "", ""] });
  });
  return draft;
}

const parseContent = (c) => {
  if (typeof c === "string") { try { return JSON.parse(c); } catch { return { question: c }; } }
  return c || {};
};

export function fromJson(data) {
  const root = data?.test || data || {};
  const draft = emptyDraft();
  draft.title = root.title || "";
  draft.testNumber = root.testNumber || 1;
  draft.category = root.category || "ACADEMIC";

  const addQ = (raw, section, part) => {
    const c = parseContent(raw.content);
    const key = raw.answerKey || {};
    const accepted = (key.acceptedAnswers || raw.acceptedAnswers || []).map(String);
    const type = raw.questionType || raw.type || defaultType(section);
    const q = emptyQ(section, Number(raw.questionNumber ?? raw.number) || 1, part);
    q.type = type;
    q.prompt = c.question ?? c.text ?? c.prompt ?? raw.question ?? "";
    q.marks = raw.marks ?? 1;
    q.explanation = key.explanation?.text || (typeof key.explanation === "string" ? key.explanation : "") || "";
    q.minWords = c.minWords || "";
    const k = kindOf(type);
    if (k === "choice" || k === "multi") {
      q.options = (c.options || []).map((o) => (typeof o === "string" ? o : o?.text || ""));
      if (!q.options.length) q.options = ["", "", "", ""];
      q.correct = accepted
        .map((a) => (a.length === 1 ? a.toUpperCase().charCodeAt(0) - 65 : q.options.indexOf(a)))
        .filter((i) => i >= 0 && i < q.options.length);
    } else if (k === "fixed") q.fixed = accepted[0] || "";
    else if (k === "text") q.answers = accepted;
    draft.sections[section].push(q);
  };

  const modules = root.modules || root.testModules || [];
  modules.forEach((m) => {
    const s = String(m.section || "").toUpperCase();
    if (!draft.sections[s]) return;
    (m.parts || []).forEach((p, pi) => {
      const part = p.position || pi + 1;
      [...(p.questions || []), ...(p.questionGroups || p.groups || []).flatMap((g) => g.questions || [])]
        .forEach((q) => addQ(q, s, part));
    });
  });
  if (!modules.length && Array.isArray(root.questions))
    root.questions.forEach((q) => addQ(q, String(q.section || "LISTENING").toUpperCase(), q.part || 1));
  return draft;
}

/* ---------- draft -> payload for cmsService.bulkImportTest ---------- */

export function buildPayload(draft) {
  const modules = SECTIONS.filter((s) => draft.sections[s].length).map((section, i) => {
    const byPart = {};
    draft.sections[section].forEach((q) => (byPart[q.part] = [...(byPart[q.part] || []), q]));
    return {
      section,
      position: i + 1,
      durationSeconds: SECTION_MINUTES[section] * 60,
      parts: Object.keys(byPart).sort().map((p) => ({
        title: `Part ${p}`,
        position: Number(p),
        questions: byPart[p].map((q) => {
          const k = kindOf(q.type);
          const content = { question: q.prompt.trim() };
          if (k === "choice" || k === "multi") content.options = q.options.map((o) => o.trim());
          if (k === "fixed") content.options = FIXED[q.type];
          if (k === "writing" && q.minWords) content.minWords = Number(q.minWords);
          const accepted =
            k === "choice" || k === "multi" ? q.correct.slice().sort().map(letter)
            : k === "fixed" ? [q.fixed] : k === "text" ? q.answers : null;
          return {
            questionNumber: Number(q.number),
            questionType: q.type,
            position: Number(q.number),
            marks: Number(q.marks) || 1,
            content,
            ...(accepted ? { answerKey: { acceptedAnswers: accepted, explanation: q.explanation.trim() ? { text: q.explanation.trim() } : null } } : {}),
          };
        }),
      })),
    };
  });
  return { title: draft.title.trim(), testNumber: Number(draft.testNumber) || 1, category: draft.category, modules };
}

/* =========================================================
   STYLES
========================================================= */

const inputClass =
  "w-full rounded-xl border border-[#E4EAF8] bg-white px-3 py-2.5 text-sm font-normal outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-[#3B3441] dark:bg-[#19171E] dark:text-white dark:focus:ring-blue-950";
const card = "rounded-2xl border border-[#E9EEFA] bg-white shadow-sm dark:border-[#3B3441] dark:bg-[#211E27]";
const btnGhost =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-[#E4EAF8] px-4 py-2.5 text-xs font-semibold text-[#506995] transition hover:bg-slate-50 disabled:opacity-50 dark:border-[#3B3441] dark:text-[#B0A5BD] dark:hover:bg-[#302A36]";
const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF2454] px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-rose-100 transition hover:bg-rose-600 disabled:opacity-50 dark:shadow-none";

function Field({ label, hint, children, className = "" }) {
  return (
    <div className={className}>
      <div className="text-xs font-semibold text-[#10265F] dark:text-white">{label}</div>
      {hint && <p className="mt-0.5 text-[11px] text-[#8A9ABB] dark:text-[#B0A5BD]">{hint}</p>}
      <div className="mt-2">{children}</div>
    </div>
  );
}

function Stepper({ step }) {
  const items = ["Upload File", "Review & Edit", "Confirm Import"];
  return (
    <div className="flex items-center justify-center gap-2 sm:gap-4">
      {items.map((t, i) => (
        <React.Fragment key={t}>
          <div className="flex items-center gap-2">
            <span className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
              i < step ? "bg-emerald-500 text-white" : i === step ? "bg-[#FF2454] text-white" : "bg-[#E4EAF8] text-[#8A9ABB] dark:bg-[#3B3441] dark:text-[#B0A5BD]"}`}>
              {i < step ? <Check size={15} /> : i + 1}
            </span>
            <span className={`hidden text-sm font-semibold sm:inline ${i === step ? "text-[#10265F] dark:text-white" : "text-[#8A9ABB] dark:text-[#B0A5BD]"}`}>{t}</span>
          </div>
          {i < items.length - 1 && <span className="h-px w-8 bg-[#E4EAF8] sm:w-20 dark:bg-[#3B3441]" />}
        </React.Fragment>
      ))}
    </div>
  );
}

function ChipInput({ value, onChange }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const t = draft.trim();
    if (t && !value.includes(t)) onChange([...value, t]);
    setDraft("");
  };
  return (
    <div>
      {value.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-2">
          {value.map((v) => (
            <span key={v} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
              {v}
              <button type="button" onClick={() => onChange(value.filter((x) => x !== v))} aria-label={`Remove ${v}`}><X size={12} /></button>
            </span>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <input className={inputClass} value={draft} placeholder="Type an answer, press Enter"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} />
        <button type="button" onClick={add} className={btnGhost}>Add</button>
      </div>
    </div>
  );
}

/* =========================================================
   QUESTION EDITOR + PREVIEW
========================================================= */

function Preview({ q }) {
  const k = kindOf(q.type);
  const opts = k === "fixed" ? FIXED[q.type] : q.options;
  const parts = (q.prompt || "Your question will appear here.").split("___");
  return (
    <div className="rounded-2xl border border-[#E9EEFA] bg-[#F8FAFF] p-4 dark:border-[#3B3441] dark:bg-[#19171E]">
      <div className="flex items-center gap-2 text-[11px] font-semibold text-[#8A9ABB] dark:text-[#B0A5BD]"><Eye size={13} /> Student view</div>
      <div className="mt-3 flex gap-3">
        <span className="flex h-7 min-w-7 items-center justify-center rounded-lg bg-[#10265F] px-2 text-xs font-bold text-white dark:bg-blue-600">{q.number || "?"}</span>
        <p className="whitespace-pre-wrap text-sm leading-6 text-[#10265F] dark:text-white">
          {parts.map((p, i) => (
            <React.Fragment key={i}>
              {p}
              {i < parts.length - 1 && <span className="mx-1 inline-block w-24 border-b-2 border-[#10265F]/40 dark:border-white/40">&nbsp;</span>}
            </React.Fragment>
          ))}
        </p>
      </div>
      {(k === "choice" || k === "multi" || k === "fixed") && (
        <ul className="mt-3 space-y-2 pl-10">
          {opts.map((o, i) => {
            const ok = k === "fixed" ? q.fixed === o : q.correct.includes(i);
            return (
              <li key={i} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${ok
                ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300"
                : "border-[#E4EAF8] bg-white text-[#506995] dark:border-[#3B3441] dark:bg-[#211E27] dark:text-[#B0A5BD]"}`}>
                {k !== "fixed" && <b>{letter(i)}</b>}
                <span className="flex-1">{o || "…"}</span>
                {ok && <Check size={14} />}
              </li>
            );
          })}
        </ul>
      )}
      {k === "text" && q.answers.length > 0 && <p className="mt-3 pl-10 text-[11px] text-emerald-700 dark:text-emerald-400">Accepts: {q.answers.join(" · ")}</p>}
      {isOpen(q.type) && <p className="mt-3 pl-10 text-[11px] text-[#8A9ABB] dark:text-[#B0A5BD]">Open response, no answer key needed.</p>}
    </div>
  );
}

function QuestionEditor({ q, onChange }) {
  const k = kindOf(q.type);
  const set = (patch) => onChange({ ...q, ...patch });

  const changeType = (type) => {
    const nk = kindOf(type);
    let options = q.options;
    if ((nk === "choice" || nk === "multi") && options.length < 4)
      options = [...options, ...Array(4 - options.length).fill("")];
    set({ type, options, correct: [], fixed: "", answers: [] });
  };
  const toggle = (i) =>
    set({ correct: k === "multi" ? (q.correct.includes(i) ? q.correct.filter((x) => x !== i) : [...q.correct, i]) : [i] });
  const removeOpt = (i) =>
    set({ options: q.options.filter((_, x) => x !== i), correct: q.correct.filter((x) => x !== i).map((x) => (x > i ? x - 1 : x)) });

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Field label="Number"><input type="number" min="1" className={inputClass} value={q.number} onChange={(e) => set({ number: e.target.value })} /></Field>
        <Field label="Part"><input type="number" min="1" className={inputClass} value={q.part} onChange={(e) => set({ part: Number(e.target.value) || 1 })} /></Field>
        <Field label="Marks"><input type="number" min="0.01" step="0.01" className={inputClass} value={q.marks} onChange={(e) => set({ marks: e.target.value })} /></Field>
        <Field label="Type" className="col-span-2 sm:col-span-1">
          <select className={inputClass} value={q.type} onChange={(e) => changeType(e.target.value)}>
            {TYPE_GROUPS.map((g) => (
              <optgroup key={g.label} label={g.label}>
                {g.types.map((t) => <option key={t} value={t}>{nice(t)}</option>)}
              </optgroup>
            ))}
          </select>
        </Field>
      </div>

      <Field label={isOpen(q.type) ? "Task prompt" : "Question"} hint={k === "text" ? "Type ___ where the student fills in the blank." : undefined}>
        <textarea rows={isOpen(q.type) ? 6 : 3} className={inputClass} value={q.prompt} onChange={(e) => set({ prompt: e.target.value })}
          placeholder={k === "text" ? "The library opens at ___ on weekdays." : "Type the question students will read"} />
      </Field>

      {(k === "choice" || k === "multi") && (
        <Field label="Options" hint={k === "multi" ? "Tap the letter to mark every correct option (two or more)." : "Tap the letter to mark the correct option."}>
          <div className="space-y-2">
            {q.options.map((o, i) => {
              const on = q.correct.includes(i);
              return (
                <div key={i} className="flex items-center gap-2">
                  <button type="button" aria-pressed={on} onClick={() => toggle(i)} title={on ? "Correct answer" : "Mark as correct"}
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border text-xs font-bold transition ${on
                      ? "border-emerald-500 bg-emerald-500 text-white"
                      : "border-[#E4EAF8] text-[#506995] hover:border-emerald-400 dark:border-[#3B3441] dark:text-[#B0A5BD]"}`}>
                    {on ? <Check size={16} /> : letter(i)}
                  </button>
                  <input className={inputClass} value={o} placeholder={`Option ${letter(i)}`}
                    onChange={(e) => set({ options: q.options.map((x, idx) => (idx === i ? e.target.value : x)) })} />
                  <button type="button" disabled={q.options.length <= 2} onClick={() => removeOpt(i)} aria-label={`Remove option ${letter(i)}`}
                    className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30 dark:hover:bg-rose-950/30"><Trash2 size={15} /></button>
                </div>
              );
            })}
            <button type="button" onClick={() => set({ options: [...q.options, ""] })} className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400"><Plus size={14} /> Add option</button>
          </div>
        </Field>
      )}

      {k === "fixed" && (
        <Field label="Correct answer">
          <div className="flex flex-wrap gap-2">
            {FIXED[q.type].map((o) => (
              <button key={o} type="button" onClick={() => set({ fixed: o })}
                className={`rounded-xl border px-4 py-2.5 text-xs font-bold transition ${q.fixed === o
                  ? "border-emerald-500 bg-emerald-500 text-white"
                  : "border-[#E4EAF8] text-[#506995] hover:border-emerald-400 dark:border-[#3B3441] dark:text-[#B0A5BD]"}`}>{o}</button>
            ))}
          </div>
        </Field>
      )}

      {k === "text" && (
        <Field label="Accepted answers" hint="Add every spelling or format you accept.">
          <ChipInput value={q.answers} onChange={(answers) => set({ answers })} />
        </Field>
      )}

      {k === "writing" && (
        <Field label="Minimum words"><input type="number" min="0" className={inputClass} value={q.minWords} onChange={(e) => set({ minWords: e.target.value })} placeholder="250" /></Field>
      )}

      {!isOpen(q.type) && (
        <Field label="Explanation (optional)" hint="Shown to students after the test.">
          <textarea rows={2} className={inputClass} value={q.explanation} onChange={(e) => set({ explanation: e.target.value })} placeholder="Why this answer is correct…" />
        </Field>
      )}
    </div>
  );
}

/* =========================================================
   MAIN WIZARD
========================================================= */

export default function ImportWizard({ onCancel, onImport, onConvert, saving = false, error = "" }) {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState(emptyDraft);
  const [section, setSection] = useState("LISTENING");
  const [activeId, setActiveId] = useState(null);
  const [pasted, setPasted] = useState("");
  const [fileName, setFileName] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [jsonView, setJsonView] = useState(false);
  const [drag, setDrag] = useState(false);
  const fileRef = useRef(null);

  const all = useMemo(() => SECTIONS.flatMap((s) => draft.sections[s].map((q) => ({ ...q, section: s }))), [draft]);
  const invalid = all.filter((q) => validateQ(q));
  const total = all.length;
  const validPct = total ? Math.round(((total - invalid.length) / total) * 100) : 0;
  const list = draft.sections[section];
  const active = list.find((q) => q.id === activeId) || list[0];

  const start = (d) => {
    const first = SECTIONS.find((s) => d.sections[s].length) || "LISTENING";
    setDraft(d); setSection(first); setActiveId(d.sections[first][0]?.id ?? null); setStep(1);
  };

  const loadText = (text, name) => {
    setMsg("");
    try {
      const trimmed = text.trim();
      const d = trimmed.startsWith("{") || trimmed.startsWith("[") ? fromJson(JSON.parse(trimmed)) : parseText(text);
      if (!SECTIONS.some((s) => d.sections[s].length)) return setMsg("We couldn't find any questions. Use a numbered format like “1. Question” with options “A. …” and “Answer: B”, or start from scratch.");
      if (name) setFileName(name);
      start(d);
    } catch (e) {
      setMsg(`This file couldn't be read: ${e.message}`);
    }
  };

  const readFile = async (file) => {
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) return setMsg("File is larger than 20MB.");
    setFileName(file.name); setMsg("");
    const ext = file.name.split(".").pop().toLowerCase();
    if (["json", "txt"].includes(ext)) {
      const r = new FileReader();
      r.onload = () => loadText(String(r.result || ""), file.name);
      r.readAsText(file);
    } else if (onConvert) {
      setBusy(true);
      try { start(fromJson(await onConvert(file))); }
      catch (e) { setMsg(e?.response?.data?.message || e.message || "Conversion failed."); }
      finally { setBusy(false); }
    } else {
      setMsg(`.${ext} files need the AI conversion endpoint, which isn't connected yet. Upload a .json or .txt file, paste text below, or start from scratch.`);
    }
  };

  const updateQ = (q) =>
    setDraft((d) => ({ ...d, sections: { ...d.sections, [section]: d.sections[section].map((x) => (x.id === q.id ? q : x)) } }));

  const addQ = () => {
    const nums = list.map((q) => Number(q.number) || 0);
    const q = emptyQ(section, (nums.length ? Math.max(...nums) : 0) + 1, list[list.length - 1]?.part || 1);
    setDraft((d) => ({ ...d, sections: { ...d.sections, [section]: [...d.sections[section], q] } }));
    setActiveId(q.id);
  };
  const dupQ = () => {
    if (!active) return;
    const nums = list.map((q) => Number(q.number) || 0);
    const q = { ...active, id: uid(), number: Math.max(...nums) + 1, options: [...active.options], correct: [], answers: [...active.answers], fixed: "" };
    setDraft((d) => ({ ...d, sections: { ...d.sections, [section]: [...d.sections[section], q] } }));
    setActiveId(q.id);
  };
  const delQ = () => {
    if (!active) return;
    const rest = list.filter((q) => q.id !== active.id);
    setDraft((d) => ({ ...d, sections: { ...d.sections, [section]: rest } }));
    setActiveId(rest[0]?.id ?? null);
  };

  const payload = useMemo(() => buildPayload(draft), [draft]);
  const canImport = total > 0 && invalid.length === 0 && draft.title.trim() && !saving;

  /* ---------------- footer ---------------- */
  const footer = (
    <div className={`${card} sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 px-4 py-3`}>
      <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[#10265F] dark:text-white">
        <span className="flex items-center gap-2"><CheckCircle2 size={18} className="text-emerald-500" />{total} questions</span>
        <span className="flex items-center gap-2">
          {invalid.length ? <AlertCircle size={18} className="text-amber-500" /> : <CheckCircle2 size={18} className="text-emerald-500" />}
          {total ? `${validPct}% valid` : "Nothing added yet"}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btnGhost} onClick={onCancel} disabled={saving}>Cancel</button>
        {step > 0 && <button type="button" className={btnGhost} onClick={() => setStep(step - 1)} disabled={saving}><ArrowLeft size={14} /> Back</button>}
        {step === 1 && <button type="button" className={btnPrimary} disabled={!total} onClick={() => setStep(2)}>Continue <ArrowRight size={14} /></button>}
        {step === 2 && (
          <button type="button" className={btnPrimary} disabled={!canImport} onClick={() => onImport(payload)}>
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
            {saving ? "Importing…" : "Import Questions"}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3">
        <button type="button" onClick={onCancel} aria-label="Back" className="mt-1 rounded-xl border border-[#E4EAF8] p-2 text-[#506995] hover:bg-slate-50 dark:border-[#3B3441] dark:text-[#B0A5BD] dark:hover:bg-[#302A36]"><ArrowLeft size={18} /></button>
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-[#10265F] dark:text-white">Upload & <span className="text-[#FF2454]">Convert Questions</span></h2>
          <p className="mt-1 text-sm text-[#7183A7] dark:text-[#B0A5BD]">Upload a file, paste text or type questions yourself. Check everything before it is saved.</p>
        </div>
      </div>

      <section className={`${card} p-4 sm:p-5`}><Stepper step={step} /></section>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-400">
          <AlertCircle size={18} className="mt-0.5 shrink-0" /><p>{error}</p>
        </div>
      )}

      {/* ================= STEP 1 ================= */}
      {step === 0 && (
        <>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_320px]">
            <section className={`${card} p-4 sm:p-5`}>
              <div
                onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
                onDragLeave={() => setDrag(false)}
                onDrop={(e) => { e.preventDefault(); setDrag(false); readFile(e.dataTransfer.files?.[0]); }}
                className={`flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-10 text-center transition ${drag ? "border-[#FF2454] bg-rose-50/60 dark:bg-rose-950/20" : "border-[#DCE4F3] dark:border-[#514657]"}`}
              >
                {busy ? <Loader2 size={38} className="animate-spin text-[#FF2454]" /> : <UploadCloud size={38} className="text-[#FF2454]" />}
                <h3 className="text-lg font-extrabold text-[#10265F] dark:text-white">{busy ? "Converting…" : fileName || "Drag & drop your file here"}</h3>
                <p className="text-xs text-[#8A9ABB] dark:text-[#B0A5BD]">or</p>
                <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} className={btnPrimary}><FolderOpen size={15} /> Choose File</button>
                <input ref={fileRef} type="file" className="hidden" accept=".json,.txt,.pdf,.docx,.xlsx" onChange={(e) => readFile(e.target.files?.[0])} />
                <p className="mt-1 text-[11px] text-[#8A9ABB] dark:text-[#B0A5BD]">Supported: JSON, TXT{onConvert ? ", PDF, DOCX, XLSX" : ""} · Max size 20MB</p>
              </div>
              {msg && (
                <p className="mt-4 flex items-start gap-2 rounded-xl border border-amber-100 bg-amber-50 p-3 text-xs text-amber-700 dark:border-amber-900 dark:bg-amber-950/20 dark:text-amber-300">
                  <AlertCircle size={14} className="mt-0.5 shrink-0" />{msg}
                </p>
              )}
              <Field label="Or paste your questions" className="mt-5" hint="Format: “1. Question”, options “A. …”, then “Answer: B”. Use headings like Listening or Reading, and “Part 2”.">
                <textarea rows={7} className={`${inputClass} font-mono text-xs`} value={pasted} onChange={(e) => setPasted(e.target.value)}
                  placeholder={"Listening\nPart 1\n1. What is the man going to do?\nA. Visit a museum\nB. Go to a restaurant\nC. Meet his friend\nAnswer: B"} />
              </Field>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" className={btnPrimary} disabled={!pasted.trim()} onClick={() => loadText(pasted)}>Read my text <ArrowRight size={14} /></button>
                <button type="button" className={btnGhost} onClick={() => { const d = emptyDraft(); d.sections.LISTENING.push(emptyQ("LISTENING", 1)); start(d); }}><Pencil size={14} /> Start from scratch</button>
              </div>
            </section>

            <aside className="h-fit rounded-2xl bg-[#F5F7FF] p-5 dark:bg-[#19171E]">
              <h3 className="flex items-center gap-2 text-base font-extrabold text-[#10265F] dark:text-white"><Lightbulb size={18} className="text-amber-500" /> Quick Tips</h3>
              <ul className="mt-4 space-y-3 text-xs leading-5 text-[#506995] dark:text-[#B0A5BD]">
                {["You review and edit every question before anything is saved.", "Answer letters like “Answer: B” are matched to options automatically.", "No file? Start from scratch and type questions with live student preview."].map((t) => (
                  <li key={t} className="flex gap-2"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-500" />{t}</li>
                ))}
              </ul>
            </aside>
          </div>
        </>
      )}

      {/* ================= STEP 2 ================= */}
      {step === 1 && (
        <section className={`${card} p-4 sm:p-5`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-extrabold text-[#10265F] dark:text-white">Review & Edit</h3>
            <button type="button" className={btnGhost} onClick={() => setJsonView((v) => !v)}><Code2 size={14} /> {jsonView ? "Back to editor" : "Switch to JSON View"}</button>
          </div>

          <div className="mt-3 flex items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-xs text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-400">
            <CheckCircle2 size={20} />
            <div><b className="block text-sm">{total} questions found</b>{SECTIONS.filter((s) => draft.sections[s].length).length} sections · {invalid.length ? `${invalid.length} need attention` : "ready for review"}</div>
          </div>

          {jsonView ? (
            <pre className="mt-4 max-h-[520px] overflow-auto whitespace-pre-wrap break-words rounded-xl bg-[#F8FAFF] p-4 text-[11px] text-[#506995] dark:bg-[#19171E] dark:text-[#B0A5BD]">{JSON.stringify(payload, null, 2)}</pre>
          ) : (
            <>
              <div className="mt-4 flex flex-wrap gap-2">
                {SECTIONS.map((s) => {
                  const Icon = SECTION_ICON[s];
                  const on = s === section;
                  return (
                    <button key={s} type="button" onClick={() => { setSection(s); setActiveId(draft.sections[s][0]?.id ?? null); }}
                      className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${on
                        ? "border-[#FF2454] bg-rose-50 text-[#FF2454] dark:bg-rose-950/30"
                        : "border-[#E4EAF8] text-[#506995] hover:bg-slate-50 dark:border-[#3B3441] dark:text-[#B0A5BD] dark:hover:bg-[#302A36]"}`}>
                      <Icon size={14} />{nice(s)} ({draft.sections[s].length})
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[130px_1fr_300px]">
                <div className="flex gap-2 overflow-x-auto pb-1 lg:max-h-[620px] lg:flex-col lg:overflow-y-auto lg:overflow-x-visible">
                  {list.map((q) => {
                    const bad = validateQ(q);
                    const on = q.id === active?.id;
                    return (
                      <button key={q.id} type="button" onClick={() => setActiveId(q.id)}
                        className={`flex shrink-0 items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-bold transition ${on
                          ? "bg-blue-50 text-blue-700 ring-1 ring-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:ring-blue-900"
                          : "text-[#506995] hover:bg-[#F5F7FF] dark:text-[#B0A5BD] dark:hover:bg-[#29242F]"}`}>
                        Q{q.number}
                        {bad ? <AlertCircle size={13} className="text-amber-500" /> : <CheckCircle2 size={13} className="text-emerald-500" />}
                      </button>
                    );
                  })}
                  <button type="button" onClick={addQ} className="flex shrink-0 items-center justify-center gap-1 rounded-xl border border-dashed border-[#DCE4F3] px-3 py-2 text-xs font-semibold text-[#FF2454] dark:border-[#514657]"><Plus size={13} /> Add</button>
                </div>

                <div className="min-w-0 rounded-2xl border border-[#E9EEFA] p-4 dark:border-[#3B3441]">
                  {active ? (
                    <>
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full bg-blue-50 px-3 py-1 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">{nice(section)} · Part {active.part}</span>
                        <div className="flex gap-2">
                          <button type="button" onClick={dupQ} className={btnGhost}><Copy size={13} /> Duplicate</button>
                          <button type="button" onClick={delQ} className="inline-flex items-center gap-2 rounded-xl border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/30"><Trash2 size={13} /> Delete</button>
                        </div>
                      </div>
                      <QuestionEditor key={active.id} q={active} onChange={updateQ} />
                    </>
                  ) : (
                    <div className="flex flex-col items-center py-14 text-center">
                      <p className="text-sm font-bold text-[#10265F] dark:text-white">No {nice(section)} questions yet</p>
                      <button type="button" onClick={addQ} className={`${btnPrimary} mt-4`}><Plus size={14} /> Add first question</button>
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  {active && <Preview q={active} />}
                  {active && (
                    <div className="rounded-2xl bg-[#F5F7FF] p-4 text-xs dark:bg-[#19171E]">
                      <h4 className="text-sm font-extrabold text-[#10265F] dark:text-white">Question Details</h4>
                      <dl className="mt-3 space-y-2 text-[#506995] dark:text-[#B0A5BD]">
                        {[["Type", nice(active.type)], ["Section", nice(section)], ["Part", active.part], ["Marks", active.marks]].map(([a, b]) => (
                          <div key={a} className="flex justify-between gap-2"><dt>{a}</dt><dd className="font-semibold text-[#10265F] dark:text-white">{b}</dd></div>
                        ))}
                      </dl>
                      <p className={`mt-3 flex items-center gap-2 font-semibold ${validateQ(active) ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"}`}>
                        {validateQ(active) ? <AlertCircle size={14} /> : <CheckCircle2 size={14} />}
                        {validateQ(active) || "Valid format"}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {/* ================= STEP 3 ================= */}
      {step === 2 && (
        <section className={`${card} space-y-5 p-4 sm:p-5`}>
          <h3 className="text-lg font-extrabold text-[#10265F] dark:text-white">Confirm Import</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Test title" className="sm:col-span-2"><input className={inputClass} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="Test 1" /></Field>
            <Field label="Test number"><input type="number" min="1" className={inputClass} value={draft.testNumber} onChange={(e) => setDraft({ ...draft, testNumber: e.target.value })} /></Field>
            <Field label="Category">
              <select className={inputClass} value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
                <option value="ACADEMIC">Academic</option><option value="GENERAL_TRAINING">General Training</option>
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {SECTIONS.map((s) => {
              const Icon = SECTION_ICON[s];
              const n = draft.sections[s].length;
              const bad = draft.sections[s].filter(validateQ).length;
              return (
                <div key={s} className="rounded-xl border border-[#E9EEFA] p-4 dark:border-[#3B3441]">
                  <div className="flex items-center justify-between text-xs font-bold text-[#10265F] dark:text-white"><span className="flex items-center gap-2"><Icon size={15} />{nice(s)}</span>{n && !bad ? <CheckCircle2 size={16} className="text-emerald-500" /> : <AlertCircle size={16} className="text-amber-500" />}</div>
                  <p className="mt-2 text-2xl font-extrabold text-[#10265F] dark:text-white">{n}</p>
                  <p className="text-[11px] text-[#8A9ABB] dark:text-[#B0A5BD]">{n ? (bad ? `${bad} need fixing` : "questions ready") : "not included"}</p>
                </div>
              );
            })}
          </div>
          {!draft.title.trim() && <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">Enter a test title to enable import.</p>}
          {invalid.length > 0 && <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">{invalid.length} question(s) still have problems. Go back and fix them.</p>}
        </section>
      )}

      {footer}
    </div>
  );
}