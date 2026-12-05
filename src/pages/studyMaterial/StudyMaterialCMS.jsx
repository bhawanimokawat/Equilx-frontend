import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useLocation } from "react-router-dom";

import {
  Search,
  Plus,
  Upload,
  FileText,
  Download,
  Eye,
  Pencil,
  Archive,
  X,
  BookOpen,
  CheckCircle2,
  Clock3,
  Filter,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Loader2,
  FolderOpen,
  FileUp,
} from "lucide-react";

// =====================================================
// DYNAMIC PORTAL SIDEBARS
// =====================================================

 

import SuperAdminSidebar from "../superadmin/Sidebar.jsx";
import SuperAdminNavbar from "../superadmin/Navbar.jsx";

import InstituteSidebar from "../institute/Sidebar.jsx";
import InstituteNavbar from "../institute/Navbar.jsx";

import TrainerSidebar from "../trainer/Sidebar.jsx";
import TrainerNavbar from "../trainer/Navbar.jsx";

import studyMaterialService from "../../services/super-admin/studyMaterialService.js";

// =====================================================
// CONSTANTS
// =====================================================

const PAGE_SIZE = 12;
const MAX_FILE_SIZE = 25 * 1024 * 1024;

const CATEGORIES = [
  "Listening",
  "Reading",
  "Writing",
  "Speaking",
  "Grammar",
  "Vocabulary",
  "General English",
];

const LEVELS = [
  "Beginner",
  "Intermediate",
  "Advanced",
];

const EMPTY_FORM = {
  title: "",
  description: "",
  category: "General English",
  level: "Beginner",
  allowDownload: true,
};

// =====================================================
// HELPERS
// =====================================================

const getErrorMessage = (error) => {
  return (
    error?.message ||
    error?.response?.data?.message ||
    "Something went wrong. Please try again."
  );
};

