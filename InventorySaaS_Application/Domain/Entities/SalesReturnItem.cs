using System;

namespace InventorySaaS_Application.Domain.Entities
{
    public class SalesReturnItem
    {
        public Guid SalesReturnItemId { get; set; } = Guid.NewGuid();
        public Guid SalesReturnId { get; set; }
        public Guid ProductId { get; set; }
        public int Quantity { get; set; }
        public decimal Price { get; set; }
        public string Reason { get; set; } = string.Empty; // Damaged / Wrong Product / Wrong Size / Customer Changed Mind / Defective
        public decimal RefundAmount { get; set; }

        public SalesReturn SalesReturn { get; set; } = null!;
        public Product Product { get; set; } = null!;
    }
}