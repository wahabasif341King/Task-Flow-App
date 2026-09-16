import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
  IconButton,
  Alert,
  CircularProgress,
  Avatar,
} from '@mui/material';
import { Edit, Delete, Login as LoginIcon, Business } from '@mui/icons-material';
import { motion } from 'framer-motion';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import useAuthStore from '../store/authStore.js';
import {
  getOrganizations,
  updateOrganization,
  deleteOrganization,
  impersonateOrganization,
} from '../api/superAdminApi.js';

function OrganizationsAdmin() {
  const navigate = useNavigate();
  const startImpersonation = useAuthStore((state) => state.startImpersonation);

  const [organizations, setOrganizations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editOrg, setEditOrg] = useState(null);
  const [formData, setFormData] = useState({ name: '', currency: '' });
  const [saving, setSaving] = useState(false);

  const loadOrganizations = async () => {
    setLoading(true);
    try {
      const res = await getOrganizations();
      setOrganizations(res.data);
    } catch (err) {
      setError('Failed to load organizations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrganizations();
  }, []);

  const handleOpenEdit = (org) => {
    setEditOrg(org);
    setFormData({ name: org.name, currency: org.currency });
    setError('');
  };

  const handleSaveEdit = async () => {
    if (!formData.name.trim()) {
      setError('Name is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await updateOrganization(editOrg.organizationId, formData);
      setEditOrg(null);
      loadOrganizations();
    } catch (err) {
      setError('Failed to update organization.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Deactivate this organization? Its users will no longer be able to log in.')) return;
    try {
      await deleteOrganization(id);
      loadOrganizations();
    } catch (err) {
      setError('Failed to delete organization.');
    }
  };

  const handleAccess = async (org) => {
    try {
      const res = await impersonateOrganization(org.organizationId);
      const { accessToken, organizationName } = res.data;

      // Impersonated user ka data humein token se nahi milta (sirf token milta hai),
      // is liye ek minimal user object bana dete hain — Dashboard fullName use karta hai
      startImpersonation(accessToken, {
        fullName: org.companyAdminName || 'Admin',
        email: org.companyAdminEmail,
        roles: ['Company Admin'],
        organizationName,
      });

      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data || 'Failed to access this organization.');
    }
  };

  return (
    <DashboardLayout>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
        <Typography variant="h4" fontWeight={700} gutterBottom>
          Organizations
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
          All businesses registered on the platform
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

        <Paper elevation={0} sx={{ borderRadius: 3, overflow: 'hidden' }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Organization</TableCell>
                  <TableCell>Company Admin</TableCell>
                  <TableCell>Total Users</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={5} align="center" sx={{ py: 4 }}><CircularProgress size={28} /></TableCell></TableRow>
                ) : organizations.length === 0 ? (
                  <TableRow><TableCell colSpan={5} align="center" sx={{ py: 4 }}><Typography color="text.secondary">No organizations registered yet.</Typography></TableCell></TableRow>
                ) : (
                  organizations.map((org) => (
                    <TableRow key={org.organizationId} hover>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <Avatar sx={{ bgcolor: 'primary.main', width: 32, height: 32 }}>
                            <Business fontSize="small" />
                          </Avatar>
                          {org.name}
                        </Box>
                      </TableCell>
                      <TableCell>
                        {org.companyAdminName || '—'}
                        {org.companyAdminEmail && (
                          <Typography variant="caption" display="block" color="text.secondary">
                            {org.companyAdminEmail}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>{org.totalUsers}</TableCell>
                      <TableCell>
                        <Chip label={org.status} size="small" color={org.status === 'Active' ? 'success' : 'default'} />
                      </TableCell>
                      <TableCell align="right">
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<LoginIcon />}
                          onClick={() => handleAccess(org)}
                          disabled={!org.companyAdminEmail}
                          sx={{ mr: 1 }}
                        >
                          Access
                        </Button>
                        <IconButton size="small" onClick={() => handleOpenEdit(org)}>
                          <Edit fontSize="small" />
                        </IconButton>
                        <IconButton size="small" color="error" onClick={() => handleDelete(org.organizationId)}>
                          <Delete fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      </motion.div>

      <Dialog open={Boolean(editOrg)} onClose={() => setEditOrg(null)} fullWidth maxWidth="sm">
        <DialogTitle>Edit Organization</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 2, mt: 1 }}>{error}</Alert>}
          <TextField
            fullWidth
            label="Organization Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            sx={{ mt: 1, mb: 3 }}
          />
          <TextField
            fullWidth
            label="Currency"
            value={formData.currency}
            onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
          />
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 1 }}>
          <Button onClick={() => setEditOrg(null)}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveEdit} disabled={saving}>
            {saving ? <CircularProgress size={20} color="inherit" /> : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
}

export default OrganizationsAdmin;