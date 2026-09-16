import axiosInstance from './axiosInstance.js';

export const getOrganizations = () => axiosInstance.get('/superadmin/organizations');

export const updateOrganization = (id, data) =>
  axiosInstance.put(`/superadmin/organizations/${id}`, data);

export const deleteOrganization = (id) =>
  axiosInstance.delete(`/superadmin/organizations/${id}`);

export const impersonateOrganization = (id) =>
  axiosInstance.post(`/superadmin/organizations/${id}/impersonate`);