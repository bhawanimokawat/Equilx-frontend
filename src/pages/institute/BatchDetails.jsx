import React, {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Link, useParams } from "react-router-dom";

import Sidebar from "./Sidebar.jsx";
import Navbar from "./Navbar";
import AddStudentsModal from "./AddStudentsModal.jsx";

import AuthContext from "../../context/AuthContext";
import batchService from "../../services/insitute/batchService";

import {
  ArrowLeft,
  UserPlus,
  Users,
  GraduationCap,
  CalendarDays,
  Search,
  ChevronLeft,
  ChevronRight,
  Trash2,
  X,
} from "lucide-react";

const avatarColors = [
  "bg-orange-100 text-orange-600",
  "bg-blue-100 text-blue-600",
  "bg-emerald-100 text-emerald-600",
  "bg-purple-100 text-purple-600",
  "bg-pink-100 text-pink-600",
  "bg-violet-100 text-violet-600",
];

const PAGE_SIZE = 10;

function getApiError(error) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error?.message ||
    error?.message ||
    "Something went wrong. Please try again."
  );
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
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

// Works for both membership objects and batch-member objects.
function getPersonName(item) {
  return (
    item?.user?.profile?.name ||
    item?.user?.name ||
    item?.name ||
    item?.user?.email ||
    item?.email ||
    "Unknown student"
  );
}

function getPersonEmail(item) {
  return item?.user?.email || item?.email || "";
}

function getPersonId(item) {
  return item?.userId || item?.user?.id || item?.id;
}

