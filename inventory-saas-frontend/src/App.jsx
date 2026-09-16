import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Team from './pages/Team.jsx';
import Categories from './pages/Categories.jsx';
import Brands from './pages/Brands.jsx';
import Taxes from './pages/Taxes.jsx';
import Products from './pages/Products.jsx';
import Warehouses from './pages/Warehouses.jsx';
import Inventory from './pages/Inventory.jsx';
import StockTransfers from './pages/StockTransfers.jsx';
import Customers from './pages/Customers.jsx';
import Suppliers from './pages/Suppliers.jsx';
import SalesOrders from './pages/SalesOrders.jsx';
import PurchaseOrders from './pages/PurchaseOrders.jsx';
import Invoices from './pages/Invoices.jsx';
import Payments from './pages/Payments.jsx';
import AuditLogs from './pages/AuditLogs.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import ManagementRoute from './components/ManagementRoute.jsx';
import ModuleRoute from './components/ModuleRoute.jsx';
import SuperAdminRoute from './components/SuperAdminRoute.jsx';
import OrganizationsAdmin from './pages/OrganizationsAdmin.jsx';
import SalesReturns from './pages/SalesReturns.jsx';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route path="/admin/organizations" element={<SuperAdminRoute><OrganizationsAdmin /></SuperAdminRoute>} />
      <Route path="/dashboard" element={<ManagementRoute><Dashboard /></ManagementRoute>} />
      <Route path="/team" element={<ManagementRoute><Team /></ManagementRoute>} />
      {/* <Route path="/categories" element={<ProtectedRoute><Categories /></ProtectedRoute>} />
      <Route path="/brands" element={<ProtectedRoute><Brands /></ProtectedRoute>} />
      <Route path="/taxes" element={<ProtectedRoute><Taxes /></ProtectedRoute>} /> */}
      <Route path="/products" element={<ModuleRoute module="catalog"><Products /></ModuleRoute>} />
      <Route path="/categories" element={<ModuleRoute module="catalog"><Categories /></ModuleRoute>} />
      <Route path="/brands" element={<ModuleRoute module="catalog"><Brands /></ModuleRoute>} />
      <Route path="/taxes" element={<ModuleRoute module="catalog"><Taxes /></ModuleRoute>} />

      <Route path="/warehouses" element={<ModuleRoute module="warehouse"><Warehouses /></ModuleRoute>} />
      <Route path="/inventory" element={<ModuleRoute module="warehouse"><Inventory /></ModuleRoute>} />
      <Route path="/stock-transfers" element={<ModuleRoute module="warehouse"><StockTransfers /></ModuleRoute>} />

      <Route path="/customers" element={<ModuleRoute module="salesPurchase"><Customers /></ModuleRoute>} />
      <Route path="/suppliers" element={<ModuleRoute module="salesPurchase"><Suppliers /></ModuleRoute>} />
      <Route path="/sales-orders" element={<ModuleRoute module="salesPurchase"><SalesOrders /></ModuleRoute>} />
      <Route path="/sales-returns" element={<ModuleRoute module="salesPurchase"><SalesReturns /></ModuleRoute>} />
      <Route path="/purchase-orders" element={<ModuleRoute module="salesPurchase"><PurchaseOrders /></ModuleRoute>} />

      <Route path="/invoices" element={<ModuleRoute module="finance"><Invoices /></ModuleRoute>} />
      <Route path="/payments" element={<ModuleRoute module="finance"><Payments /></ModuleRoute>} />

      <Route path="/audit-logs" element={<ModuleRoute module="auditLog"><AuditLogs /></ModuleRoute>} />
    </Routes>
  );
}

export default App;