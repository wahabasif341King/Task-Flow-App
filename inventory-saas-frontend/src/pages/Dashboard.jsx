import { useState, useEffect } from 'react';
import { Box, Grid, Paper, Typography, Avatar, CircularProgress } from '@mui/material';
import {
  Inventory2,
  ShoppingCart,
  Warning,
  TrendingUp,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import useAuthStore from '../store/authStore.js';
import { getProducts } from '../api/catalogApi.js';
import { getInventory } from '../api/inventoryApi.js';
import { getSalesOrders } from '../api/salesApi.js';

function StatCard({ icon, color, value, label, index }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.1 }}
    >
      <Paper
        elevation={0}
        sx={{
          p: 3,
          borderRadius: 3,
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          transition: 'transform 0.2s ease',
          '&:hover': { transform: 'translateY(-4px)' },
        }}
      >
        <Avatar sx={{ bgcolor: `${color}22`, color: color, width: 52, height: 52 }}>
          {icon}
        </Avatar>
        <Box>
          <Typography variant="h5" fontWeight={700}>{value}</Typography>
          <Typography variant="body2" color="text.secondary">{label}</Typography>
        </Box>
      </Paper>
    </motion.div>
  );
}

function isToday(dateString) {
  const d = new Date(dateString);
  const today = new Date();
  return (
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate()
  );
}

function Dashboard() {
  const user = useAuthStore((state) => state.user);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalProducts: 0,
    ordersToday: 0,
    lowStockItems: 0,
    salesToday: 0,
  });

  useEffect(() => {
    const loadStats = async () => {
      setLoading(true);
      try {
        const [productsRes, inventoryRes, ordersRes] = await Promise.all([
          getProducts(),
          getInventory(),
          getSalesOrders(),
        ]);

        const products = productsRes.data;
        const inventory = inventoryRes.data;
        const orders = ordersRes.data;

        // Total Products
        const totalProducts = products.length;

        // Orders Today + Sales Today (Cancelled orders exclude karte hain)
        const todaysOrders = orders.filter((o) => isToday(o.orderDate) && o.status !== 'Cancelled');
        const ordersToday = todaysOrders.length;
        const salesToday = todaysOrders.reduce((sum, o) => sum + o.grandTotal, 0);

        // Low Stock Items — har product ka total available stock (saare warehouses mila kar)
        // uski MinimumStock se kam ho to wo "low stock" hai
        const availableByProduct = {};
        inventory.forEach((inv) => {
          availableByProduct[inv.productId] = (availableByProduct[inv.productId] || 0) + inv.quantityAvailable;
        });

        const lowStockItems = inventory.filter((inv) =>
          inv.minimumStock > 0 && inv.quantityAvailable <= inv.minimumStock
        ).length;

        setStats({ totalProducts, ordersToday, lowStockItems, salesToday });
      } catch (err) {
        // Chup chaap fail ho jaye to bhi dashboard crash na ho, sirf 0s dikhein
      } finally {
        setLoading(false);
      }
    };

    loadStats();
  }, []);

  const statCards = [
    { icon: <Inventory2 />, color: '#6366F1', value: stats.totalProducts, label: 'Total Products' },
    { icon: <ShoppingCart />, color: '#EC4899', value: stats.ordersToday, label: 'Orders Today' },
    { icon: <Warning />, color: '#F59E0B', value: stats.lowStockItems, label: 'Low Stock Items' },
    { icon: <TrendingUp />, color: '#10B981', value: `Rs. ${stats.salesToday.toLocaleString()}`, label: 'Sales Today' },
  ];

  return (
    <DashboardLayout>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
        <Typography variant="h4" fontWeight={700} gutterBottom>
          Welcome back, {user?.fullName?.split(' ')[0] || 'there'} 👋
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
          Here's what's happening with your business today.
        </Typography>

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress />
          </Box>
        ) : (
          <Grid container spacing={3}>
            {statCards.map((stat, index) => (
              <Grid item xs={12} sm={6} md={3} key={stat.label}>
                <StatCard {...stat} index={index} />
              </Grid>
            ))}
          </Grid>
        )}
      </motion.div>
    </DashboardLayout>
  );
}

export default Dashboard;