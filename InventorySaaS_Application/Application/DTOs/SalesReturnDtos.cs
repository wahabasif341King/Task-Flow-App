using System;
using System.Collections.Generic;

namespace InventorySaaS_Application.Application.DTOs
{
    public class SalesReturnItemDto
    {
        public Guid SalesReturnItemId { get; set; }
        public Guid ProductId { get; set; }
        public string ProductName { get; set; } = default!;
        public int Quantity { get; set; }
        public decimal Price { get; set; }
        public string Reason { get; set; } = default!;
        public decimal RefundAmount { get; set; }
    }

    public class SalesReturnDto
    {
        public Guid SalesReturnId { get; set; }
        public string ReturnNumber { get; set; } = default!;
        public Guid SalesOrderId { get; set; }
        public string SalesOrderNumber { get; set; } = default!;
        public Guid CustomerId { get; set; }
        public string CustomerName { get; set; } = default!;
        public Guid WarehouseId { get; set; }
        public string WarehouseName { get; set; } = default!;
        public DateTime ReturnDate { get; set; }
        public string Status { get; set; } = default!;
        public decimal TotalRefundAmount { get; set; }
        public List<SalesReturnItemDto> Items { get; set; } = new();
    }

    public class CreateSalesReturnItemDto
    {
        public Guid ProductId { get; set; }
        public int Quantity { get; set; }
        public decimal Price { get; set; }
        public string Reason { get; set; } = default!;
    }

    public class CreateSalesReturnDto
    {
        public Guid SalesOrderId { get; set; }
        public List<CreateSalesReturnItemDto> Items { get; set; } = new();
    }
}