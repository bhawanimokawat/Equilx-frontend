
import React, { useState } from "react";
import {
  Upload,
  FileJson,
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Copy,
  Trash2,
  Info,
} from "lucide-react";

import cmsService from "../../../../../services/super-admin/cmsService";

const SAMPLE_JSON = `{
  "modules": [
    {
      "section": "LISTENING",
      "position": 1,
      "durationSeconds": 1800,
      "instructions": {
        "text": "Listen carefully and answer all questions."
      },
      "parts": [
        {
          "title": "Part 1",
          "position": 1,
          "instructions": {
            "text": "Complete the form."
          },
          "groups": [
            {
              "title": "Questions 1-2",
              "position": 1,
              "passage": {
                "text": "Conversation about accommodation."
              },
              "questions": [
                {
                  "questionNumber": 1,
                  "questionType": "SHORT_ANSWER",
                  "content": {
                    "prompt": "What is the student's name?"
                  },
                  "marks": 1,
                  "position": 1,
                  "answerKey": {
                    "acceptedAnswers": ["John"]
                  }
                }
              ]
            }
          ]
        }
      ]
    }
  ]
}`;

const cn = (...classes) => classes.filter(Boolean).join(" ");

function getError(error) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong. Please try again."
  );
}

function unwrap(response) {
  let value = response?.data ?? response;

  if (value?.data !== undefined) {
    value = value.data;
  }

  return value;
}

const inputClass =
  "h-11 w-full rounded-xl border border-[#E7ECF8] bg-[#FBFCFF] px-3 text-sm text-[#10265F] outline-none transition focus:border-[#FF2454] focus:ring-2 focus:ring-rose-100 dark:border-[#3B3441] dark:bg-[#19171E] dark:text-white";

