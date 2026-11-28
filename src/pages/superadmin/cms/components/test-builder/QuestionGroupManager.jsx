
import React, { useCallback, useEffect, useState } from "react";
import {
  Plus,
  RefreshCw,
  Layers3,
  FileText,
  Trash2,
  X,
  AlertCircle,
  BookOpen,
} from "lucide-react";

import cmsService from "../../../../../services/super-admin/cmsService";
import QuestionManager from "./QuestionManager";

const inputClass =
  "w-full rounded-xl border border-[#E2E8F5] bg-white px-4 py-3 text-sm text-[#10265F] outline-none transition focus:border-[#3155B8] focus:ring-2 focus:ring-[#3155B8]/10 dark:border-[#3B3441] dark:bg-[#19171E] dark:text-white";

const EMPTY_FORM = {
  title: "",
  position: "1",
  instructions: "",
  passage: "",
};

function unwrap(response) {
  return response?.data?.data ?? response?.data ?? response;
}

function getGroups(response) {
  const data = unwrap(response);

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.groups)) return data.groups;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.data?.groups)) return data.data.groups;

  return [];
}

function getError(error) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    "Something went wrong. Please try again."
  );
}

function parseJsonField(value, fieldName) {
  if (!value.trim()) return undefined;

  let parsed;

  try {
    parsed = JSON.parse(value);
  } catch {
    throw new Error(`${fieldName} must contain valid JSON.`);
  }

  if (
    parsed === null ||
    typeof parsed !== "object" ||
    Array.isArray(parsed)
  ) {
    throw new Error(`${fieldName} must be a JSON object.`);
  }

  return parsed;
}