const formatSize = (bytes) => {
  if (!bytes || bytes <= 0) return "Not uploaded";

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const formatDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const normalizeStatus = (status) => {
  return String(status || "DRAFT").toUpperCase();
};

const getStatusLabel = (status) => {
  const normalized = normalizeStatus(status);

  if (normalized === "PUBLISHED") return "Published";
  if (normalized === "ARCHIVED") return "Archived";

  return "Draft";
};

const getStatusClasses = (status) => {
  const normalized = normalizeStatus(status);

  if (normalized === "PUBLISHED") {
    return "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400";
  }

  if (normalized === "ARCHIVED") {
    return "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300";
  }

  return "bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400";
};

const extractMaterial = (response) => {
  return response?.data?.material || response?.material || null;
};

const extractList = (response) => {
  const data = response?.data || {};

  return {
    materials: Array.isArray(data.materials) ? data.materials : [],
    pagination: data.pagination || {
      page: 1,
      limit: PAGE_SIZE,
      total: 0,
      totalPages: 1,
    },
  };
};

// =====================================================
// MAIN COMPONENT
// =====================================================

export default function StudyMaterialCMS() {
  // ---------------------------------------------------
  // DYNAMIC PORTAL DETECTION
  // ---------------------------------------------------

  const location = useLocation();
const currentPath = location.pathname;

const isSuperAdmin = currentPath.startsWith("/superadmin");
const isInstitute = currentPath.startsWith("/institute");
const isTrainer = currentPath.startsWith("/trainer");

const SidebarComponent = isInstitute
  ? InstituteSidebar
  : isTrainer
    ? TrainerSidebar
    : SuperAdminSidebar;

const NavbarComponent = isInstitute
  ? InstituteNavbar
  : isTrainer
    ? TrainerNavbar
    : SuperAdminNavbar;

const portalTitle = isSuperAdmin
  ? "Super Admin"
  : isInstitute
    ? "Institute Admin"
    : isTrainer
      ? "Trainer"
      : "Study Materials";

  // ---------------------------------------------------
  // STATE
  // ---------------------------------------------------

  const [materials, setMaterials] = useState([]);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState(null);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState(null);

  const [form, setForm] = useState(EMPTY_FORM);
  const [selectedFile, setSelectedFile] = useState(null);
  const [publishAfterSave, setPublishAfterSave] = useState(false);

  const [previewMaterial, setPreviewMaterial] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewLoading, setPreviewLoading] = useState(false);

  // ---------------------------------------------------
  // FETCH MATERIALS
  // ---------------------------------------------------

  const fetchMaterials = useCallback(
    async ({ showRefresh = false } = {}) => {
      try {
        setError("");

        if (showRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        const response =
          await studyMaterialService.getAdminMaterials({
            page,
            limit: PAGE_SIZE,
            search: search || undefined,
            category: categoryFilter || undefined,
            status: statusFilter,
            sort: "newest",
          });

        const result = extractList(response);

        setMaterials(result.materials);
        setPagination(result.pagination);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, search, categoryFilter, statusFilter]
  );

  useEffect(() => {
    fetchMaterials();
  }, [fetchMaterials]);

  // ---------------------------------------------------
  // SEARCH
  // ---------------------------------------------------

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 400);

    return () => clearTimeout(timer);
  }, [searchInput]);

  // ---------------------------------------------------
  // NOTIFICATION
  // ---------------------------------------------------

  useEffect(() => {
    if (!notice) return undefined;

    const timer = setTimeout(() => {
      setNotice("");
    }, 3500);

    return () => clearTimeout(timer);
  }, [notice]);

  // ---------------------------------------------------
  // STATISTICS
  // ---------------------------------------------------

  const statistics = useMemo(() => {
    return {
      total: Number(pagination.total || 0),

      published: materials.filter(
        (item) => normalizeStatus(item.status) === "PUBLISHED"
      ).length,

      drafts: materials.filter(
        (item) => normalizeStatus(item.status) === "DRAFT"
      ).length,

      archived: materials.filter(
        (item) => normalizeStatus(item.status) === "ARCHIVED"
      ).length,
    };
  }, [materials, pagination.total]);

  // ---------------------------------------------------
  // FORM HANDLERS
  // ---------------------------------------------------

  const openCreateModal = () => {
    setEditingMaterial(null);
    setForm(EMPTY_FORM);
    setSelectedFile(null);
    setPublishAfterSave(false);
    setShowForm(true);
  };

  const openEditModal = (material) => {
    setEditingMaterial(material);

    setForm({
      title: material.title || "",
      description: material.description || "",
      category: material.category || "General English",
      level: material.level || "Beginner",
      allowDownload: material.allowDownload !== false,
    });

    setSelectedFile(null);
    setPublishAfterSave(false);
    setShowForm(true);
  };

  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setEditingMaterial(null);
    setForm(EMPTY_FORM);
    setSelectedFile(null);
    setPublishAfterSave(false);
  };

  const handleFormChange = (event) => {
    const { name, value, type, checked } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // ---------------------------------------------------
  // PDF VALIDATION
  // ---------------------------------------------------

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      setSelectedFile(null);
      return;
    }

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      setNotice("Only PDF files are allowed.");
      event.target.value = "";
      setSelectedFile(null);
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setNotice("PDF file size cannot exceed 25 MB.");
      event.target.value = "";
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
  };

  // ---------------------------------------------------
  // CREATE / UPDATE / UPLOAD / PUBLISH
  // ---------------------------------------------------

  const handleSave = async (event) => {
    event.preventDefault();

    if (!form.title.trim()) {
      setNotice("Please enter a material title.");
      return;
    }

    if (!editingMaterial && !selectedFile) {
      setNotice("Please select a PDF file.");
      return;
    }

    setSaving(true);
    setError("");

    let materialId = editingMaterial?.id;
    let uploadCompleted = !selectedFile;
    let publishCompleted = false;

    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        category: form.category,
        level: form.level,
        type: "PDF",
        allowDownload: form.allowDownload,
      };

      if (!editingMaterial) {
        const response =
          await studyMaterialService.createMaterial(payload);

        const createdMaterial = extractMaterial(response);

        if (!createdMaterial?.id) {
          throw new Error(
            "Material was created, but its ID was not returned."
          );
        }

        materialId = createdMaterial.id;
      } else {
        await studyMaterialService.updateMaterial(
          editingMaterial.id,
          payload
        );
      }

      if (selectedFile) {
        await studyMaterialService.uploadMaterialPdf(
          materialId,
          selectedFile
        );

        uploadCompleted = true;
      }

      const currentStatus = normalizeStatus(
        editingMaterial?.status
      );

      if (
        publishAfterSave &&
        currentStatus !== "PUBLISHED"
      ) {
        await studyMaterialService.publishMaterial(materialId);
        publishCompleted = true;
      }

      closeForm();

      if (!uploadCompleted) {
        setNotice(
          "Material saved, but PDF upload was not completed."
        );
      } else if (publishCompleted) {
        setNotice(
          "Material saved and published successfully."
        );
      } else if (editingMaterial) {
        setNotice("Material updated successfully.");
      } else {
        setNotice("Material created successfully.");
      }

      await fetchMaterials({ showRefresh: true });
    } catch (err) {
      setError(getErrorMessage(err));

      if (materialId && !uploadCompleted) {
        setNotice(
          "Material was saved, but PDF upload failed. Edit it and try uploading again."
        );
      } else if (materialId && publishAfterSave) {
        setNotice(
          "Material was saved, but publishing failed. Check its PDF and try again."
        );
      }
    } finally {
      setSaving(false);
    }
  };

  // ---------------------------------------------------
  // PUBLISH
  // ---------------------------------------------------

  const handlePublish = async (material) => {
    if (!material?.id) return;

    const confirmed = window.confirm(
      `Publish "${material.title}"? It will become visible to users.`
    );

    if (!confirmed) return;

    try {
      setActionId(material.id);
      setError("");

      await studyMaterialService.publishMaterial(material.id);

      setNotice("Material published successfully.");

      await fetchMaterials({ showRefresh: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActionId(null);
    }
  };

  // ---------------------------------------------------
  // ARCHIVE
  // ---------------------------------------------------

  const handleArchive = async (material) => {
    if (!material?.id) return;

    const confirmed = window.confirm(
      `Archive "${material.title}"? It will no longer appear in the published material list.`
    );

    if (!confirmed) return;

    try {
      setActionId(material.id);
      setError("");

      await studyMaterialService.archiveMaterial(material.id);

      setNotice("Material archived successfully.");

      await fetchMaterials({ showRefresh: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActionId(null);
    }
  };

  // ---------------------------------------------------
  // PDF PREVIEW
  // ---------------------------------------------------

  const closePreview = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setPreviewUrl("");
    setPreviewMaterial(null);
    setPreviewLoading(false);
  };

  const handlePreview = async (material) => {
    if (!material?.id) return;

    if (normalizeStatus(material.status) !== "PUBLISHED") {
      setNotice(
        "Only published materials can currently be previewed."
      );
      return;
    }

    if (!material.fileKey) {
      setNotice("No PDF file is available for this material.");
      return;
    }

    try {
      setPreviewLoading(true);
      setPreviewMaterial(material);

      const blob =
        await studyMaterialService.previewMaterialPdf(
          material.id
        );

      const pdfBlob = new Blob([blob], {
        type: "application/pdf",
      });

      const url = URL.createObjectURL(pdfBlob);

      setPreviewUrl((previousUrl) => {
        if (previousUrl) URL.revokeObjectURL(previousUrl);
        return url;
      });
    } catch (err) {
      setPreviewMaterial(null);
      setError(getErrorMessage(err));
    } finally {
      setPreviewLoading(false);
    }
  };

  // ---------------------------------------------------
  // PDF DOWNLOAD
  // ---------------------------------------------------

  const handleDownload = async (material) => {
    if (!material?.id) return;

    if (normalizeStatus(material.status) !== "PUBLISHED") {
      setNotice(
        "Only published materials can currently be downloaded."
      );
      return;
    }

    if (material.allowDownload === false) {
      setNotice("Downloads are disabled for this material.");
      return;
    }

    try {
      setActionId(material.id);

      const blob =
        await studyMaterialService.downloadMaterialPdf(
          material.id
        );

      const pdfBlob = new Blob([blob], {
        type: "application/pdf",
      });

      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement("a");

      link.href = url;

      link.download =
        material.fileName ||
        `${material.title || "study-material"}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      URL.revokeObjectURL(url);

      setNotice("PDF download started.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActionId(null);
    }
  };

  // ---------------------------------------------------
  // FILTERS
  // ---------------------------------------------------

  const resetFilters = () => {
    setSearchInput("");
    setSearch("");
    setCategoryFilter("");
    setStatusFilter("ALL");
    setPage(1);
  };

  // ---------------------------------------------------
  // PAGINATION
  // ---------------------------------------------------

  const totalPages = Math.max(
    1,
    Number(pagination.totalPages || 1)
  );

  const startItem =
    pagination.total > 0
      ? (page - 1) * PAGE_SIZE + 1
      : 0;

  const endItem = Math.min(
    page * PAGE_SIZE,
    Number(pagination.total || 0)
  );

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-950 dark:text-gray-100">

      {/* DYNAMIC SIDEBAR */}
      <SidebarComponent />

      <div className="min-h-screen lg:ml-64">

       <NavbarComponent />

        <main className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">

          {/* HEADER */}
          <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="mb-2 flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                <BookOpen size={16} />
                <span>{portalTitle}</span>
                <span>/</span>
                <span>Study Materials</span>
              </div>

              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Study Material CMS
              </h1>

              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Manage IELTS study materials and PDF resources.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  fetchMaterials({ showRefresh: true })
                }
                disabled={refreshing || loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium hover:bg-gray-100 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:hover:bg-gray-800"
              >
                <RefreshCw
                  size={16}
                  className={refreshing ? "animate-spin" : ""}
                />
                Refresh
              </button>

              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
              >
                <Plus size={18} />
                Add Material
              </button>
            </div>
          </div>

          {/* ERROR */}
          {error && (
            <div className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
              <div className="flex items-start gap-2">
                <AlertCircle
                  size={18}
                  className="mt-0.5 shrink-0"
                />
                <span>{error}</span>
              </div>

              <button
                type="button"
                onClick={() => setError("")}
                className="shrink-0"
                aria-label="Dismiss error"
              >
                <X size={17} />
              </button>
            </div>
          )}

          {/* NOTICE */}
          {notice && (
            <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-300">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={17} />
                <span>{notice}</span>
              </div>

              <button
                type="button"
                onClick={() => setNotice("")}
                aria-label="Dismiss notification"
              >
                <X size={17} />
              </button>
            </div>
          )}

          {/* STATISTICS */}
          <section className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total Materials"
              value={statistics.total}
              description="All matching records"
              icon={<FolderOpen size={21} />}
              iconClass="bg-blue-100 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400"
            />

            <StatCard
              title="Published on Page"
              value={statistics.published}
              description="Currently loaded page"
              icon={<CheckCircle2 size={21} />}
              iconClass="bg-emerald-100 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
            />

            <StatCard
              title="Drafts on Page"
              value={statistics.drafts}
              description="Currently loaded page"
              icon={<Clock3 size={21} />}
              iconClass="bg-amber-100 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
            />

            <StatCard
              title="Archived on Page"
              value={statistics.archived}
              description="Currently loaded page"
              icon={<Archive size={21} />}
              iconClass="bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300"
            />
          </section>

          {/* FILTERS */}
          <section className="mb-5 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <Filter size={17} />
              Search and Filters
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="relative">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  type="search"
                  value={searchInput}
                  onChange={(event) =>
                    setSearchInput(event.target.value)
                  }
                  placeholder="Search materials..."
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-gray-700 dark:bg-gray-800"
                />
              </div>

              <select
                value={categoryFilter}
                onChange={(event) => {
                  setCategoryFilter(event.target.value);
                  setPage(1);
                }}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-800"
              >
                <option value="">All Categories</option>

                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setPage(1);
                }}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-800"
              >
                <option value="ALL">All Statuses</option>
                <option value="DRAFT">Draft</option>
                <option value="PUBLISHED">Published</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </div>

            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={resetFilters}
                className="text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
              >
                Reset filters
              </button>
            </div>
          </section>

          {/* MATERIAL LIST */}
          <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="flex flex-col gap-2 border-b border-gray-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:border-gray-800">
              <div>
                <h2 className="font-semibold">
                  Study Materials
                </h2>

                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Manage your PDF learning resources.
                </p>
              </div>

              <span className="text-sm text-gray-500 dark:text-gray-400">
                {pagination.total || 0} total records
              </span>
            </div>

            {loading ? (
              <div className="flex min-h-64 flex-col items-center justify-center gap-3">
                <Loader2
                  size={30}
                  className="animate-spin text-blue-600"
                />

                <p className="text-sm text-gray-500">
                  Loading study materials...
                </p>
              </div>
            ) : materials.length === 0 ? (
              <div className="flex min-h-72 flex-col items-center justify-center px-5 text-center">
                <div className="mb-4 rounded-2xl bg-gray-100 p-4 text-gray-500 dark:bg-gray-800">
                  <FolderOpen size={32} />
                </div>

                <h3 className="font-semibold">
                  No materials found
                </h3>

                <p className="mt-1 max-w-sm text-sm text-gray-500 dark:text-gray-400">
                  No study materials match your current filters.
                  Try changing your search or create a new material.
                </p>

                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 text-sm font-semibold text-blue-600 dark:text-blue-400"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <>
                {/* DESKTOP TABLE */}
                <div className="hidden overflow-x-auto lg:block">
                  <table className="w-full min-w-[950px] text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/70 dark:text-gray-400">
                      <tr>
                        <th className="px-5 py-4 font-semibold">
                          Material
                        </th>
                        <th className="px-4 py-4 font-semibold">
                          Category
                        </th>
                        <th className="px-4 py-4 font-semibold">
                          Level
                        </th>
                        <th className="px-4 py-4 font-semibold">
                          PDF Size
                        </th>
                        <th className="px-4 py-4 font-semibold">
                          Status
                        </th>
                        <th className="px-4 py-4 font-semibold">
                          Updated
                        </th>
                        <th className="px-5 py-4 text-right font-semibold">
                          Actions
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {materials.map((material) => (
                        <tr
                          key={material.id}
                          className="transition hover:bg-gray-50/80 dark:hover:bg-gray-800/40"
                        >
                          <td className="px-5 py-4">
                            <div className="flex min-w-0 items-center gap-3">
                              <div className="rounded-xl bg-red-50 p-2.5 text-red-600 dark:bg-red-500/10 dark:text-red-400">
                                <FileText size={21} />
                              </div>

                              <div className="min-w-0">
                                <p className="max-w-xs truncate font-semibold">
                                  {material.title}
                                </p>

                                <p className="mt-1 max-w-xs truncate text-xs text-gray-500 dark:text-gray-400">
                                  {material.fileName || "PDF not uploaded"}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-4 text-gray-600 dark:text-gray-300">
                            {material.category || "—"}
                          </td>

                          <td className="px-4 py-4 text-gray-600 dark:text-gray-300">
                            {material.level || "—"}
                          </td>

                          <td className="px-4 py-4 text-gray-600 dark:text-gray-300">
                            {formatSize(material.fileSizeBytes)}
                          </td>

                          <td className="px-4 py-4">
                            <StatusBadge status={material.status} />
                          </td>

                          <td className="px-4 py-4 text-gray-500 dark:text-gray-400">
                            {formatDate(material.updatedAt)}
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex items-center justify-end gap-1">
                              <ActionButton
                                title="Preview PDF"
                                onClick={() => handlePreview(material)}
                                disabled={
                                  normalizeStatus(material.status) !== "PUBLISHED" ||
                                  !material.fileKey
                                }
                              >
                                <Eye size={17} />
                              </ActionButton>

                              <ActionButton
                                title="Download PDF"
                                onClick={() => handleDownload(material)}
                                disabled={
                                  normalizeStatus(material.status) !== "PUBLISHED" ||
                                  !material.fileKey ||
                                  material.allowDownload === false
                                }
                              >
                                <Download size={17} />
                              </ActionButton>

                              <ActionButton
                                title="Edit material"
                                onClick={() => openEditModal(material)}
                                disabled={
                                  normalizeStatus(material.status) === "ARCHIVED"
                                }
                              >
                                <Pencil size={17} />
                              </ActionButton>

                              {normalizeStatus(material.status) === "DRAFT" && (
                                <ActionButton
                                  title="Publish material"
                                  onClick={() => handlePublish(material)}
                                  disabled={actionId === material.id}
                                >
                                  <CheckCircle2 size={17} />
                                </ActionButton>
                              )}

                              {normalizeStatus(material.status) !== "ARCHIVED" && (
                                <ActionButton
                                  title="Archive material"
                                  onClick={() => handleArchive(material)}
                                  disabled={actionId === material.id}
                                  danger
                                >
                                  <Archive size={17} />
                                </ActionButton>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* MOBILE / TABLET CARDS */}
                <div className="grid grid-cols-1 gap-3 p-3 sm:p-4 lg:hidden">
                  {materials.map((material) => (
                    <article
                      key={material.id}
                      className="rounded-xl border border-gray-200 p-4 dark:border-gray-800"
                    >
                      <div className="flex items-start gap-3">
                        <div className="rounded-xl bg-red-50 p-3 text-red-600 dark:bg-red-500/10 dark:text-red-400">
                          <FileText size={23} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="break-words font-semibold">
                            {material.title}
                          </h3>

                          <p className="mt-1 break-all text-xs text-gray-500 dark:text-gray-400">
                            {material.fileName || "PDF not uploaded"}
                          </p>

                          <div className="mt-2">
                            <StatusBadge status={material.status} />
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-gray-100 pt-3 text-sm dark:border-gray-800">
                        <div>
                          <p className="text-xs text-gray-500">
                            Category
                          </p>

                          <p className="mt-1 font-medium">
                            {material.category || "—"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">
                            Level
                          </p>

                          <p className="mt-1 font-medium">
                            {material.level || "—"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">
                            PDF Size
                          </p>

                          <p className="mt-1 font-medium">
                            {formatSize(material.fileSizeBytes)}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">
                            Updated
                          </p>

                          <p className="mt-1 font-medium">
                            {formatDate(material.updatedAt)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-3 dark:border-gray-800">
                        <button
                          type="button"
                          onClick={() => handlePreview(material)}
                          disabled={
                            normalizeStatus(material.status) !== "PUBLISHED" ||
                            !material.fileKey
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:hover:bg-gray-800"
                        >
                          <Eye size={15} />
                          Preview
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDownload(material)}
                          disabled={
                            normalizeStatus(material.status) !== "PUBLISHED" ||
                            !material.fileKey ||
                            material.allowDownload === false
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:hover:bg-gray-800"
                        >
                          <Download size={15} />
                          Download
                        </button>

                        <button
                          type="button"
                          onClick={() => openEditModal(material)}
                          disabled={
                            normalizeStatus(material.status) === "ARCHIVED"
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:hover:bg-gray-800"
                        >
                          <Pencil size={15} />
                          Edit
                        </button>

                        {normalizeStatus(material.status) === "DRAFT" && (
                          <button
                            type="button"
                            onClick={() => handlePublish(material)}
                            disabled={actionId === material.id}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 px-3 py-2 text-xs font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-40 dark:border-emerald-900 dark:text-emerald-400 dark:hover:bg-emerald-950/30"
                          >
                            <CheckCircle2 size={15} />
                            Publish
                          </button>
                        )}

                        {normalizeStatus(material.status) !== "ARCHIVED" && (
                          <button
                            type="button"
                            onClick={() => handleArchive(material)}
                            disabled={actionId === material.id}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-40 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/30"
                          >
                            <Archive size={15} />
                            Archive
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}

            {/* PAGINATION */}
            {!loading && materials.length > 0 && (
              <div className="flex flex-col gap-3 border-t border-gray-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800">
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Showing {startItem}–{endItem} of {pagination.total} materials
                </p>

                <div className="flex items-center justify-between gap-2 sm:justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      setPage((previous) => Math.max(1, previous - 1))
                    }
                    disabled={page <= 1}
                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:hover:bg-gray-800"
                  >
                    <ChevronLeft size={16} />
                    Previous
                  </button>

                  <span className="px-2 text-sm text-gray-600 dark:text-gray-300">
                    {page} / {totalPages}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setPage((previous) => Math.min(totalPages, previous + 1))
                    }
                    disabled={page >= totalPages}
                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:hover:bg-gray-800"
                  >
                    Next
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </section>
        </main>
      </div>

      {/* =================================================
          CREATE / EDIT MODAL
      ================================================= */}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-3 sm:p-5">
          <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-gray-900">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
              <div>
                <h2 className="text-lg font-bold">
                  {editingMaterial
                    ? "Edit Study Material"
                    : "Add Study Material"}
                </h2>

                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Upload and manage PDF learning resources.
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-40 dark:hover:bg-gray-800"
                aria-label="Close form"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleSave}
              className="space-y-5 p-5"
            >
              {/* TITLE */}
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Material Title <span className="text-red-500">*</span>
                </label>

                <input
                  name="title"
                  value={form.title}
                  onChange={handleFormChange}
                  required
                  maxLength={200}
                  placeholder="Enter material title"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-gray-700 dark:bg-gray-800"
                />
              </div>

              {/* DESCRIPTION */}
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Description
                </label>

                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleFormChange}
                  rows={3}
                  maxLength={5000}
                  placeholder="Describe this study material..."
                  className="w-full resize-y rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-gray-700 dark:bg-gray-800"
                />
              </div>

              {/* CATEGORY AND LEVEL */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Category
                  </label>

                  <select
                    name="category"
                    value={form.category}
                    onChange={handleFormChange}
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-sm outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-800"
                  >
                    {CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Difficulty Level
                  </label>

                  <select
                    name="level"
                    value={form.level}
                    onChange={handleFormChange}
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-sm outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-800"
                  >
                    {LEVELS.map((level) => (
                      <option key={level} value={level}>
                        {level}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* PDF UPLOAD */}
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  PDF File
                  {!editingMaterial && (
                    <span className="text-red-500"> *</span>
                  )}
                </label>

                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 px-4 py-7 text-center transition hover:border-blue-400 hover:bg-blue-50/50 dark:border-gray-700 dark:bg-gray-800/50 dark:hover:bg-blue-950/20">
                  <div className="mb-3 rounded-xl bg-blue-100 p-3 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                    <FileUp size={25} />
                  </div>

                  <span className="text-sm font-semibold">
                    {selectedFile
                      ? selectedFile.name
                      : editingMaterial?.fileName
                        ? "Choose a replacement PDF"
                        : "Choose a PDF file"}
                  </span>

                  <span className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    PDF only · Maximum file size 25 MB
                  </span>

                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>

                {selectedFile && (
                  <div className="mt-2 flex items-center justify-between rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-700 dark:bg-blue-950/30 dark:text-blue-300">
                    <span className="min-w-0 truncate">
                      {selectedFile.name} · {formatSize(selectedFile.size)}
                    </span>

                    <button
                      type="button"
                      onClick={() => setSelectedFile(null)}
                      className="ml-2 shrink-0"
                      aria-label="Remove selected file"
                    >
                      <X size={15} />
                    </button>
                  </div>
                )}

                {!selectedFile && editingMaterial?.fileName && (
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    Current file: {editingMaterial.fileName}
                  </p>
                )}
              </div>

              {/* DOWNLOAD PERMISSION */}
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-gray-200 p-3 dark:border-gray-700">
                <input
                  type="checkbox"
                  name="allowDownload"
                  checked={form.allowDownload}
                  onChange={handleFormChange}
                  className="mt-0.5 h-4 w-4 accent-blue-600"
                />

                <span>
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <Download size={15} />
                    Allow PDF downloads
                  </span>

                  <span className="mt-1 block text-xs text-gray-500 dark:text-gray-400">
                    Users can download this PDF when it is published.
                  </span>
                </span>
              </label>

              {/* PUBLISH OPTION */}
              {normalizeStatus(editingMaterial?.status) !== "PUBLISHED" &&
                normalizeStatus(editingMaterial?.status) !== "ARCHIVED" && (
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 dark:border-emerald-900/60 dark:bg-emerald-950/20">
                    <input
                      type="checkbox"
                      checked={publishAfterSave}
                      onChange={(event) =>
                        setPublishAfterSave(event.target.checked)
                      }
                      className="mt-0.5 h-4 w-4 accent-emerald-600"
                    />

                    <span>
                      <span className="flex items-center gap-2 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 size={16} />
                        Publish after saving
                      </span>

                      <span className="mt-1 block text-xs text-gray-600 dark:text-gray-400">
                        The material will be published after its PDF is uploaded.
                      </span>
                    </span>
                  </label>
                )}

              {/* ACTIONS */}
              <div className="flex flex-col-reverse gap-2 border-t border-gray-200 pt-4 sm:flex-row sm:justify-end dark:border-gray-800">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:hover:bg-gray-800"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2
                        size={17}
                        className="animate-spin"
                      />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Upload size={17} />
                      {editingMaterial
                        ? "Save Changes"
                        : "Create Material"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================
          PDF PREVIEW MODAL
      ================================================= */}

      {previewMaterial && (
        <div className="fixed inset-0 z-[60] flex flex-col bg-black/80">
          <div className="flex items-center justify-between gap-3 bg-gray-950 px-4 py-3 text-white sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <FileText
                size={21}
                className="shrink-0 text-red-400"
              />

              <div className="min-w-0">
                <h2 className="truncate text-sm font-semibold sm:text-base">
                  {previewMaterial.title}
                </h2>

                <p className="text-xs text-gray-400">
                  PDF Preview
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={closePreview}
              className="shrink-0 rounded-lg p-2 hover:bg-gray-800"
              aria-label="Close preview"
            >
              <X size={21} />
            </button>
          </div>

          <div className="flex min-h-0 flex-1 items-center justify-center p-2 sm:p-4">
            {previewLoading ? (
              <div className="flex flex-col items-center gap-3 text-white">
                <Loader2
                  size={35}
                  className="animate-spin"
                />

                <p className="text-sm">
                  Loading PDF preview...
                </p>
              </div>
            ) : previewUrl ? (
              <iframe
                title={`PDF preview: ${previewMaterial.title}`}
                src={previewUrl}
                className="h-full w-full rounded-lg bg-white"
              />
            ) : (
              <div className="text-center text-white">
                <AlertCircle
                  size={30}
                  className="mx-auto mb-3"
                />

                <p>Unable to load PDF preview.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// =====================================================
// SMALL COMPONENTS
// =====================================================

function StatCard({
  title,
  value,
  description,
  icon,
  iconClass,
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {title}
          </p>

          <p className="mt-2 text-2xl font-bold tracking-tight">
            {value}
          </p>

          <p className="mt-1 text-xs text-gray-400">
            {description}
          </p>
        </div>

        <div className={`rounded-xl p-3 ${iconClass}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusClasses(
        status
      )}`}
    >
      {getStatusLabel(status)}
    </span>
  );
}

function ActionButton({
  children,
  title,
  onClick,
  disabled = false,
  danger = false,
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg p-2 transition disabled:cursor-not-allowed disabled:opacity-30 ${
        danger
          ? "text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
          : "text-gray-500 hover:bg-gray-100 hover:text-blue-600 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-blue-400"
      }`}
    >
      {children}
    </button>
  );
}