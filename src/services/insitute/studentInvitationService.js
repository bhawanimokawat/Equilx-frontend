
import axiosInstance from "../../api/axiosInstance";

const studentInvitationService = {
  async getInvitations(instituteId, params = {}) {
    const response = await axiosInstance.get(
      `/institutes/${instituteId}/student-invitations`,
      {
        params: {
          page: params.page || 1,
          limit: params.limit || 100,
          ...(params.status ? { status: params.status } : {}),
        },
      }
    );

    return response.data;
  },

  async createInvitation(instituteId, student) {
    const response = await axiosInstance.post(
      `/institutes/${instituteId}/student-invitations`,
      student
    );

    return response.data;
  },

  async createBulkInvitations(instituteId, students) {
    const response = await axiosInstance.post(
      `/institutes/${instituteId}/student-invitations/bulk`,
      { students }
    );

    return response.data;
  },

  async resendInvitation(instituteId, invitationId) {
    const response = await axiosInstance.post(
      `/institutes/${instituteId}/student-invitations/${invitationId}/resend`
    );

    return response.data;
  },

  async cancelInvitation(instituteId, invitationId) {
    const response = await axiosInstance.patch(
      `/institutes/${instituteId}/student-invitations/${invitationId}/cancel`
    );

    return response.data;
  },

  async approveInvitation(instituteId, invitationId) {
    const response = await axiosInstance.patch(
      `/institutes/${instituteId}/student-invitations/${invitationId}/approve`
    );

    return response.data;
  },

  async rejectInvitation(instituteId, invitationId) {
    const response = await axiosInstance.patch(
      `/institutes/${instituteId}/student-invitations/${invitationId}/reject`
    );

    return response.data;
  },

  // Public: create a student account using an invitation token.
  async setupStudentAccount({ token, password }) {
    const response = await axiosInstance.post(
      "/student-invitations/setup-account",
      { token, password }
    );

    return response.data;
  },
};

export default studentInvitationService;