export default function QuestionGroupManager({ part, section }) {
  const partId = part?.id;

  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);

  const loadGroups = useCallback(async () => {
    if (!partId) return;

    setLoading(true);
    setError("");

    try {
      const response = await cmsService.getGroupsByPart(partId);
      setGroups(getGroups(response));
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }, [partId]);

  useEffect(() => {
    loadGroups();
  }, [loadGroups]);

  const openCreateModal = () => {
    setForm({
      ...EMPTY_FORM,
      position: String(groups.length + 1),
    });
    setFormError("");
    setShowModal(true);
  };

  const handleCreate = async (event) => {
    event.preventDefault();

    if (!partId) {
      setFormError("Part ID is missing.");
      return;
    }

    const position = Number(form.position);

    if (!form.title.trim()) {
      setFormError("Please enter a group title.");
      return;
    }

    if (!Number.isInteger(position) || position < 1) {
      setFormError("Position must be a positive integer.");
      return;
    }

    let instructions;
    let passage;

    try {
      instructions = parseJsonField(
        form.instructions,
        "Instructions"
      );

      passage = parseJsonField(form.passage, "Passage");
    } catch (err) {
      setFormError(err.message);
      return;
    }

    const payload = {
      testPartId: partId,
      title: form.title.trim(),
      position,
      ...(instructions !== undefined ? { instructions } : {}),
      ...(passage !== undefined ? { passage } : {}),
    };

    setSaving(true);
    setFormError("");

    try {
      await cmsService.createQuestionGroup(payload);
      setShowModal(false);
      setForm(EMPTY_FORM);
      await loadGroups();
    } catch (err) {
      setFormError(getError(err));
    } finally {
      setSaving(false);
    }
  };

  if (!partId) return null;

  return (
    <div className="mt-5 border-t border-[#EEF1F8] pt-5 dark:border-[#3B3441]">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h4 className="flex items-center gap-2 text-sm font-extrabold text-[#10265F] dark:text-white">
            <Layers3 size={17} className="text-[#3155B8] dark:text-[#A9B8FF]" />
            Question Groups
          </h4>
          <p className="mt-1 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
            Organise questions into groups inside this part.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-[#FF2454] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#E91E4D]"
        >
          <Plus size={15} />
          Add Group
        </button>
      </div>

      {loading ? (
        <div className="rounded-xl border border-[#E5EAF6] bg-[#F8FAFF] px-4 py-8 text-center dark:border-[#3B3441] dark:bg-[#19171E]">
          <RefreshCw
            size={22}
            className="mx-auto animate-spin text-[#FF2454]"
          />
          <p className="mt-2 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
            Loading question groups...
          </p>
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/20">
          <p className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400">
            <AlertCircle size={16} />
            {error}
          </p>
          <button
            type="button"
            onClick={loadGroups}
            className="mt-3 text-xs font-bold text-red-600 underline dark:text-red-400"
          >
            Try again
          </button>
        </div>
      ) : groups.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#DCE3F2] bg-[#F8FAFF] px-4 py-8 text-center dark:border-[#3B3441] dark:bg-[#19171E]">
          <BookOpen
            size={25}
            className="mx-auto text-[#8A9ABB] dark:text-[#B0A5BD]"
          />
          <p className="mt-2 text-sm font-bold text-[#10265F] dark:text-white">
            No question groups yet
          </p>
          <p className="mt-1 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
            Create a group to organise questions for this part.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {groups.map((group, index) => (
            <div
              key={group.id || index}
              className="rounded-xl border border-[#E5EAF6] bg-[#F8FAFF] p-4 dark:border-[#3B3441] dark:bg-[#19171E]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#3155B8] dark:bg-[#302A3B] dark:text-[#A9B8FF]">
                    <FileText size={17} />
                  </div>

                  <div className="min-w-0">
                    <h5 className="truncate text-sm font-bold text-[#10265F] dark:text-white">
                      {group.title || `Question Group ${index + 1}`}
                    </h5>

                    <p className="mt-1 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
                      Position: {group.position ?? index + 1}
                    </p>
                  </div>
                </div>

                <span className="rounded-lg bg-white px-2 py-1 text-[10px] font-bold text-[#7183A7] dark:bg-[#302A36] dark:text-[#B0A5BD]">
                  Group {index + 1}
                </span>
              </div>

              {/* Questions inside this group */}
              <QuestionManager
                group={group}
                part={part}
                section={section}
              />
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-xl rounded-2xl border border-[#E5EAF6] bg-white shadow-2xl dark:border-[#3B3441] dark:bg-[#211E27]">
            <div className="flex items-center justify-between border-b border-[#EEF1F8] px-6 py-5 dark:border-[#3B3441]">
              <div>
                <h3 className="text-lg font-extrabold text-[#10265F] dark:text-white">
                  Create Question Group
                </h3>
                <p className="mt-1 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
                  Add a group inside this test part.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowModal(false)}
                disabled={saving}
                className="rounded-lg p-2 text-[#7183A7] hover:bg-[#F0F3FF] dark:hover:bg-[#302A36]"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 p-6">
              <div>
                <label className="mb-2 block text-xs font-bold text-[#10265F] dark:text-white">
                  Group Title *
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      title: event.target.value,
                    }))
                  }
                  placeholder="e.g. Questions 1–5"
                  maxLength={200}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold text-[#10265F] dark:text-white">
                  Position *
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={form.position}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      position: event.target.value,
                    }))
                  }
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold text-[#10265F] dark:text-white">
                  Instructions JSON
                </label>
                <textarea
                  rows={3}
                  value={form.instructions}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      instructions: event.target.value,
                    }))
                  }
                  placeholder={'{"text":"Choose the correct answers."}'}
                  className={`${inputClass} resize-y font-mono text-xs`}
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold text-[#10265F] dark:text-white">
                  Passage JSON (Optional)
                </label>
                <textarea
                  rows={4}
                  value={form.passage}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      passage: event.target.value,
                    }))
                  }
                  placeholder={'{"text":"Enter your reading passage here."}'}
                  className={`${inputClass} resize-y font-mono text-xs`}
                />
              </div>

              {formError && (
                <p className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-600 dark:bg-red-950/20 dark:text-red-400">
                  <AlertCircle size={15} className="mt-0.5 shrink-0" />
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-[#EEF1F8] pt-4 dark:border-[#3B3441]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                  className="rounded-xl border border-[#E2E8F5] px-4 py-2.5 text-sm font-bold text-[#7183A7] dark:border-[#3B3441] dark:text-[#B0A5BD]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#FF2454] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#E91E4D] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving && (
                    <RefreshCw size={15} className="animate-spin" />
                  )}
                  {saving ? "Creating..." : "Create Group"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
