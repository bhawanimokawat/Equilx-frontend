
import React, { useCallback, useState } from "react";
import {
  Plus,
  RefreshCw,
  Trash2,
  Edit3,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  KeyRound,
} from "lucide-react";

import cmsService from "../../../../../services/super-admin/cmsService";

const EMPTY_FORM = {
  acceptedAnswers: '[\n  "Correct answer"\n]',
  explanation: "",
  markingRules: "",
};

const inputClass =
  "w-full rounded-xl border border-[#DCE3F1] bg-white px-4 py-3 text-sm text-[#10265F] outline-none transition focus:border-[#FF2454] focus:ring-2 focus:ring-[#FF2454]/10 dark:border-[#3B3441] dark:bg-[#19171E] dark:text-white";

const labelClass =
  "mb-2 block text-sm font-semibold text-[#34466F] dark:text-[#D8D0E2]";

function unwrap(response) {
  return response?.data?.data ?? response?.data ?? response;
}

function getError(error) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong. Please try again."
  );
}

function parseJson(value, fieldName, allowNull = false) {
  if (!value.trim()) {
    return allowNull ? null : undefined;
  }

  let parsed;

  try {
    parsed = JSON.parse(value);
  } catch {
    throw new Error(`${fieldName} must contain valid JSON.`);
  }

  if (
    !allowNull &&
    (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
  ) {
    throw new Error(`${fieldName} must be a JSON object.`);
  }

  if (
    allowNull &&
    parsed !== null &&
    (typeof parsed !== "object" || Array.isArray(parsed))
  ) {
    throw new Error(`${fieldName} must be a JSON object or null.`);
  }

  return parsed;
}

function getAnswerKey(response) {
  const data = unwrap(response);

  return (
    data?.answerKey ||
    data?.data?.answerKey ||
    data?.item ||
    data
  );
}

function formatJson(value) {
  if (value === undefined) return "";
  return JSON.stringify(value, null, 2);
}

export default function AnswerKeyManager({ question, section }) {
  const questionId = question?.id;

  const normalizedSection = String(section || "").toUpperCase();

  const supportsAnswerKey = [
    "LISTENING",
    "READING",
  ].includes(normalizedSection);

  const [answerKey, setAnswerKey] = useState(null);
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadAnswerKey = useCallback(async () => {
    if (!supportsAnswerKey || !questionId) {
      setAnswerKey(null);
      setError("");
      setLoading(false);
      setHasLoaded(true);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response =
        await cmsService.getAnswerKeyByQuestion(questionId);

      const result = getAnswerKey(response);

      if (result?.id || result?.questionId) {
        setAnswerKey(result);
      } else {
        setAnswerKey(null);
      }

      setHasLoaded(true);
    } catch (err) {
      setHasLoaded(true);

      if (err?.response?.status === 404) {
        setAnswerKey(null);
      } else {
        setError(getError(err));
      }
    } finally {
      setLoading(false);
    }
  }, [questionId, supportsAnswerKey]);

  const updateForm = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const openCreateModal = () => {
    if (!supportsAnswerKey) return;

    setIsEditing(false);
    setForm(EMPTY_FORM);
    setError("");
    setSuccess("");
    setShowModal(true);
  };

  const openEditModal = () => {
    if (!supportsAnswerKey) return;

    setIsEditing(true);

    setForm({
      acceptedAnswers:
        formatJson(answerKey?.acceptedAnswers) || '""',
      explanation: formatJson(answerKey?.explanation) || "",
      markingRules: formatJson(answerKey?.markingRules) || "",
    });

    setError("");
    setSuccess("");
    setShowModal(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!supportsAnswerKey) return;

    if (!questionId) {
      setError("Question ID is missing.");
      return;
    }

    let acceptedAnswers;
    let explanation;
    let markingRules;

    try {
      acceptedAnswers = JSON.parse(form.acceptedAnswers);

      explanation = parseJson(
        form.explanation,
        "Explanation",
        true
      );

      markingRules = parseJson(
        form.markingRules,
        "Marking rules",
        true
      );
    } catch (err) {
      setError(err.message);
      return;
    }

    const payload = {
      acceptedAnswers,
      ...(form.explanation.trim() ? { explanation } : {}),
      ...(form.markingRules.trim() ? { markingRules } : {}),
    };

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      if (isEditing) {
        if (!answerKey?.id) {
          throw new Error("Answer key ID is missing.");
        }

        await cmsService.updateAnswerKey(
          answerKey.id,
          payload
        );

        setSuccess("Answer key updated successfully.");
      } else {
        await cmsService.createAnswerKey({
          questionId,
          ...payload,
        });

        setSuccess("Answer key created successfully.");
      }

      setShowModal(false);
      await loadAnswerKey();
    } catch (err) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!supportsAnswerKey || !questionId) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this answer key? This action cannot be undone."
    );

    if (!confirmed) return;

    setDeleting(true);
    setError("");
    setSuccess("");

    try {
      await cmsService.deleteAnswerKeyByQuestion(questionId);

      setAnswerKey(null);
      setSuccess("Answer key deleted successfully.");
    } catch (err) {
      setError(getError(err));
    } finally {
      setDeleting(false);
    }
  };

  // Writing, Speaking, or unknown section:
  // Do not render Answer Key UI or make API requests.
  if (!supportsAnswerKey) return null;

  return (
    <div className="mt-4 rounded-xl border border-[#E5EAF6] bg-white p-4 dark:border-[#3B3441] dark:bg-[#211E27]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FFF0F3] text-[#FF2454] dark:bg-[#3A2630]">
            <KeyRound size={17} />
          </div>

          <div>
            <h6 className="text-sm font-bold text-[#10265F] dark:text-white">
              Answer Key
            </h6>

            <p className="mt-1 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
              {answerKey ? "Answer key available" : "No answer key added"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!hasLoaded ? (
            <button
              type="button"
              onClick={loadAnswerKey}
              disabled={loading}
              className="flex items-center gap-2 rounded-lg bg-[#FF2454] px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
            >
              {loading ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <KeyRound size={14} />
              )}
              {loading ? "Checking..." : "Check Answer Key"}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={loadAnswerKey}
                disabled={loading}
                className="rounded-lg border border-[#DCE3F1] p-2 text-[#52658C] disabled:opacity-50 dark:border-[#3B3441] dark:text-[#D8D0E2]"
                title="Refresh answer key"
              >
                <RefreshCw
                  size={15}
                  className={loading ? "animate-spin" : ""}
                />
              </button>

              {answerKey ? (
                <>
                  <button
                    type="button"
                    onClick={openEditModal}
                    className="flex items-center gap-2 rounded-lg border border-[#DCE3F1] px-3 py-2 text-xs font-bold text-[#52658C] dark:border-[#3B3441] dark:text-[#D8D0E2]"
                  >
                    <Edit3 size={14} />
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={deleting}
                    className="flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-600 disabled:opacity-50"
                  >
                    {deleting ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Trash2 size={14} />
                    )}
                    Delete
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="flex items-center gap-2 rounded-lg bg-[#FF2454] px-3 py-2 text-xs font-bold text-white"
                >
                  <Plus size={15} />
                  Add Answer Key
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {error && !showModal && (
        <div className="mt-3 flex items-start gap-2 rounded-lg bg-red-50 p-3 text-xs text-red-700 dark:bg-red-950/20 dark:text-red-300">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="mt-3 flex items-center gap-2 rounded-lg bg-green-50 p-3 text-xs text-green-700 dark:bg-green-950/20 dark:text-green-300">
          <CheckCircle2 size={15} />
          {success}
        </div>
      )}

      {!hasLoaded && !loading ? (
        <p className="mt-4 text-xs text-[#8A9ABB] dark:text-[#91899B]">
          Click "Check Answer Key" to load this question's answer key.
        </p>
      ) : loading ? (
        <p className="mt-4 flex items-center gap-2 text-xs text-[#7183A7]">
          <Loader2 size={15} className="animate-spin" />
          Loading answer key...
        </p>
      ) : answerKey ? (
        <div className="mt-4 space-y-3">
          <div>
            <p className={labelClass}>Accepted Answers</p>
            <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg bg-[#F5F7FF] p-3 text-xs text-[#34466F] dark:bg-[#19171E] dark:text-[#D8D0E2]">
              {formatJson(answerKey.acceptedAnswers) ?? "Not available"}
            </pre>
          </div>

          {answerKey.explanation != null && (
            <div>
              <p className={labelClass}>Explanation</p>
              <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg bg-[#F5F7FF] p-3 text-xs text-[#34466F] dark:bg-[#19171E] dark:text-[#D8D0E2]">
                {formatJson(answerKey.explanation)}
              </pre>
            </div>
          )}

          {answerKey.markingRules != null && (
            <div>
              <p className={labelClass}>Marking Rules</p>
              <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg bg-[#F5F7FF] p-3 text-xs text-[#34466F] dark:bg-[#19171E] dark:text-[#D8D0E2]">
                {formatJson(answerKey.markingRules)}
              </pre>
            </div>
          )}
        </div>
      ) : (
        <p className="mt-3 text-xs text-[#8A9ABB] dark:text-[#91899B]">
          No answer key has been created for this question yet.
        </p>
      )}

      {showModal && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-2xl rounded-2xl border border-[#E5EAF6] bg-white shadow-2xl dark:border-[#3B3441] dark:bg-[#211E27]">
            <div className="flex items-center justify-between border-b border-[#E8EDF7] px-5 py-4 dark:border-[#3B3441]">
              <div>
                <h3 className="text-lg font-extrabold text-[#10265F] dark:text-white">
                  {isEditing ? "Update Answer Key" : "Create Answer Key"}
                </h3>
                <p className="mt-1 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
                  Question {question?.questionNumber ?? ""}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowModal(false)}
                disabled={saving}
                className="rounded-lg p-2 text-[#7183A7] hover:bg-[#F1F3FA] dark:hover:bg-[#302B36]"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-5">
              {error && (
                <div className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/20 dark:text-red-300">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  {error}
                </div>
              )}

              <div>
                <label className={labelClass}>
                  Accepted Answers (JSON) *
                </label>
                <textarea
                  required
                  rows={5}
                  value={form.acceptedAnswers}
                  onChange={(e) =>
                    updateForm("acceptedAnswers", e.target.value)
                  }
                  spellCheck={false}
                  className={`${inputClass} resize-y font-mono text-xs leading-6`}
                  placeholder={'[\n  "answer one",\n  "answer two"\n]'}
                />
                <p className="mt-1 text-xs text-[#8A9ABB] dark:text-[#91899B]">
                  Enter any valid JSON value supported by your answer-key logic.
                </p>
              </div>

              <div>
                <label className={labelClass}>
                  Explanation (Optional JSON)
                </label>
                <textarea
                  rows={4}
                  value={form.explanation}
                  onChange={(e) =>
                    updateForm("explanation", e.target.value)
                  }
                  spellCheck={false}
                  className={`${inputClass} resize-y font-mono text-xs leading-6`}
                  placeholder={'{\n  "text": "Explanation for the correct answer"\n}'}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Marking Rules (Optional JSON)
                </label>
                <textarea
                  rows={4}
                  value={form.markingRules}
                  onChange={(e) =>
                    updateForm("markingRules", e.target.value)
                  }
                  spellCheck={false}
                  className={`${inputClass} resize-y font-mono text-xs leading-6`}
                  placeholder={'{\n  "caseSensitive": false\n}'}
                />
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-[#E8EDF7] pt-4 sm:flex-row sm:justify-end dark:border-[#3B3441]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                  className="rounded-xl border border-[#DCE3F1] px-5 py-3 text-sm font-bold text-[#52658C] hover:bg-[#F5F7FF] disabled:opacity-50 dark:border-[#3B3441] dark:text-[#D8D0E2] dark:hover:bg-[#302B36]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#FF2454] px-5 py-3 text-sm font-bold text-white hover:bg-[#E91E4D] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={16} />
                      {isEditing ? "Update Answer Key" : "Create Answer Key"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