export default function BulkImport() {
  const [testVersionId, setTestVersionId] = useState("");
  const [jsonInput, setJsonInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);
  const [jsonError, setJsonError] = useState("");

  const parseImportData = () => {
    setJsonError("");

    if (!testVersionId.trim()) {
      setJsonError("Please enter the Test Version ID.");
      return null;
    }

    let parsed;

    try {
      parsed = JSON.parse(jsonInput);
    } catch (err) {
      setJsonError(`Invalid JSON: ${err.message}`);
      return null;
    }

    if (!parsed || !Array.isArray(parsed.modules)) {
      setJsonError(
        'JSON must contain a "modules" array.'
      );
      return null;
    }

    if (parsed.modules.length < 1 || parsed.modules.length > 4) {
      setJsonError(
        "A test version must contain between 1 and 4 modules."
      );
      return null;
    }

    return {
      testVersionId: testVersionId.trim(),
      modules: parsed.modules,
    };
  };

  const handlePreview = () => {
    setError("");
    setSuccess(null);

    const payload = parseImportData();

    if (!payload) return;

    const questionCount = payload.modules.reduce(
      (total, module) =>
        total +
        (module.parts || []).reduce(
          (partTotal, part) =>
            partTotal +
            (part.groups || []).reduce(
              (groupTotal, group) =>
                groupTotal + (group.questions || []).length,
              0
            ),
          0
        ),
      0
    );

    setSuccess({
      preview: true,
      moduleCount: payload.modules.length,
      partCount: payload.modules.reduce(
        (total, module) => total + (module.parts || []).length,
        0
      ),
      groupCount: payload.modules.reduce(
        (total, module) =>
          total +
          (module.parts || []).reduce(
            (count, part) => count + (part.groups || []).length,
            0
          ),
        0
      ),
      questionCount,
    });
  };

  const handleImport = async () => {
    setError("");
    setSuccess(null);

    const payload = parseImportData();

    if (!payload) return;

    const confirmed = window.confirm(
      "Import this content into the selected test version? This operation creates new modules, parts, groups and questions."
    );

    if (!confirmed) return;

    setLoading(true);

    try {
      const response = await cmsService.bulkImportTest(payload);
      const data = unwrap(response);

      setSuccess({
        preview: false,
        importedModules: data?.importedModules ?? payload.modules.length,
        importedQuestions: data?.importedQuestions ?? 0,
        testVersionId: data?.testVersionId || payload.testVersionId,
      });
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  };

  const copySample = async () => {
    try {
      await navigator.clipboard.writeText(SAMPLE_JSON);
      setError("");
      setJsonError("");
      setSuccess({
        preview: false,
        copied: true,
      });
    } catch {
      setError("Unable to copy sample JSON. Please copy it manually.");
    }
  };

  const clearForm = () => {
    setJsonInput("");
    setTestVersionId("");
    setError("");
    setJsonError("");
    setSuccess(null);
  };

  const isPreview = success?.preview === true;

  return (
    <div className="space-y-6">
      {/* Introduction */}
      <div className="rounded-2xl border border-[#E9EEFA] bg-white p-5 dark:border-[#3B3441] dark:bg-[#211E27]">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-300">
            <FileJson size={25} />
          </div>

          <div>
            <h2 className="text-lg font-bold text-[#10265F] dark:text-white">
              Bulk Content Import
            </h2>

            <p className="mt-1 text-sm leading-6 text-[#7183A7] dark:text-[#B0A5BD]">
              Import multiple IELTS modules, parts, question groups and
              questions into an existing draft test version using JSON.
            </p>
          </div>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {jsonError && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <span>{jsonError}</span>
        </div>
      )}

      {success?.copied && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
          <CheckCircle2 size={18} />
          Sample JSON copied successfully.
        </div>
      )}

      {/* Version Selection */}
      <div className="rounded-2xl border border-[#E9EEFA] bg-white p-5 dark:border-[#3B3441] dark:bg-[#211E27]">
        <h3 className="font-bold text-[#10265F] dark:text-white">
          1. Select Test Version
        </h3>

        <p className="mt-1 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
          Enter the ID of the existing DRAFT test version.
        </p>

        <div className="mt-4">
          <label className="mb-2 block text-sm font-semibold text-[#10265F] dark:text-white">
            Test Version ID
          </label>

          <input
            value={testVersionId}
            onChange={(event) => {
              setTestVersionId(event.target.value);
              setSuccess(null);
              setJsonError("");
            }}
            placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
            className={inputClass}
          />
        </div>
      </div>

      {/* JSON Editor */}
      <div className="overflow-hidden rounded-2xl border border-[#E9EEFA] bg-white dark:border-[#3B3441] dark:bg-[#211E27]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E9EEFA] px-5 py-4 dark:border-[#3B3441]">
          <div>
            <h3 className="font-bold text-[#10265F] dark:text-white">
              2. Import JSON Content
            </h3>
            <p className="mt-1 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
              Paste your structured IELTS content below.
            </p>
          </div>

          <button
            type="button"
            onClick={copySample}
            className="inline-flex items-center gap-2 rounded-lg border border-[#E9EEFA] px-3 py-2 text-xs font-bold text-[#506995] transition hover:bg-[#F5F7FF] dark:border-[#3B3441] dark:text-[#B0A5BD] dark:hover:bg-[#302A36]"
          >
            <Copy size={15} />
            Copy Sample
          </button>
        </div>

        <div className="p-5">
          <textarea
            value={jsonInput}
            onChange={(event) => {
              setJsonInput(event.target.value);
              setJsonError("");
              setSuccess(null);
            }}
            spellCheck={false}
            placeholder='Paste JSON here. Example: { "modules": [...] }'
            className="min-h-[420px] w-full resize-y rounded-xl border border-[#E7ECF8] bg-[#F8FAFF] p-4 font-mono text-xs leading-6 text-[#10265F] outline-none transition focus:border-[#FF2454] focus:ring-2 focus:ring-rose-100 dark:border-[#3B3441] dark:bg-[#19171E] dark:text-[#E9E2F0]"
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#8A9ABB] dark:text-[#91899B]">
              {jsonInput.length.toLocaleString()} characters
            </p>

            <button
              type="button"
              onClick={() => {
                setJsonInput(SAMPLE_JSON);
                setJsonError("");
                setSuccess(null);
              }}
              className="text-xs font-bold text-[#FF2454] hover:underline"
            >
              Load Sample JSON
            </button>
          </div>
        </div>
      </div>

      {/* Import Rules */}
      <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-5 dark:border-blue-500/20 dark:bg-blue-500/5">
        <div className="flex items-center gap-2 font-bold text-blue-800 dark:text-blue-300">
          <Info size={18} />
          Import Requirements
        </div>

        <ul className="mt-3 space-y-2 text-xs leading-5 text-blue-800 dark:text-blue-200">
          <li>• Only DRAFT test versions can be imported into.</li>
          <li>• Each import supports 1–4 modules.</li>
          <li>• Each module supports 1–50 parts.</li>
          <li>• Each part supports up to 50 question groups.</li>
          <li>• Each group requires 1–200 questions.</li>
          <li>• Answer keys are optional during import.</li>
          <li>• Questions must use the backend's supported question types.</li>
          <li>• This import currently supports questions inside groups, not directly inside parts.</li>
        </ul>
      </div>

      {/* Preview */}
      {isPreview && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-500/20 dark:bg-emerald-500/10">
          <div className="flex items-center gap-2 font-bold text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 size={19} />
            JSON Preview Ready
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Modules", success.moduleCount],
              ["Parts", success.partCount],
              ["Groups", success.groupCount],
              ["Questions", success.questionCount],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-xl bg-white/80 p-3 dark:bg-[#211E27]"
              >
                <p className="text-xs text-[#7183A7] dark:text-[#B0A5BD]">
                  {label}
                </p>
                <p className="mt-1 text-2xl font-extrabold text-[#10265F] dark:text-white">
                  {value}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Import Success */}
      {success && !success.preview && !success.copied && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-500/20 dark:bg-emerald-500/10">
          <div className="flex items-center gap-2 font-bold text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 size={20} />
            Import Completed Successfully
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-white/80 p-4 dark:bg-[#211E27]">
              <p className="text-xs text-[#7183A7] dark:text-[#B0A5BD]">
                Imported Modules
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[#10265F] dark:text-white">
                {success.importedModules}
              </p>
            </div>

            <div className="rounded-xl bg-white/80 p-4 dark:bg-[#211E27]">
              <p className="text-xs text-[#7183A7] dark:text-[#B0A5BD]">
                Imported Questions
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[#10265F] dark:text-white">
                {success.importedQuestions}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap justify-end gap-3">
        <button
          type="button"
          onClick={clearForm}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-[#E9EEFA] bg-white px-4 py-2.5 text-sm font-bold text-[#506995] transition hover:bg-[#F5F7FF] disabled:opacity-50 dark:border-[#3B3441] dark:bg-[#211E27] dark:text-[#B0A5BD] dark:hover:bg-[#302A36]"
        >
          <Trash2 size={16} />
          Clear
        </button>

        <button
          type="button"
          onClick={handlePreview}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-[#E9EEFA] bg-white px-4 py-2.5 text-sm font-bold text-[#506995] transition hover:bg-[#F5F7FF] disabled:opacity-50 dark:border-[#3B3441] dark:bg-[#211E27] dark:text-[#B0A5BD] dark:hover:bg-[#302A36]"
        >
          <RefreshCw size={16} />
          Validate & Preview
        </button>

        <button
          type="button"
          onClick={handleImport}
          disabled={loading || !jsonInput.trim() || !testVersionId.trim()}
          className="inline-flex items-center gap-2 rounded-xl bg-[#FF2454] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 size={17} className="animate-spin" />
              Importing...
            </>
          ) : (
            <>
              <Upload size={17} />
              Import Content
            </>
          )}
        </button>
      </div>
    </div>
  );
}
