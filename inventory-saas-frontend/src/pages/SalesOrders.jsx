import { useState, useEffect } from 'react';
import useAuthStore from '../store/authStore.js';
import { canManage } from '../utils/permissions.js';
import {
  Box,
  Typography,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  IconButton,
  Alert,
  CircularProgress,
  Collapse,
  Divider,
} from '@mui/material';
import { Add, Delete, KeyboardArrowDown, KeyboardArrowUp } from '@mui/icons-material';
import { motion } from 'framer-motion';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import { getSalesOrders, createSalesOrder, updateSalesOrderStatus, getCustomers } from '../api/salesApi.js';
import { getProducts } from '../api/catalogApi.js';
import { getWarehouses } from '../api/inventoryApi.js';

const STATUS_FLOW = ['Draft', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'Delivered'];
const STATUS_COLORS = {
  Draft: 'default',
  Confirmed: 'info',
  Processing: 'warning',
  Packed: 'secondary',
  Shipped: 'primary',
  Delivered: 'success',
  Cancelled: 'error',
};

function nextStatus(current) {
  const idx = STATUS_FLOW.indexOf(current);
  return idx >= 0 && idx < STATUS_FLOW.length - 1 ? STATUS_FLOW[idx + 1] : null;
}

function OrderRow({ order, onAdvance, onCancel }) {
  const [expanded, setExpanded] = useState(false);
  const next = nextStatus(order.status);
  const canCancel = order.status !== 'Delivered' && order.status !== 'Cancelled';

  return (
    <>
      <TableRow hover>
        <TableCell>
          <IconButton size="small" onClick={() => setExpanded(!expanded)}>
            {expanded ? <KeyboardArrowUp /> : <KeyboardArrowDown />}
          </IconButton>
        </TableCell>
        <TableCell>{order.orderNumber}</TableCell>
        <TableCell>{order.customerName}</TableCell>
        <TableCell>{order.warehouseName}</TableCell>
        <TableCell>
          <Chip label={order.status} size="small" color={STATUS_COLORS[order.status] || 'default'} />
        </TableCell>
        <TableCell>Rs. {order.grandTotal}</TableCell>
        <TableCell>{new Date(order.orderDate).toLocaleDateString()}</TableCell>
        <TableCell align="right">
          {next && (
            <Button size="small" variant="outlined" onClick={() => onAdvance(order.salesOrderId, next)} sx={{ mr: 1 }}>
              Mark as {next}
            </Button>
          )}
          {canCancel && (
            <Button size="small" color="error" onClick={() => onCancel(order.salesOrderId)}>
              Cancel
            </Button>
          )}
        </TableCell>
      </TableRow>
      <TableRow>
        <TableCell colSpan={8} sx={{ py: 0, borderBottom: expanded ? undefined : 'none' }}>
          <Collapse in={expanded} timeout="auto" unmountOnExit>
            <Box sx={{ py: 2, pl: 6 }}>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>Items</Typography>
              {order.items.map((item) => (
                <Typography key={item.salesOrderItemId} variant="body2">
                  {item.productName} — Qty: {item.quantity} × Rs. {item.price} = Rs. {item.total}
                </Typography>
              ))}
              <Divider sx={{ my: 1, maxWidth: 300 }} />
              <Typography variant="body2">Subtotal: Rs. {order.subtotal}</Typography>
              <Typography variant="body2">Discount: Rs. {order.discountAmount}</Typography>
              <Typography variant="body2">Tax: Rs. {order.taxAmount}</Typography>
              <Typography variant="body2">Shipping: Rs. {order.shippingAmount}</Typography>
              <Typography variant="subtitle2" sx={{ mt: 0.5 }}>Grand Total: Rs. {order.grandTotal}</Typography>
            </Box>
          </Collapse>
        </TableCell>
      </TableRow>
    </>
  );
}

const emptyItem = { productId: '', quantity: '', price: '', discount: '0' };

