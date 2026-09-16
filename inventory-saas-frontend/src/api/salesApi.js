import axiosInstance from './axiosInstance.js';

// ---- Customers ----
export const getCustomers = () => axiosInstance.get('/customer');
export const createCustomer = (data) => axiosInstance.post('/customer', data);
export const updateCustomer = (id, data) => axiosInstance.put(`/customer/${id}`, data);
export const deleteCustomer = (id) => axiosInstance.delete(`/customer/${id}`);

// ---- Suppliers ----
export const getSuppliers = () => axiosInstance.get('/supplier');
export const createSupplier = (data) => axiosInstance.post('/supplier', data);
export const updateSupplier = (id, data) => axiosInstance.put(`/supplier/${id}`, data);
export const deleteSupplier = (id) => axiosInstance.delete(`/supplier/${id}`);

// ---- Sales Orders ----
export const getSalesOrders = () => axiosInstance.get('/salesorder');
export const getSalesOrderById = (id) => axiosInstance.get(`/salesorder/${id}`);
export const createSalesOrder = (data) => axiosInstance.post('/salesorder', data);
export const updateSalesOrderStatus = (id, newStatus) =>
  axiosInstance.patch(`/salesorder/${id}/status`, JSON.stringify(newStatus), {
    headers: { 'Content-Type': 'application/json' },
  });

// ---- Sales Returns ----
export const getSalesReturns = () => axiosInstance.get('/salesreturn');
export const createSalesReturn = (data) => axiosInstance.post('/salesreturn', data);
export const updateSalesReturnStatus = (id, newStatus) =>
  axiosInstance.patch(`/salesreturn/${id}/status`, JSON.stringify(newStatus), {
    headers: { 'Content-Type': 'application/json' },
  });