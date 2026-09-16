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
  ToggleButtonGroup,
  ToggleButton,
  Alert,
  CircularProgress,
} from '@mui/material';
import { Add } from '@mui/icons-material';
import { motion } from 'framer-motion';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import { getPayments, createPayment, getInvoices } from '../api/financeApi.js';
import { getSuppliers } from '../api/salesApi.js';

const METHODS = ['Cash', 'Bank', 'Card', 'Online', 'Other'];

function Payments() {
  const [payments, setPayments] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [open, setOpen] = useState(false);
  const [type, setType] = useState('customer'); // 'customer' | 'supplier'
  const [invoiceId, setInvoiceId] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [saving, setSaving] = useState(false);
  const user = useAuthStore((state) => state.user);
  const canWrite = canManage(user, 'finance');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [paymentsRes, invoicesRes, suppliersRes] = await Promise.all([
        getPayments(),
        getInvoices(),
        getSuppliers(),
      ]);
      setPayments(paymentsRes.data);
      setInvoices(invoicesRes.data.filter((i) => i.status !== 'Paid')); // sirf unpaid/partial invoices
      setSuppliers(suppliersRes.data);
    } catch (err) {
      setError('Failed to load payments.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleOpen = () => {
    setType('customer');
    setInvoiceId('');
    setSupplierId('');
    setAmount('');
    setPaymentMethod('Cash');
    setReferenceNumber('');
    setError('');
    setOpen(true);
  };

  const handleSubmit = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      setError('Enter a valid amount.');
      return;
    }
    if (type === 'customer' && !invoiceId) {
      setError('Select an invoice.');
      return;
    }
    if (type === 'supplier' && !supplierId) {
      setError('Select a supplier.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const selectedInvoice = invoices.find((i) => i.invoiceId === invoiceId);
      await createPayment({
        invoiceId: type === 'customer' ? invoiceId : null,
        customerId: type === 'customer' ? selectedInvoice?.customerId : null,
        supplierId: type === 'supplier' ? supplierId : null,
        amount: parseFloat(amount),
        paymentMethod,
        referenceNumber: referenceNumber || null,
      });
      setOpen(false);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data || 'Failed to record payment.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" fontWeight={700}>Payments</Typography>
            <Typography variant="body2" color="text.secondary">Track customer and supplier payments</Typography>
          </Box>
          {canWrite && (
            <Button variant="contained" startIcon={<Add />} onClick={handleOpen}>
              Record Payment
            </Button>
          )}
        </Box>

        {error && !open && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

        <Paper elevation={0} sx={{ borderRadius: 3, overflow: 'hidden' }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Type</TableCell>
                  <TableCell>Reference</TableCell>
                  <TableCell>Amount</TableCell>
                  <TableCell>Method</TableCell>
                  <TableCell>Date</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={5} align="center" sx={{ py: 4 }}><CircularProgress size={28} /></TableCell></TableRow>
                ) : payments.length === 0 ? (
                  <TableRow><TableCell colSpan={5} align="center" sx={{ py: 4 }}><Typography color="text.secondary">No payments recorded yet.</Typography></TableCell></TableRow>
                ) : (
                  payments.map((p) => (
                    <TableRow key={p.paymentId} hover>
                      <TableCell>
                        <Chip
                          label={p.supplierId ? 'To Supplier' : 'From Customer'}
                          size="small"
                          color={p.supplierId ? 'warning' : 'success'}
                        />
                      </TableCell>
                      <TableCell>{p.invoiceNumber || p.supplierName || p.customerName || '—'}</TableCell>
                      <TableCell>Rs. {p.amount}</TableCell>
                      <TableCell>{p.paymentMethod}</TableCell>
                      <TableCell>{new Date(p.paymentDate).toLocaleDateString()}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      </motion.div>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Record Payment</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 2, mt: 1 }}>{error}</Alert>}

          <ToggleButtonGroup
            fullWidth
            exclusive
            value={type}
            onChange={(e, val) => val && setType(val)}
            sx={{ mt: 1, mb: 3 }}
          >
            <ToggleButton value="customer">From Customer</ToggleButton>
            <ToggleButton value="supplier">To Supplier</ToggleButton>
          </ToggleButtonGroup>

          {type === 'customer' ? (
            <TextField
              fullWidth
              select
              label="Invoice"
              value={invoiceId}
              onChange={(e) => setInvoiceId(e.target.value)}
              sx={{ mb: 3 }}
              helperText={invoices.length === 0 ? 'No unpaid invoices available.' : ''}
            >
              {invoices.map((i) => (
                <MenuItem key={i.invoiceId} value={i.invoiceId}>
                  {i.invoiceNumber} — {i.customerName} (Remaining: Rs. {i.remainingAmount})
                </MenuItem>
              ))}
            </TextField>
          ) : (
            <TextField
              fullWidth
              select
              label="Supplier"
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              sx={{ mb: 3 }}
            >
              {suppliers.map((s) => (
                <MenuItem key={s.supplierId} value={s.supplierId}>{s.name}</MenuItem>
              ))}
            </TextField>
          )}

          <TextField
            fullWidth
            label="Amount"
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            sx={{ mb: 3 }}
          />

          <TextField
            fullWidth
            select
            label="Payment Method"
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            sx={{ mb: 3 }}
          >
            {METHODS.map((m) => (
              <MenuItem key={m} value={m}>{m}</MenuItem>
            ))}
          </TextField>

          <TextField
            fullWidth
            label="Reference Number (optional)"
            value={referenceNumber}
            onChange={(e) => setReferenceNumber(e.target.value)}
            placeholder="Bank transaction ID, cheque no, etc."
          />
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 1 }}>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={saving}>
            {saving ? <CircularProgress size={20} color="inherit" /> : 'Save Payment'}
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
}

export default Payments;