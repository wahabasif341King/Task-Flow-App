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
  InputAdornment,
} from '@mui/material';
import { Add, Edit, Delete } from '@mui/icons-material';
import { motion } from 'framer-motion';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import { getCustomers, createCustomer, updateCustomer, deleteCustomer } from '../api/salesApi.js';

const emptyForm = {
  customerCode: '',
  name: '',
  companyName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  taxNumber: '',
  creditLimit: '',
  paymentTerms: '',
};

function Customers() {
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [open, setOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState(emptyForm);
    const [saving, setSaving] = useState(false);
    const user = useAuthStore((state) => state.user);
    const canWrite = canManage(user, 'salesPurchase');

    const loadCustomers = async () => {
        setLoading(true);
        try {
        const res = await getCustomers();
        setCustomers(res.data);
        } catch (err) {
        setError('Failed to load customers.');
        } finally {
        setLoading(false);
        }
    };

    useEffect(() => {
        loadCustomers();
    }, []);

    const handleOpenCreate = () => {
        setEditingId(null);
        setFormData(emptyForm);
        setError('');
        setOpen(true);
    };

    const handleOpenEdit = (c) => {
        setEditingId(c.customerId);
        setFormData({
        customerCode: c.customerCode || '',
        name: c.name || '',
        companyName: c.companyName || '',
        email: c.email || '',
        phone: c.phone || '',
        address: c.address || '',
        city: c.city || '',
        taxNumber: c.taxNumber || '',
        creditLimit: c.creditLimit ?? '',
        paymentTerms: c.paymentTerms || '',
        });
        setError('');
        setOpen(true);
    };

    const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

    const handleSubmit = async () => {
        if (!formData.customerCode.trim() || !formData.name.trim()) {
        setError('Customer code and name are required.');
        return;
        }
        setSaving(true);
        setError('');
        const payload = {
        customerCode: formData.customerCode,
        name: formData.name,
        companyName: formData.companyName || null,
        email: formData.email || null,
        phone: formData.phone || null,
        address: formData.address || null,
        city: formData.city || null,
        taxNumber: formData.taxNumber || null,
        creditLimit: parseFloat(formData.creditLimit) || 0,
        paymentTerms: formData.paymentTerms || null,
        };
        try {
        if (editingId) {
            await updateCustomer(editingId, payload);
        } else {
            await createCustomer(payload);
        }
        setOpen(false);
        loadCustomers();
        } catch (err) {
        setError(err.response?.data?.message || err.response?.data || 'Failed to save customer. Check if Customer Code is unique.');
        } finally {
        setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this customer?')) return;
        try {
        await deleteCustomer(id);
        loadCustomers();
        } catch (err) {
        setError('Failed to delete customer.');
        }
    };

    return (
        <DashboardLayout>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Box>
                <Typography variant="h4" fontWeight={700}>Customers</Typography>
                <Typography variant="body2" color="text.secondary">Manage your customer records</Typography>
            </Box>
            {canWrite && (
            <Button variant="contained" startIcon={<Add />} onClick={handleOpenCreate}>
                Add Customer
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
                    <TableCell>Phone</TableCell>
                    <TableCell>City</TableCell>
                    <TableCell>Credit Limit</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right">Actions</TableCell>
                    </TableRow>
                </TableHead>
                <TableBody>
                    {loading ? (
                    <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4 }}><CircularProgress size={28} /></TableCell></TableRow>
                    ) : customers.length === 0 ? (
                    <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4 }}><Typography color="text.secondary">No customers yet. Add your first one.</Typography></TableCell></TableRow>
                    ) : (
                    customers.map((c) => (
                        <TableRow key={c.customerId} hover>
                        <TableCell>{c.customerCode}</TableCell>
                        <TableCell>{c.name}</TableCell>
                        <TableCell>{c.phone || '—'}</TableCell>
                        <TableCell>{c.city || '—'}</TableCell>
                        <TableCell>Rs. {c.creditLimit}</TableCell>
                        <TableCell>
                            <Chip label={c.status} size="small" color={c.status === 'Active' ? 'success' : 'default'} />
                        </TableCell>
                        <TableCell align="right">
                        {canWrite && (
                            <>
                            <IconButton size="small" onClick={() => handleOpenEdit(c)}>
                                <Edit fontSize="small" />
                            </IconButton>
                            <IconButton size="small" color="error" onClick={() => handleDelete(c.customerId)}>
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
            <DialogTitle>{editingId ? 'Edit Customer' : 'Add Customer'}</DialogTitle>
            <DialogContent>
            {error && <Alert severity="error" sx={{ mb: 2, mt: 1 }}>{error}</Alert>}
            <Grid container spacing={2} sx={{ mt: 0.5 }}>
                <Grid item xs={12} sm={4}>
                <TextField fullWidth label="Customer Code" name="customerCode" value={formData.customerCode} onChange={handleChange} required />
                </Grid>
                <Grid item xs={12} sm={8}>
                <TextField fullWidth label="Name" name="name" value={formData.name} onChange={handleChange} required />
                </Grid>

                <Grid item xs={12} sm={6}>
                <TextField fullWidth label="Company Name (optional)" name="companyName" value={formData.companyName} onChange={handleChange} />
                </Grid>
                <Grid item xs={12} sm={6}>
                <TextField fullWidth label="Email" name="email" type="email" value={formData.email} onChange={handleChange} />
                </Grid>

                <Grid item xs={12} sm={6}>
                <TextField fullWidth label="Phone" name="phone" value={formData.phone} onChange={handleChange} />
                </Grid>
                <Grid item xs={12} sm={6}>
                <TextField fullWidth label="City" name="city" value={formData.city} onChange={handleChange} />
                </Grid>

                <Grid item xs={12}>
                <TextField fullWidth label="Address" name="address" value={formData.address} onChange={handleChange} />
                </Grid>

                <Grid item xs={12} sm={4}>
                <TextField fullWidth label="Tax Number (optional)" name="taxNumber" value={formData.taxNumber} onChange={handleChange} />
                </Grid>
                <Grid item xs={12} sm={4}>
                <TextField
                    fullWidth
                    label="Credit Limit"
                    name="creditLimit"
                    type="number"
                    value={formData.creditLimit}
                    onChange={handleChange}
                    InputProps={{ startAdornment: <InputAdornment position="start">Rs.</InputAdornment> }}
                />
                </Grid>
                <Grid item xs={12} sm={4}>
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

export default Customers;