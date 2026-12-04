
import api from "../../api/axiosInstance";

const materialService = {
  // Get published study materials with pagination and filters.
  getMaterials: (page = 1, limit = 12, filters = {}) => {
    const params = {
      page,
      limit,
    };

    if (filters.search?.trim()) {
      params.search = filters.search.trim();
    }

    if (filters.category && filters.category !== "All") {
      params.category = filters.category;
    }

    if (filters.type && filters.type !== "All") {
      params.type = filters.type;
    }

    if (filters.level && filters.level !== "All") {
      params.level = filters.level;
    }

    if (filters.sort) {
      params.sort = filters.sort;
    }

    return api.get("/materials", { params });
  },

  // Get one published material.
  getMaterialById: (materialId) => {
    if (!materialId) {
      throw new Error("Material ID is required.");
    }

    return api.get(`/materials/${encodeURIComponent(materialId)}`);
  },

  // Get the current user's bookmarked materials.
  getBookmarks: () => {
    return api.get("/materials/bookmarks");
  },

  // Add a material to bookmarks.
  addBookmark: (materialId) => {
    if (!materialId) {
      throw new Error("Material ID is required.");
    }

    return api.post(
      `/materials/${encodeURIComponent(materialId)}/bookmark`
    );
  },

  // Remove a material from bookmarks.
  removeBookmark: (materialId) => {
    if (!materialId) {
      throw new Error("Material ID is required.");
    }

    return api.delete(
      `/materials/${encodeURIComponent(materialId)}/bookmark`
    );
  },

  // Preview a material PDF in the browser.
  previewPdf: (materialId, options = {}) => {
    if (!materialId) {
      throw new Error("Material ID is required.");
    }

    return api.get(
      `/materials/${encodeURIComponent(materialId)}/pdf/preview`,
      {
        responseType: "blob",
        signal: options.signal,
      }
    );
  },

  // Download a material PDF.
  downloadPdf: (materialId, options = {}) => {
    if (!materialId) {
      throw new Error("Material ID is required.");
    }

    return api.get(
      `/materials/${encodeURIComponent(materialId)}/pdf/download`,
      {
        responseType: "blob",
        signal: options.signal,
      }
    );
  },
};

export default materialService;
