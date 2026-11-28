
import React, { useEffect, useState } from "react";
import {
  Layers3,
  Plus,
  RefreshCw,
  X,
  FileText,
  Clock,
  AlertCircle,
} from "lucide-react";

import cmsService from "../../../../../services/super-admin/cmsService";
import QuestionGroupManager from "./QuestionGroupManager";
import PartAudioManager from "./PartAudioManager";

const inputClass =
  "w-full rounded-xl border border-[#DCE4F5] bg-white px-4 py-3 text-sm text-[#10265F] outline-none transition focus:border-[#FF2454] focus:ring-2 focus:ring-rose-100 dark:border-[#514052] dark:bg-[#19171E] dark:text-white dark:focus:ring-rose-500/10";

const EMPTY_FORM = {
  title: "",
  position: 1,
  instructions: "",
};

function unwrap(response) {
  let result = response?.data ?? response;

  if (result?.data !== undefined) {
    result = result.data;
  }

  return result;
}

function getParts(response) {
  const result = unwrap(response);

  if (Array.isArray(result)) return result;

  return (
    result?.parts ||
    result?.items ||
    result?.results ||
    result?.data?.parts ||
    []
  );
}

function getError(error) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong."
  );
}

export default function PartManager({ module }) {
  const [parts, setParts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const moduleId = module?.id;

  const loadParts = async () => {
    if (!moduleId) {
      setParts([]);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await cmsService.getPartsByModule(moduleId);
      const data = getParts(response);

      setParts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getError(err));
      setParts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadParts();
  }, [moduleId]);

  const openModal = () => {
    setModalError("");
    setForm({
      ...EMPTY_FORM,
      position: parts.length + 1,
    });
    setShowModal(true);
  };

  const handleCreate = async (event) => {
    event.preventDefault();

    const position = Number(form.position);

    if (!form.title.trim()) {
      setModalError("Part title is required.");
      return;
    }

    if (!Number.isInteger(position) || position < 1) {
      setModalError("Position must be a positive whole number.");
      return;
    }

    try {
      setSaving(true);
      setModalError("");

      const payload = {
        testModuleId: moduleId,
        title: form.title.trim(),
        position,
      };

      if (form.instructions.trim()) {
        payload.instructions = {
          text: form.instructions.trim(),
        };
      }

      await cmsService.createTestPart(payload);

      setShowModal(false);
      setForm(EMPTY_FORM);

      await loadParts();
    } catch (err) {
      setModalError(getError(err));
    } finally {
      setSaving(false);
    }
  };

  if (!moduleId) return null;

  return (
    <div className="mt-5 rounded-2xl border border-[#E5EAF6] bg-[#FAFBFF] p-4 dark:border-[#3B3441] dark:bg-[#19171E] sm:p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Layers3 size={17} className="text-[#FF2454]" />
            <h4 className="font-bold text-[#10265F] dark:text-white">
              Module Parts
            </h4>
            <span className="rounded-full bg-[#F0F3FF] px-2.5 py-1 text-xs font-bold text-[#506995] dark:bg-[#302A36] dark:text-[#B0A5BD]">
              {parts.length}
            </span>
          </div>

          <p className="mt-1 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
            Create and organise the parts inside this module.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={loadParts}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-[#DCE4F5] bg-white px-3 py-2.5 text-xs font-semibold text-[#506995] hover:bg-[#F5F7FF] disabled:opacity-50 dark:border-[#514052] dark:bg-[#211E27] dark:text-[#B0A5BD]"
          >
            <RefreshCw
              size={14}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={openModal}
            className="inline-flex items-center gap-2 rounded-xl bg-[#FF2454] px-3 py-2.5 text-xs font-bold text-white hover:bg-[#E91E4D]"
          >
            <Plus size={15} />
            Add Part
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-8 text-center">
          <RefreshCw
            size={22}
            className="mx-auto animate-spin text-[#FF2454]"
          />
          <p className="mt-2 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
            Loading parts...
          </p>
        </div>
      ) : parts.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-[#DCE4F5] px-4 py-8 text-center dark:border-[#514052]">
          <FileText
            size={25}
            className="mx-auto text-[#8A9ABB] dark:text-[#B0A5BD]"
          />
          <p className="mt-2 text-sm font-semibold text-[#10265F] dark:text-white">
            No parts created yet
          </p>
          <p className="mt-1 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
            Add the first part to this module.
          </p>
        </div>
      ) : (

        <div className="mt-4 space-y-3">
          {parts.map((part, index) => (
            <div
              key={part.id || index}
              className="rounded-xl border border-[#E5EAF6] bg-white p-4 dark:border-[#3B3441] dark:bg-[#211E27]"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F0F3FF] text-[#10265F] dark:bg-[#302A36] dark:text-white">
                    <FileText size={19} />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#10265F] dark:text-white">
                      {part.title}
                    </p>
                    <p className="mt-1 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
                      Part {part.position ?? index + 1}
                    </p>
                  </div>
                </div>

                <span className="flex shrink-0 items-center gap-1 rounded-lg bg-[#F5F7FF] px-2.5 py-1.5 text-xs font-semibold text-[#7183A7] dark:bg-[#302A36] dark:text-[#B0A5BD]">
                  <Clock size={13} />
                  {part.audioAssetKey ? "Audio attached" : "No audio"}
                </span>
              </div>

              <div className="mt-5 space-y-5">
                {module.section === "LISTENING" && (
                  <PartAudioManager part={part} />
                )}
                <QuestionGroupManager
                  part={part}
                  section={module.section}
                />
              </div>
            </div>
          ))}
        </div>

      )}

      {showModal && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-lg rounded-2xl bg-white shadow-2xl dark:bg-[#211E27]">
            <div className="flex items-center justify-between border-b border-[#E9EEFA] p-5 dark:border-[#3B3441]">
              <div>
                <h3 className="text-lg font-extrabold text-[#10265F] dark:text-white">
                  Create Module Part
                </h3>
                <p className="mt-1 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
                  Add a new part to {module.section || "this module"}.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowModal(false)}
                disabled={saving}
                className="rounded-lg p-2 text-[#7183A7] hover:bg-[#F5F7FF] dark:hover:bg-[#302A36]"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-5 p-5">
              {modalError && (
                <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
                  {modalError}
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#10265F] dark:text-white">
                  Part Title
                </label>

                <input
                  type="text"
                  maxLength={200}
                  value={form.title}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      title: event.target.value,
                    }))
                  }
                  placeholder="Example: Listening Part 1"
                  className={inputClass}
                  required
                />
              </div>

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
                    setForm((previous) => ({
                      ...previous,
                      position: event.target.value,
                    }))
                  }
                  className={inputClass}
                  required
                />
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
                    setForm((previous) => ({
                      ...previous,
                      instructions: event.target.value,
                    }))
                  }
                  placeholder="Enter instructions for this part..."
                  className={inputClass}
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-[#E9EEFA] pt-4 dark:border-[#3B3441]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                  className="rounded-xl border border-[#DCE4F5] px-4 py-2.5 text-sm font-semibold text-[#506995] dark:border-[#514052] dark:text-[#B0A5BD]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#FF2454] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#E91E4D] disabled:opacity-60"
                >
                  {saving && (
                    <RefreshCw size={15} className="animate-spin" />
                  )}
                  {saving ? "Creating..." : "Create Part"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