export default function BatchDetails() {
  const { batchId } = useParams();
  const { user } = useContext(AuthContext);

  const instituteMembership = useMemo(() => {
    const memberships = user?.memberships || [];

    return (
      memberships.find(
        (m) => m.role === "INSTITUTE_ADMIN" && m.status === "ACTIVE"
      ) ||
      memberships.find(
        (m) => m.role === "TRAINER" && m.status === "ACTIVE"
      ) ||
      null
    );
  }, [user]);

  const instituteId = instituteMembership?.instituteId || null;
  const isInstituteAdmin = instituteMembership?.role === "INSTITUTE_ADMIN";

  const [batch, setBatch] = useState(null);
  const [members, setMembers] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);

  const [batchLoading, setBatchLoading] = useState(true);
  const [membersLoading, setMembersLoading] = useState(true);
  const [removingId, setRemovingId] = useState(null);

  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("success");
  const [error, setError] = useState("");

  // Load batch header info.
  const fetchBatch = useCallback(async () => {
    if (!instituteId || !batchId) return;

    setBatchLoading(true);

    try {
      const response = await batchService.getBatchById(instituteId, batchId);
      const result = response?.data;

      setBatch(result?.batch || result || null);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setBatchLoading(false);
    }
  }, [instituteId, batchId]);

  useEffect(() => {
    fetchBatch();
  }, [fetchBatch]);

  // Load enrolled students (server-side pagination and search).
  const fetchMembers = useCallback(
    async (requestedPage = page, searchValue = search) => {
      if (!instituteId || !batchId) {
        setMembersLoading(false);
        return;
      }

      setMembersLoading(true);
      setError("");

      try {
        const params = { page: requestedPage, limit: PAGE_SIZE };
        if (searchValue.trim()) params.search = searchValue.trim();

        const response = await batchService.getBatchMembers(
          instituteId,
          batchId,
          params
        );

        // Accepts either { data: { members, pagination } }
        // or { data: [...], pagination }.
        const result = response?.data;
        const list = Array.isArray(result) ? result : result?.members || [];

        setMembers(list);
        setPagination(
          result?.pagination ||
            response?.pagination || {
              page: requestedPage,
              limit: PAGE_SIZE,
              total: list.length,
              totalPages: 1,
            }
        );
      } catch (requestError) {
        setMembers([]);
        setError(getApiError(requestError));
      } finally {
        setMembersLoading(false);
      }
    },
    [instituteId, batchId, page, search]
  );

  // Debounced fetch so we do not call the API on every keystroke.
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchMembers(page, search);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [fetchMembers, page, search]);

  const currentPage = pagination.page || page;
  const totalPages = Math.max(1, pagination.totalPages || 1);
  const totalRecords = pagination.total || 0;
  const firstRecord = totalRecords ? (currentPage - 1) * PAGE_SIZE + 1 : 0;
  const lastRecord = Math.min(currentPage * PAGE_SIZE, totalRecords);

  const trainerLabel =
    batch?.trainer?.profile?.name ||
    batch?.trainer?.name ||
    batch?.trainer?.email ||
    (batch?.trainerId ? "Assigned trainer" : "Not assigned");

  const handleStudentsAdded = async (message) => {
    setShowModal(false);
    setNotice(message || "Students added successfully.");
    setNoticeType("success");
    setPage(1);
    setSearch("");

    await Promise.all([fetchMembers(1, ""), fetchBatch()]);
  };

  const removeStudent = async (member) => {
    const userId = getPersonId(member);
    if (!userId) return;

    const confirmed = window.confirm(
      `Remove ${getPersonName(member)} from this batch?`
    );
    if (!confirmed) return;

    setRemovingId(userId);
    setNotice("");

    try {
      const response = await batchService.removeBatchMember(
        instituteId,
        batchId,
        userId
      );

      setNotice(response?.message || "Student removed from batch.");
      setNoticeType("success");

      // If the last row on a page was removed, go back one page.
      const nextPage =
        members.length === 1 && currentPage > 1
          ? currentPage - 1
          : currentPage;

      setPage(nextPage);
      await Promise.all([fetchMembers(nextPage, search), fetchBatch()]);
    } catch (requestError) {
      setNotice(getApiError(requestError));
      setNoticeType("error");
    } finally {
      setRemovingId(null);
    }
  };

  const handleSearchChange = (event) => {
    setSearch(event.target.value);
    setPage(1);
  };

  const studentCount = batch?._count?.members ?? totalRecords;

  return (
    <div className="min-h-screen bg-[#F5F7FF] transition-colors duration-300 dark:bg-[#17151B]">
      <Sidebar />

      <div className="ml-[260px] flex min-h-screen min-w-0 flex-col">
        <Navbar />

        <main className="min-w-0 flex-1 space-y-5 overflow-x-hidden overflow-y-auto p-4 md:p-6">
          <Link
            to="/batches"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#6B7FA8] transition hover:text-[#FF2454] dark:text-[#B0A5BD]"
          >
            <ArrowLeft size={16} />
            Back to batches
          </Link>

          {/* Classroom header */}
          <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm dark:border-[#3B3441] dark:bg-[#211E27]">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <h1 className="truncate text-3xl font-extrabold tracking-tight text-[#10265F] dark:text-white">
                  {batchLoading ? "Loading batch..." : batch?.name || "Batch"}
                </h1>

                <div className="mt-4 flex flex-wrap gap-x-8 gap-y-3 text-sm">
                  <span className="flex items-center gap-2 text-slate-500 dark:text-[#B0A5BD]">
                    <GraduationCap size={17} className="text-purple-500" />
                    Trainer: {" "}
                    <span className="font-semibold text-[#10265F] dark:text-slate-100">
                      {trainerLabel}
                    </span>
                  </span>

                  <span className="flex items-center gap-2 text-slate-500 dark:text-[#B0A5BD]">
                    <Users size={17} className="text-rose-500" />
                    <span className="font-semibold text-[#10265F] dark:text-slate-100">
                      {studentCount}
                    </span>{" "}
                    {studentCount === 1 ? "student" : "students"}
                  </span>

                  <span className="flex items-center gap-2 text-slate-500 dark:text-[#B0A5BD]">
                    <CalendarDays size={17} className="text-blue-500" />
                    Created {formatDate(batch?.createdAt)}
                  </span>
                </div>
              </div>

              {isInstituteAdmin && (
                <button
                  type="button"
                  onClick={() => setShowModal(true)}
                  className="flex items-center gap-2 rounded-xl bg-[#FF2454] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-600"
                >
                  <UserPlus size={18} />
                  Add students
                </button>
              )}
            </div>
          </section>

          {notice && (
            <div
              className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
                noticeType === "success"
                  ? "border-emerald-100 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400"
                  : "border-rose-100 bg-rose-50 text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400"
              }`}
            >
              <span>{notice}</span>

              <button
                type="button"
                onClick={() => setNotice("")}
                aria-label="Dismiss"
              >
                <X size={17} />
              </button>
            </div>
          )}

          {error && (
            <div className="flex items-center justify-between rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400">
              <span>{error}</span>

              <button
                type="button"
                onClick={() => fetchMembers(page, search)}
                className="font-semibold underline"
              >
                Retry
              </button>
            </div>
          )}

          {/* Students */}
          <section className="min-w-0 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm dark:border-[#3B3441] dark:bg-[#211E27]">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold text-[#10265F] dark:text-slate-100">
                Students ({totalRecords})
              </h2>

              <div className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 dark:border-[#3B3441] dark:bg-[#19171E]">
                <Search size={16} className="text-slate-400" />

                <input
                  value={search}
                  onChange={handleSearchChange}
                  placeholder="Search students..."
                  className="w-36 bg-transparent text-xs text-slate-800 outline-none placeholder:text-slate-400 sm:w-48 dark:text-white dark:placeholder:text-[#91899B]"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left">
                <thead>
                  <tr className="bg-slate-50 text-[11px] text-slate-500 dark:bg-[#19171E] dark:text-[#B0A5BD]">
                    {["#", "Student", "Email", "Joined", ...(isInstituteAdmin ? ["Actions"] : [])].map(
                      (heading) => (
                        <th key={heading} className="px-3 py-3 font-semibold">
                          {heading}
                        </th>
                      )
                    )}
                  </tr>
                </thead>

                <tbody>
                  {membersLoading && (
                    <tr>
                      <td
                        colSpan="5"
                        className="px-4 py-12 text-center text-sm text-slate-500 dark:text-[#B0A5BD]"
                      >
                        Loading students...
                      </td>
                    </tr>
                  )}

                  {!membersLoading &&
                    members.map((member, index) => {
                      const name = getPersonName(member);
                      const userId = getPersonId(member);

                      return (
                        <tr
                          key={userId || index}
                          className="border-b border-slate-100 text-xs transition hover:bg-slate-50/70 dark:border-[#3B3441] dark:hover:bg-[#302B36]/60"
                        >
                          <td className="px-3 py-4 text-slate-400 dark:text-[#91899B]">
                            {(currentPage - 1) * PAGE_SIZE + index + 1}
                          </td>

                          <td className="px-3 py-4">
                            <div className="flex items-center gap-3">
                              <span
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                                  avatarColors[index % avatarColors.length]
                                }`}
                              >
                                {getInitials(name)}
                              </span>

                              <p className="whitespace-nowrap font-bold text-[#10265F] dark:text-slate-100">
                                {name}
                              </p>
                            </div>
                          </td>

                          <td className="px-3 py-4 text-slate-500 dark:text-[#B0A5BD]">
                            {getPersonEmail(member) || "—"}
                          </td>

                          <td className="whitespace-nowrap px-3 py-4 text-slate-500 dark:text-[#B0A5BD]">
                            {formatDate(member.joinedAt || member.createdAt)}
                          </td>

                          {isInstituteAdmin && (
                            <td className="px-3 py-4">
                              <button
                                type="button"
                                disabled={removingId === userId}
                                onClick={() => removeStudent(member)}
                                className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-rose-600 transition hover:bg-rose-50 disabled:opacity-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                              >
                                <Trash2 size={14} />
                                {removingId === userId ? "Removing..." : "Remove"}
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })}

                  {!membersLoading && members.length === 0 && (
                    <tr>
                      <td
                        colSpan="5"
                        className="px-4 py-12 text-center text-sm text-slate-500 dark:text-[#B0A5BD]"
                      >
                        {error
                          ? "Unable to load students."
                          : search
                            ? "No students match your search."
                            : isInstituteAdmin
                              ? "No students in this batch yet. Use Add students to enroll them."
                              : "No students in this batch yet."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-[#3B3441]">
              <p className="text-xs text-slate-500 dark:text-[#B0A5BD]">
                Showing {firstRecord} to {lastRecord} of {totalRecords} students
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage <= 1 || membersLoading}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  aria-label="Previous page"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 disabled:opacity-40 dark:border-[#3B3441] dark:text-slate-300 dark:hover:bg-[#302B36]"
                >
                  <ChevronLeft size={17} />
                </button>

                <span className="flex h-9 min-w-9 items-center justify-center rounded-lg bg-[#FF2454] px-3 text-xs font-bold text-white">
                  {currentPage}
                </span>

                <span className="text-xs text-slate-400">of {totalPages}</span>

                <button
                  type="button"
                  disabled={currentPage >= totalPages || membersLoading}
                  onClick={() =>
                    setPage((value) => Math.min(totalPages, value + 1))
                  }
                  aria-label="Next page"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 disabled:opacity-40 dark:border-[#3B3441] dark:text-slate-300 dark:hover:bg-[#302B36]"
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>
          </section>
        </main>
      </div>

      {showModal && (
        <AddStudentsModal
          instituteId={instituteId}
          batchId={batchId}
          onClose={() => setShowModal(false)}
          onAdded={handleStudentsAdded}
        />
      )}
    </div>
  );
}
