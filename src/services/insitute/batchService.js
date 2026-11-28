
import axiosInstance from "../../api/axiosInstance";

// Batch APIs are mounted directly under /api/v1.
const getBatchBaseUrl = (instituteId) => {
  if (!instituteId) {
    throw new Error("Institute ID is required.");
  }

  return `/${instituteId}/batches`;
};

// Membership APIs are mounted under /api/v1/institutes.
const getMembershipBaseUrl = (instituteId) => {
  if (!instituteId) {
    throw new Error("Institute ID is required.");
  }

  return `/institutes/${instituteId}/memberships`;
};

const batchService = {
  async getBatches(instituteId, params = {}) {
    const response = await axiosInstance.get(
      getBatchBaseUrl(instituteId),
      { params }
    );

    return response.data;
  },

  async getBatchById(instituteId, batchId) {
    const response = await axiosInstance.get(
      `${getBatchBaseUrl(instituteId)}/${batchId}`
    );

    return response.data;
  },

  async createBatch(instituteId, batchData) {
    const response = await axiosInstance.post(
      getBatchBaseUrl(instituteId),
      batchData
    );

    return response.data;
  },

  async updateBatch(instituteId, batchId, batchData) {
    const response = await axiosInstance.patch(
      `${getBatchBaseUrl(instituteId)}/${batchId}`,
      batchData
    );

    return response.data;
  },

  async deleteBatch(instituteId, batchId) {
    const response = await axiosInstance.delete(
      `${getBatchBaseUrl(instituteId)}/${batchId}`
    );

    return response.data;
  },

  async getTrainers(instituteId) {
    const response = await axiosInstance.get(
      getMembershipBaseUrl(instituteId),
      {
        params: {
          role: "TRAINER",
          status: "ACTIVE",
          page: 1,
          limit: 100,
        },
      }
    );

    return response.data;
  },

  async getBatchMembers(instituteId, batchId, params = {}) {
    const response = await axiosInstance.get(
      `${getBatchBaseUrl(instituteId)}/${batchId}/members`,
      { params }
    );

    return response.data;
  },

  async addBatchMembers(instituteId, batchId, userIds) {
    const response = await axiosInstance.post(
      `${getBatchBaseUrl(instituteId)}/${batchId}/members`,
      { userIds }
    );

    return response.data;
  },

  async removeBatchMember(instituteId, batchId, userId) {
    const response = await axiosInstance.delete(
      `${getBatchBaseUrl(instituteId)}/${batchId}/members/${userId}`
    );

    return response.data;
  },

  async getMyBatches(instituteId, params = {}) {
    const response = await axiosInstance.get(
      `${getBatchBaseUrl(instituteId)}/my`,
      { params }
    );

    return response.data;
  },
};

export default batchService;
