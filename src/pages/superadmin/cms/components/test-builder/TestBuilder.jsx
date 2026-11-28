
import React, { useEffect, useState } from "react";
import {
    BookOpen,
    Headphones,
    BookText,
    PenLine,
    Mic,
    RefreshCw,
    Layers3,
    AlertCircle,
    Plus,
    X,
    Clock,
    CheckCircle2,
    AlertTriangle,
    ShieldCheck,
} from "lucide-react";

import cmsService from "../../../../../services/super-admin/cmsService";
import PartManager from "./PartManager";

const MODULE_ICONS = {
    LISTENING: Headphones,
    READING: BookText,
    WRITING: PenLine,
    SPEAKING: Mic,
};

const MODULE_COLORS = {
    LISTENING: "bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400",
    READING: "bg-purple-50 text-purple-600 dark:bg-purple-500/10 dark:text-purple-400",
    WRITING: "bg-orange-50 text-orange-600 dark:bg-orange-500/10 dark:text-orange-400",
    SPEAKING: "bg-pink-50 text-pink-600 dark:bg-pink-500/10 dark:text-pink-400",
};

const EMPTY_MODULE = {
    section: "LISTENING",
    position: 1,
    durationMinutes: 30,
    instructions: "",
};

const inputClass =
    "w-full rounded-xl border border-[#DCE4F5] bg-white px-4 py-3 text-sm text-[#10265F] outline-none transition focus:border-[#FF2454] focus:ring-2 focus:ring-rose-100 dark:border-[#514052] dark:bg-[#19171E] dark:text-white dark:focus:ring-rose-500/10";

function unwrap(response) {
    let result = response?.data ?? response;

    if (result?.data !== undefined) {
        result = result.data;
    }

    return result;
}

function getError(error) {
    return (
        error?.response?.data?.message ||
        error?.message ||
        "Something went wrong."
    );
}

function getModules(response) {
    const result = unwrap(response);

    if (Array.isArray(result)) return result;

    return (
        result?.modules ||
        result?.items ||
        result?.results ||
        result?.data?.modules ||
        []
    );
}