function SalesOrders() {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [open, setOpen] = useState(false);
  const [customerId, setCustomerId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [shippingAmount, setShippingAmount] = useState('0');
  const [items, setItems] = useState([{ ...emptyItem }]);
  const [saving, setSaving] = useState(false);
  const user = useAuthStore((state) => state.user);
  const canWrite = canManage(user, 'salesPurchase');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [ordersRes, customersRes, warehousesRes, productsRes] = await Promise.all([
        getSalesOrders(),
        getCustomers(),
        getWarehouses(),
        getProducts(),
      ]);
      setOrders(ordersRes.data);
      setCustomers(customersRes.data);
      setWarehouses(warehousesRes.data);
      setProducts(productsRes.data);
    } catch (err) {
      setError('Failed to load sales orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleOpen = () => {
    setCustomerId('');
    setWarehouseId('');
    setShippingAmount('0');
    setItems([{ ...emptyItem }]);
    setError('');
    setOpen(true);
  };

  const handleItemChange = (index, field, value) => {
    const updated = [...items];
    updated[index][field] = value;

    // Product select hote hi price auto-fill kar do (user chahe to badal sakta hai)
    if (field === 'productId') {
      const product = products.find((p) => p.productId === value);
      if (product) {
      updated[index].price = product.sellingPrice;
      updated[index].taxPercentage = product.taxPercentage ?? 0;
      }
    }

    setItems(updated);
  };

  const calcItemTax = (item) => {
    const price = parseFloat(item.price) || 0;
    const qty = parseInt(item.quantity) || 0;
    const pct = item.taxPercentage || 0;
    return (price * qty * (pct / 100)).toFixed(2);
  };

  const addItemRow = () => setItems([...items, { ...emptyItem }]);
  const removeItemRow = (index) => setItems(items.filter((_, i) => i !== index));

  const handleSubmit = async () => {
    if (!customerId || !warehouseId) {
      setError('Customer and Warehouse are required.');
      return;
    }
    const validItems = items.filter((i) => i.productId && i.quantity && i.price !== '');
    if (validItems.length === 0) {
      setError('Add at least one product with quantity and price.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await createSalesOrder({
        customerId,
        warehouseId,
        shippingAmount: parseFloat(shippingAmount) || 0,
        items: validItems.map((i) => ({
          productId: i.productId,
          quantity: parseInt(i.quantity),
          price: parseFloat(i.price) || 0,
          discount: parseFloat(i.discount) || 0,
        })),
      });
      setOpen(false);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data || 'Failed to create order.');
    } finally {
      setSaving(false);
    }
  };

  const handleAdvance = async (id, newStatus) => {
    try {
      await updateSalesOrderStatus(id, newStatus);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data || 'Failed to update status. Check if there is enough stock.');
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this order?')) return;
    handleAdvance(id, 'Cancelled');
  };

  return (
    <DashboardLayout>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" fontWeight={700}>Sales Orders</Typography>
            <Typography variant="body2" color="text.secondary">Create and track customer orders</Typography>
          </Box>
          {canWrite && (
            <Button variant="contained" startIcon={<Add />} onClick={handleOpen}>
                New Order
            </Button>
            )}
        </Box>

        {error && !open && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

        <Paper elevation={0} sx={{ borderRadius: 3, overflow: 'hidden' }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell />
                  <TableCell>Order #</TableCell>
                  <TableCell>Customer</TableCell>
                  <TableCell>Warehouse</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Grand Total</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={8} align="center" sx={{ py: 4 }}><CircularProgress size={28} /></TableCell></TableRow>
                ) : orders.length === 0 ? (
                  <TableRow><TableCell colSpan={8} align="center" sx={{ py: 4 }}><Typography color="text.secondary">No sales orders yet.</Typography></TableCell></TableRow>
                ) : (
                  orders.map((o) => (
                    <OrderRow key={o.salesOrderId} order={o} onAdvance={handleAdvance} onCancel={handleCancel} />
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      </motion.div>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="md">
        <DialogTitle>New Sales Order</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 2, mt: 1 }}>{error}</Alert>}

          <Box sx={{ display: 'flex', gap: 2, mt: 1, mb: 3 }}>
            <TextField fullWidth select label="Customer" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              {customers.map((c) => (
                <MenuItem key={c.customerId} value={c.customerId}>{c.name}</MenuItem>
              ))}
            </TextField>
            <TextField fullWidth select label="Warehouse" value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}>
              {warehouses.map((w) => (
                <MenuItem key={w.warehouseId} value={w.warehouseId}>{w.name}</MenuItem>
              ))}
            </TextField>
          </Box>

          <Typography variant="subtitle2" sx={{ mb: 1 }}>Items</Typography>
          {items.map((item, index) => (
            <Box key={index} sx={{ display: 'flex', gap: 1, mb: 2, alignItems: 'center' }}>
              <TextField
                select
                label="Product"
                value={item.productId}
                onChange={(e) => handleItemChange(index, 'productId', e.target.value)}
                sx={{ flex: 2 }}
              >
                {products.map((p) => (
                  <MenuItem key={p.productId} value={p.productId}>{p.name}</MenuItem>
                ))}
              </TextField>
              <TextField
                label="Qty"
                type="number"
                sx={{ width: 80 }}
                value={item.quantity}
                onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
              />
              <TextField
                label="Price"
                type="number"
                sx={{ width: 100 }}
                value={item.price}
                onChange={(e) => handleItemChange(index, 'price', e.target.value)}
              />
              <TextField
                label="Discount"
                type="number"
                sx={{ width: 100 }}
                value={item.discount}
                onChange={(e) => handleItemChange(index, 'discount', e.target.value)}
              />
              <TextField
                label={`Tax${item.taxPercentage ? ` (${item.taxPercentage}%)` : ''}`}
                value={`Rs. ${calcItemTax(item)}`}
                sx={{ width: 110 }}
                slotProps={{ input: { readOnly: true } }}
                disabled
              />
              <IconButton color="error" onClick={() => removeItemRow(index)} disabled={items.length === 1}>
                <Delete fontSize="small" />
              </IconButton>
            </Box>
          ))}
          <Button size="small" onClick={addItemRow} sx={{ mb: 3 }}>+ Add Another Product</Button>

          <TextField
            label="Shipping Amount"
            type="number"
            value={shippingAmount}
            onChange={(e) => setShippingAmount(e.target.value)}
            sx={{ width: 200 }}
          />
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 1 }}>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={saving}>
            {saving ? <CircularProgress size={20} color="inherit" /> : 'Create Order'}
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
}

export default SalesOrders;