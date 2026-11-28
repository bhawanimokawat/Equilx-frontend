
import api from "../../api/axiosInstance";

const BASE_URL = "/materials";

// =====================================================
// ADMIN MATERIAL LIST
// =====================================================

const getAdminMaterials = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/admin`, {
    params,
  });

  return response.data;
};

// =====================================================
// MATERIAL DETAILS
// =====================================================

const getMaterialById = async (materialId) => {
  const response = await api.get(
    `${BASE_URL}/${encodeURIComponent(materialId)}`
  );

  return response.data;
};

// =====================================================
// CREATE MATERIAL
// =====================================================

const createMaterial = async (data) => {
  const response = await api.post(BASE_URL, data);

  return response.data;
};

// =====================================================
// UPDATE MATERIAL
// =====================================================

const updateMaterial = async (materialId, data) => {
  const response = await api.patch(
    `${BASE_URL}/${encodeURIComponent(materialId)}`,
    data
  );

  return response.data;
};

// =====================================================
// PDF UPLOAD / REPLACE
// =====================================================

const uploadMaterialPdf = async (materialId, file) => {
  const formData = new FormData();
  formData.append("file", file);

  const response = await api.post(
    `${BASE_URL}/${encodeURIComponent(materialId)}/file`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      timeout: 60000,
    }
  );

  return response.data;
};

// =====================================================
// PDF PREVIEW
// =====================================================

const previewMaterialPdf = async (materialId) => {
  const response = await api.get(
    `${BASE_URL}/${encodeURIComponent(materialId)}/pdf/preview`,
    {
      responseType: "blob",
      timeout: 60000,
    }
  );

  return response.data;
};

// =====================================================
// PDF DOWNLOAD
// =====================================================

const downloadMaterialPdf = async (materialId) => {
  const response = await api.get(
    `${BASE_URL}/${encodeURIComponent(materialId)}/pdf/download`,
    {
      responseType: "blob",
      timeout: 60000,
    }
  );

  return response.data;
};

// =====================================================
// PUBLISH MATERIAL
// =====================================================

const publishMaterial = async (materialId) => {
  const response = await api.patch(
    `${BASE_URL}/${encodeURIComponent(materialId)}/publish`
  );

  return response.data;
};

// =====================================================
// ARCHIVE MATERIAL
// =====================================================

const archiveMaterial = async (materialId) => {
  const response = await api.patch(
    `${BASE_URL}/${encodeURIComponent(materialId)}/archive`
  );

  return response.data;
};

// =====================================================
// EXPORT
// =====================================================

const studyMaterialService = {
  getAdminMaterials,
  getMaterialById,
  createMaterial,
  updateMaterial,
  uploadMaterialPdf,
  previewMaterialPdf,
  downloadMaterialPdf,
  publishMaterial,
  archiveMaterial,
};

export default studyMaterialService;
