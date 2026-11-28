
import React, { useCallback, useState } from "react";
import {
  Plus,
  RefreshCw,
  Trash2,
  X,
  Save,
  AlertCircle,
  CheckCircle2,
  Table2,
  Eye,
  Loader2,
} from "lucide-react";


import cmsService from "../../../../../services/super-admin/cmsService";


const EMPTY_FORM = {
  testVersionId: "",
  section: "LISTENING",
  version: "1",
  conversionTable: `{
  "39": 9,
  "37": 8.5,
  "35": 8,
  "32": 7.5,
  "30": 7,
  "26": 6.5,
  "23": 6,
  "18": 5.5,
  "16": 5
}`,
};

const inputClass =
  "h-11 w-full rounded-xl border border-[#E7ECF8] bg-[#FBFCFF] px-3 text-sm text-[#10265F] outline-none transition focus:border-[#FF2454] focus:ring-2 focus:ring-rose-100 dark:border-[#3B3441] dark:bg-[#19171E] dark:text-white";

const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF2454] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-rose-600 disabled:cursor-not-allowed disabled:opacity-50";

function unwrap(response) {
  let value = response?.data ?? response;

  if (value?.data !== undefined) {
    value = value.data;
  }

  return value;
}

function getArray(response) {
  const value = unwrap(response);

  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.conversions)) return value.conversions;
  if (Array.isArray(value?.data)) return value.data;

  return [];
}

function getError(error) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong. Please try again."
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-[#10265F] dark:text-white">
        {label}
      </label>
      {children}
    </div>
  );
}

