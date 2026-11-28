
import axiosInstance from "../../api/axiosInstance";

const trainerInvitationService = {
  async setupTrainerAccount(token, password) {
    const response = await axiosInstance.post(
      "/trainer-invitations/setup-account",
      {
        token,
        password,
      }
    );

    return response.data;
  },
};

export default trainerInvitationService;
