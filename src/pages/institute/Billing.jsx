
import React, { useState, useContext, useEffect, useMemo } from "react";
import Sidebar from "./Sidebar.jsx";
import Navbar from "./Navbar";
import AuthContext from "../../context/AuthContext";

import instituteBillingService from "../../services/insitute/instituteBillingService";
import { listPublicPlans } from "../../services/super-admin/billing.service.js";

import {
  CreditCard,
  Users,
  CalendarDays,
  Download,
  Check,
  Zap,
  Crown,
  Building2,
  Receipt,
  Clock,
  X,
  ArrowUpRight,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Eye,
} from "lucide-react";

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const getPayload = (response) => {
  return response?.data?.data ?? response?.data ?? response;
};

const formatCurrency = (amount, currency = "INR") => {
  const value = Number(amount ?? 0);

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value);
};

const formatDate = (date) => {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "Not available";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getPlanPrice = (plan) => {
  return Number(
    plan?.version?.priceInclGst ??
    plan?.version?.price ??
    0
  );
};

const getPlanSeats = (plan) => {
  const version = plan?.version ?? {};

  return (
    version.maxStudents ??
    version.studentLimit ??
    version.maxSeats ??
    version.seatLimit ??
    version.quotas?.students ??
    null
  );
};

const getPlanIcon = (plan) => {
  const code = String(plan?.code ?? "").toLowerCase();

  if (code.includes("pro")) return Crown;
  if (code.includes("free")) return Zap;

  return Building2;
};

const getStatusLabel = (status) => {
  if (!status) return "Unknown";

  return String(status)
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

// --------------------------------------------------
// STAT CARD
// --------------------------------------------------

function StatCard({ title, value, note, icon: Icon, color }) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    pink: "bg-rose-50 text-rose-500",
    purple: "bg-purple-50 text-purple-600",
    green: "bg-emerald-50 text-emerald-600",
  };

  return (
    <div className="rounded-2xl border border-slate-100 dark:border-[#3B3441] bg-white dark:bg-[#211E27] p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500 dark:text-[#B0A5BD]">
            {title}
          </p>

          <h2 className="mt-2 text-2xl font-extrabold text-[#10265F] dark:text-[#E8E2EF]">
            {value}
          </h2>

          <p className="mt-2 text-xs text-slate-400 dark:text-[#91899B]">
            {note}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${
            colors[color] || colors.blue
          }`}
        >
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

// --------------------------------------------------
// PLAN CARD
// --------------------------------------------------

function PlanCard({ plan, currentPlanCode, onSelect, loading }) {
  const Icon = getPlanIcon(plan);

  const isCurrent =
    currentPlanCode &&
    currentPlanCode.toLowerCase() === String(plan.code).toLowerCase();

  const seats = getPlanSeats(plan);

  return (
    <div
      className={`relative flex flex-col rounded-2xl border bg-white dark:bg-[#211E27] p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md ${
        String(plan.code).toLowerCase().includes("pro")
          ? "border-[#FF4778] ring-1 ring-[#FF4778]/20"
          : "border-slate-100 dark:border-[#3B3441]"
      }`}
    >
      {String(plan.code).toLowerCase().includes("pro") && (
        <span className="absolute right-4 top-4 rounded-full bg-rose-50 dark:bg-rose-950/40 px-3 py-1 text-[10px] font-bold text-[#FF2454]">
          POPULAR
        </span>
      )}

      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-[#FF2454]">
        <Icon size={24} />
      </div>

      <h3 className="mt-4 text-xl font-extrabold text-[#10265F] dark:text-[#E8E2EF]">
        {plan.name}
      </h3>

      <p className="mt-2 min-h-10 text-xs leading-5 text-slate-500 dark:text-[#B0A5BD]">
        {plan.description || "Institute subscription plan."}
      </p>

      <div className="mt-5 flex items-end gap-1">
        <span className="text-3xl font-extrabold text-[#10265F] dark:text-[#E8E2EF]">
          {formatCurrency(getPlanPrice(plan), plan.version?.currency || "INR")}
        </span>

        <span className="pb-1 text-xs text-slate-400 dark:text-[#91899B]">
          / {plan.version?.durationMonths || 1} month(s)
        </span>
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-xl bg-slate-50 dark:bg-[#19171E] p-3">
        <Users size={17} className="text-[#FF4778]" />

        <span className="text-sm font-semibold text-[#10265F] dark:text-[#E8E2EF]">
          {seats != null ? `Up to ${seats} students` : "Student quota as per plan"}
        </span>
      </div>

      <div className="my-5 h-px bg-slate-100 dark:bg-[#3B3441]" />

      <p className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-[#91899B]">
        Plan details
      </p>

      <ul className="flex-1 space-y-3">
        <li className="flex items-start gap-2 text-xs text-slate-600 dark:text-[#B0A5BD]">
          <Check size={15} className="mt-0.5 shrink-0 text-emerald-500" />
          Institute subscription
        </li>

        <li className="flex items-start gap-2 text-xs text-slate-600 dark:text-[#B0A5BD]">
          <Check size={15} className="mt-0.5 shrink-0 text-emerald-500" />
          {plan.version?.durationMonths || 1} month subscription duration
        </li>

        <li className="flex items-start gap-2 text-xs text-slate-600 dark:text-[#B0A5BD]">
          <Check size={15} className="mt-0.5 shrink-0 text-emerald-500" />
          GST included in displayed price
        </li>
      </ul>

      <button
        type="button"
        disabled={isCurrent || loading}
        onClick={() => onSelect(plan)}
        className={`mt-6 w-full rounded-xl py-3 text-sm font-semibold transition ${
          isCurrent
            ? "cursor-default border border-emerald-200 bg-emerald-50 text-emerald-600"
            : "bg-[#FF2454] text-white hover:bg-rose-600 disabled:opacity-50"
        }`}
      >
        {isCurrent
          ? "Current Plan"
          : loading
            ? "Please wait..."
            : "Choose Plan"}
      </button>
    </div>
  );
}

// --------------------------------------------------
// PLAN MODAL
// --------------------------------------------------

function PlanModal({ plan, onClose, onConfirm, loading }) {
  if (!plan) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#10265F]/40 dark:bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-100 dark:border-[#3B3441] bg-white dark:bg-[#211E27] p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#10265F] dark:text-[#E8E2EF]">
              Confirm Subscription
            </h2>

            <p className="mt-1 text-sm text-slate-500 dark:text-[#B0A5BD]">
              Review your selected plan before continuing.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg p-2 text-slate-500 dark:text-[#B0A5BD] hover:bg-slate-100 dark:hover:bg-[#302B36]"
          >
            <X size={19} />
          </button>
        </div>

        <div className="mt-5 rounded-xl border border-slate-100 dark:border-[#3B3441] bg-slate-50 dark:bg-[#19171E] p-4">
          <p className="text-sm font-semibold text-[#10265F] dark:text-[#E8E2EF]">
            {plan.name} Plan
          </p>

          <p className="mt-2 text-2xl font-extrabold text-[#10265F] dark:text-[#E8E2EF]">
            {formatCurrency(getPlanPrice(plan), plan.version?.currency || "INR")}
          </p>

          <p className="mt-2 text-xs text-slate-500 dark:text-[#B0A5BD]">
            Duration: {plan.version?.durationMonths || 1} month(s)
          </p>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-100 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/25 p-3">
          <AlertCircle size={17} className="mt-0.5 shrink-0 text-amber-600" />

          <p className="text-xs leading-5 text-amber-700 dark:text-amber-300">
            Continuing will create a payment order. Your subscription will
            become active only after successful payment verification.
          </p>
        </div>

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="flex-1 rounded-xl border border-slate-200 dark:border-[#3B3441] py-3 text-sm font-semibold text-slate-600 dark:text-[#B0A5BD] hover:bg-slate-50 dark:hover:bg-[#302B36]"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={() => onConfirm(plan)}
            disabled={loading}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#FF2454] py-3 text-sm font-semibold text-white hover:bg-rose-600 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Creating...
              </>
            ) : (
              "Continue to Payment"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

// --------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------

export default function PlanBilling() {
  const { memberships } = useContext(AuthContext);

  const instituteMembership = memberships?.find(
    (membership) =>
      membership.role === "INSTITUTE_ADMIN" &&
      membership.status === "ACTIVE"
  );

  const instituteId = instituteMembership?.instituteId;

  const [subscription, setSubscription] = useState(null);
  const [subscriptionHistory, setSubscriptionHistory] = useState([]);
  const [plans, setPlans] = useState([]);
  const [invoices, setInvoices] = useState([]);

  const [planModal, setPlanModal] = useState(null);
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  const [invoiceFilter, setInvoiceFilter] = useState("All");
  const [notice, setNotice] = useState("");

  const [loading, setLoading] = useState(true);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const [error, setError] = useState("");

  // ------------------------------------------------
  // LOAD BILLING DATA
  // ------------------------------------------------

  useEffect(() => {
    if (!instituteId) {
      setLoading(false);
      setError("No active institute admin membership found.");
      return;
    }

    let cancelled = false;

    const loadBillingData = async () => {
      setLoading(true);
      setError("");

      try {
        const results = await Promise.allSettled([
          instituteBillingService.getCurrentSubscription(instituteId),
          instituteBillingService.getSubscriptionHistory(instituteId),
          instituteBillingService.getInvoices(instituteId),
          listPublicPlans({ ownerType: "INSTITUTE" }),
        ]);

        if (cancelled) return;

        const [subscriptionResult, historyResult, invoiceResult, plansResult] =
          results;

        if (subscriptionResult.status === "fulfilled") {
          setSubscription(getPayload(subscriptionResult.value) ?? null);
        } else {
          console.error("Subscription loading error:", subscriptionResult.reason);
        }

        if (historyResult.status === "fulfilled") {
          const historyPayload = getPayload(historyResult.value);
          setSubscriptionHistory(
            Array.isArray(historyPayload) ? historyPayload : []
          );
        } else {
          console.error("Subscription history error:", historyResult.reason);
        }

        if (invoiceResult.status === "fulfilled") {
          const invoicePayload = getPayload(invoiceResult.value);
          setInvoices(Array.isArray(invoicePayload) ? invoicePayload : []);
        } else {
          console.error("Invoice loading error:", invoiceResult.reason);
        }

        if (plansResult.status === "fulfilled") {
          const plansPayload = getPayload(plansResult.value);

          const institutePlans = Array.isArray(plansPayload)
            ? plansPayload.filter(
                (plan) => plan.ownerType === "INSTITUTE"
              )
            : [];

          setPlans(institutePlans);
        } else {
          console.error("Plans loading error:", plansResult.reason);
        }

        if (
          subscriptionResult.status === "rejected" &&
          invoiceResult.status === "rejected" &&
          plansResult.status === "rejected"
        ) {
          setError("Unable to load billing information. Please try again.");
        }
      } catch (err) {
        console.error("Billing loading error:", err);
        if (!cancelled) {
          setError("Unable to load billing information.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadBillingData();

    return () => {
      cancelled = true;
    };
  }, [instituteId]);

  // ------------------------------------------------
  // CURRENT PLAN
  // ------------------------------------------------

  const currentPlanCode = subscription?.plan?.code ?? "";

  const activePlan = useMemo(() => {
    return plans.find(
      (plan) =>
        String(plan.code).toLowerCase() ===
        String(currentPlanCode).toLowerCase()
    ) || null;
  }, [plans, currentPlanCode]);

  const currentPlanName =
    subscription?.plan?.name ||
    "No Active Plan";

  const currentPrice = Number(
    subscription?.planVersion?.priceInclGst ??
    activePlan?.version?.priceInclGst ??
    0
  );

  const subscriptionStatus = subscription?.status || "NOT_SUBSCRIBED";

  const nextRenewalDate = subscription?.endsAt
    ? formatDate(subscription.endsAt)
    : "Not available";

  // ------------------------------------------------
  // INVOICE FILTER
  // ------------------------------------------------

  const filteredInvoices = invoices.filter((invoice) => {
    if (invoiceFilter === "All") return true;

    return String(invoice.status).toUpperCase() ===
      invoiceFilter.toUpperCase();
  });

  // ------------------------------------------------
  // PAYMENT ORDER
  // ------------------------------------------------

  const confirmPlan = async (plan) => {
    if (!instituteId || !plan?.version?.id) {
      setNotice("Selected plan does not have a valid plan version.");
      return;
    }

    setPaymentLoading(true);
    setNotice("");

    try {
      const idempotencyKey = crypto.randomUUID();

      const response = await instituteBillingService.createPaymentOrder(
        instituteId,
        plan.version.id,
        idempotencyKey
      );

      const order = getPayload(response);

      console.log("Payment order created:", order);

      setPlanModal(null);

      setNotice(
        "Payment order created successfully. Payment verification and Razorpay checkout integration are required to activate your subscription."
      );
    } catch (err) {
      console.error("Payment order error:", err);

      setNotice(
        err?.response?.data?.message ||
        err?.response?.data?.error?.message ||
        "Unable to create payment order. Please try again."
      );
    } finally {
      setPaymentLoading(false);
    }
  };

  // ------------------------------------------------
  // INVOICE DETAILS
  // ------------------------------------------------

  const viewInvoice = async (invoiceId) => {
    try {
      setInvoiceLoading(true);

      const response = await instituteBillingService.getInvoiceById(
        instituteId,
        invoiceId
      );

      setSelectedInvoice(getPayload(response));
    } catch (err) {
      console.error("Invoice detail error:", err);

      setNotice(
        err?.response?.data?.message ||
        "Unable to load invoice details."
      );
    } finally {
      setInvoiceLoading(false);
    }
  };

  // ------------------------------------------------
  // DOWNLOAD INVOICE PDF
  // ------------------------------------------------

  const downloadInvoice = async (invoice) => {
    try {
      const response = await instituteBillingService.downloadInvoice(
        instituteId,
        invoice.id
      );

      const blob = new Blob([response.data], {
        type: "application/pdf",
      });

      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = `${invoice.invoiceNumber || "invoice"}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Invoice download error:", err);

      setNotice(
        err?.response?.data?.message ||
        "Unable to download invoice."
      );
    }
  };

  // ------------------------------------------------
  // LOADING SCREEN
  // ------------------------------------------------

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F7FF] dark:bg-[#17151B]">
        <Sidebar />

        <div className="ml-[260px] flex min-h-screen flex-col">
          <Navbar />

          <div className="flex flex-1 items-center justify-center">
            <Loader2
              size={35}
              className="animate-spin text-[#FF2454]"
            />
          </div>
        </div>
      </div>
    );
  }

  // ------------------------------------------------
  // MAIN UI
  // ------------------------------------------------

  return (
    <div className="min-h-screen bg-[#F5F7FF] transition-colors duration-300 dark:bg-[#17151B]">
      <Sidebar />

      <div className="ml-[260px] flex min-h-screen min-w-0 flex-col">
        <Navbar />

        <main className="min-w-0 flex-1 space-y-6 overflow-x-hidden p-4 md:p-6">

          {/* HEADING */}

          <section className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-[#6B7FA8] dark:text-[#B0A5BD]">
                Institute <span className="mx-1">›</span> Plan & Billing
              </p>

              <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#10265F] dark:text-[#E8E2EF]">
                Plan & <span className="text-[#FF2454]">Billing</span>
              </h1>

              <p className="mt-2 text-sm text-[#7183A7] dark:text-[#B0A5BD]">
                Manage your subscription, student seats, invoices and renewals.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-emerald-100 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-3">
              <CheckCircle2
                size={18}
                className={
                  subscriptionStatus === "ACTIVE"
                    ? "text-emerald-600"
                    : "text-amber-600"
                }
              />

              <div>
                <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  {getStatusLabel(subscriptionStatus)}
                </p>

                <p className="mt-0.5 text-[10px] text-emerald-600 dark:text-emerald-400">
                  Subscription status
                </p>
              </div>
            </div>
          </section>

          {error && (
            <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
              {error}
            </div>
          )}

          {notice && (
            <div className="flex items-start justify-between gap-3 rounded-xl border border-blue-100 dark:border-blue-900/50 bg-blue-50 dark:bg-blue-950/30 px-4 py-3 text-sm text-blue-700 dark:text-blue-300">
              <p>{notice}</p>

              <button
                type="button"
                onClick={() => setNotice("")}
                aria-label="Dismiss notification"
              >
                <X size={17} />
              </button>
            </div>
          )}

          {/* SUMMARY */}

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Current Plan"
              value={currentPlanName}
              note="Your active subscription"
              icon={Crown}
              color="purple"
            />

            <StatCard
              title="Subscription Amount"
              value={formatCurrency(currentPrice)}
              note="Price including applicable GST"
              icon={CreditCard}
              color="pink"
            />

            <StatCard
              title="Student Seats"
              value={
                activePlan && getPlanSeats(activePlan) != null
                  ? getPlanSeats(activePlan)
                  : "Not available"
              }
              note="Plan student capacity"
              icon={Users}
              color="blue"
            />

            <StatCard
              title="Subscription Ends"
              value={nextRenewalDate}
              note="Current subscription end date"
              icon={CalendarDays}
              color="green"
            />
          </section>

          {/* CURRENT SUBSCRIPTION */}

          <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <div className="relative overflow-hidden rounded-2xl bg-[#10265F] p-6 text-white shadow-sm xl:col-span-2">
              <div className="pointer-events-none absolute -right-10 -top-14 h-56 w-56 rounded-full border-[35px] border-white/5" />

              <div className="pointer-events-none absolute -bottom-20 right-40 h-48 w-48 rounded-full bg-[#FF4778]/10 blur-2xl" />

              <div className="relative">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Crown size={20} className="text-[#FF7897]" />

                      <span className="text-sm font-semibold text-blue-100">
                        Current Subscription
                      </span>
                    </div>

                    <h2 className="mt-3 text-3xl font-extrabold">
                      {currentPlanName}
                    </h2>

                    <p className="mt-2 text-sm text-blue-100">
                      {activePlan?.description ||
                        "Your institute subscription details."}
                    </p>
                  </div>

                  <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold">
                    {getStatusLabel(subscriptionStatus)}
                  </span>
                </div>

                <div className="mt-7 flex flex-wrap items-end gap-2">
                  <span className="text-4xl font-extrabold">
                    {formatCurrency(currentPrice)}
                  </span>

                  <span className="pb-1 text-sm text-blue-200">
                    / {subscription?.planVersion?.durationMonths || 1} month(s)
                  </span>
                </div>

                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-blue-200">
                      Subscription started
                    </p>

                    <p className="mt-1 text-sm font-semibold">
                      {formatDate(subscription?.startsAt)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-blue-200">
                      Subscription ends
                    </p>

                    <p className="mt-1 text-sm font-semibold">
                      {formatDate(subscription?.endsAt)}
                    </p>
                  </div>
                </div>

                <div className="mt-7">
                  <button
                    type="button"
                    onClick={() =>
                      document.getElementById("available-plans")?.scrollIntoView({
                        behavior: "smooth",
                      })
                    }
                    className="flex items-center gap-2 rounded-xl bg-[#FF4778] px-4 py-3 text-sm font-semibold text-white hover:bg-rose-500"
                  >
                    <ArrowUpRight size={17} />
                    Explore Plans
                  </button>
                </div>
              </div>
            </div>

            {/* BILLING SETTINGS */}

            <div className="rounded-2xl border border-slate-100 dark:border-[#3B3441] bg-white dark:bg-[#211E27] p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <CalendarDays size={22} />
                </div>

                <div>
                  <h2 className="font-bold text-[#10265F] dark:text-[#E8E2EF]">
                    Billing Information
                  </h2>

                  <p className="mt-1 text-xs text-slate-400 dark:text-[#91899B]">
                    Current billing details
                  </p>
                </div>
              </div>

              <div className="mt-6 rounded-xl bg-slate-50 dark:bg-[#19171E] p-4">
                <p className="text-xs text-slate-400 dark:text-[#91899B]">
                  Subscription end date
                </p>

                <p className="mt-2 text-lg font-extrabold text-[#10265F] dark:text-[#E8E2EF]">
                  {nextRenewalDate}
                </p>

                <p className="mt-1 text-xs text-slate-500 dark:text-[#B0A5BD]">
                  Current amount: {formatCurrency(currentPrice)}
                </p>
              </div>

              <div className="mt-5 flex items-start gap-2 rounded-xl border border-amber-100 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/25 p-3">
                <AlertCircle size={17} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />

                <p className="text-xs leading-5 text-amber-700 dark:text-amber-300">
                  Renewal and payment settings are controlled by the billing
                  backend. Contact support if you need assistance.
                </p>
              </div>
            </div>
          </section>

          {/* AVAILABLE PLANS */}

          <section id="available-plans">
            <div className="mb-4">
              <h2 className="text-xl font-extrabold text-[#10265F] dark:text-[#E8E2EF]">
                Available Plans
              </h2>

              <p className="mt-1 text-sm text-slate-500 dark:text-[#B0A5BD]">
                Compare the available subscription tiers for your institute.
              </p>
            </div>

            {plans.length === 0 ? (
              <div className="rounded-2xl border border-slate-100 dark:border-[#3B3441] bg-white dark:bg-[#211E27] p-8 text-center text-sm text-slate-500 dark:text-[#B0A5BD]">
                No institute plans are currently available.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {plans.map((plan) => (
                  <PlanCard
                    key={plan.id}
                    plan={plan}
                    currentPlanCode={currentPlanCode}
                    onSelect={setPlanModal}
                    loading={paymentLoading}
                  />
                ))}
              </div>
            )}
          </section>

          {/* SUBSCRIPTION HISTORY */}

          {subscriptionHistory.length > 0 && (
            <section className="rounded-2xl border border-slate-100 dark:border-[#3B3441] bg-white dark:bg-[#211E27] p-5 shadow-sm">
              <h2 className="text-lg font-bold text-[#10265F] dark:text-[#E8E2EF]">
                Subscription History
              </h2>

              <div className="mt-4 space-y-3">
                {subscriptionHistory.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-[#19171E] p-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#10265F] dark:text-[#E8E2EF]">
                        {item.plan?.name || "Subscription"}
                      </p>

                      <p className="mt-1 text-xs text-slate-500 dark:text-[#B0A5BD]">
                        {formatDate(item.startsAt)} – {formatDate(item.endsAt)}
                      </p>
                    </div>

                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600">
                      {getStatusLabel(item.status)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* INVOICES */}

          <section className="rounded-2xl border border-slate-100 dark:border-[#3B3441] bg-white dark:bg-[#211E27] p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#10265F] dark:text-[#E8E2EF]">
                  Billing History
                </h2>

                <p className="mt-1 text-xs text-slate-400 dark:text-[#91899B]">
                  Review your previous invoices and payment records.
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {["All", "PAID", "PENDING"].map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setInvoiceFilter(filter)}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                    invoiceFilter === filter
                      ? "bg-[#10265F] text-white"
                      : "border border-slate-200 dark:border-[#3B3441] text-slate-500 dark:text-[#B0A5BD] hover:bg-slate-50 dark:hover:bg-[#302B36]"
                  }`}
                >
                  {filter === "All" ? "All" : getStatusLabel(filter)}
                </button>
              ))}
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[750px] text-left">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#19171E] text-[11px] text-slate-500 dark:text-[#B0A5BD]">
                    {["Invoice", "Date", "Amount", "Status", "Action"].map(
                      (heading) => (
                        <th key={heading} className="px-4 py-3 font-semibold">
                          {heading}
                        </th>
                      )
                    )}
                  </tr>
                </thead>

                <tbody>
                  {filteredInvoices.map((invoice) => (
                    <tr
                      key={invoice.id}
                      className="border-b border-slate-100 dark:border-[#3B3441] text-xs hover:bg-slate-50/70 dark:hover:bg-[#302B36]"
                    >
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                            <Receipt size={17} />
                          </div>

                          <span className="font-bold text-[#10265F] dark:text-[#E8E2EF]">
                            {invoice.invoiceNumber}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap text-slate-500 dark:text-[#B0A5BD]">
                        {formatDate(invoice.issuedAt)}
                      </td>

                      <td className="px-4 py-4 font-bold text-[#10265F] dark:text-[#E8E2EF]">
                        {formatCurrency(invoice.totalAmount, invoice.currency)}
                      </td>

                      <td className="px-4 py-4">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1.5 text-[10px] font-semibold text-emerald-600">
                          {getStatusLabel(invoice.status)}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => viewInvoice(invoice.id)}
                            title="View invoice"
                            className="flex items-center gap-1 rounded-lg px-2.5 py-2 font-semibold text-blue-600 hover:bg-blue-50 dark:hover:bg-[#252D3D]"
                          >
                            <Eye size={14} />
                            View
                          </button>

                          <button
                            type="button"
                            onClick={() => downloadInvoice(invoice)}
                            title="Download PDF invoice"
                            className="flex items-center gap-1 rounded-lg px-2.5 py-2 font-semibold text-emerald-600 hover:bg-emerald-50 dark:hover:bg-[#252D3D]"
                          >
                            <Download size={14} />
                            PDF
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredInvoices.length === 0 && (
                    <tr>
                      <td
                        colSpan="5"
                        className="px-4 py-10 text-center text-sm text-slate-400 dark:text-[#91899B]"
                      >
                        No invoices found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-[#3B3441] pt-4">
              <p className="text-xs text-slate-400 dark:text-[#91899B]">
                Showing {filteredInvoices.length} of {invoices.length} invoices
              </p>

              <p className="text-xs font-semibold text-[#10265F] dark:text-[#E8E2EF]">
                Total listed:{" "}
                {formatCurrency(
                  filteredInvoices.reduce(
                    (sum, invoice) => sum + Number(invoice.totalAmount || 0),
                    0
                  )
                )}
              </p>
            </div>
          </section>

          <footer className="pb-2 text-center text-xs text-slate-400 dark:text-[#91899B]">
            Equilx IELTS · Institute Admin Portal
          </footer>
        </main>
      </div>

      {/* PLAN MODAL */}

      {planModal && (
        <PlanModal
          plan={planModal}
          onClose={() => setPlanModal(null)}
          onConfirm={confirmPlan}
          loading={paymentLoading}
        />
      )}

      {/* INVOICE DETAILS MODAL */}

      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#211E27] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#10265F] dark:text-[#E8E2EF]">
                Invoice Details
              </h2>

              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-[#302B36]"
              >
                <X size={19} />
              </button>
            </div>

            <div className="mt-5 space-y-4 text-sm">
              <div>
                <p className="text-xs text-slate-400">Invoice Number</p>
                <p className="mt-1 font-bold text-[#10265F] dark:text-[#E8E2EF]">
                  {selectedInvoice.invoiceNumber}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-400">Buyer</p>
                <p className="mt-1 text-[#10265F] dark:text-[#E8E2EF]">
                  {selectedInvoice.buyerName || "Not available"}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-400">Email</p>
                <p className="mt-1 text-[#10265F] dark:text-[#E8E2EF]">
                  {selectedInvoice.buyerEmail || "Not available"}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-400">Subtotal</p>
                <p className="mt-1 font-semibold text-[#10265F] dark:text-[#E8E2EF]">
                  {formatCurrency(selectedInvoice.subtotal, selectedInvoice.currency)}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-400">Total Amount</p>
                <p className="mt-1 text-xl font-extrabold text-[#10265F] dark:text-[#E8E2EF]">
                  {formatCurrency(selectedInvoice.totalAmount, selectedInvoice.currency)}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-400">Status</p>
                <p className="mt-1 font-semibold text-emerald-600">
                  {getStatusLabel(selectedInvoice.status)}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-400">Issued Date</p>
                <p className="mt-1 text-[#10265F] dark:text-[#E8E2EF]">
                  {formatDate(selectedInvoice.issuedAt)}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {invoiceLoading && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30">
          <Loader2 size={35} className="animate-spin text-white" />
        </div>
      )}
    </div>
  );
}
