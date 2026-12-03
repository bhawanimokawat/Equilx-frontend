
import React, { useCallback, useEffect, useState } from "react";
import {
    Plus,
    RefreshCw,
    Trash2,
    X,
    HelpCircle,
    FileJson,
    AlertCircle,
    Loader2,
} from "lucide-react";

import cmsService from "../../../../../services/super-admin/cmsService";
import AnswerKeyManager from "./AnswerKeyManager";

const QUESTION_TYPES = [
    "MULTIPLE_CHOICE",
    "MULTIPLE_SELECT",
    "TRUE_FALSE_NOT_GIVEN",
    "YES_NO_NOT_GIVEN",
    "SHORT_ANSWER",
    "SENTENCE_COMPLETION",
    "SUMMARY_COMPLETION",
    "NOTE_COMPLETION",
    "FORM_COMPLETION",
    "TABLE_COMPLETION",
    "MATCHING",
    "MATCHING_HEADINGS",
    "MATCHING_INFORMATION",
    "MATCHING_FEATURES",
    "MAP_LABELING",
    "DIAGRAM_LABELING",
    "FLOW_CHART_COMPLETION",
    "GAP_FILL",
    "ESSAY",
    "LETTER",
    "REPORT",
    "SPEAKING_RESPONSE",
];

const EMPTY_FORM = {
    questionNumber: "1",
    position: "1",
    questionType: "MULTIPLE_CHOICE",
    marks: "",
    content: "{\n  \n}",
};

const inputClass =
    "w-full rounded-xl border border-[#DCE3F1] bg-white px-4 py-3 text-sm text-[#10265F] outline-none transition focus:border-[#FF2454] focus:ring-2 focus:ring-[#FF2454]/10 dark:border-[#3B3441] dark:bg-[#19171E] dark:text-white";

const labelClass =
    "mb-2 block text-sm font-semibold text-[#34466F] dark:text-[#D8D0E2]";

function unwrap(response) {
    return response?.data?.data ?? response?.data ?? response;
}

function getQuestions(response) {
    const data = unwrap(response);

    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.questions)) return data.questions;
    if (Array.isArray(data?.items)) return data.items;
    if (Array.isArray(data?.results)) return data.results;
    if (Array.isArray(data?.data?.questions)) {
        return data.data.questions;
    }

    return [];
}

function getError(error) {
    return (
        error?.response?.data?.message ||
        error?.message ||
        "Something went wrong. Please try again."
    );
}

