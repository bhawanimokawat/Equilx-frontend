
import axiosInstance from "../../api/axiosInstance";

const trainerService = {
  async getTrainers(instituteId, params = {}) {
    const response = await axiosInstance.get(
      `/institutes/${instituteId}/memberships`,
      {
        params: {
          role: "TRAINER",
          page: params.page || 1,
          limit: params.limit || 20,
          ...(params.status ? { status: params.status } : {}),
        },
      }
    );

    return response.data;
  },

  async getTrainerById(instituteId, membershipId) {
    const response = await axiosInstance.get(
      `/institutes/${instituteId}/memberships/${membershipId}`
    );

    return response.data;
  },

  async inviteTrainer(instituteId, trainer) {
    console.group("🚀 TRAINER INVITATION DEBUG");

    console.log("Institute ID:", instituteId);
    console.log("Trainer payload:", trainer);

    try {
      const url = `/institutes/${instituteId}/trainer-invitations`;

      console.log("POST URL:", url);

      const response = await axiosInstance.post(url, {
        name: trainer.name,
        email: trainer.email,
        phone: trainer.phone,
      });

      console.log("HTTP Status:", response.status);
      console.log("API Response:", response.data);

      console.groupEnd();

      return response.data;
    } catch (error) {
      console.error("❌ TRAINER INVITATION FAILED");
      console.error("Error:", error);
      console.error("HTTP Status:", error?.response?.status);
      console.error("Backend Response:", error?.response?.data);
      console.error("Request URL:", error?.config?.url);
      console.error("Request Method:", error?.config?.method);

      console.groupEnd();

      throw error;
    }
  },

  async updateTrainerStatus(instituteId, membershipId, status) {
    const response = await axiosInstance.patch(
      `/institutes/${instituteId}/memberships/${membershipId}`,
      { status }
    );

    return response.data;
  },
};

export default trainerService;
