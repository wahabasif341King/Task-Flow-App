import axiosInstance from './axiosInstance.js';

// ---- Purchase Orders ----
export const getPurchaseOrders = () => axiosInstance.get('/purchaseorder');
export const getPurchaseOrderById = (id) => axiosInstance.get(`/purchaseorder/${id}`);
export const createPurchaseOrder = (data) => axiosInstance.post('/purchaseorder', data);
export const updatePurchaseOrderStatus = (id, newStatus) =>
  axiosInstance.patch(`/purchaseorder/${id}/status`, JSON.stringify(newStatus), {
    headers: { 'Content-Type': 'application/json' },
  });
export const deletePurchaseOrder = (id) => axiosInstance.delete(`/purchaseorder/${id}`);
export const receiveGoods = (id, data) => axiosInstance.post(`/purchaseorder/${id}/receive`, data);

// ---- Invoices ----
export const getInvoices = () => axiosInstance.get('/invoice');
export const getInvoiceById = (id) => axiosInstance.get(`/invoice/${id}`);
export const createInvoiceFromSalesOrder = (data) => axiosInstance.post('/invoice/from-sales-order', data);

// ---- Payments ----
export const getPayments = () => axiosInstance.get('/payment');
export const createPayment = (data) => axiosInstance.post('/payment', data);

// ---- Audit Logs ----
export const getAuditLogs = () => axiosInstance.get('/auditlog');