function formatQuestionType(type) {
    return String(type || "")
        .toLowerCase()
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

export default function QuestionManager({ group, part, section }) {
    const groupId = group?.id;
    const partId = part?.id || group?.testPartId;

    const [questions, setQuestions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState(null);

    const [showModal, setShowModal] = useState(false);
    const [form, setForm] = useState(EMPTY_FORM);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadQuestions = useCallback(async () => {
        if (!partId || !groupId) return;

        setLoading(true);
        setError("");

        try {
            const response = await cmsService.getQuestionsByPart(partId);

            const allQuestions = getQuestions(response);

            const groupQuestions = allQuestions.filter(
                (question) => question.questionGroupId === groupId
            );

            setQuestions(
                groupQuestions.sort(
                    (a, b) => (a.position ?? 0) - (b.position ?? 0)
                )
            );
        } catch (err) {
            setError(getError(err));
        } finally {
            setLoading(false);
        }
    }, [partId, groupId]);

    useEffect(() => {
        loadQuestions();
    }, [loadQuestions]);

    const updateForm = (field, value) => {
        setForm((previous) => ({
            ...previous,
            [field]: value,
        }));
    };

    const handleCreate = async (event) => {
        event.preventDefault();

        if (!partId || !groupId) {
            setError("Question group or part information is missing.");
            return;
        }

        const questionNumber = Number(form.questionNumber);
        const position = Number(form.position);
        const marks =
            form.marks.trim() === "" ? undefined : Number(form.marks);

        if (!Number.isInteger(questionNumber) || questionNumber < 1) {
            setError("Question number must be a positive integer.");
            return;
        }

        if (!Number.isInteger(position) || position < 1) {
            setError("Position must be a positive integer.");
            return;
        }

        if (
            marks !== undefined &&
            (!Number.isFinite(marks) || marks <= 0 || marks > 999.99)
        ) {
            setError("Marks must be greater than 0 and at most 999.99.");
            return;
        }

        let content;

        try {
            content = JSON.parse(form.content);

            if (
                !content ||
                typeof content !== "object" ||
                Array.isArray(content)
            ) {
                throw new Error("Content must be a valid JSON object.");
            }
        } catch (err) {
            setError(err.message || "Please enter valid JSON content.");
            return;
        }

        const payload = {
            testPartId: partId,
            questionGroupId: groupId,
            questionNumber,
            questionType: form.questionType,
            content,
            position,
            ...(marks !== undefined ? { marks } : {}),
        };

        setSaving(true);
        setError("");
        setSuccess("");

        try {
            await cmsService.createQuestion(payload);

            setSuccess("Question created successfully.");
            setForm({
                ...EMPTY_FORM,
                questionNumber: String(questions.length + 2),
                position: String(questions.length + 2),
            });
            setShowModal(false);

            await loadQuestions();
        } catch (err) {
            setError(getError(err));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (question) => {
        if (!question?.id) return;

        const confirmed = window.confirm(
            `Are you sure you want to delete Question ${question.questionNumber ?? ""}? This action cannot be undone.`
        );

        if (!confirmed) return;

        setDeletingId(question.id);
        setError("");
        setSuccess("");

        try {
            await cmsService.deleteQuestion(question.id);

            setQuestions((previous) =>
                previous.filter((item) => item.id !== question.id)
            );

            setSuccess("Question deleted successfully.");
        } catch (err) {
            setError(getError(err));
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <div className="mt-5 border-t border-[#E8EDF7] pt-5 dark:border-[#3B3441]">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF2454]/10 text-[#FF2454]">
                        <HelpCircle size={20} />
                    </div>

                    <div>
                        <h4 className="font-bold text-[#10265F] dark:text-white">
                            Questions
                        </h4>
                        <p className="text-xs text-[#7183A7] dark:text-[#B0A5BD]">
                            {questions.length} questions in this group
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={loadQuestions}
                        disabled={loading}
                        className="flex items-center gap-2 rounded-xl border border-[#DCE3F1] px-3 py-2 text-sm font-semibold text-[#52658C] hover:bg-[#F5F7FF] disabled:opacity-50 dark:border-[#3B3441] dark:text-[#D8D0E2] dark:hover:bg-[#302B36]"
                    >
                        <RefreshCw
                            size={15}
                            className={loading ? "animate-spin" : ""}
                        />
                        Refresh
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            setError("");
                            setSuccess("");
                            setShowModal(true);
                        }}
                        className="flex items-center gap-2 rounded-xl bg-[#FF2454] px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#E91E4D]"
                    >
                        <Plus size={17} />
                        Add Question
                    </button>
                </div>
            </div>

            {/* Alerts */}
            {error && !showModal && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/20 dark:text-red-300">
                    <AlertCircle size={17} className="mt-0.5 shrink-0" />
                    {error}
                </div>
            )}

            {success && (
                <div className="mt-4 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-900/50 dark:bg-green-950/20 dark:text-green-300">
                    {success}
                </div>
            )}

            {/* Questions list */}
            {loading ? (
                <div className="flex items-center justify-center gap-2 py-10 text-sm text-[#7183A7] dark:text-[#B0A5BD]">
                    <Loader2 size={18} className="animate-spin" />
                    Loading questions...
                </div>
            ) : questions.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed border-[#DCE3F1] bg-[#F9FAFF] px-4 py-10 text-center dark:border-[#3B3441] dark:bg-[#211E27]">
                    <FileJson
                        size={30}
                        className="mx-auto mb-3 text-[#8A9ABB]"
                    />
                    <p className="font-semibold text-[#34466F] dark:text-white">
                        No questions added yet
                    </p>
                    <p className="mt-1 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
                        Add your first question to this group.
                    </p>
                </div>
            ) : (
                <div className="mt-4 space-y-3">
                    {questions.map((question, index) => (
                        <div
                            key={question.id || index}
                            className="rounded-xl border border-[#E5EAF6] bg-white p-4 dark:border-[#3B3441] dark:bg-[#211E27]"
                        >
                            {/* Question Details + Delete */}
                            <div className="flex flex-wrap items-center justify-between gap-4">
                                <div className="flex min-w-0 flex-1 items-center gap-3">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] font-bold text-[#5265A8] dark:bg-[#302B43] dark:text-[#C4B5FD]">
                                        {question.questionNumber ?? index + 1}
                                    </div>

                                    <div className="min-w-0">
                                        <p className="font-semibold text-[#10265F] dark:text-white">
                                            Question {question.questionNumber ?? index + 1}
                                        </p>

                                        <p className="mt-1 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
                                            {formatQuestionType(question.questionType)}
                                            {question.marks != null
                                                ? ` • ${question.marks} marks`
                                                : ""}
                                        </p>

                                        <p className="mt-1 text-xs text-[#8A9ABB] dark:text-[#91899B]">
                                            Position: {question.position ?? index + 1}
                                        </p>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => handleDelete(question)}
                                    disabled={deletingId === question.id}
                                    title="Delete question"
                                    className="flex shrink-0 items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/30"
                                >
                                    {deletingId === question.id ? (
                                        <Loader2 size={15} className="animate-spin" />
                                    ) : (
                                        <Trash2 size={15} />
                                    )}
                                    Delete
                                </button>
                            </div>

                            {/* Answer Key Manager */}
                            <AnswerKeyManager
                                question={question}
                                section={section}
                            />
                        </div>
                    ))}
                </div>
            )}

            {/* Create question modal */}
            {showModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm">
                    <div className="my-auto w-full max-w-2xl rounded-2xl border border-[#E5EAF6] bg-white shadow-2xl dark:border-[#3B3441] dark:bg-[#211E27]">
                        <div className="flex items-center justify-between border-b border-[#E8EDF7] px-5 py-4 dark:border-[#3B3441]">
                            <div>
                                <h3 className="text-lg font-extrabold text-[#10265F] dark:text-white">
                                    Create Question
                                </h3>
                                <p className="mt-1 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
                                    Add a question to {group?.title || "this group"}.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setShowModal(false)}
                                className="rounded-lg p-2 text-[#7183A7] hover:bg-[#F1F3FA] dark:hover:bg-[#302B36]"
                            >
                                <X size={19} />
                            </button>
                        </div>

                        <form onSubmit={handleCreate} className="space-y-4 p-5">
                            {error && (
                                <div className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/20 dark:text-red-300">
                                    <AlertCircle size={17} className="mt-0.5 shrink-0" />
                                    {error}
                                </div>
                            )}

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className={labelClass}>
                                        Question Number *
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        step="1"
                                        required
                                        value={form.questionNumber}
                                        onChange={(e) =>
                                            updateForm("questionNumber", e.target.value)
                                        }
                                        className={inputClass}
                                        placeholder="1"
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>
                                        Position *
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        step="1"
                                        required
                                        value={form.position}
                                        onChange={(e) =>
                                            updateForm("position", e.target.value)
                                        }
                                        className={inputClass}
                                        placeholder="1"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Question Type *
                                </label>
                                <select
                                    required
                                    value={form.questionType}
                                    onChange={(e) =>
                                        updateForm("questionType", e.target.value)
                                    }
                                    className={inputClass}
                                >
                                    {QUESTION_TYPES.map((type) => (
                                        <option key={type} value={type}>
                                            {formatQuestionType(type)}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Marks (Optional)
                                </label>
                                <input
                                    type="number"
                                    min="0.01"
                                    max="999.99"
                                    step="0.01"
                                    value={form.marks}
                                    onChange={(e) =>
                                        updateForm("marks", e.target.value)
                                    }
                                    className={inputClass}
                                    placeholder="e.g. 1"
                                />
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Question Content (JSON) *
                                </label>
                                <textarea
                                    required
                                    rows={9}
                                    value={form.content}
                                    onChange={(e) =>
                                        updateForm("content", e.target.value)
                                    }
                                    spellCheck={false}
                                    className={`${inputClass} resize-y font-mono text-xs leading-6`}
                                    placeholder={'{\n  "questionText": "Enter your question here"\n}'}
                                />
                                <p className="mt-2 text-xs text-[#8A9ABB] dark:text-[#91899B]">
                                    Enter a valid JSON object matching your question content structure.
                                </p>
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
                                    className="flex items-center justify-center gap-2 rounded-xl bg-[#FF2454] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#E91E4D] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {saving ? (
                                        <>
                                            <Loader2 size={16} className="animate-spin" />
                                            Creating...
                                        </>
                                    ) : (
                                        <>
                                            <Plus size={17} />
                                            Create Question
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