function Status({ section }) {
  const isListening = section === "LISTENING";

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-bold ${
        isListening
          ? "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
          : "bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300"
      }`}
    >
      {section}
    </span>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl dark:bg-[#211E27]">
        <div className="sticky top-0 flex items-center justify-between border-b border-[#E9EEFA] bg-white px-5 py-4 dark:border-[#3B3441] dark:bg-[#211E27]">
          <h2 className="text-lg font-bold text-[#10265F] dark:text-white">
            {title}
          </h2>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[#7183A7] transition hover:bg-[#F5F7FF] dark:hover:bg-[#302A36]"
          >
            <X size={19} />
          </button>
        </div>

        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export default function BandConversions() {
  const [testVersionId, setTestVersionId] = useState("");
  const [conversions, setConversions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [selectedConversion, setSelectedConversion] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const loadConversions = useCallback(async () => {
    if (!testVersionId.trim()) {
      setError("Please enter a Test Version ID.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await cmsService.getBandConversionsByVersion(
        testVersionId.trim()
      );

      setConversions(getArray(response));
    } catch (err) {
      setError(getError(err));
      setConversions([]);
    } finally {
      setLoading(false);
    }
  }, [testVersionId]);

  const openCreateModal = () => {
    setForm({
      ...EMPTY_FORM,
      testVersionId: testVersionId.trim(),
    });
    setSelectedConversion(null);
    setError("");
    setSuccess("");
    setShowModal(true);
  };

  const handleSave = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.testVersionId.trim()) {
      setError("Test Version ID is required.");
      return;
    }

    let conversionTable;

    try {
      conversionTable = JSON.parse(form.conversionTable);
    } catch (err) {
      setError(`Invalid conversion table JSON: ${err.message}`);
      return;
    }

    if (
      !conversionTable ||
      typeof conversionTable !== "object" ||
      Array.isArray(conversionTable)
    ) {
      setError("Conversion table must be a JSON object.");
      return;
    }

    const version = Number(form.version);

    if (!Number.isInteger(version) || version < 1) {
      setError("Conversion version must be a positive integer.");
      return;
    }

    const payload = {
      testVersionId: form.testVersionId.trim(),
      section: form.section,
      version,
      conversionTable,
    };

    setSaving(true);

    try {
      await cmsService.createBandConversion(payload);

      setShowModal(false);
      setSuccess("Band conversion created successfully.");

      if (payload.testVersionId === testVersionId.trim()) {
        await loadConversions();
      }
    } catch (err) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (conversion) => {
    if (!conversion?.id) {
      setError("Conversion ID is missing. Cannot delete this record.");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this band conversion?"
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await cmsService.deleteBandConversion(conversion.id);

      setConversions((previous) =>
        previous.filter((item) => item.id !== conversion.id)
      );

      setSuccess("Band conversion deleted successfully.");
    } catch (err) {
      setError(getError(err));
    }
  };

  const closeModal = () => {
    if (saving) return;
    setShowModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#10265F] dark:text-white">
            IELTS Band Conversions
          </h2>
          <p className="mt-1 text-sm text-[#7183A7] dark:text-[#B0A5BD]">
            Manage raw score to IELTS band score conversion tables.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className={buttonClass}
        >
          <Plus size={18} />
          Add Conversion
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
          <CheckCircle2 size={18} />
          {success}
        </div>
      )}

      {/* Search by version */}
      <div className="rounded-2xl border border-[#E9EEFA] bg-white p-5 dark:border-[#3B3441] dark:bg-[#211E27]">
        <h3 className="font-bold text-[#10265F] dark:text-white">
          Find Test Version Conversions
        </h3>

        <p className="mt-1 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
          Enter a test version UUID to load its existing conversion tables.
        </p>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            value={testVersionId}
            onChange={(event) => setTestVersionId(event.target.value)}
            placeholder="Enter Test Version ID"
            className={inputClass}
          />

          <button
            type="button"
            onClick={loadConversions}
            disabled={loading || !testVersionId.trim()}
            className={buttonClass}
          >
            {loading ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <RefreshCw size={17} />
            )}
            Load
          </button>
        </div>
      </div>

      {/* Conversion list */}
      <div className="overflow-hidden rounded-2xl border border-[#E9EEFA] bg-white dark:border-[#3B3441] dark:bg-[#211E27]">
        <div className="flex items-center justify-between border-b border-[#E9EEFA] px-5 py-4 dark:border-[#3B3441]">
          <div className="flex items-center gap-2">
            <Table2 size={19} className="text-[#FF2454]" />
            <h3 className="font-bold text-[#10265F] dark:text-white">
              Conversion Tables
            </h3>
          </div>

          <span className="rounded-full bg-[#F1F4FC] px-3 py-1 text-xs font-bold text-[#506995] dark:bg-[#302A36] dark:text-[#B0A5BD]">
            {conversions.length} Records
          </span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-sm text-[#7183A7]">
            <Loader2 size={19} className="animate-spin" />
            Loading conversions...
          </div>
        ) : conversions.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-14 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1F4FC] text-[#8A9ABB] dark:bg-[#302A36]">
              <Table2 size={27} />
            </div>

            <h3 className="mt-4 font-bold text-[#10265F] dark:text-white">
              No Conversion Tables Found
            </h3>

            <p className="mt-1 max-w-sm text-sm text-[#7183A7] dark:text-[#B0A5BD]">
              Enter a test version ID and load its conversion tables, or create
              a new conversion.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E9EEFA] dark:divide-[#3B3441]">
            {conversions.map((conversion, index) => (
              <div
                key={conversion.id || index}
                className="flex flex-col gap-4 p-5 transition hover:bg-[#FBFCFF] dark:hover:bg-[#302A36]/40 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <Status section={conversion.section} />

                    <span className="rounded-full bg-[#F1F4FC] px-3 py-1 text-xs font-bold text-[#506995] dark:bg-[#302A36] dark:text-[#B0A5BD]">
                      Version {conversion.version}
                    </span>
                  </div>

                  <p className="mt-3 break-all text-xs text-[#7183A7] dark:text-[#B0A5BD]">
                    Conversion ID: {conversion.id || "Not available"}
                  </p>

                  <p className="mt-1 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
                    Test Version: {conversion.testVersionId || testVersionId}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedConversion(conversion)}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#E9EEFA] px-3 py-2 text-xs font-bold text-[#506995] transition hover:bg-[#F5F7FF] dark:border-[#3B3441] dark:text-[#B0A5BD] dark:hover:bg-[#302A36]"
                  >
                    <Eye size={15} />
                    View Table
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(conversion)}
                    className="inline-flex items-center gap-2 rounded-lg border border-rose-100 px-3 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50 dark:border-rose-500/20 dark:text-rose-300 dark:hover:bg-rose-500/10"
                  >
                    <Trash2 size={15} />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Modal */}
      {showModal && (
        <Modal title="Create Band Conversion" onClose={closeModal}>
          <form onSubmit={handleSave} className="space-y-5">
            <Field label="Test Version ID">
              <input
                required
                value={form.testVersionId}
                onChange={(event) =>
                  setForm({
                    ...form,
                    testVersionId: event.target.value,
                  })
                }
                placeholder="Enter Test Version UUID"
                className={inputClass}
              />
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="IELTS Section">
                <select
                  value={form.section}
                  onChange={(event) =>
                    setForm({ ...form, section: event.target.value })
                  }
                  className={inputClass}
                >
                  <option value="LISTENING">Listening</option>
                  <option value="READING">Reading</option>
                </select>
              </Field>

              <Field label="Conversion Version">
                <input
                  required
                  type="number"
                  min="1"
                  step="1"
                  value={form.version}
                  onChange={(event) =>
                    setForm({ ...form, version: event.target.value })
                  }
                  className={inputClass}
                />
              </Field>
            </div>

            <Field label="Conversion Table (JSON)">
              <textarea
                required
                spellCheck={false}
                value={form.conversionTable}
                onChange={(event) =>
                  setForm({
                    ...form,
                    conversionTable: event.target.value,
                  })
                }
                className="min-h-[280px] w-full rounded-xl border border-[#E7ECF8] bg-[#F8FAFF] p-4 font-mono text-xs leading-6 text-[#10265F] outline-none transition focus:border-[#FF2454] focus:ring-2 focus:ring-rose-100 dark:border-[#3B3441] dark:bg-[#19171E] dark:text-white"
              />
              <p className="mt-2 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
                Example: {"{ \"39\": 9, \"37\": 8.5, \"35\": 8 }"}
              </p>
            </Field>

            <div className="flex justify-end gap-3 border-t border-[#E9EEFA] pt-4 dark:border-[#3B3441]">
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="rounded-xl border border-[#E9EEFA] px-4 py-2.5 text-sm font-bold text-[#506995] transition hover:bg-[#F5F7FF] disabled:opacity-50 dark:border-[#3B3441] dark:text-[#B0A5BD]"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className={buttonClass}
              >
                {saving ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  <Save size={17} />
                )}
                {saving ? "Saving..." : "Create Conversion"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* View Modal */}
      {selectedConversion && (
        <Modal
          title={`${selectedConversion.section} — Version ${selectedConversion.version}`}
          onClose={() => setSelectedConversion(null)}
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[#F5F7FF] p-3 dark:bg-[#302A36]">
                <p className="text-xs text-[#7183A7] dark:text-[#B0A5BD]">
                  Section
                </p>
                <p className="mt-1 font-bold text-[#10265F] dark:text-white">
                  {selectedConversion.section}
                </p>
              </div>

              <div className="rounded-xl bg-[#F5F7FF] p-3 dark:bg-[#302A36]">
                <p className="text-xs text-[#7183A7] dark:text-[#B0A5BD]">
                  Conversion Version
                </p>
                <p className="mt-1 font-bold text-[#10265F] dark:text-white">
                  {selectedConversion.version}
                </p>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#E9EEFA] dark:border-[#3B3441]">
              <div className="border-b border-[#E9EEFA] bg-[#F8FAFF] px-4 py-3 dark:border-[#3B3441] dark:bg-[#302A36]">
                <h4 className="text-sm font-bold text-[#10265F] dark:text-white">
                  Raw Score → IELTS Band
                </h4>
              </div>

              <div className="max-h-[350px] overflow-auto p-4">
                {selectedConversion.conversionTable &&
                typeof selectedConversion.conversionTable === "object" &&
                !Array.isArray(selectedConversion.conversionTable) ? (
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#E9EEFA] text-xs text-[#7183A7] dark:border-[#3B3441] dark:text-[#B0A5BD]">
                        <th className="px-3 py-3">Raw Score</th>
                        <th className="px-3 py-3">Band Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(selectedConversion.conversionTable)
                        .sort((a, b) => Number(a[0]) - Number(b[0]))
                        .map(([rawScore, bandScore]) => (
                          <tr
                            key={rawScore}
                            className="border-b border-[#E9EEFA] last:border-0 dark:border-[#3B3441]"
                          >
                            <td className="px-3 py-3 font-semibold text-[#10265F] dark:text-white">
                              {rawScore}
                            </td>
                            <td className="px-3 py-3 font-bold text-[#FF2454]">
                              {String(bandScore)}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                ) : (
                  <pre className="whitespace-pre-wrap break-words text-xs text-[#10265F] dark:text-white">
                    {JSON.stringify(
                      selectedConversion.conversionTable,
                      null,
                      2
                    )}
                  </pre>
                )}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
