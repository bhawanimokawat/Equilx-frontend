
import React, { useCallback, useState } from "react";
import {
  AudioLines,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Loader2,
  Music2,
  RefreshCw,
  Search,
} from "lucide-react";

import cmsService from "../../../../../services/super-admin/cmsService";
import PartAudioManager from "../test-builder/PartAudioManager";

const getArray = (response, keys = []) => {
  const data = response?.data ?? response;

  if (Array.isArray(data)) return data;

  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
    if (Array.isArray(data?.data?.[key])) return data.data[key];
  }

  return [];
};

export default function AudioLibraryPage() {
  const [versionId, setVersionId] = useState("");
  const [modules, setModules] = useState([]);
  const [partsByModule, setPartsByModule] = useState({});
  const [expandedModules, setExpandedModules] = useState({});
  const [loading, setLoading] = useState(false);
  const [loadingParts, setLoadingParts] = useState({});
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);

  const loadModules = useCallback(async () => {
    const id = versionId.trim();

    if (!id) {
      setError("Please enter a Test Version ID.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setLoaded(false);
      setModules([]);
      setPartsByModule({});
      setExpandedModules({});

      const response = await cmsService.getModulesByVersion(id);
      const moduleList = getArray(response, ["modules", "items"]);

      setModules(moduleList);
      setLoaded(true);

      if (moduleList.length === 0) {
        setError("No modules were found for this Test Version.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load Test Version modules."
      );
    } finally {
      setLoading(false);
    }
  }, [versionId]);

  const toggleModule = async (module) => {
    const moduleId = module.id;
    if (!moduleId) return;

    const isExpanded = Boolean(expandedModules[moduleId]);

    setExpandedModules((previous) => ({
      ...previous,
      [moduleId]: !isExpanded,
    }));

    if (isExpanded || partsByModule[moduleId]) return;

    try {
      setLoadingParts((previous) => ({
        ...previous,
        [moduleId]: true,
      }));

      const response = await cmsService.getPartsByModule(moduleId);
      const parts = getArray(response, ["parts", "items"]);

      setPartsByModule((previous) => ({
        ...previous,
        [moduleId]: parts,
      }));
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load module parts."
      );

      setExpandedModules((previous) => ({
        ...previous,
        [moduleId]: false,
      }));
    } finally {
      setLoadingParts((previous) => ({
        ...previous,
        [moduleId]: false,
      }));
    }
  };

  const listeningModules = modules.filter(
    (module) => module.section === "LISTENING"
  );

  return (
    <div className="space-y-6">
      {/* Version Search */}
      <div className="rounded-2xl border border-[#E5EAF6] bg-white p-5 shadow-sm dark:border-[#3B3441] dark:bg-[#211E27] sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl bg-[#EEF2FF] p-3 dark:bg-[#342D47]">
            <AudioLines className="h-5 w-5 text-[#435FD7]" />
          </div>

          <div>
            <h2 className="font-bold text-[#10265F] dark:text-white">
              Audio Library
            </h2>
            <p className="mt-1 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
              Load a Test Version to manage Listening section audio.
            </p>
          </div>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            loadModules();
          }}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="text"
            value={versionId}
            onChange={(event) => setVersionId(event.target.value)}
            placeholder="Enter Test Version UUID"
            className="min-w-0 flex-1 rounded-xl border border-[#DCE4F5] bg-[#F8FAFF] px-4 py-3 text-sm text-[#10265F] outline-none transition focus:border-[#435FD7] dark:border-[#514052] dark:bg-[#19171E] dark:text-white"
          />

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF2454] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#E91E4D] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            Load Version
          </button>
        </form>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
            {error}
          </div>
        )}
      </div>

      {/* Listening Modules */}
      {loaded && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#10265F] dark:text-white">
                Listening Modules
              </h2>
              <p className="mt-1 text-sm text-[#7183A7] dark:text-[#B0A5BD]">
                Manage audio recordings attached to Listening parts.
              </p>
            </div>

            <button
              type="button"
              onClick={loadModules}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg border border-[#DCE4F5] px-3 py-2 text-sm font-semibold text-[#506995] hover:bg-[#F5F7FF] disabled:opacity-50 dark:border-[#514052] dark:text-[#B0A5BD] dark:hover:bg-[#302A36]"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </button>
          </div>

          {listeningModules.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#DCE4F5] bg-white px-6 py-12 text-center dark:border-[#514052] dark:bg-[#211E27]">
              <Music2 className="mx-auto mb-3 h-9 w-9 text-[#9AA9C5]" />
              <h3 className="font-bold text-[#10265F] dark:text-white">
                No Listening Modules
              </h3>
              <p className="mt-2 text-sm text-[#7183A7] dark:text-[#B0A5BD]">
                This Test Version does not contain any Listening modules.
              </p>
            </div>
          ) : (
            listeningModules.map((module) => {
              const moduleId = module.id;
              const isExpanded = Boolean(expandedModules[moduleId]);
              const parts = partsByModule[moduleId] || [];
              const isLoadingParts = Boolean(loadingParts[moduleId]);

              return (
                <div
                  key={moduleId}
                  className="overflow-hidden rounded-2xl border border-[#E5EAF6] bg-white shadow-sm dark:border-[#3B3441] dark:bg-[#211E27]"
                >
                  <button
                    type="button"
                    onClick={() => toggleModule(module)}
                    className="flex w-full items-center justify-between gap-4 p-5 text-left transition hover:bg-[#F8FAFF] dark:hover:bg-[#302A36]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="rounded-xl bg-[#EEF2FF] p-3 dark:bg-[#342D47]">
                        <BookOpen className="h-5 w-5 text-[#435FD7]" />
                      </div>

                      <div>
                        <h3 className="font-bold text-[#10265F] dark:text-white">
                          Listening Module
                        </h3>
                        <p className="mt-1 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
                          Position: {module.position ?? "—"}
                          {partsByModule[moduleId]
                            ? ` · ${parts.length} parts`
                            : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {isLoadingParts && (
                        <Loader2 className="h-4 w-4 animate-spin text-[#435FD7]" />
                      )}

                      {isExpanded ? (
                        <ChevronDown className="h-5 w-5 text-[#7183A7]" />
                      ) : (
                        <ChevronRight className="h-5 w-5 text-[#7183A7]" />
                      )}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="space-y-4 border-t border-[#E9EEFA] p-4 dark:border-[#3B3441] sm:p-5">
                      {isLoadingParts ? (
                        <div className="flex items-center justify-center gap-2 py-8 text-sm text-[#7183A7]">
                          <Loader2 className="h-5 w-5 animate-spin" />
                          Loading Listening parts...
                        </div>
                      ) : parts.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-[#DCE4F5] px-4 py-8 text-center dark:border-[#514052]">
                          <ClipboardList className="mx-auto mb-2 h-7 w-7 text-[#9AA9C5]" />
                          <p className="text-sm text-[#7183A7] dark:text-[#B0A5BD]">
                            No parts found in this module.
                          </p>
                        </div>
                      ) : (
                        parts.map((part) => (
                          <div
                            key={part.id}
                            className="rounded-xl border border-[#E5EAF6] bg-[#FAFBFF] p-4 dark:border-[#514052] dark:bg-[#19171E]"
                          >
                            <div className="mb-4 flex items-center gap-3">
                              <div className="rounded-lg bg-white p-2 dark:bg-[#302A36]">
                                <Music2 className="h-4 w-4 text-[#435FD7]" />
                              </div>

                              <div>
                                <h4 className="text-sm font-bold text-[#10265F] dark:text-white">
                                  {part.title || `Part ${part.position ?? ""}`}
                                </h4>
                                <p className="mt-1 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
                                  Position: {part.position ?? "—"}
                                </p>
                              </div>
                            </div>

                            <PartAudioManager part={part} />
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {!loaded && !loading && (
        <div className="rounded-2xl border border-dashed border-[#DCE4F5] bg-white px-6 py-14 text-center dark:border-[#514052] dark:bg-[#211E27]">
          <AudioLines className="mx-auto mb-3 h-9 w-9 text-[#9AA9C5]" />
          <h3 className="font-bold text-[#10265F] dark:text-white">
            Your Audio Library
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#7183A7] dark:text-[#B0A5BD]">
            Load a Test Version to view Listening modules and manage audio
            recordings for each part.
          </p>
        </div>
      )}
    </div>
  );
}
