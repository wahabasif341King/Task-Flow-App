using System;
using System.Collections.Generic;

namespace InventorySaaS_Application.Domain.Entities
{
    public class SalesReturn
    {
        public Guid SalesReturnId { get; set; } = Guid.NewGuid();
        public Guid TenantId { get; set; }
        public string ReturnNumber { get; set; } = string.Empty;
        public Guid SalesOrderId { get; set; }
        public Guid CustomerId { get; set; }
        public Guid WarehouseId { get; set; }
        public DateTime ReturnDate { get; set; } = DateTime.UtcNow;

        // Requested -> Approved (stock restore) ya Rejected (koi stock change nahi)
        public string Status { get; set; } = "Requested";

        public decimal TotalRefundAmount { get; set; }
        public Guid CreatedByUserId { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public SalesOrder SalesOrder { get; set; } = null!;
        public Customer Customer { get; set; } = null!;
        public Warehouse Warehouse { get; set; } = null!;
        public ICollection<SalesReturnItem> Items { get; set; } = new List<SalesReturnItem>();
    }
}