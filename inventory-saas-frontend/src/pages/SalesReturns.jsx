import { useState, useEffect } from 'react';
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
import { Add, KeyboardArrowDown, KeyboardArrowUp, CheckCircle, Cancel } from '@mui/icons-material';
import { motion } from 'framer-motion';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import {
  getSalesReturns,
  createSalesReturn,
  updateSalesReturnStatus,
  getSalesOrders,
  getSalesOrderById,
} from '../api/salesApi.js';

const STATUS_COLORS = {
  Requested: 'warning',
  Approved: 'success',
  Rejected: 'error',
};

const REASONS = ['Damaged', 'Wrong Product', 'Wrong Size', 'Customer Changed Mind', 'Defective'];

// Sirf wo orders jinse return possible hai (Draft/Cancelled se nahi ho sakta)
const RETURNABLE_STATUSES = ['Confirmed', 'Processing', 'Packed', 'Shipped', 'Delivered'];

function ReturnRow({ ret, onApprove, onReject }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <TableRow hover>
        <TableCell>
          <IconButton size="small" onClick={() => setExpanded(!expanded)}>
            {expanded ? <KeyboardArrowUp /> : <KeyboardArrowDown />}
          </IconButton>
        </TableCell>
        <TableCell>{ret.returnNumber}</TableCell>
        <TableCell>{ret.salesOrderNumber}</TableCell>
        <TableCell>{ret.customerName}</TableCell>
        <TableCell>{ret.warehouseName}</TableCell>
        <TableCell>
          <Chip label={ret.status} size="small" color={STATUS_COLORS[ret.status] || 'default'} />
        </TableCell>
        <TableCell>Rs. {ret.totalRefundAmount}</TableCell>
        <TableCell align="right">
          {ret.status === 'Requested' && (
            <>
              <Button size="small" color="success" startIcon={<CheckCircle />} onClick={() => onApprove(ret.salesReturnId)} sx={{ mr: 1 }}>
                Approve
              </Button>
              <Button size="small" color="error" startIcon={<Cancel />} onClick={() => onReject(ret.salesReturnId)}>
                Reject
              </Button>
            </>
          )}
        </TableCell>
      </TableRow>
      <TableRow>
        <TableCell colSpan={8} sx={{ py: 0, borderBottom: expanded ? undefined : 'none' }}>
          <Collapse in={expanded} timeout="auto" unmountOnExit>
            <Box sx={{ py: 2, pl: 6 }}>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>Items</Typography>
              {ret.items.map((item) => (
                <Typography key={item.salesReturnItemId} variant="body2">
                  {item.productName} — Qty: {item.quantity} — Reason: {item.reason} — Refund: Rs. {item.refundAmount}
                </Typography>
              ))}
            </Box>
          </Collapse>
        </TableCell>
      </TableRow>
    </>
  );
}

