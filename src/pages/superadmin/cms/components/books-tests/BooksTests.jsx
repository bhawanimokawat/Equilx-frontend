
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Plus,
  Search,
  RefreshCw,
  ChevronRight,
  FileText,
  Layers3,
  Edit3,
  Archive,
  X,
  Loader2,
  AlertCircle,
  FolderOpen,
  ArrowLeft,
  Eye,
} from "lucide-react";

import cmsService from "../../../../../services/super-admin/cmsService";

const EMPTY_BOOK = {
  title: "",
  bookNumber: "",
  publisher: "",
  category: "ACADEMIC",
  isActive: true,
};

const EMPTY_TEST = {
  title: "",
  testNumber: "",
  category: "ACADEMIC",
  testType: "PRACTICE",
};

const cn = (...classes) => classes.filter(Boolean).join(" ");

function unwrap(response) {
  let value = response?.data ?? response;

  if (value?.data !== undefined) {
    value = value.data;
  }

  return value;
}

function getArray(response, keys = []) {
  const value = unwrap(response);

  if (Array.isArray(value)) return value;

  for (const key of keys) {
    if (Array.isArray(value?.[key])) return value[key];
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

function Modal({ title, onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#10265F]/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E9EEFA] bg-white shadow-2xl dark:border-[#3B3441] dark:bg-[#211E27]">
        <div className="flex items-center justify-between border-b border-[#E9EEFA] px-6 py-5 dark:border-[#3B3441]">
          <h2 className="text-lg font-bold text-[#10265F] dark:text-white">
            {title}
          </h2>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[#7183A7] transition hover:bg-[#F5F7FF] dark:text-[#B0A5BD] dark:hover:bg-[#302A36]"
          >
            <X size={19} />
          </button>
        </div>

        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-semibold text-[#10265F] dark:text-white">
        {label}
      </span>
      {children}
    </label>
  );
}

const inputClass =
  "h-11 w-full rounded-xl border border-[#E7ECF8] bg-[#FBFCFF] px-3 text-sm text-[#10265F] outline-none transition focus:border-[#FF2454] focus:ring-2 focus:ring-rose-100 dark:border-[#3B3441] dark:bg-[#19171E] dark:text-white dark:focus:ring-rose-500/10";

function Status({ value }) {
  const status = String(value || "ACTIVE").toUpperCase();

  const styles = {
    ACTIVE:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
    DRAFT:
      "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
    PUBLISHED:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
    ARCHIVED:
      "bg-slate-100 text-slate-600 dark:bg-slate-500/15 dark:text-slate-300",
    PRACTICE:
      "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300",
    MOCK:
      "bg-purple-50 text-purple-700 dark:bg-purple-500/10 dark:text-purple-300",
  };

  return (
    <span
      className={cn(
        "inline-flex rounded-lg px-2.5 py-1 text-[10px] font-bold tracking-wide",
        styles[status] ||
          "bg-slate-100 text-slate-600 dark:bg-slate-500/15 dark:text-slate-300"
      )}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}

function EmptyState({ title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DCE4F5] bg-white px-6 py-14 text-center dark:border-[#514052] dark:bg-[#211E27]">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5F7FF] text-[#7183A7] dark:bg-[#302A36] dark:text-[#B0A5BD]">
        <FolderOpen size={27} />
      </div>

      <h3 className="mt-4 text-base font-bold text-[#10265F] dark:text-white">
        {title}
      </h3>

      <p className="mt-2 max-w-sm text-sm leading-6 text-[#7183A7] dark:text-[#B0A5BD]">
        {description}
      </p>

      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export default function BooksTests() {
  const [books, setBooks] = useState([]);
  const [tests, setTests] = useState([]);
  const [versions, setVersions] = useState([]);

  const [selectedBook, setSelectedBook] = useState(null);
  const [selectedTest, setSelectedTest] = useState(null);

  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");

  const [modal, setModal] = useState(null);
  const [bookForm, setBookForm] = useState(EMPTY_BOOK);
  const [testForm, setTestForm] = useState(EMPTY_TEST);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadBooks = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await cmsService.getBooks();
      setBooks(getArray(response, ["books", "items", "results"]));
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBooks();
  }, [loadBooks]);

  const filteredBooks = useMemo(() => {
    const query = search.trim().toLowerCase();

    return books.filter((book) => {
      const matchesSearch =
        !query ||
        [
          book.title,
          book.publisher,
          book.bookNumber,
          book.category,
        ].some((value) => String(value || "").toLowerCase().includes(query));

      const matchesCategory =
        categoryFilter === "ALL" || book.category === categoryFilter;

      return matchesSearch && matchesCategory;
    });
  }, [books, search, categoryFilter]);

  const openBook = async (book) => {
    setSelectedBook(book);
    setSelectedTest(null);
    setVersions([]);
    setTests([]);
    setDetailLoading(true);
    setError("");

    try {
      const [bookResponse, testResponse] = await Promise.all([
        cmsService.getBookById(book.id),
        cmsService.getTests(book.id),
      ]);

      const bookData = unwrap(bookResponse);
      setSelectedBook(bookData?.book || bookData);

      setTests(getArray(testResponse, ["tests", "items", "results"]));
    } catch (err) {
      setError(getError(err));
    } finally {
      setDetailLoading(false);
    }
  };

  const openTest = async (test) => {
    setSelectedTest(test);
    setVersions([]);
    setDetailLoading(true);
    setError("");

    try {
      const response = await cmsService.getTestById(test.id);
      const data = unwrap(response);
      const testData = data?.test || data;

      setSelectedTest(testData);

      // Versions may be included in the test detail response.
      const versionList = getArray(testData, [
        "versions",
        "testVersions",
        "items",
      ]);

      setVersions(versionList);
    } catch (err) {
      setError(getError(err));
    } finally {
      setDetailLoading(false);
    }
  };

  const saveBook = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const payload = {
        ...bookForm,
        bookNumber: Number(bookForm.bookNumber),
      };

      await cmsService.createBook(payload);

      setModal(null);
      setBookForm(EMPTY_BOOK);
      setSuccess("Book created successfully.");

      await loadBooks();
    } catch (err) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  };

  const saveTest = async (event) => {
    event.preventDefault();

    if (!selectedBook?.id) return;

    setSaving(true);
    setError("");

    try {
      const payload = {
        ...testForm,
        testNumber: Number(testForm.testNumber),
      };

      await cmsService.createTest(selectedBook.id, payload);

      setModal(null);
      setTestForm(EMPTY_TEST);
      setSuccess("Test created successfully.");

      const response = await cmsService.getTests(selectedBook.id);
      setTests(getArray(response, ["tests", "items", "results"]));
    } catch (err) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  };

  const createVersion = async () => {
    if (!selectedTest?.id) return;

    setSaving(true);
    setError("");

    try {
      const response = await cmsService.createTestVersion(selectedTest.id);
      const data = unwrap(response);
      const newVersion = data?.version || data;

      setSuccess("Test version created successfully.");

      if (newVersion?.id) {
        setVersions((previous) => [...previous, newVersion]);
      } else {
        await openTest(selectedTest);
      }
    } catch (err) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  };

  const archiveSelectedTest = async () => {
    if (!selectedTest?.id) return;

    const confirmed = window.confirm(
      "Are you sure you want to archive this test?"
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");

    try {
      await cmsService.archiveTest(selectedTest.id);
      setSuccess("Test archived successfully.");
      setSelectedTest(null);

      const response = await cmsService.getTests(selectedBook.id);
      setTests(getArray(response, ["tests", "items", "results"]));
    } catch (err) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  };

  const clearMessages = () => {
    setError("");
    setSuccess("");
  };

  const goBack = () => {
    if (selectedTest) {
      setSelectedTest(null);
      setVersions([]);
    } else if (selectedBook) {
      setSelectedBook(null);
      setTests([]);
    }

    clearMessages();
  };

  const openVersion = (version) => {
    // The parent CMS controller will connect the Test Builder next.
    window.dispatchEvent(
      new CustomEvent("cms-open-version", {
        detail: {
          version,
          book: selectedBook,
          test: selectedTest,
        },
      })
    );
  };

  return (
    <div className="space-y-6">

      {/* Alerts */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <span className="flex-1">{error}</span>
          <button type="button" onClick={clearMessages}>
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
          <span>{success}</span>
          <button type="button" onClick={() => setSuccess("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {/* Breadcrumb */}
      {(selectedBook || selectedTest) && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <button
            type="button"
            onClick={() => {
              setSelectedBook(null);
              setSelectedTest(null);
              setTests([]);
              setVersions([]);
              clearMessages();
            }}
            className="font-semibold text-[#7183A7] hover:text-[#FF2454] dark:text-[#B0A5BD]"
          >
            Books
          </button>

          {selectedBook && (
            <>
              <ChevronRight size={15} className="text-[#8A9ABB]" />
              <button
                type="button"
                onClick={() => {
                  setSelectedTest(null);
                  setVersions([]);
                }}
                className="font-semibold text-[#7183A7] hover:text-[#FF2454] dark:text-[#B0A5BD]"
              >
                {selectedBook.title}
              </button>
            </>
          )}

          {selectedTest && (
            <>
              <ChevronRight size={15} className="text-[#8A9ABB]" />
              <span className="font-bold text-[#10265F] dark:text-white">
                {selectedTest.title}
              </span>
            </>
          )}
        </div>
      )}

      {/* Header Actions */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-[#10265F] dark:text-white">
            {selectedTest
              ? "Test Versions"
              : selectedBook
                ? "Book Tests"
                : "Books Library"}
          </h2>

          <p className="mt-1 text-sm text-[#7183A7] dark:text-[#B0A5BD]">
            {selectedTest
              ? `Manage versions of ${selectedTest.title}`
              : selectedBook
                ? `Manage tests inside ${selectedBook.title}`
                : "Create and organise Cambridge IELTS content."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(selectedBook || selectedTest) && (
            <button
              type="button"
              onClick={goBack}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E9EEFA] bg-white px-4 py-2.5 text-sm font-semibold text-[#506995] transition hover:bg-[#F5F7FF] dark:border-[#3B3441] dark:bg-[#211E27] dark:text-[#B0A5BD] dark:hover:bg-[#302A36]"
            >
              <ArrowLeft size={16} />
              Back
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              clearMessages();
              if (selectedTest) {
                createVersion();
              } else if (selectedBook) {
                setTestForm({
                  ...EMPTY_TEST,
                  category: selectedBook.category || "ACADEMIC",
                });
                setModal("test");
              } else {
                setModal("book");
              }
            }}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#FF2454] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-rose-600 disabled:opacity-60"
          >
            <Plus size={17} />
            {selectedTest
              ? "Create Version"
              : selectedBook
                ? "Create Test"
                : "Create Book"}
          </button>

          <button
            type="button"
            onClick={() => {
              if (selectedBook) {
                openBook(selectedBook);
              } else {
                loadBooks();
              }
            }}
            disabled={loading || detailLoading}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E9EEFA] bg-white text-[#506995] transition hover:bg-[#F5F7FF] disabled:opacity-50 dark:border-[#3B3441] dark:bg-[#211E27] dark:text-[#B0A5BD] dark:hover:bg-[#302A36]"
            title="Refresh"
          >
            <RefreshCw
              size={17}
              className={cn((loading || detailLoading) && "animate-spin")}
            />
          </button>
        </div>
      </div>

      {/* Books Library */}
      {!selectedBook && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <div className="rounded-2xl border border-[#E9EEFA] bg-white p-5 dark:border-[#3B3441] dark:bg-[#211E27]">
              <p className="text-sm text-[#7183A7] dark:text-[#B0A5BD]">
                Total Books
              </p>
              <p className="mt-2 text-3xl font-extrabold text-[#10265F] dark:text-white">
                {books.length}
              </p>
            </div>

            <div className="rounded-2xl border border-[#E9EEFA] bg-white p-5 dark:border-[#3B3441] dark:bg-[#211E27]">
              <p className="text-sm text-[#7183A7] dark:text-[#B0A5BD]">
                Academic Books
              </p>
              <p className="mt-2 text-3xl font-extrabold text-[#10265F] dark:text-white">
                {books.filter((book) => book.category === "ACADEMIC").length}
              </p>
            </div>

            <div className="rounded-2xl border border-[#E9EEFA] bg-white p-5 dark:border-[#3B3441] dark:bg-[#211E27]">
              <p className="text-sm text-[#7183A7] dark:text-[#B0A5BD]">
                General Training
              </p>
              <p className="mt-2 text-3xl font-extrabold text-[#10265F] dark:text-white">
                {books.filter((book) => book.category === "GENERAL_TRAINING").length}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8A9ABB]"
              />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search books, publisher or book number..."
                className={`${inputClass} pl-10`}
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              className={`${inputClass} sm:w-52`}
            >
              <option value="ALL">All Categories</option>
              <option value="ACADEMIC">Academic</option>
              <option value="GENERAL_TRAINING">General Training</option>
            </select>
          </div>

          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="animate-spin text-[#FF2454]" size={30} />
            </div>
          ) : filteredBooks.length === 0 ? (
            <EmptyState
              title={search ? "No matching books" : "No books created yet"}
              description="Create your first Cambridge IELTS book to start building tests and content."
              action={
                !search && (
                  <button
                    type="button"
                    onClick={() => setModal("book")}
                    className="rounded-xl bg-[#FF2454] px-5 py-2.5 text-sm font-bold text-white"
                  >
                    Create First Book
                  </button>
                )
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {filteredBooks.map((book) => (
                <div
                  key={book.id}
                  className="group rounded-2xl border border-[#E9EEFA] bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-[#FF2454]/30 hover:shadow-md dark:border-[#3B3441] dark:bg-[#211E27]"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300">
                      <BookOpen size={24} />
                    </div>

                    <Status value={book.isActive ? "ACTIVE" : "ARCHIVED"} />
                  </div>

                  <h3 className="mt-5 text-base font-bold text-[#10265F] dark:text-white">
                    {book.title}
                  </h3>

                  <p className="mt-2 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
                    Book #{book.bookNumber} · {book.category?.replaceAll("_", " ")}
                  </p>

                  <p className="mt-2 text-xs text-[#8A9ABB] dark:text-[#91899B]">
                    {book.publisher || "Publisher not specified"}
                  </p>

                  <div className="mt-5 flex items-center justify-between border-t border-[#E9EEFA] pt-4 dark:border-[#3B3441]">
                    <button
                      type="button"
                      onClick={() => openBook(book)}
                      className="inline-flex items-center gap-2 text-sm font-bold text-[#FF2454] transition hover:gap-3"
                    >
                      Open Book
                      <ChevronRight size={17} />
                    </button>

                    <span className="text-xs text-[#8A9ABB] dark:text-[#91899B]">
                      Cambridge Content
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Tests */}
      {selectedBook && !selectedTest && (
        detailLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="animate-spin text-[#FF2454]" size={30} />
          </div>
        ) : tests.length === 0 ? (
          <EmptyState
            title="No tests in this book"
            description="Create your first Practice or Mock test inside this book."
            action={
              <button
                type="button"
                onClick={() => setModal("test")}
                className="rounded-xl bg-[#FF2454] px-5 py-2.5 text-sm font-bold text-white"
              >
                Create Test
              </button>
            }
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[#E9EEFA] bg-white dark:border-[#3B3441] dark:bg-[#211E27]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left">
                <thead className="bg-[#F5F7FF] dark:bg-[#302A36]">
                  <tr className="text-xs font-bold uppercase tracking-wide text-[#7183A7] dark:text-[#B0A5BD]">
                    <th className="px-5 py-4">Test</th>
                    <th className="px-5 py-4">Test Number</th>
                    <th className="px-5 py-4">Type</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#E9EEFA] dark:divide-[#3B3441]">
                  {tests.map((test) => (
                    <tr key={test.id} className="transition hover:bg-[#FBFCFF] dark:hover:bg-[#302A36]/50">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-300">
                            <FileText size={19} />
                          </div>

                          <div>
                            <p className="text-sm font-bold text-[#10265F] dark:text-white">
                              {test.title}
                            </p>
                            <p className="mt-1 text-xs text-[#8A9ABB]">
                              {test.category?.replaceAll("_", " ")}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-sm text-[#506995] dark:text-[#B0A5BD]">
                        {test.testNumber}
                      </td>

                      <td className="px-5 py-4">
                        <Status value={test.testType} />
                      </td>

                      <td className="px-5 py-4">
                        <Status value={test.status} />
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => openTest(test)}
                          className="inline-flex items-center gap-2 rounded-lg bg-[#F5F7FF] px-3 py-2 text-xs font-bold text-[#506995] transition hover:bg-rose-50 hover:text-[#FF2454] dark:bg-[#302A36] dark:text-[#B0A5BD] dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
                        >
                          <Eye size={15} />
                          Open
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}

      {/* Versions */}
      {selectedTest && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E9EEFA] bg-white p-5 dark:border-[#3B3441] dark:bg-[#211E27]">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-300">
                <Layers3 size={23} />
              </div>

              <div>
                <h3 className="font-bold text-[#10265F] dark:text-white">
                  {selectedTest.title}
                </h3>
                <p className="mt-1 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
                  {selectedTest.testType} · Test #{selectedTest.testNumber}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={archiveSelectedTest}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-200 px-3 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50 dark:border-rose-500/20 dark:hover:bg-rose-500/10"
            >
              <Archive size={15} />
              Archive Test
            </button>
          </div>

          {detailLoading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="animate-spin text-[#FF2454]" size={30} />
            </div>
          ) : versions.length === 0 ? (
            <EmptyState
              title="No versions available"
              description="Create the first version of this test to start adding Listening, Reading, Writing and Speaking modules."
              action={
                <button
                  type="button"
                  onClick={createVersion}
                  disabled={saving}
                  className="rounded-xl bg-[#FF2454] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50"
                >
                  Create First Version
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {versions.map((version, index) => (
                <div
                  key={version.id}
                  className="rounded-2xl border border-[#E9EEFA] bg-white p-5 shadow-sm dark:border-[#3B3441] dark:bg-[#211E27]"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-300">
                      <Layers3 size={22} />
                    </div>

                    <Status value={version.status} />
                  </div>

                  <h3 className="mt-4 font-bold text-[#10265F] dark:text-white">
                    Version {version.versionNumber ?? index + 1}
                  </h3>

                  <p className="mt-2 text-xs text-[#7183A7] dark:text-[#B0A5BD]">
                    {version.createdAt
                      ? new Date(version.createdAt).toLocaleDateString()
                      : "Version created"}
                  </p>

                  <button
                    type="button"
                    onClick={() => openVersion(version)}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#F5F7FF] px-4 py-3 text-sm font-bold text-[#506995] transition hover:bg-rose-50 hover:text-[#FF2454] dark:bg-[#302A36] dark:text-[#B0A5BD] dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
                  >
                    Open Test Builder
                    <ChevronRight size={17} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Create Book Modal */}
      {modal === "book" && (
        <Modal
          title="Create Cambridge Book"
          onClose={() => setModal(null)}
        >
          <form onSubmit={saveBook} className="space-y-5">
            <Field label="Book Title">
              <input
                required
                value={bookForm.title}
                onChange={(event) =>
                  setBookForm({ ...bookForm, title: event.target.value })
                }
                placeholder="Cambridge IELTS 20"
                className={inputClass}
              />
            </Field>

            <Field label="Book Number">
              <input
                required
                type="number"
                min="1"
                value={bookForm.bookNumber}
                onChange={(event) =>
                  setBookForm({
                    ...bookForm,
                    bookNumber: event.target.value,
                  })
                }
                placeholder="20"
                className={inputClass}
              />
            </Field>

            <Field label="Publisher">
              <input
                value={bookForm.publisher}
                onChange={(event) =>
                  setBookForm({ ...bookForm, publisher: event.target.value })
                }
                placeholder="Cambridge University Press"
                className={inputClass}
              />
            </Field>

            <Field label="Category">
              <select
                value={bookForm.category}
                onChange={(event) =>
                  setBookForm({ ...bookForm, category: event.target.value })
                }
                className={inputClass}
              >
                <option value="ACADEMIC">Academic</option>
                <option value="GENERAL_TRAINING">General Training</option>
              </select>
            </Field>

            <div className="flex justify-end gap-3 border-t border-[#E9EEFA] pt-5 dark:border-[#3B3441]">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-xl border border-[#E9EEFA] px-4 py-2.5 text-sm font-semibold text-[#506995] dark:border-[#3B3441] dark:text-[#B0A5BD]"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#FF2454] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50"
              >
                {saving ? "Creating..." : "Create Book"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Create Test Modal */}
      {modal === "test" && (
        <Modal
          title="Create New Test"
          onClose={() => setModal(null)}
        >
          <form onSubmit={saveTest} className="space-y-5">
            <Field label="Test Title">
              <input
                required
                value={testForm.title}
                onChange={(event) =>
                  setTestForm({ ...testForm, title: event.target.value })
                }
                placeholder="Cambridge IELTS Test 1"
                className={inputClass}
              />
            </Field>

            <Field label="Test Number">
              <input
                required
                type="number"
                min="1"
                value={testForm.testNumber}
                onChange={(event) =>
                  setTestForm({
                    ...testForm,
                    testNumber: event.target.value,
                  })
                }
                placeholder="1"
                className={inputClass}
              />
            </Field>

            <Field label="Test Type">
              <select
                required
                value={testForm.testType}
                onChange={(event) =>
                  setTestForm({ ...testForm, testType: event.target.value })
                }
                className={inputClass}
              >
                <option value="PRACTICE">Practice Test</option>
                <option value="MOCK">Mock Test</option>
              </select>
            </Field>

            <Field label="Category">
              <select
                value={testForm.category}
                onChange={(event) =>
                  setTestForm({ ...testForm, category: event.target.value })
                }
                className={inputClass}
              >
                <option value="ACADEMIC">Academic</option>
                <option value="GENERAL_TRAINING">General Training</option>
              </select>
            </Field>

            <div className="flex justify-end gap-3 border-t border-[#E9EEFA] pt-5 dark:border-[#3B3441]">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-xl border border-[#E9EEFA] px-4 py-2.5 text-sm font-semibold text-[#506995] dark:border-[#3B3441] dark:text-[#B0A5BD]"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#FF2454] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50"
              >
                {saving ? "Creating..." : "Create Test"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
