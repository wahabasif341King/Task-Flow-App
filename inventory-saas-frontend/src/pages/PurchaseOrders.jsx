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
} from '@mui/material';
import { Add, Delete, KeyboardArrowDown, KeyboardArrowUp, LocalShipping } from '@mui/icons-material';
import { motion } from 'framer-motion';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import {
  getPurchaseOrders,
  createPurchaseOrder,
  updatePurchaseOrderStatus,
  receiveGoods,
  deletePurchaseOrder,
} from '../api/financeApi.js';
import { getSuppliers } from '../api/salesApi.js';
import { getProducts } from '../api/catalogApi.js';
import { getWarehouses } from '../api/inventoryApi.js';

const STATUS_COLORS = {
  Draft: 'default',
  Sent: 'info',
  PartiallyReceived: 'warning',
  Received: 'success',
  Cancelled: 'error',
};

function OrderRow({ order, onSend, onOpenReceive, onDelete }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <TableRow hover>
        <TableCell>
          <IconButton size="small" onClick={() => setExpanded(!expanded)}>
            {expanded ? <KeyboardArrowUp /> : <KeyboardArrowDown />}
          </IconButton>
        </TableCell>
        <TableCell>{order.poNumber}</TableCell>
        <TableCell>{order.supplierName}</TableCell>
        <TableCell>{order.warehouseName}</TableCell>
        <TableCell>
          <Chip label={order.status} size="small" color={STATUS_COLORS[order.status] || 'default'} />
        </TableCell>
        <TableCell>Rs. {order.grandTotal}</TableCell>
        <TableCell align="right">
          {order.status === 'Draft' && (
            <Button size="small" variant="outlined" onClick={() => onSend(order.purchaseOrderId)} sx={{ mr: 1 }}>
              Mark as Sent
            </Button>
          )}
          {(order.status === 'Sent' || order.status === 'PartiallyReceived') && (
            <Button size="small" variant="contained" startIcon={<LocalShipping />} onClick={() => onOpenReceive(order)} sx={{ mr: 1 }}>
              Receive Goods
            </Button>
          )}
          {order.status === 'Draft' && (
            <IconButton size="small" color="error" onClick={() => onDelete(order.purchaseOrderId)}>
              <Delete fontSize="small" />
            </IconButton>
          )}
        </TableCell>
      </TableRow>
      <TableRow>
        <TableCell colSpan={7} sx={{ py: 0, borderBottom: expanded ? undefined : 'none' }}>
          <Collapse in={expanded} timeout="auto" unmountOnExit>
            <Box sx={{ py: 2, pl: 6 }}>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>Items</Typography>
              {order.items.map((item) => (
                <Typography key={item.purchaseOrderItemId} variant="body2">
                  {item.productName} — Ordered: {item.quantityOrdered} | Received: {item.quantityReceived} | Damaged: {item.quantityDamaged} | Rejected: {item.quantityRejected}
                </Typography>
              ))}
            </Box>
          </Collapse>
        </TableCell>
      </TableRow>
    </>
  );
}

const emptyItem = { productId: '', quantityOrdered: '', price: '', tax: '0', discount: '0' };

