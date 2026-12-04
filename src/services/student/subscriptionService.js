import api from "../../api/axiosInstance";

const subscriptionService = {
  // Get active INDIVIDUAL plans only.
  getPlans: async () => {
    const response = await api.get("/plans", {
      params: {
        ownerType: "INDIVIDUAL" ,
      },
    });

    return response.data;
  },

  // Get current user's active personal subscription.getPlans
  getMySubscription: async () => {
    const response = await api.get("/subscriptions/me");

    return response.data;
  },

  // Create Razorpay payment order.
  createPaymentOrder: async (planVersionId, idempotencyKey) => {
    if (!planVersionId) {
      throw new Error("Plan version ID is required.");
    }

    // Backend requires an idempotency key of 16–128 characters.
    const key = idempotencyKey || crypto.randomUUID();

    if (key.length < 16 || key.length > 128) {
      throw new Error("Invalid payment idempotency key.");
    }

    const response = await api.post(
      "/payments/orders",
      {
        planVersionId,
      },
      {
        headers: {
          "Idempotency-Key": key,
        },
      }
    );

    return response.data;
  },

  // Verify Razorpay payment.
  verifyPayment: async ({
    paymentId,
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
  }) => {
    if (
      !paymentId ||
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      throw new Error("Payment verification details are incomplete.");
    }

    const response = await api.post("/payments/verify", {
      paymentId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    });

    return response.data;
  },

  // Get personal subscription history.
  getSubscriptionHistory: async (page = 1, limit = 10) => {
    const response = await api.get("/subscriptions/history", {
      params: { page, limit },
    });

    return response.data;
  },

  // Get payment history.
  getPaymentHistory: async (page = 1, limit = 10) => {
    const response = await api.get("/payments/history", {
      params: { page, limit },
    });

    return response.data;
  },
};

export default subscriptionService;
