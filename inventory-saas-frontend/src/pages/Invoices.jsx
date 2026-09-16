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
  Alert,
  CircularProgress,
} from '@mui/material';
import { Add } from '@mui/icons-material';
import { motion } from 'framer-motion';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import { getInvoices, createInvoiceFromSalesOrder } from '../api/financeApi.js';
import { getSalesOrders } from '../api/salesApi.js';

const STATUS_COLORS = {
  Unpaid: 'error',
  PartiallyPaid: 'warning',
  Paid: 'success',
  Overdue: 'error',
};

function Invoices() {
  const [invoices, setInvoices] = useState([]);
  const [salesOrders, setSalesOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [open, setOpen] = useState(false);
  const [salesOrderId, setSalesOrderId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [saving, setSaving] = useState(false);
  const user = useAuthStore((state) => state.user);
  const canWrite = canManage(user, 'finance');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [invoicesRes, ordersRes] = await Promise.all([getInvoices(), getSalesOrders()]);
      setInvoices(invoicesRes.data);
      setSalesOrders(ordersRes.data);
    } catch (err) {
      setError('Failed to load invoices.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // Sirf wo orders dikhao jinka abhi tak invoice nahi bana
  const invoicedOrderIds = new Set(invoices.map((i) => i.salesOrderId));
  const availableOrders = salesOrders.filter((o) => !invoicedOrderIds.has(o.salesOrderId));

  const handleOpen = () => {
    setSalesOrderId('');
    setDueDate('');
    setError('');
    setOpen(true);
  };

  const handleSubmit = async () => {
    if (!salesOrderId) {
      setError('Select a sales order.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await createInvoiceFromSalesOrder({
        salesOrderId,
        dueDate: dueDate || null,
      });
      setOpen(false);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data || 'Failed to generate invoice.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" fontWeight={700}>Invoices</Typography>
            <Typography variant="body2" color="text.secondary">Generate and track customer invoices</Typography>
          </Box>
          {canWrite && (
            <Button variant="contained" startIcon={<Add />} onClick={handleOpen}>
              Generate Invoice
            </Button>
          )}
        </Box>

        {error && !open && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

        <Paper elevation={0} sx={{ borderRadius: 3, overflow: 'hidden' }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Invoice #</TableCell>
                  <TableCell>Sales Order</TableCell>
                  <TableCell>Customer</TableCell>
                  <TableCell>Grand Total</TableCell>
                  <TableCell>Paid</TableCell>
                  <TableCell>Remaining</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4 }}><CircularProgress size={28} /></TableCell></TableRow>
                ) : invoices.length === 0 ? (
                  <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4 }}><Typography color="text.secondary">No invoices yet.</Typography></TableCell></TableRow>
                ) : (
                  invoices.map((inv) => (
                    <TableRow key={inv.invoiceId} hover>
                      <TableCell>{inv.invoiceNumber}</TableCell>
                      <TableCell>{inv.salesOrderNumber || '—'}</TableCell>
                      <TableCell>{inv.customerName}</TableCell>
                      <TableCell>Rs. {inv.grandTotal}</TableCell>
                      <TableCell>Rs. {inv.paidAmount}</TableCell>
                      <TableCell>Rs. {inv.remainingAmount}</TableCell>
                      <TableCell>
                        <Chip label={inv.status} size="small" color={STATUS_COLORS[inv.status] || 'default'} />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      </motion.div>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Generate Invoice</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 2, mt: 1 }}>{error}</Alert>}
          <TextField
            fullWidth
            select
            label="Sales Order"
            value={salesOrderId}
            onChange={(e) => setSalesOrderId(e.target.value)}
            sx={{ mt: 1, mb: 3 }}
            helperText={availableOrders.length === 0 ? 'All sales orders already have invoices.' : ''}
          >
            {availableOrders.map((o) => (
              <MenuItem key={o.salesOrderId} value={o.salesOrderId}>
                {o.orderNumber} — {o.customerName} (Rs. {o.grandTotal})
              </MenuItem>
            ))}
          </TextField>
          <TextField
            fullWidth
            label="Due Date (optional)"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            InputLabelProps={{ shrink: true }}
          />
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 1 }}>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={saving}>
            {saving ? <CircularProgress size={20} color="inherit" /> : 'Generate'}
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
}

export default Invoices;