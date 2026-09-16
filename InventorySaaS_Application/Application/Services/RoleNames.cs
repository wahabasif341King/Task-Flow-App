namespace InventorySaaS_Application.Application.Services
{
    // Roles table mein jo exact naam seed hain, wahi yahan use ho rahe hain
    public static class RoleNames
    {
        public const string SuperAdmin = "Super Admin";
        public const string CompanyAdmin = "Company Admin";
        public const string Manager = "Manager";
        public const string Salesperson = "Salesperson";
        public const string WarehouseStaff = "Warehouse Staff";
        public const string Accountant = "Accountant";

        // Ready-made combinations — [Authorize(Roles = ...)] mein seedha use hongi
        public const string ManagementOnly = CompanyAdmin + "," + Manager;
        public const string CatalogWriters = CompanyAdmin + "," + Manager;
        public const string SalesPurchaseWriters = CompanyAdmin + "," + Manager + "," + Salesperson;
        public const string WarehouseWriters = CompanyAdmin + "," + Manager + "," + WarehouseStaff;
        public const string FinanceWriters = CompanyAdmin + "," + Manager + "," + Accountant;
    }
}