function formatStatus(status) {
    if (!status) return "UNKNOWN";

    return String(status)
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function StatusBadge({ status }) {
    const normalized = String(status || "").toUpperCase();

    const styles = {
        DRAFT:
            "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
        PUBLISHED:
            "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
        IN_REVIEW:
            "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400",
        ARCHIVED:
            "bg-gray-100 text-gray-600 dark:bg-gray-500/10 dark:text-gray-400",
    };

    return (
        <span
            className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${styles[normalized] ||
                "bg-gray-100 text-gray-600 dark:bg-gray-500/10 dark:text-gray-400"
                }`}
        >
            {formatStatus(status)}
        </span>
    );
}

function EmptyState({ onRefresh, onCreate }) {
    return (
        <div className="rounded-2xl border border-dashed border-[#DCE4F5] bg-white px-6 py-14 text-center dark:border-[#514052] dark:bg-[#211E27]">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F0F3FF] text-[#7183A7] dark:bg-[#302A36] dark:text-[#B0A5BD]">
                <Layers3 size={26} />
            </div>

            <h3 className="mt-4 text-lg font-bold text-[#10265F] dark:text-white">
                No modules found
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#7183A7] dark:text-[#B0A5BD]">
                Start building this IELTS test by creating its first module.
            </p>

            <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button
                    type="button"
                    onClick={onCreate}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#FF2454] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#E91E4D]"
                >
                    <Plus size={16} />
                    Create Module
                </button>

                <button
                    type="button"
                    onClick={onRefresh}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#DCE4F5] px-4 py-2.5 text-sm font-semibold text-[#506995] dark:border-[#514052] dark:text-[#B0A5BD]"
                >
                    <RefreshCw size={15} />
                    Refresh
                </button>
            </div>
        </div>
    );
}

function ModuleModal({
    form,
    setForm,
    onClose,
    onSubmit,
    saving,
    error,
}) {
    const updateField = (field, value) => {
        setForm((previous) => ({
            ...previous,
            [field]: value,
        }));
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm">
            <div className="my-auto w-full max-w-xl rounded-2xl bg-white shadow-2xl dark:bg-[#211E27]">
                <div className="flex items-center justify-between border-b border-[#E9EEFA] p-5 dark:border-[#3B3441]">
                    <div>
                        <h3 className="text-lg font-extrabold text-[#10265F] dark:text-white">
                            Create IELTS Module
                        </h3>
                        <p className="mt-1 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
                            Add a section to this test version.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={saving}
                        className="rounded-lg p-2 text-[#7183A7] hover:bg-[#F5F7FF] dark:hover:bg-[#302A36]"
                    >
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={onSubmit} className="space-y-5 p-5">
                    {error && (
                        <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
                            {error}
                        </div>
                    )}

                    <div>
                        <label className="mb-2 block text-sm font-semibold text-[#10265F] dark:text-white">
                            IELTS Section
                        </label>

                        <select
                            value={form.section}
                            onChange={(event) =>
                                updateField("section", event.target.value)
                            }
                            className={inputClass}
                            required
                        >
                            <option value="LISTENING">Listening</option>
                            <option value="READING">Reading</option>
                            <option value="WRITING">Writing</option>
                            <option value="SPEAKING">Speaking</option>
                        </select>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="mb-2 block text-sm font-semibold text-[#10265F] dark:text-white">
                                Position
                            </label>

                            <input
                                type="number"
                                min="1"
                                step="1"
                                value={form.position}
                                onChange={(event) =>
                                    updateField("position", event.target.value)
                                }
                                className={inputClass}
                                required
                            />
                            <p className="mt-1 text-xs text-[#8A9ABB]">
                                Display order of this module.
                            </p>
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-semibold text-[#10265F] dark:text-white">
                                Duration (minutes)
                            </label>

                            <div className="relative">
                                <Clock
                                    size={17}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A9ABB]"
                                />

                                <input
                                    type="number"
                                    min="1"
                                    step="1"
                                    value={form.durationMinutes}
                                    onChange={(event) =>
                                        updateField("durationMinutes", event.target.value)
                                    }
                                    className={`${inputClass} pl-10`}
                                    required
                                />
                            </div>
                        </div>
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-semibold text-[#10265F] dark:text-white">
                            Instructions
                            <span className="ml-2 font-normal text-[#8A9ABB]">
                                Optional
                            </span>
                        </label>

                        <textarea
                            rows={4}
                            value={form.instructions}
                            onChange={(event) =>
                                updateField("instructions", event.target.value)
                            }
                            placeholder="Enter instructions for this IELTS section..."
                            className={inputClass}
                        />

                        <p className="mt-1 text-xs text-[#8A9ABB]">
                            These instructions will be stored as a JSON object.
                        </p>
                    </div>

                    <div className="flex justify-end gap-3 border-t border-[#E9EEFA] pt-4 dark:border-[#3B3441]">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={saving}
                            className="rounded-xl border border-[#DCE4F5] px-4 py-2.5 text-sm font-semibold text-[#506995] dark:border-[#514052] dark:text-[#B0A5BD]"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={saving}
                            className="inline-flex items-center gap-2 rounded-xl bg-[#FF2454] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#E91E4D] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {saving && <RefreshCw size={15} className="animate-spin" />}
                            {saving ? "Creating..." : "Create Module"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function TestBuilder({ selectedVersion = null }) {
    const [version, setVersion] = useState(null);
    const [modules, setModules] = useState([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [modalError, setModalError] = useState("");
    const [showModal, setShowModal] = useState(false);
    const [form, setForm] = useState(EMPTY_MODULE);
    const [validating, setValidating] = useState(false);
    const [publishing, setPublishing] = useState(false);
    const [validationResult, setValidationResult] = useState(null);
    const [validationError, setValidationError] = useState("");

    const versionId = selectedVersion?.id || selectedVersion?.versionId;

    const loadVersion = async () => {
        if (!versionId) {
            setVersion(null);
            setModules([]);
            return;
        }

        try {
            setLoading(true);
            setError("");

            const [versionResponse, modulesResponse] = await Promise.all([
                cmsService.getTestVersionById(versionId),
                cmsService.getModulesByVersion(versionId),
            ]);

            const versionData = unwrap(versionResponse);
            const moduleData = getModules(modulesResponse);

            setVersion(versionData?.version || versionData);
            setModules(Array.isArray(moduleData) ? moduleData : []);
        } catch (err) {
            setError(getError(err));
            setModules([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadVersion();
    }, [versionId]);

    const openCreateModal = () => {
        setModalError("");

        setForm({
            ...EMPTY_MODULE,
            position: modules.length + 1,
        });

        setShowModal(true);
    };

    const handleCreateModule = async (event) => {
        event.preventDefault();

        if (!versionId) return;

        const position = Number(form.position);
        const durationMinutes = Number(form.durationMinutes);

        if (
            !Number.isInteger(position) ||
            position < 1 ||
            !Number.isInteger(durationMinutes) ||
            durationMinutes < 1
        ) {
            setModalError("Position and duration must be positive whole numbers.");
            return;
        }

        try {
            setSaving(true);
            setModalError("");

            const payload = {
                testVersionId: versionId,
                section: form.section,
                position,
                durationSeconds: durationMinutes * 60,
            };

            if (form.instructions.trim()) {
                payload.instructions = {
                    text: form.instructions.trim(),
                };
            }

            await cmsService.createTestModule(payload);

            setShowModal(false);
            setForm(EMPTY_MODULE);

            await loadVersion();
        } catch (err) {
            setModalError(getError(err));
        } finally {
            setSaving(false);
        }
    };

    const handleValidateTest = async () => {
        if (!versionId) return;

        try {
            setValidating(true);
            setValidationError("");
            setValidationResult(null);

            const response = await cmsService.validateTestVersion(versionId);
            const result = unwrap(response);

            setValidationResult(result);

            if (!result?.valid) {
                setValidationError(
                    "Validation failed. Please fix the errors before publishing."
                );
            }
        } catch (err) {
            setValidationError(getError(err));
        } finally {
            setValidating(false);
        }
    };

    const handlePublishTest = async () => {
        if (!versionId || !validationResult?.valid) return;

        const confirmed = window.confirm(
            "Are you sure you want to publish this IELTS test version? Published content should be treated as read-only."
        );

        if (!confirmed) return;

        try {
            setPublishing(true);
            setError("");

            await cmsService.publishTestVersion(versionId);

            setValidationResult(null);
            setValidationError("");

            await loadVersion();
        } catch (err) {
            setError(getError(err));
        } finally {
            setPublishing(false);
        }
    };

    if (!versionId) {
        return (
            <div className="rounded-2xl border border-dashed border-[#DCE4F5] bg-white px-6 py-16 text-center dark:border-[#514052] dark:bg-[#211E27]">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F0F3FF] text-[#10265F] dark:bg-[#302A36] dark:text-white">
                    <BookOpen size={30} />
                </div>

                <h2 className="mt-5 text-xl font-extrabold text-[#10265F] dark:text-white">
                    Select a test version
                </h2>

                <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-[#7183A7] dark:text-[#B0A5BD]">
                    Go to Books & Tests, open a test, and select one of its versions to
                    start building its IELTS modules.
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="rounded-2xl border border-[#E5EAF6] bg-white p-5 shadow-sm dark:border-[#3B3441] dark:bg-[#211E27] sm:p-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div>
                        <div className="flex items-center gap-2 text-sm font-semibold text-[#7183A7] dark:text-[#B0A5BD]">
                            <BookOpen size={16} />
                            Test Builder
                        </div>

                        <h2 className="mt-2 text-xl font-extrabold text-[#10265F] dark:text-white">
                            {version?.title ||
                                selectedVersion?.title ||
                                "Test Version"}
                        </h2>

                        <p className="mt-1 text-sm text-[#7183A7] dark:text-[#B0A5BD]">
                            Version ID: {versionId}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <StatusBadge
                            status={version?.status || selectedVersion?.status}
                        />

                        <button
                            type="button"
                            onClick={loadVersion}
                            disabled={loading}
                            className="inline-flex items-center gap-2 rounded-xl border border-[#E5EAF6] px-3 py-2 text-sm font-semibold text-[#506995] transition hover:bg-[#F5F7FF] disabled:opacity-50 dark:border-[#514052] dark:text-[#B0A5BD] dark:hover:bg-[#302A36]"
                        >
                            <RefreshCw
                                size={15}
                                className={loading ? "animate-spin" : ""}
                            />
                            Refresh
                        </button>

                        <button
                            type="button"
                            onClick={handleValidateTest}
                            disabled={loading || validating || publishing || version?.status === "PUBLISHED"}
                            className="inline-flex items-center gap-2 rounded-xl border border-[#E5EAF6] px-4 py-2.5 text-sm font-bold text-[#506995] transition hover:bg-[#F5F7FF] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#514052] dark:text-[#B0A5BD] dark:hover:bg-[#302A36]"
                        >
                            {validating ? (
                                <RefreshCw size={16} className="animate-spin" />
                            ) : (
                                <ShieldCheck size={16} />
                            )}

                            {validating ? "Validating..." : "Validate Test"}
                        </button>

                        <button
                            type="button"
                            onClick={handlePublishTest}
                            disabled={
                                !validationResult?.valid ||
                                publishing ||
                                validating ||
                                loading ||
                                version?.status === "PUBLISHED"
                            }
                            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            {publishing ? (
                                <RefreshCw size={16} className="animate-spin" />
                            ) : (
                                <CheckCircle2 size={16} />
                            )}

                            {publishing ? "Publishing..." : "Publish Test"}
                        </button>

                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="inline-flex items-center gap-2 rounded-xl bg-[#FF2454] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#E91E4D]"
                        >
                            <Plus size={16} />
                            Add Module
                        </button>
                    </div>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-xl bg-[#F5F7FF] p-4 dark:bg-[#19171E]">
                        <p className="text-xs font-semibold text-[#7183A7] dark:text-[#B0A5BD]">
                            Modules
                        </p>
                        <p className="mt-1 text-2xl font-extrabold text-[#10265F] dark:text-white">
                            {modules.length}
                        </p>
                    </div>

                    <div className="rounded-xl bg-[#F5F7FF] p-4 dark:bg-[#19171E]">
                        <p className="text-xs font-semibold text-[#7183A7] dark:text-[#B0A5BD]">
                            Version Status
                        </p>
                        <p className="mt-2 text-sm font-bold text-[#10265F] dark:text-white">
                            {formatStatus(version?.status || selectedVersion?.status)}
                        </p>
                    </div>

                    <div className="rounded-xl bg-[#F5F7FF] p-4 dark:bg-[#19171E]">
                        <p className="text-xs font-semibold text-[#7183A7] dark:text-[#B0A5BD]">
                            Last Updated
                        </p>
                        <p className="mt-2 text-sm font-bold text-[#10265F] dark:text-white">
                            {version?.updatedAt
                                ? new Date(version.updatedAt).toLocaleDateString()
                                : "Not available"}
                        </p>
                    </div>
                </div>
            </div>

            {error && (
                <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300">
                    <AlertCircle size={18} className="mt-0.5 shrink-0" />
                    <p>{error}</p>
                </div>
            )}

            {validationError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300">
                    <div className="flex items-center gap-2 font-bold">
                        <AlertTriangle size={18} />
                        Validation Failed
                    </div>

                    <p className="mt-2">{validationError}</p>
                </div>
            )}

            {validationResult && (
                <div className="space-y-4 rounded-2xl border border-[#E5EAF6] bg-white p-5 shadow-sm dark:border-[#3B3441] dark:bg-[#211E27]">

                    <div className="flex items-center gap-3">
                        {validationResult.valid ? (
                            <CheckCircle2 size={24} className="text-emerald-500" />
                        ) : (
                            <AlertTriangle size={24} className="text-red-500" />
                        )}

                        <div>
                            <h3 className="font-extrabold text-[#10265F] dark:text-white">
                                {validationResult.valid
                                    ? "Test Validation Passed"
                                    : "Test Validation Failed"}
                            </h3>

                            <p className="text-xs text-[#7183A7] dark:text-[#B0A5BD]">
                                {validationResult.testTitle || "IELTS Test"} · {formatStatus(validationResult.status)}
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {[
                            {
                                label: "Modules",
                                value: validationResult.summary?.modules ?? 0,
                            },
                            {
                                label: "Questions",
                                value: validationResult.summary?.questions ?? 0,
                            },
                            {
                                label: "Errors",
                                value: validationResult.summary?.errors ?? validationResult.errors?.length ?? 0,
                            },
                            {
                                label: "Warnings",
                                value: validationResult.summary?.warnings ?? validationResult.warnings?.length ?? 0,
                            },
                        ].map((item) => (
                            <div
                                key={item.label}
                                className="rounded-xl bg-[#F5F7FF] p-3 dark:bg-[#19171E]"
                            >
                                <p className="text-xs text-[#7183A7] dark:text-[#B0A5BD]">
                                    {item.label}
                                </p>

                                <p className="mt-1 text-xl font-extrabold text-[#10265F] dark:text-white">
                                    {item.value}
                                </p>
                            </div>
                        ))}
                    </div>

                    {validationResult.errors?.length > 0 && (
                        <div>
                            <h4 className="mb-2 text-sm font-bold text-red-600 dark:text-red-400">
                                Errors
                            </h4>

                            <div className="space-y-2">
                                {validationResult.errors.map((item, index) => (
                                    <div
                                        key={`${item.code}-${index}`}
                                        className="rounded-lg bg-red-50 p-3 text-sm dark:bg-red-500/10"
                                    >
                                        <p className="font-bold text-red-700 dark:text-red-300">
                                            {item.code}
                                        </p>

                                        <p className="mt-1 text-red-600 dark:text-red-200">
                                            {item.message}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {validationResult.warnings?.length > 0 && (
                        <div>
                            <h4 className="mb-2 text-sm font-bold text-amber-600 dark:text-amber-400">
                                Warnings
                            </h4>

                            <div className="space-y-2">
                                {validationResult.warnings.map((item, index) => (
                                    <div
                                        key={`${item.code}-${index}`}
                                        className="rounded-lg bg-amber-50 p-3 text-sm dark:bg-amber-500/10"
                                    >
                                        <p className="font-bold text-amber-700 dark:text-amber-300">
                                            {item.code}
                                        </p>

                                        <p className="mt-1 text-amber-700 dark:text-amber-200">
                                            {item.message}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {validationResult.valid && (
                        <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                            All validation checks passed. You can now publish this test.
                        </p>
                    )}
                </div>
            )}

            <div>
                <div className="mb-4 flex items-center justify-between gap-3">
                    <div>
                        <h3 className="text-lg font-extrabold text-[#10265F] dark:text-white">
                            IELTS Modules
                        </h3>
                        <p className="mt-1 text-sm text-[#7183A7] dark:text-[#B0A5BD]">
                            Manage the four sections of your IELTS test.
                        </p>
                    </div>

                    <span className="rounded-lg bg-[#F0F3FF] px-3 py-1.5 text-xs font-bold text-[#10265F] dark:bg-[#302A36] dark:text-white">
                        {modules.length} modules
                    </span>
                </div>

                {loading ? (
                    <div className="rounded-2xl border border-[#E5EAF6] bg-white px-6 py-16 text-center dark:border-[#3B3441] dark:bg-[#211E27]">
                        <RefreshCw
                            size={26}
                            className="mx-auto animate-spin text-[#FF2454]"
                        />
                        <p className="mt-3 text-sm font-semibold text-[#7183A7] dark:text-[#B0A5BD]">
                            Loading test modules...
                        </p>
                    </div>
                ) : modules.length === 0 ? (
                    <EmptyState
                        onRefresh={loadVersion}
                        onCreate={openCreateModal}
                    />
                ) : (
                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                        {modules.map((module, index) => (
                            <div
                                key={module.id || index}
                                className="rounded-2xl border border-[#E5EAF6] bg-white p-5 shadow-sm transition hover:shadow-md dark:border-[#3B3441] dark:bg-[#211E27]"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#3155B8] dark:bg-[#302A3B] dark:text-[#A9B8FF]">
                                        <Layers3 size={23} />
                                    </div>

                                    <span className="rounded-lg bg-[#F5F7FF] px-3 py-1.5 text-xs font-bold text-[#7183A7] dark:bg-[#19171E] dark:text-[#B0A5BD]">
                                        Module {module.position ?? index + 1}
                                    </span>
                                </div>

                                <h4 className="mt-4 text-lg font-extrabold text-[#10265F] dark:text-white">
                                    {formatStatus(module.section || module.moduleType)}
                                </h4>

                                <p className="mt-1 text-sm text-[#7183A7] dark:text-[#B0A5BD]">
                                    {module.title || "IELTS module"}
                                </p>

                                <div className="mt-4 flex items-center gap-2 border-t border-[#EEF1F8] pt-3 text-xs text-[#8A9ABB] dark:border-[#3B3441] dark:text-[#B0A5BD]">
                                    <Clock size={14} />
                                    {module.durationSeconds
                                        ? `${Math.round(module.durationSeconds / 60)} minutes`
                                        : "Duration unavailable"}
                                </div>

                                <PartManager module={module} />
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {showModal && (
                <ModuleModal
                    form={form}
                    setForm={setForm}
                    onClose={() => setShowModal(false)}
                    onSubmit={handleCreateModule}
                    saving={saving}
                    error={modalError}
                />
            )}
        </div>

    );
}
