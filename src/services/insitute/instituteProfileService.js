
import api from "../../api/axiosInstance";

const INSTITUTE_BASE_URL = "/institute-profile";
const USER_BASE_URL = "/users";

// =====================================================
// INSTITUTE PROFILE
// =====================================================

// Get Institute Profile
const getInstituteProfile = async () => {
  const response = await api.get(INSTITUTE_BASE_URL);
  return response.data;
};

// Update Institute Profile
const updateInstituteProfile = async (profileData) => {
  const response = await api.patch(
    INSTITUTE_BASE_URL,
    profileData
  );

  return response.data;
};

// =====================================================
// INSTITUTE LOGO
// =====================================================

// Upload / Replace Institute Logo
const uploadInstituteLogo = async (file) => {
  const formData = new FormData();
  formData.append("logo", file);

  const response = await api.post(
    `${INSTITUTE_BASE_URL}/logo`,
    formData
  );

  return response.data;
};

// Get Institute Logo
const getInstituteLogo = async () => {
  const response = await api.get(
    `${INSTITUTE_BASE_URL}/logo`,
    {
      responseType: "blob",
    }
  );

  return response.data;
};

// Delete Institute Logo
const deleteInstituteLogo = async () => {
  const response = await api.delete(
    `${INSTITUTE_BASE_URL}/logo`
  );

  return response.data;
};

// =====================================================
// LOGGED-IN ADMIN PROFILE
// =====================================================

// Get Logged-in Admin Details
const getAdminProfile = async () => {
  const response = await api.get(
    `${USER_BASE_URL}/me`
  );

  return response.data;
};

// Update Logged-in Admin Details
const updateAdminProfile = async (profileData) => {
  const response = await api.patch(
    `${USER_BASE_URL}/me`,
    profileData
  );

  return response.data;
};

// =====================================================
// EXPORT SERVICE
// =====================================================

const instituteProfileService = {
  // Institute
  getInstituteProfile,
  updateInstituteProfile,

  // Institute Logo
  uploadInstituteLogo,
  getInstituteLogo,
  deleteInstituteLogo,

  // Admin
  getAdminProfile,
  updateAdminProfile,
};

export default instituteProfileService;
