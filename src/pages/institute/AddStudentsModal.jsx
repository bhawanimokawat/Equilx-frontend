import React, { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";

import batchService from "../../services/insitute/batchService";

function getApiError(error) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error?.message ||
    error?.message ||
    "Something went wrong. Please try again."
  );
}

function getInitials(value) {
  if (!value) return "NA";

  return value
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function getName(item) {
  return (
    item?.user?.profile?.name ||
    item?.user?.name ||
    item?.name ||
    item?.user?.email ||
    item?.email ||
    "Unknown student"
  );
}

function getEmail(item) {
  return item?.user?.email || item?.email || "";
}

function getId(item) {
  return item?.userId || item?.user?.id || item?.id;
}

export default function AddStudentsModal({
  instituteId,
  batchId,
  onClose,
  onAdded,
}) {
  const [students, setStudents] = useState([]);
  const [enrolledIds, setEnrolledIds] = useState(new Set());
  const [selected, setSelected] = useState(new Set());
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Load institute students and the students already in this batch,
  // so enrolled students can be hidden from the list.
  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");

      try {
        const [studentsResponse, membersResponse] = await Promise.all([
          batchService.getStudents(instituteId),
          batchService.getBatchMembers(instituteId, batchId, {
            page: 1,
            limit: 100,
          }),
        ]);

        const studentList = studentsResponse?.data || [];

        const memberResult = membersResponse?.data;
        const memberList = Array.isArray(memberResult)
          ? memberResult
          : memberResult?.members || [];

        if (cancelled) return;

        setStudents(
          studentList.filter(
            (item) => item.role === "STUDENT" && item.status === "ACTIVE"
          )
        );
        setEnrolledIds(new Set(memberList.map(getId)));
      } catch (requestError) {
        if (!cancelled) setError(getApiError(requestError));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [instituteId, batchId]);

  const available = useMemo(() => {
    const term = search.trim().toLowerCase();

    return students.filter((student) => {
      if (enrolledIds.has(getId(student))) return false;
      if (!term) return true;

      return (
        getName(student).toLowerCase().includes(term) ||
        getEmail(student).toLowerCase().includes(term)
      );
    });
  }, [students, enrolledIds, search]);

  const toggle = (id) => {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allVisibleSelected =
    available.length > 0 &&
    available.every((student) => selected.has(getId(student)));

  const toggleAllVisible = () => {
    setSelected((previous) => {
      const next = new Set(previous);

      if (allVisibleSelected) {
        available.forEach((student) => next.delete(getId(student)));
      } else {
        available.forEach((student) => next.add(getId(student)));
      }

      return next;
    });
  };

  const submit = async () => {
    if (selected.size === 0) return;

    setSubmitting(true);
    setError("");

    try {
      const response = await batchService.addBatchMembers(
        instituteId,
        batchId,
        Array.from(selected)
      );

      await onAdded(response?.message);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
      <div className="flex max-h-[85vh] w-full max-w-xl flex-col rounded-2xl bg-white p-6 shadow-2xl dark:border dark:border-[#3B3441] dark:bg-[#211E27]">
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#10265F] dark:text-white">
              Add students
            </h2>

            <p className="mt-1 text-sm text-slate-500 dark:text-[#B0A5BD]">
              Select active students from your institute to add to this batch.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-[#302B36]"
          >
            <X size={20} />
          </button>
        </div>

        <div className="mb-3 flex h-11 items-center gap-2 rounded-xl border border-slate-200 px-3 dark:border-[#3B3441] dark:bg-[#19171E]">
          <Search size={16} className="text-slate-400" />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name or email..."
            className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400 dark:text-white dark:placeholder:text-[#91899B]"
          />
        </div>

        {error && (
          <div className="mb-3 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400">
            {error}
          </div>
        )}

        {!loading && available.length > 0 && (
          <label className="mb-2 flex cursor-pointer items-center gap-3 px-2 text-xs font-semibold text-slate-500 dark:text-[#B0A5BD]">
            <input
              type="checkbox"
              checked={allVisibleSelected}
              onChange={toggleAllVisible}
              className="h-4 w-4 accent-[#FF2454]"
            />
            Select all shown ({available.length})
          </label>
        )}

        <div className="min-h-[200px] flex-1 overflow-y-auto rounded-xl border border-slate-100 dark:border-[#3B3441]">
          {loading && (
            <p className="px-4 py-12 text-center text-sm text-slate-500 dark:text-[#B0A5BD]">
              Loading students...
            </p>
          )}

          {!loading && available.length === 0 && (
            <p className="px-4 py-12 text-center text-sm text-slate-500 dark:text-[#B0A5BD]">
              {search
                ? "No students match your search."
                : students.length === 0
                  ? "No active students were found in this institute."
                  : "All active students are already in this batch."}
            </p>
          )}

          {!loading &&
            available.map((student) => {
              const id = getId(student);
              const name = getName(student);
              const checked = selected.has(id);

              return (
                <label
                  key={id}
                  className={`flex cursor-pointer items-center gap-3 border-b border-slate-100 px-3 py-3 transition last:border-b-0 dark:border-[#3B3441] ${
                    checked
                      ? "bg-rose-50/60 dark:bg-rose-500/10"
                      : "hover:bg-slate-50 dark:hover:bg-[#302B36]/60"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggle(id)}
                    className="h-4 w-4 accent-[#FF2454]"
                  />

                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-purple-100 text-xs font-bold text-purple-600 dark:bg-purple-500/10 dark:text-purple-400">
                    {getInitials(name)}
                  </span>

                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-[#10265F] dark:text-slate-100">
                      {name}
                    </span>

                    <span className="block truncate text-xs text-slate-500 dark:text-[#B0A5BD]">
                      {getEmail(student)}
                    </span>
                  </span>
                </label>
              );
            })}
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <p className="text-xs text-slate-500 dark:text-[#B0A5BD]">
            {selected.size} selected
          </p>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-[#3B3441] dark:text-slate-300 dark:hover:bg-[#302B36]"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={submit}
              disabled={submitting || selected.size === 0}
              className="rounded-xl bg-[#FF2454] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? "Adding..."
                : `Add ${selected.size || ""} ${selected.size === 1 ? "student" : "students"}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