function SalesReturns() {
  const [returns, setReturns] = useState([]);
  const [salesOrders, setSalesOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [open, setOpen] = useState(false);
  const [salesOrderId, setSalesOrderId] = useState('');
  const [orderItems, setOrderItems] = useState([]); // us order ke asal items, quantity/reason inputs ke sath
  const [loadingOrder, setLoadingOrder] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [returnsRes, ordersRes] = await Promise.all([getSalesReturns(), getSalesOrders()]);
      setReturns(returnsRes.data);
      setSalesOrders(ordersRes.data.filter((o) => RETURNABLE_STATUSES.includes(o.status)));
    } catch (err) {
      setError('Failed to load sales returns.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleOpen = () => {
    setSalesOrderId('');
    setOrderItems([]);
    setError('');
    setOpen(true);
  };

  const handleSelectOrder = async (id) => {
    setSalesOrderId(id);
    setOrderItems([]);
    if (!id) return;

    setLoadingOrder(true);
    try {
      const res = await getSalesOrderById(id);
      setOrderItems(
        res.data.items.map((item) => ({
          productId: item.productId,
          productName: item.productName,
          maxQuantity: item.quantity,
          price: item.price,
          returnQuantity: '',
          reason: '',
        }))
      );
    } catch (err) {
      setError('Failed to load order items.');
    } finally {
      setLoadingOrder(false);
    }
  };

  const handleItemChange = (index, field, value) => {
    const updated = [...orderItems];
    updated[index][field] = value;
    setOrderItems(updated);
  };

  const handleSubmit = async () => {
    if (!salesOrderId) {
      setError('Select a sales order.');
      return;
    }

    const itemsToReturn = orderItems.filter((i) => i.returnQuantity && parseInt(i.returnQuantity) > 0);

    if (itemsToReturn.length === 0) {
      setError('Enter a return quantity for at least one product.');
      return;
    }

    const missingReason = itemsToReturn.find((i) => !i.reason);
    if (missingReason) {
      setError(`Select a reason for ${missingReason.productName}.`);
      return;
    }

    const overLimit = itemsToReturn.find((i) => parseInt(i.returnQuantity) > i.maxQuantity);
    if (overLimit) {
      setError(`Return quantity for ${overLimit.productName} can't exceed ordered quantity (${overLimit.maxQuantity}).`);
      return;
    }

    setSaving(true);
    setError('');
    try {
      await createSalesReturn({
        salesOrderId,
        items: itemsToReturn.map((i) => ({
          productId: i.productId,
          quantity: parseInt(i.returnQuantity),
          price: i.price,
          reason: i.reason,
        })),
      });
      setOpen(false);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data || 'Failed to create return.');
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async (id) => {
    try {
      await updateSalesReturnStatus(id, 'Approved');
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data || 'Failed to approve return.');
    }
  };

  const handleReject = async (id) => {
    if (!window.confirm('Reject this return?')) return;
    try {
      await updateSalesReturnStatus(id, 'Rejected');
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data || 'Failed to reject return.');
    }
  };

  return (
    <DashboardLayout>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" fontWeight={700}>Sales Returns</Typography>
            <Typography variant="body2" color="text.secondary">Handle customer returns from confirmed orders</Typography>
          </Box>
          <Button variant="contained" startIcon={<Add />} onClick={handleOpen}>
            New Return
          </Button>
        </Box>

        {error && !open && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

        <Paper elevation={0} sx={{ borderRadius: 3, overflow: 'hidden' }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell />
                  <TableCell>Return #</TableCell>
                  <TableCell>Sales Order</TableCell>
                  <TableCell>Customer</TableCell>
                  <TableCell>Warehouse</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Refund Amount</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={8} align="center" sx={{ py: 4 }}><CircularProgress size={28} /></TableCell></TableRow>
                ) : returns.length === 0 ? (
                  <TableRow><TableCell colSpan={8} align="center" sx={{ py: 4 }}><Typography color="text.secondary">No returns yet.</Typography></TableCell></TableRow>
                ) : (
                  returns.map((r) => (
                    <ReturnRow key={r.salesReturnId} ret={r} onApprove={handleApprove} onReject={handleReject} />
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      </motion.div>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="md">
        <DialogTitle>New Sales Return</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 2, mt: 1 }}>{error}</Alert>}

          <TextField
            fullWidth
            select
            label="Sales Order"
            value={salesOrderId}
            onChange={(e) => handleSelectOrder(e.target.value)}
            sx={{ mt: 1, mb: 3 }}
            helperText={salesOrders.length === 0 ? 'No confirmed orders available for return.' : ''}
          >
            {salesOrders.map((o) => (
              <MenuItem key={o.salesOrderId} value={o.salesOrderId}>
                {o.orderNumber} — {o.customerName} ({o.status})
              </MenuItem>
            ))}
          </TextField>

          {loadingOrder ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
              <CircularProgress size={28} />
            </Box>
          ) : orderItems.length > 0 ? (
            <>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Select items to return</Typography>
              {orderItems.map((item, index) => (
                <Box key={item.productId} sx={{ display: 'flex', gap: 2, mb: 2, alignItems: 'center' }}>
                  <Typography variant="body2" sx={{ flex: 2 }}>
                    {item.productName} <Typography component="span" variant="caption" color="text.secondary">(ordered: {item.maxQuantity})</Typography>
                  </Typography>
                  <TextField
                    label="Return Qty"
                    type="number"
                    size="small"
                    sx={{ width: 120 }}
                    value={item.returnQuantity}
                    onChange={(e) => handleItemChange(index, 'returnQuantity', e.target.value)}
                  />
                  <TextField
                    select
                    label="Reason"
                    size="small"
                    sx={{ width: 220 }}
                    value={item.reason}
                    onChange={(e) => handleItemChange(index, 'reason', e.target.value)}
                  >
                    {REASONS.map((r) => (
                      <MenuItem key={r} value={r}>{r}</MenuItem>
                    ))}
                  </TextField>
                </Box>
              ))}
            </>
          ) : null}
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 1 }}>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={saving || orderItems.length === 0}>
            {saving ? <CircularProgress size={20} color="inherit" /> : 'Create Return'}
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
}

export default SalesReturns;