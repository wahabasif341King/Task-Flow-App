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
  Grid,
  IconButton,
  Alert,
  CircularProgress,
} from '@mui/material';
import { Add, Edit, Delete } from '@mui/icons-material';
import { motion } from 'framer-motion';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import { getSuppliers, createSupplier, updateSupplier, deleteSupplier } from '../api/salesApi.js';

const emptyForm = {
  supplierCode: '',
  name: '',
  contactPerson: '',
  email: '',
  phone: '',
  address: '',
  taxNumber: '',
  paymentTerms: '',
};

function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const user = useAuthStore((state) => state.user);
  const canWrite = canManage(user, 'salesPurchase');

  const loadSuppliers = async () => {
    setLoading(true);
    try {
      const res = await getSuppliers();
      setSuppliers(res.data);
    } catch (err) {
      setError('Failed to load suppliers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSuppliers();
  }, []);

  const handleOpenCreate = () => {
    setEditingId(null);
    setFormData(emptyForm);
    setError('');
    setOpen(true);
  };

  const handleOpenEdit = (s) => {
    setEditingId(s.supplierId);
    setFormData({
      supplierCode: s.supplierCode || '',
      name: s.name || '',
      contactPerson: s.contactPerson || '',
      email: s.email || '',
      phone: s.phone || '',
      address: s.address || '',
      taxNumber: s.taxNumber || '',
      paymentTerms: s.paymentTerms || '',
    });
    setError('');
    setOpen(true);
  };

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async () => {
    if (!formData.supplierCode.trim() || !formData.name.trim()) {
      setError('Supplier code and name are required.');
      return;
    }
    setSaving(true);
    setError('');
    const payload = {
      supplierCode: formData.supplierCode,
      name: formData.name,
      contactPerson: formData.contactPerson || null,
      email: formData.email || null,
      phone: formData.phone || null,
      address: formData.address || null,
      taxNumber: formData.taxNumber || null,
      paymentTerms: formData.paymentTerms || null,
    };
    try {
      if (editingId) {
        await updateSupplier(editingId, payload);
      } else {
        await createSupplier(payload);
      }
      setOpen(false);
      loadSuppliers();
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data || 'Failed to save supplier. Check if Supplier Code is unique.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this supplier?')) return;
    try {
      await deleteSupplier(id);
      loadSuppliers();
    } catch (err) {
      setError('Failed to delete supplier.');
    }
  };

  return (
    <DashboardLayout>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" fontWeight={700}>Suppliers</Typography>
            <Typography variant="body2" color="text.secondary">Manage your supplier records</Typography>
          </Box>
        {canWrite && (
        <Button variant="contained" startIcon={<Add />} onClick={handleOpenCreate}>
            Add Supplier
        </Button>
        )}
        </Box>

        {error && !open && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

        <Paper elevation={0} sx={{ borderRadius: 3, overflow: 'hidden' }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Code</TableCell>
                  <TableCell>Name</TableCell>
                  <TableCell>Contact Person</TableCell>
                  <TableCell>Phone</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4 }}><CircularProgress size={28} /></TableCell></TableRow>
                ) : suppliers.length === 0 ? (
                  <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4 }}><Typography color="text.secondary">No suppliers yet. Add your first one.</Typography></TableCell></TableRow>
                ) : (
                  suppliers.map((s) => (
                    <TableRow key={s.supplierId} hover>
                      <TableCell>{s.supplierCode}</TableCell>
                      <TableCell>{s.name}</TableCell>
                      <TableCell>{s.contactPerson || '—'}</TableCell>
                      <TableCell>{s.phone || '—'}</TableCell>
                      <TableCell>
                        <Chip label={s.status} size="small" color={s.status === 'Active' ? 'success' : 'default'} />
                      </TableCell>
                      <TableCell align="right">
                        {canWrite && (
                            <>
                            <IconButton size="small" onClick={() => handleOpenEdit(s)}>
                                <Edit fontSize="small" />
                            </IconButton>
                            <IconButton size="small" color="error" onClick={() => handleDelete(s.supplierId)}>
                                <Delete fontSize="small" />
                            </IconButton>
                            </>
                        )}
                        </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      </motion.div>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="md">
        <DialogTitle>{editingId ? 'Edit Supplier' : 'Add Supplier'}</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 2, mt: 1 }}>{error}</Alert>}
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid item xs={12} sm={4}>
              <TextField fullWidth label="Supplier Code" name="supplierCode" value={formData.supplierCode} onChange={handleChange} required />
            </Grid>
            <Grid item xs={12} sm={8}>
              <TextField fullWidth label="Name" name="name" value={formData.name} onChange={handleChange} required />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField fullWidth label="Contact Person (optional)" name="contactPerson" value={formData.contactPerson} onChange={handleChange} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth label="Email" name="email" type="email" value={formData.email} onChange={handleChange} />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField fullWidth label="Phone" name="phone" value={formData.phone} onChange={handleChange} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth label="Tax Number (optional)" name="taxNumber" value={formData.taxNumber} onChange={handleChange} />
            </Grid>

            <Grid item xs={12}>
              <TextField fullWidth label="Address" name="address" value={formData.address} onChange={handleChange} />
            </Grid>

            <Grid item xs={12}>
              <TextField fullWidth label="Payment Terms" name="paymentTerms" value={formData.paymentTerms} onChange={handleChange} placeholder="e.g. Net 30" />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 1 }}>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={saving}>
            {saving ? <CircularProgress size={20} color="inherit" /> : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
}

export default Suppliers;