import axiosInstance from "../../api/axiosInstance";

const BASE_URL = (instituteId) =>
  `/institutes/${instituteId}/billing`;

const instituteBillingService = {
  // Get current institute subscription
  getCurrentSubscription(instituteId) {
    return axiosInstance.get(
      `${BASE_URL(instituteId)}/subscription`
    );
  },

  // Get subscription history
  getSubscriptionHistory(instituteId, params = {}) {
    return axiosInstance.get(
      `${BASE_URL(instituteId)}/subscription/history`,
      { params }
    );
  },

  // Create Razorpay payment order
  createPaymentOrder(instituteId, planVersionId, idempotencyKey) {
    return axiosInstance.post(
      `${BASE_URL(instituteId)}/payments/orders`,
      { planVersionId },
      {
        headers: {
          "Idempotency-Key": idempotencyKey,
        },
      }
    );
  },

  // Get institute invoices
  getInvoices(instituteId, params = {}) {
    return axiosInstance.get(
      `${BASE_URL(instituteId)}/invoices`,
      { params }
    );
  },

  // Get invoice details
  getInvoiceById(instituteId, invoiceId) {
    return axiosInstance.get(
      `${BASE_URL(instituteId)}/invoices/${invoiceId}`
    );
  },

  // Download invoice PDF
  downloadInvoice(instituteId, invoiceId) {
    return axiosInstance.get(
      `${BASE_URL(instituteId)}/invoices/${invoiceId}/download`,
      {
        responseType: "blob",
      }
    );
  },
};

export default instituteBillingService;
