
import React, { useCallback, useEffect, useRef, useState } from "react";
import Sidebar from "./Sidebar.jsx";
import Navbar from "./Navbar.jsx";

import {
  Building2,
  Upload,
  Image as ImageIcon,
  Save,
  RotateCcw,
  CheckCircle2,
  X,
  Trash2,
  Loader2,
  AlertCircle,
  ShieldCheck,
  UserRound,
  Mail,
  Phone,
  CalendarDays,
  Copy,
  Hash,
} from "lucide-react";

import instituteProfileService from "../../services/insitute/instituteProfileService.js";

const initialInstituteSettings = {
  name: "",
  code: "",
  website: "",
  address: "",
  description: "",
};

const initialAdminSettings = {
  name: "",
  email: "",
  phone: "",
  id: "",
  platformRole: "",
  emailVerified: false,
  createdAt: "",
};

const fieldClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 dark:border-[#3B3441] bg-white dark:bg-[#19171E] px-3.5 py-3 text-sm text-[#10265F] dark:text-[#E8E2EF] placeholder:text-slate-400 dark:placeholder:text-[#91899B] outline-none transition focus:border-[#FF4778] focus:ring-2 focus:ring-pink-100 dark:focus:ring-pink-950/40 disabled:cursor-not-allowed disabled:opacity-60";

function SectionCard({ icon: Icon, title, subtitle, children }) {
  return (
    <section className="rounded-2xl border border-slate-100 dark:border-[#3B3441] bg-white dark:bg-[#211E27] p-5 shadow-sm md:p-6">
      <div className="mb-6 flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/40 text-[#10265F] dark:text-blue-300">
          <Icon size={21} />
        </div>

        <div>
          <h2 className="text-lg font-bold text-[#10265F] dark:text-[#E8E2EF]">
            {title}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-[#B0A5BD]">
            {subtitle}
          </p>
        </div>
      </div>

      {children}
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  disabled = false,
  maxLength,
}) {
  return (
    <label className="block text-sm font-semibold text-[#10265F] dark:text-[#E8E2EF]">
      {label}
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
        maxLength={maxLength}
        className={fieldClass}
      />
    </label>
  );
}

function ReadOnlyField({ label, value, icon: Icon }) {
  return (
    <div className="block text-sm font-semibold text-[#10265F] dark:text-[#E8E2EF]">
      <span className="flex items-center gap-2">
        {Icon && <Icon size={15} />}
        {label}
      </span>

      <div className={`${fieldClass} flex min-h-[46px] items-center break-all bg-slate-50 dark:bg-[#211E27]`}>
        {value || "Not available"}
      </div>
    </div>
  );
}

function extractInstitute(response) {
  return (
    response?.data?.institute ||
    response?.data?.profile ||
    response?.data ||
    response?.institute ||
    response?.profile ||
    response
  );
}

function extractAdmin(response) {
  return (
    response?.data?.user ||
    response?.user ||
    response?.data ||
    response
  );
}

function getErrorMessage(error, fallback) {
  return (
    error?.response?.data?.error?.message ||
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export default function BrandingSettings() {
  const [settings, setSettings] = useState(initialInstituteSettings);
  const [adminSettings, setAdminSettings] = useState(initialAdminSettings);

  const [loading, setLoading] = useState(true);
  const [savingInstitute, setSavingInstitute] = useState(false);
  const [savingAdmin, setSavingAdmin] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [deletingLogo, setDeletingLogo] = useState(false);

  const [logoPreview, setLogoPreview] = useState("");
  const [logoExists, setLogoExists] = useState(false);

  const [savedMessage, setSavedMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [logoError, setLogoError] = useState("");

  const logoInputRef = useRef(null);
  const logoObjectUrlRef = useRef(null);

  const isBusy =
    savingInstitute ||
    savingAdmin ||
    uploadingLogo ||
    deletingLogo;

  // --------------------------------------------------
  // LOGO PREVIEW MANAGEMENT
  // --------------------------------------------------

  const clearLogoPreview = useCallback(() => {
    if (logoObjectUrlRef.current) {
      URL.revokeObjectURL(logoObjectUrlRef.current);
      logoObjectUrlRef.current = null;
    }

    setLogoPreview("");
  }, []);

  const setBlobPreview = useCallback(
    (blob) => {
      clearLogoPreview();

      const objectUrl = URL.createObjectURL(blob);

      logoObjectUrlRef.current = objectUrl;
      setLogoPreview(objectUrl);
    },
    [clearLogoPreview]
  );

  // --------------------------------------------------
  // FETCH INSTITUTE + ADMIN PROFILE
  // --------------------------------------------------

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");
    setLogoError("");
    setSavedMessage("");

    try {
      const [instituteResponse, adminResponse] = await Promise.all([
        instituteProfileService.getInstituteProfile(),
        instituteProfileService.getAdminProfile(),
      ]);

      const institute = extractInstitute(instituteResponse);
      const admin = extractAdmin(adminResponse);
      const adminProfile = admin?.profile || {};

      if (!institute?.id) {
        throw new Error("Unable to load institute profile.");
      }

      if (!admin?.id) {
        throw new Error("Unable to load your admin profile.");
      }

      setSettings({
        name: institute.name || "",
        code: institute.code || "",
        website: institute.website || "",
        address: institute.address || "",
        description: institute.description || "",
      });

      setAdminSettings({
        name: adminProfile.name || "",
        email: admin.email || "",
        phone: adminProfile.phone || "",
        id: admin.id || "",
        platformRole: admin.platformRole || "",
        emailVerified: Boolean(
          admin.emailVerified ?? admin.emailVerifiedAt
        ),
        createdAt: admin.createdAt || "",
      });

      // Load protected institute logo.
      const hasLogo = Boolean(institute.logoUrl);

      setLogoExists(hasLogo);

      if (hasLogo) {
        try {
          const logoBlob =
            await instituteProfileService.getInstituteLogo();

          setBlobPreview(logoBlob);
        } catch (logoFetchError) {
          clearLogoPreview();

          setLogoError(
            getErrorMessage(
              logoFetchError,
              "Unable to load institute logo."
            )
          );
        }
      } else {
        clearLogoPreview();
      }
    } catch (error) {
      setErrorMessage(
        getErrorMessage(
          error,
          "Unable to load settings. Please try again."
        )
      );
    } finally {
      setLoading(false);
    }
  }, [setBlobPreview, clearLogoPreview]);

  useEffect(() => {
    loadProfile();

    return () => {
      if (logoObjectUrlRef.current) {
        URL.revokeObjectURL(logoObjectUrlRef.current);
        logoObjectUrlRef.current = null;
      }
    };
  }, [loadProfile]);

  // --------------------------------------------------
  // UPDATE FORM FIELDS
  // --------------------------------------------------

  const updateInstituteField = (key, value) => {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));

    setSavedMessage("");
    setErrorMessage("");
  };

  const updateAdminField = (key, value) => {
    setAdminSettings((previous) => ({
      ...previous,
      [key]: value,
    }));

    setSavedMessage("");
    setErrorMessage("");
  };

  // --------------------------------------------------
  // SAVE INSTITUTE PROFILE
  // --------------------------------------------------

  const saveInstituteSettings = async (event) => {
    event?.preventDefault();

    if (savingInstitute || loading || isBusy) return;

    if (settings.name.trim().length < 2) {
      setErrorMessage("Institute name must contain at least 2 characters.");
      return;
    }

    if (settings.code.trim().length < 2) {
      setErrorMessage("Institute code must contain at least 2 characters.");
      return;
    }

    setSavingInstitute(true);
    setSavedMessage("");
    setErrorMessage("");

    try {
      const payload = {
        name: settings.name.trim(),
        code: settings.code.trim().toUpperCase(),
        website: settings.website.trim() || null,
        address: settings.address.trim() || null,
        description: settings.description.trim() || null,
      };

      const response =
        await instituteProfileService.updateInstituteProfile(payload);

      const updatedInstitute = extractInstitute(response);

      if (updatedInstitute?.id) {
        setSettings({
          name: updatedInstitute.name || "",
          code: updatedInstitute.code || "",
          website: updatedInstitute.website || "",
          address: updatedInstitute.address || "",
          description: updatedInstitute.description || "",
        });
      }

      setSavedMessage("Institute details updated successfully.");
    } catch (error) {
      setErrorMessage(
        getErrorMessage(
          error,
          "Unable to save institute details. Please try again."
        )
      );
    } finally {
      setSavingInstitute(false);
    }
  };

  // --------------------------------------------------
  // SAVE ADMIN PERSONAL PROFILE
  // --------------------------------------------------

  const saveAdminSettings = async (event) => {
    event?.preventDefault();

    if (savingAdmin || loading || isBusy) return;

    if (adminSettings.name.trim().length < 2) {
      setErrorMessage("Admin name must contain at least 2 characters.");
      return;
    }

    setSavingAdmin(true);
    setSavedMessage("");
    setErrorMessage("");

    try {
      const payload = {
        name: adminSettings.name.trim(),
        phone: adminSettings.phone.trim() || null,
      };

      const response =
        await instituteProfileService.updateAdminProfile(payload);

      const updatedAdmin = extractAdmin(response);
      const updatedProfile = updatedAdmin?.profile || {};

      if (updatedAdmin?.id) {
        setAdminSettings((previous) => ({
          ...previous,
          name: updatedProfile.name || "",
          phone: updatedProfile.phone || "",
          email: updatedAdmin.email || previous.email,
          id: updatedAdmin.id || previous.id,
          platformRole:
            updatedAdmin.platformRole || previous.platformRole,
          emailVerified: Boolean(
            updatedAdmin.emailVerified ?? updatedAdmin.emailVerifiedAt
          ),
          createdAt: updatedAdmin.createdAt || previous.createdAt,
        }));
      }

      setSavedMessage("Admin personal information updated successfully.");
    } catch (error) {
      setErrorMessage(
        getErrorMessage(
          error,
          "Unable to save admin information. Please try again."
        )
      );
    } finally {
      setSavingAdmin(false);
    }
  };

  // --------------------------------------------------
  // UPLOAD / REPLACE INSTITUTE LOGO
  // --------------------------------------------------

  const handleLogoChange = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setLogoError("");
    setSavedMessage("");
    setErrorMessage("");

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setLogoError("Only JPG, PNG and WEBP images are supported.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setLogoError("Logo cannot exceed 5 MB.");
      event.target.value = "";
      return;
    }

    setUploadingLogo(true);

    try {
      await instituteProfileService.uploadInstituteLogo(file);

      const logoBlob =
        await instituteProfileService.getInstituteLogo();

      setBlobPreview(logoBlob);
      setLogoExists(true);

      setLogoError("");
      setSavedMessage("Institute logo uploaded successfully.");
    } catch (error) {
      setLogoError(
        getErrorMessage(
          error,
          "Unable to upload institute logo. Please try again."
        )
      );

      try {
        const logoBlob =
          await instituteProfileService.getInstituteLogo();

        setBlobPreview(logoBlob);
        setLogoExists(true);
      } catch {
        // No previous logo available.
      }
    } finally {
      setUploadingLogo(false);

      if (logoInputRef.current) {
        logoInputRef.current.value = "";
      }
    }
  };

  // --------------------------------------------------
  // DELETE INSTITUTE LOGO
  // --------------------------------------------------

  const removeLogo = async () => {
    if (!logoExists || deletingLogo || isBusy) return;

    const confirmed = window.confirm(
      "Are you sure you want to remove the institute logo?"
    );

    if (!confirmed) return;

    setDeletingLogo(true);
    setLogoError("");
    setSavedMessage("");

    try {
      await instituteProfileService.deleteInstituteLogo();

      clearLogoPreview();
      setLogoExists(false);

      setSavedMessage("Institute logo removed successfully.");
    } catch (error) {
      setLogoError(
        getErrorMessage(
          error,
          "Unable to remove institute logo. Please try again."
        )
      );
    } finally {
      setDeletingLogo(false);
    }
  };

  // --------------------------------------------------
  // RESET FORM FROM BACKEND
  // --------------------------------------------------

  const resetSettings = () => {
    if (logoInputRef.current) {
      logoInputRef.current.value = "";
    }

    loadProfile();
  };

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <div className="min-h-screen bg-[#F5F7FF] transition-colors duration-300 dark:bg-[#17151B]">
      <Sidebar />

      <div className="ml-0 flex min-h-screen min-w-0 flex-col lg:ml-[260px]">
        <Navbar />

        <main className="min-w-0 flex-1 space-y-5 overflow-x-hidden p-4 md:p-6">

          {/* PAGE HEADING */}

          <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm text-[#6B7FA8] dark:text-[#B0A5BD]">
                Institute <span className="mx-1">›</span> Settings
              </p>

              <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#10265F] dark:text-[#E8E2EF] sm:text-3xl">
                Institute <span className="text-[#FF2454]">Settings</span>
              </h1>

              <p className="mt-2 max-w-2xl text-sm text-[#7183A7] dark:text-[#B0A5BD]">
                Manage your institute information and personal admin profile.
              </p>
            </div>

            <button
              type="button"
              onClick={resetSettings}
              disabled={loading || isBusy}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-[#3B3441] bg-white dark:bg-[#211E27] px-4 py-3 text-sm font-semibold text-[#10265F] dark:text-[#E8E2EF] hover:bg-slate-50 dark:hover:bg-[#302B36] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RotateCcw size={16} />
              Reset All
            </button>
          </section>

          {/* SUCCESS MESSAGE */}

          {savedMessage && (
            <div className="flex items-start gap-3 rounded-xl border border-emerald-100 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-950/30 p-4 text-sm text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
              <p>{savedMessage}</p>

              <button
                type="button"
                onClick={() => setSavedMessage("")}
                className="ml-auto"
                aria-label="Dismiss message"
              >
                <X size={17} />
              </button>
            </div>
          )}

          {/* ERROR MESSAGE */}

          {errorMessage && (
            <div className="flex items-start gap-3 rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/30 p-4 text-sm text-rose-700 dark:text-rose-300">
              <AlertCircle size={19} className="mt-0.5 shrink-0" />
              <p>{errorMessage}</p>

              <button
                type="button"
                onClick={() => setErrorMessage("")}
                className="ml-auto"
                aria-label="Dismiss error"
              >
                <X size={17} />
              </button>
            </div>
          )}

          {/* LOADING */}

          {loading ? (
            <div className="flex min-h-[350px] items-center justify-center rounded-2xl border border-slate-100 dark:border-[#3B3441] bg-white dark:bg-[#211E27]">
              <div className="flex flex-col items-center gap-3">
                <Loader2
                  size={32}
                  className="animate-spin text-[#FF2454]"
                />

                <p className="text-sm font-medium text-slate-500 dark:text-[#B0A5BD]">
                  Loading institute and admin profiles...
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">

              {/* LEFT COLUMN */}

              <div className="space-y-5 xl:col-span-2">

                {/* INSTITUTE INFORMATION */}

                <SectionCard
                  icon={Building2}
                  title="Institute Information"
                  subtitle="Manage your institute's basic details and contact information."
                >
                  <form
                    onSubmit={saveInstituteSettings}
                    className="space-y-5"
                  >
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <Field
                        label="Institute Name"
                        value={settings.name}
                        onChange={(e) =>
                          updateInstituteField("name", e.target.value)
                        }
                        placeholder="Enter institute name"
                        disabled={isBusy}
                        maxLength={150}
                      />

                      <Field
                        label="Institute Code"
                        value={settings.code}
                        onChange={(e) =>
                          updateInstituteField("code", e.target.value)
                        }
                        placeholder="Institute code"
                        disabled={isBusy}
                        maxLength={50}
                      />

                      <div className="sm:col-span-2">
                        <Field
                          label="Website URL"
                          type="url"
                          value={settings.website}
                          onChange={(e) =>
                            updateInstituteField("website", e.target.value)
                          }
                          placeholder="https://example.com"
                          disabled={isBusy}
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-sm font-semibold text-[#10265F] dark:text-[#E8E2EF]">
                          Institute Address

                          <textarea
                            rows={2}
                            maxLength={500}
                            value={settings.address}
                            onChange={(e) =>
                              updateInstituteField("address", e.target.value)
                            }
                            disabled={isBusy}
                            className={fieldClass}
                            placeholder="Enter complete institute address"
                          />
                        </label>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-sm font-semibold text-[#10265F] dark:text-[#E8E2EF]">
                          Institute Description

                          <textarea
                            rows={4}
                            maxLength={2000}
                            value={settings.description}
                            onChange={(e) =>
                              updateInstituteField("description", e.target.value)
                            }
                            disabled={isBusy}
                            className={fieldClass}
                            placeholder="Write a short description of your institute"
                          />

                          <span className="mt-1 block text-right text-xs font-normal text-slate-400 dark:text-[#91899B]">
                            {settings.description.length}/2000 characters
                          </span>
                        </label>
                      </div>
                    </div>

                    <div className="flex justify-end border-t border-slate-100 dark:border-[#3B3441] pt-4">
                      <button
                        type="submit"
                        disabled={isBusy}
                        className="flex items-center gap-2 rounded-xl bg-[#FF2454] px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-600 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {savingInstitute ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : (
                          <Save size={16} />
                        )}

                        {savingInstitute
                          ? "Saving..."
                          : "Save Institute Details"}
                      </button>
                    </div>
                  </form>
                </SectionCard>

                {/* ADMIN PERSONAL INFORMATION */}

                <SectionCard
                  icon={UserRound}
                  title="Admin Personal Information"
                  subtitle="Manage the personal details of your logged-in institute admin account."
                >
                  <form
                    onSubmit={saveAdminSettings}
                    className="space-y-5"
                  >
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <Field
                        label="Admin Name"
                        value={adminSettings.name}
                        onChange={(e) =>
                          updateAdminField("name", e.target.value)
                        }
                        placeholder="Enter your full name"
                        disabled={isBusy}
                        maxLength={100}
                      />

                      <Field
                        label="Personal Phone Number"
                        type="tel"
                        value={adminSettings.phone}
                        onChange={(e) =>
                          updateAdminField("phone", e.target.value)
                        }
                        placeholder="+91 XXXXX XXXXX"
                        disabled={isBusy}
                        maxLength={20}
                      />

                      <div className="sm:col-span-2">
                        <ReadOnlyField
                          label="Admin Login Email"
                          value={adminSettings.email}
                          icon={Mail}
                        />

                        <div className="mt-2 flex items-center gap-2 text-xs font-medium">
                          {adminSettings.emailVerified ? (
                            <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 size={14} />
                              Email verified
                            </span>
                          ) : (
                            <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                              <AlertCircle size={14} />
                              Email not verified
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl bg-blue-50 dark:bg-blue-950/30 p-3">
                      <p className="text-xs leading-5 text-blue-700 dark:text-blue-300">
                        Your personal name and phone number are saved to your
                        User Profile. Your login email is displayed separately
                        and cannot be changed from this form.
                      </p>
                    </div>

                    <div className="flex justify-end border-t border-slate-100 dark:border-[#3B3441] pt-4">
                      <button
                        type="submit"
                        disabled={isBusy}
                        className="flex items-center gap-2 rounded-xl bg-[#FF2454] px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-600 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {savingAdmin ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : (
                          <Save size={16} />
                        )}

                        {savingAdmin
                          ? "Saving..."
                          : "Save Personal Information"}
                      </button>
                    </div>
                  </form>
                </SectionCard>

                {/* ADMIN ACCOUNT DETAILS */}

                <SectionCard
                  icon={ShieldCheck}
                  title="Account Information"
                  subtitle="Your account identity and security information."
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <ReadOnlyField
                      label="User ID"
                      value={adminSettings.id}
                      icon={Hash}
                    />

                    <ReadOnlyField
                      label="Platform Role"
                      value={adminSettings.platformRole}
                      icon={ShieldCheck}
                    />

                    <ReadOnlyField
                      label="Account Created"
                      value={formatDate(adminSettings.createdAt)}
                      icon={CalendarDays}
                    />

                    <div className="flex flex-col justify-center rounded-xl border border-slate-200 dark:border-[#3B3441] bg-slate-50 dark:bg-[#19171E] p-3">
                      <span className="text-sm font-semibold text-[#10265F] dark:text-[#E8E2EF]">
                        Email Verification
                      </span>

                      <span className={`mt-2 flex items-center gap-2 text-sm font-medium ${
                        adminSettings.emailVerified
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-amber-600 dark:text-amber-400"
                      }`}>
                        {adminSettings.emailVerified ? (
                          <CheckCircle2 size={16} />
                        ) : (
                          <AlertCircle size={16} />
                        )}

                        {adminSettings.emailVerified
                          ? "Verified"
                          : "Not verified"}
                      </span>
                    </div>
                  </div>
                </SectionCard>
              </div>

              {/* RIGHT COLUMN */}

              <div className="space-y-5">

                {/* INSTITUTE LOGO */}

                <SectionCard
                  icon={ImageIcon}
                  title="Institute Logo"
                  subtitle="Upload or update your institute logo."
                >
                  <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-slate-200 dark:border-[#3B3441] bg-slate-50 dark:bg-[#19171E] p-5">
                    <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 dark:border-[#3B3441] bg-white dark:bg-[#211E27]">
                      {logoPreview ? (
                        <img
                          src={logoPreview}
                          alt="Institute logo"
                          className="h-full w-full object-contain p-2"
                        />
                      ) : (
                        <div className="flex flex-col items-center text-[#10265F] dark:text-[#E8E2EF]">
                          <Building2 size={40} />
                          <span className="mt-2 text-[10px] font-bold">
                            YOUR LOGO
                          </span>
                        </div>
                      )}
                    </div>

                    <p className="mt-4 text-center text-sm font-semibold text-[#10265F] dark:text-[#E8E2EF]">
                      {logoExists
                        ? "Institute Logo"
                        : "Upload institute logo"}
                    </p>

                    <p className="mt-1 text-center text-xs text-slate-400 dark:text-[#91899B]">
                      PNG, JPG or WEBP · Max 5 MB
                    </p>

                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleLogoChange}
                      className="hidden"
                      id="institute-logo"
                      disabled={isBusy}
                    />

                    <div className="mt-4 flex flex-wrap justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        disabled={isBusy}
                        className="flex items-center gap-2 rounded-xl bg-[#10265F] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#18377E] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {uploadingLogo ? (
                          <Loader2 size={15} className="animate-spin" />
                        ) : (
                          <Upload size={15} />
                        )}

                        {uploadingLogo
                          ? "Uploading..."
                          : logoExists
                            ? "Change Logo"
                            : "Choose Logo"}
                      </button>

                      {logoExists && (
                        <button
                          type="button"
                          onClick={removeLogo}
                          disabled={isBusy}
                          className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-[#3B3441] px-3 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {deletingLogo ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Trash2 size={14} />
                          )}

                          {deletingLogo ? "Removing..." : "Remove"}
                        </button>
                      )}
                    </div>

                    {logoError && (
                      <p className="mt-3 text-center text-xs text-rose-600 dark:text-rose-400">
                        {logoError}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 rounded-xl bg-blue-50 dark:bg-blue-950/30 p-3">
                    <p className="text-xs leading-5 text-blue-700 dark:text-blue-300">
                      For best results, use a square logo with a transparent
                      background.
                    </p>
                  </div>
                </SectionCard>

                {/* SECURITY INFORMATION */}

                <SectionCard
                  icon={ShieldCheck}
                  title="Profile Security"
                  subtitle="How your account information is managed."
                >
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <CheckCircle2
                        size={18}
                        className="mt-0.5 shrink-0 text-emerald-600"
                      />
                      <p className="text-sm text-[#10265F] dark:text-[#E8E2EF]">
                        Institute details are saved to the Institute record.
                      </p>
                    </div>

                    <div className="flex items-start gap-3">
                      <UserRound
                        size={18}
                        className="mt-0.5 shrink-0 text-emerald-600"
                      />
                      <p className="text-sm text-[#10265F] dark:text-[#E8E2EF]">
                        Admin personal details are saved to your User Profile.
                      </p>
                    </div>

                    <div className="flex items-start gap-3">
                      <Mail
                        size={18}
                        className="mt-0.5 shrink-0 text-emerald-600"
                      />
                      <p className="text-sm text-[#10265F] dark:text-[#E8E2EF]">
                        Login email is read-only and is not changed by profile
                        updates.
                      </p>
                    </div>

                    <div className="flex items-start gap-3">
                      <ShieldCheck
                        size={18}
                        className="mt-0.5 shrink-0 text-emerald-600"
                      />
                      <p className="text-sm text-[#10265F] dark:text-[#E8E2EF]">
                        Only authorized Institute Admins can manage institute
                        settings.
                      </p>
                    </div>
                  </div>
                </SectionCard>
              </div>
            </div>
          )}

          <footer className="pb-2 text-center text-xs text-slate-400 dark:text-[#91899B]">
            Equilx IELTS · Institute Admin Portal
          </footer>
        </main>
      </div>
    </div>
  );
}
