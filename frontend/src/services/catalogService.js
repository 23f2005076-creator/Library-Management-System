import api from "../api/axios";

// Generic client for the /genres and /languages endpoints, which are
// identical in shape (see backend/app/services/catalog_service.py) -
// one small module instead of two near-duplicate files. The database is
// the single source of truth for these lists now; nothing here is
// hardcoded (see the removed frontend/src/constants/catalog.js).

const makeCatalogClient = (resource) => ({
  list: async (params = {}) => {
    const response = await api.get(`/${resource}/`, { params });
    return response.data;
  },

  create: async (name) => {
    const response = await api.post(`/${resource}/`, { name });
    return response.data;
  },

  update: async (id, name) => {
    const response = await api.put(`/${resource}/${id}`, { name });
    return response.data;
  },

  deactivate: async (id) => {
    const response = await api.post(`/${resource}/${id}/deactivate`);
    return response.data;
  },

  reactivate: async (id) => {
    const response = await api.post(`/${resource}/${id}/reactivate`);
    return response.data;
  },

  remove: async (id) => {
    const response = await api.delete(`/${resource}/${id}`);
    return response.data;
  },
});

export const genreCatalog = makeCatalogClient("genres");
export const languageCatalog = makeCatalogClient("languages");
