// Roles jo backend Roles table mein seed hain, unhi naamon se match hote hain
export const ROLES = {
  SUPER_ADMIN: 'Super Admin',
  COMPANY_ADMIN: 'Company Admin',
  MANAGER: 'Manager',
  SALESPERSON: 'Salesperson',
  WAREHOUSE_STAFF: 'Warehouse Staff',
  ACCOUNTANT: 'Accountant',
};

const MANAGEMENT = [ROLES.COMPANY_ADMIN, ROLES.MANAGER];

// Har module ke liye — kaun likh (create/edit/delete) sakta hai
const WRITE_PERMISSIONS = {
  catalog: MANAGEMENT, // Category, Brand, Tax, Product, Variant
  salesPurchase: [...MANAGEMENT, ROLES.SALESPERSON], // Customer, Supplier, SalesOrder, PurchaseOrder
  warehouse: [...MANAGEMENT, ROLES.WAREHOUSE_STAFF], // Warehouse, Inventory, StockTransfer
  finance: [...MANAGEMENT, ROLES.ACCOUNTANT], // Invoice, Payment
};

// Har module — kaun dekh (page access) sakta hai. Jo role manage nahi kar
// sakta, usay wo page dikhega hi nahi (sirf UI/sidebar level — API abhi bhi
// sab roles ke liye open hai, kyunke Sales Order jaisi forms ko Product/
// Warehouse ka data chahiye hota hai chahe wo page khud na dikh rahi ho).
const VIEW_PERMISSIONS = {
  catalog: MANAGEMENT,
  salesPurchase: [...MANAGEMENT, ROLES.SALESPERSON],
  warehouse: [...MANAGEMENT, ROLES.WAREHOUSE_STAFF],
  finance: [...MANAGEMENT, ROLES.ACCOUNTANT],
  auditLog: MANAGEMENT,
};

export function canView(user, module, isImpersonating = false) {
  // Impersonation ke doraan Super Admin ko us Company Admin jaisa full access do
  if (isSuperAdmin(user) && isImpersonating) return true;
  const role = getUserRole(user);
  if (!role) return false;
  return VIEW_PERMISSIONS[module]?.includes(role) ?? false;
}

// user.roles ek array hoti hai (backend se), pehla role le lete hain
function getUserRole(user) {
  return user?.roles?.[0] || null;
}

export function canManage(user, module) {
  const role = getUserRole(user);
  if (!role) return false;
  if (role === ROLES.SUPER_ADMIN) return true; // Super Admin sab kuch manage kar sakta hai
  return WRITE_PERMISSIONS[module]?.includes(role) ?? false;
}

export function isManagement(user) {
  const role = getUserRole(user);
  return MANAGEMENT.includes(role);
}

export function isSuperAdmin(user) {
  return getUserRole(user) === ROLES.SUPER_ADMIN;
}

// Har role ka apna "ghar" — login/redirect ke baad kahan bhejna hai,
// taake koi bhi role kabhi aisi jagah redirect na ho jahan usay khud
// bhi access nahi (warna infinite redirect loop ban jata hai)
export function getDefaultRoute(user, isImpersonating = false) {
  if (isSuperAdmin(user) && !isImpersonating) return '/admin/organizations';
  if (isManagement(user) || (isSuperAdmin(user) && isImpersonating)) return '/dashboard';
  if (canView(user, 'salesPurchase')) return '/customers';
  if (canView(user, 'warehouse')) return '/warehouses';
  if (canView(user, 'finance')) return '/invoices';
  return '/login';
}
