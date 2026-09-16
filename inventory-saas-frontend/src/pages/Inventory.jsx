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
} from '@mui/material';
import { Tune, Edit, Delete } from '@mui/icons-material';
import { motion } from 'framer-motion';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import { getInventory, adjustStock, deleteInventory, getWarehouses } from '../api/inventoryApi.js';
import { getProducts } from '../api/catalogApi.js';

function Inventory() {
  const [inventory, setInventory] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedWarehouse, setSelectedWarehouse] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [open, setOpen] = useState(false);
  const [lockFields, setLockFields] = useState(false); // true jab kisi existing row se edit khula ho
  const [formData, setFormData] = useState({ productId: '', warehouseId: '', physicalQuantity: '', minimumStock: '', reason: '' });
  const [saving, setSaving] = useState(false);
  const user = useAuthStore((state) => state.user);
  const canWrite = canManage(user, 'warehouse');

  const loadAll = async (warehouseId) => {
    setLoading(true);
    try {
      const [invRes, whRes, prodRes] = await Promise.all([
        getInventory(warehouseId),
        getWarehouses(),
        getProducts(),
      ]);
      setInventory(invRes.data);
      setWarehouses(whRes.data);
      setProducts(prodRes.data);
    } catch (err) {
      setError('Failed to load inventory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleFilterChange = (e) => {
    const value = e.target.value;
    setSelectedWarehouse(value);
    loadAll(value || undefined);
  };

  // Naya (khali) stock record add karne ke liye — Add Stock button
  const handleOpenAdd = () => {
    setLockFields(false);
    setFormData({ productId: '', warehouseId: '', physicalQuantity: '', minimumStock: '', reason: '' });
    setError('');
    setOpen(true);
  };

  // Ek existing inventory row ka Edit icon click karne pe — product/warehouse pehle se fix
  const handleOpenEdit = (inv) => {
    setLockFields(true);
    setFormData({
      productId: inv.productId,
      warehouseId: inv.warehouseId,
      physicalQuantity: inv.quantityAvailable,
      minimumStock: inv.minimumStock ?? '',
      reason: '',
    });
    setError('');
    setOpen(true);
  };

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async () => {
    if (!formData.productId || !formData.warehouseId || formData.physicalQuantity === '') {
      setError('Product, Warehouse and Physical Quantity are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await adjustStock({
        productId: formData.productId,
        warehouseId: formData.warehouseId,
        physicalQuantity: parseInt(formData.physicalQuantity),
        minimumStock: formData.minimumStock === '' ? null : parseInt(formData.minimumStock),
        reason: formData.reason || null,
      });
      setOpen(false);
      loadAll(selectedWarehouse || undefined);
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data || 'Failed to adjust stock.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this stock record? This removes tracking for this product in this warehouse.')) return;
    try {
      await deleteInventory(id);
      loadAll(selectedWarehouse || undefined);
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data || 'Failed to delete stock record.');
    }
  };

  return (
    <DashboardLayout>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" fontWeight={700}>Inventory</Typography>
            <Typography variant="body2" color="text.secondary">Current stock across all warehouses</Typography>
          </Box>
          {canWrite && (
            <Button variant="contained" startIcon={<Tune />} onClick={handleOpenAdd}>
              Adjust Stock
            </Button>
          )}
        </Box>

        <TextField
          select
          size="small"
          label="Filter by Warehouse"
          value={selectedWarehouse}
          onChange={handleFilterChange}
          sx={{ mb: 3, minWidth: 260 }}
        >
          <MenuItem value="">All Warehouses</MenuItem>
          {warehouses.map((w) => (
            <MenuItem key={w.warehouseId} value={w.warehouseId}>{w.name}</MenuItem>
          ))}
        </TextField>

        {error && !open && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

        <Paper elevation={0} sx={{ borderRadius: 3, overflow: 'hidden' }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Product</TableCell>
                  <TableCell>SKU</TableCell>
                  <TableCell>Warehouse</TableCell>
                  <TableCell>Available</TableCell>
                  <TableCell>Reserved</TableCell>
                  <TableCell>Min. Stock</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4 }}><CircularProgress size={28} /></TableCell></TableRow>
                ) : inventory.length === 0 ? (
                  <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4 }}><Typography color="text.secondary">No stock records yet. Use "Adjust Stock" to add opening stock.</Typography></TableCell></TableRow>
                ) : (
                  inventory.map((inv) => (
                    <TableRow key={inv.inventoryId} hover>
                      <TableCell>{inv.productName}</TableCell>
                      <TableCell>{inv.productSKU}</TableCell>
                      <TableCell>{inv.warehouseName}</TableCell>
                      <TableCell>
                        {(() => {
                          const isLowStock = inv.minimumStock > 0 && inv.quantityAvailable <= inv.minimumStock;
                          return (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Chip
                                label={inv.quantityAvailable}
                                size="small"
                                color={inv.quantityAvailable === 0 ? 'error' : isLowStock ? 'warning' : 'success'}
                              />
                              {isLowStock && (
                                <Chip label="Low Stock" size="small" color="warning" variant="outlined" />
                              )}
                            </Box>
                          );
                        })()}
                      </TableCell>
                      <TableCell>{inv.quantityReserved}</TableCell>
                      <TableCell>{inv.minimumStock}</TableCell>
                      {canWrite && (
                        <>
                        <IconButton size="small" onClick={() => handleOpenEdit(inv)}>
                          <Edit fontSize="small" />
                        </IconButton>
                        <IconButton size="small" color="error" onClick={() => handleDelete(inv.inventoryId)}>
                            <Delete fontSize="small" />
                        </IconButton>
                        </>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      </motion.div>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>{lockFields ? 'Edit Stock' : 'Adjust Stock'}</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 2, mt: 1 }}>{error}</Alert>}

          <TextField
            fullWidth
            select
            label="Product"
            name="productId"
            value={formData.productId}
            onChange={handleChange}
            sx={{ mt: 1, mb: 3 }}
            disabled={lockFields}
          >
            {products.map((p) => (
              <MenuItem key={p.productId} value={p.productId}>{p.name} ({p.sku})</MenuItem>
            ))}
          </TextField>

          <TextField
            fullWidth
            select
            label="Warehouse"
            name="warehouseId"
            value={formData.warehouseId}
            onChange={handleChange}
            sx={{ mb: 3 }}
            disabled={lockFields}
          >
            {warehouses.map((w) => (
              <MenuItem key={w.warehouseId} value={w.warehouseId}>{w.name}</MenuItem>
            ))}
          </TextField>

          <TextField
            fullWidth
            label="Physical Quantity (actual counted stock)"
            name="physicalQuantity"
            type="number"
            value={formData.physicalQuantity}
            onChange={handleChange}
            sx={{ mb: 3 }}
          />
          <TextField
            fullWidth
            label="Minimum Stock (for this warehouse)"
            name="minimumStock"
            type="number"
            value={formData.minimumStock}
            onChange={handleChange}
            sx={{ mb: 3 }}
            helperText="Alert threshold — when stock in this warehouse falls to or below this"
          />
          <TextField
            fullWidth
            label="Reason (optional)"
            name="reason"
            value={formData.reason}
            onChange={handleChange}
            placeholder="e.g. Physical count, Damaged, Correction"
          />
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

export default Inventory;