function PurchaseOrders() {
  const [orders, setOrders] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [open, setOpen] = useState(false);
  const [supplierId, setSupplierId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [items, setItems] = useState([{ ...emptyItem }]);
  const [saving, setSaving] = useState(false);
  const user = useAuthStore((state) => state.user);
  const canWrite = canManage(user, 'salesPurchase');

  const [receiveOrder, setReceiveOrder] = useState(null);
  const [receiveQuantities, setReceiveQuantities] = useState({});

  const loadAll = async () => {
    setLoading(true);
    try {
      const [ordersRes, suppliersRes, warehousesRes, productsRes] = await Promise.all([
        getPurchaseOrders(),
        getSuppliers(),
        getWarehouses(),
        getProducts(),
      ]);
      setOrders(ordersRes.data);
      setSuppliers(suppliersRes.data);
      setWarehouses(warehousesRes.data);
      setProducts(productsRes.data);
    } catch (err) {
      setError('Failed to load purchase orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleOpen = () => {
    setSupplierId('');
    setWarehouseId('');
    setItems([{ ...emptyItem }]);
    setError('');
    setOpen(true);
  };

  const handleItemChange = (index, field, value) => {
    const updated = [...items];
    updated[index][field] = value;
    setItems(updated);
  };

  const addItemRow = () => setItems([...items, { ...emptyItem }]);
  const removeItemRow = (index) => setItems(items.filter((_, i) => i !== index));

  const handleSubmit = async () => {
    if (!supplierId || !warehouseId) {
      setError('Supplier and Warehouse are required.');
      return;
    }
    const validItems = items.filter((i) => i.productId && i.quantityOrdered && i.price !== '');
    if (validItems.length === 0) {
      setError('Add at least one product with quantity and price.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await createPurchaseOrder({
        supplierId,
        warehouseId,
        items: validItems.map((i) => ({
          productId: i.productId,
          quantityOrdered: parseInt(i.quantityOrdered),
          price: parseFloat(i.price) || 0,
          tax: parseFloat(i.tax) || 0,
          discount: parseFloat(i.discount) || 0,
        })),
      });
      setOpen(false);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data || 'Failed to create purchase order.');
    } finally {
      setSaving(false);
    }
  };

  const handleSend = async (id) => {
    try {
      await updatePurchaseOrderStatus(id, 'Sent');
      loadAll();
    } catch (err) {
      setError('Failed to update status.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this purchase order? This cannot be undone.')) return;
    try {
        await deletePurchaseOrder(id);
        loadAll();
    } catch (err) {
        setError(err.response?.data?.message || err.response?.data || 'Failed to delete purchase order.');
    }
  };

  const handleOpenReceive = (order) => {
    setReceiveOrder(order);
    const initial = {};
    order.items.forEach((item) => {
      const remaining = item.quantityOrdered - item.quantityReceived - item.quantityDamaged - item.quantityRejected;
      initial[item.purchaseOrderItemId] = { quantityReceived: remaining > 0 ? remaining : 0, quantityDamaged: 0, quantityRejected: 0 };
    });
    setReceiveQuantities(initial);
    setError('');
  };

  const handleReceiveChange = (itemId, field, value) => {
    setReceiveQuantities({
      ...receiveQuantities,
      [itemId]: { ...receiveQuantities[itemId], [field]: value },
    });
  };

  const handleConfirmReceive = async () => {
    setSaving(true);
    setError('');
    try {
      const items = Object.entries(receiveQuantities).map(([itemId, q]) => ({
        purchaseOrderItemId: itemId,
        quantityReceived: parseInt(q.quantityReceived) || 0,
        quantityDamaged: parseInt(q.quantityDamaged) || 0,
        quantityRejected: parseInt(q.quantityRejected) || 0,
      }));
      await receiveGoods(receiveOrder.purchaseOrderId, { items });
      setReceiveOrder(null);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data || 'Failed to receive goods.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" fontWeight={700}>Purchase Orders</Typography>
            <Typography variant="body2" color="text.secondary">Order stock from suppliers</Typography>
          </Box>
          {canWrite && (
          <Button variant="contained" startIcon={<Add />} onClick={handleOpen}>
            New Purchase Order
          </Button>
          )}
        </Box>

        {error && !open && !receiveOrder && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

        <Paper elevation={0} sx={{ borderRadius: 3, overflow: 'hidden' }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell />
                  <TableCell>PO #</TableCell>
                  <TableCell>Supplier</TableCell>
                  <TableCell>Warehouse</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Grand Total</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4 }}><CircularProgress size={28} /></TableCell></TableRow>
                ) : orders.length === 0 ? (
                  <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4 }}><Typography color="text.secondary">No purchase orders yet.</Typography></TableCell></TableRow>
                ) : (
                  orders.map((o) => (
                    <OrderRow
                    key={o.purchaseOrderId}
                    order={o}
                    onSend={handleSend}
                    onOpenReceive={handleOpenReceive}
                    onDelete={handleDelete}
                    />                  
                    ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      </motion.div>

      {/* Create Purchase Order Dialog */}
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="md">
        <DialogTitle>New Purchase Order</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 2, mt: 1 }}>{error}</Alert>}

          <Box sx={{ display: 'flex', gap: 2, mt: 1, mb: 3 }}>
            <TextField fullWidth select label="Supplier" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
              {suppliers.map((s) => (
                <MenuItem key={s.supplierId} value={s.supplierId}>{s.name}</MenuItem>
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
                label="Qty Ordered"
                type="number"
                sx={{ width: 110 }}
                value={item.quantityOrdered}
                onChange={(e) => handleItemChange(index, 'quantityOrdered', e.target.value)}
              />
              <TextField
                label="Price"
                type="number"
                sx={{ width: 100 }}
                value={item.price}
                onChange={(e) => handleItemChange(index, 'price', e.target.value)}
              />
              <TextField
                label="Tax"
                type="number"
                sx={{ width: 90 }}
                value={item.tax}
                onChange={(e) => handleItemChange(index, 'tax', e.target.value)}
              />
              <TextField
                label="Discount"
                type="number"
                sx={{ width: 100 }}
                value={item.discount}
                onChange={(e) => handleItemChange(index, 'discount', e.target.value)}
              />
              <IconButton color="error" onClick={() => removeItemRow(index)} disabled={items.length === 1}>
                <Delete fontSize="small" />
              </IconButton>
            </Box>
          ))}
          <Button size="small" onClick={addItemRow}>+ Add Another Product</Button>
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 1 }}>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={saving}>
            {saving ? <CircularProgress size={20} color="inherit" /> : 'Create Purchase Order'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Receive Goods Dialog */}
      <Dialog open={Boolean(receiveOrder)} onClose={() => setReceiveOrder(null)} fullWidth maxWidth="md">
        <DialogTitle>Receive Goods — {receiveOrder?.poNumber}</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 2, mt: 1 }}>{error}</Alert>}
          {receiveOrder?.items.map((item) => {
            const remaining = item.quantityOrdered - item.quantityReceived - item.quantityDamaged - item.quantityRejected;
            const q = receiveQuantities[item.purchaseOrderItemId] || {};
            return (
              <Box key={item.purchaseOrderItemId} sx={{ mb: 2, p: 2, border: '1px solid rgba(255,255,255,0.08)', borderRadius: 2 }}>
                <Typography variant="body2" sx={{ mb: 1 }}>
                  {item.productName} — Ordered: {item.quantityOrdered} | Remaining: {remaining}
                </Typography>
                <Box sx={{ display: 'flex', gap: 2 }}>
                  <TextField
                    label="Received"
                    type="number"
                    size="small"
                    value={q.quantityReceived ?? ''}
                    onChange={(e) => handleReceiveChange(item.purchaseOrderItemId, 'quantityReceived', e.target.value)}
                  />
                  <TextField
                    label="Damaged"
                    type="number"
                    size="small"
                    value={q.quantityDamaged ?? ''}
                    onChange={(e) => handleReceiveChange(item.purchaseOrderItemId, 'quantityDamaged', e.target.value)}
                  />
                  <TextField
                    label="Rejected"
                    type="number"
                    size="small"
                    value={q.quantityRejected ?? ''}
                    onChange={(e) => handleReceiveChange(item.purchaseOrderItemId, 'quantityRejected', e.target.value)}
                  />
                </Box>
              </Box>
            );
          })}
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 1 }}>
          <Button onClick={() => setReceiveOrder(null)}>Cancel</Button>
          <Button variant="contained" onClick={handleConfirmReceive} disabled={saving}>
            {saving ? <CircularProgress size={20} color="inherit" /> : 'Confirm Receiving'}
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
}

export default PurchaseOrders;