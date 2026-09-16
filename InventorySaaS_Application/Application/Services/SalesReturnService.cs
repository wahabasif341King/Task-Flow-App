using InventorySaaS_Application.Application.DTOs;
using InventorySaaS_Application.Domain.Entities;
using InventorySaaS_Application.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace InventorySaaS_Application.Application.Services
{
    public class SalesReturnService
    {
        private readonly AppDbContext _context;
        private readonly ICurrentUserService _currentUser;
        private readonly AuditLogService _auditLog;

        private static readonly string[] ValidStatuses = { "Requested", "Approved", "Rejected" };

        public SalesReturnService(AppDbContext context, ICurrentUserService currentUser, AuditLogService auditLog)
        {
            _context = context;
            _currentUser = currentUser;
            _auditLog = auditLog;
        }

        public async Task<List<SalesReturnDto>> GetAllAsync()
        {
            return await _context.SalesReturns
                .Where(r => r.TenantId == _currentUser.TenantId)
                .Include(r => r.SalesOrder)
                .Include(r => r.Customer)
                .Include(r => r.Warehouse)
                .Include(r => r.Items).ThenInclude(i => i.Product)
                .OrderByDescending(r => r.CreatedAt)
                .Select(r => new SalesReturnDto
                {
                    SalesReturnId = r.SalesReturnId,
                    ReturnNumber = r.ReturnNumber,
                    SalesOrderId = r.SalesOrderId,
                    SalesOrderNumber = r.SalesOrder.OrderNumber,
                    CustomerId = r.CustomerId,
                    CustomerName = r.Customer.Name,
                    WarehouseId = r.WarehouseId,
                    WarehouseName = r.Warehouse.Name,
                    ReturnDate = r.ReturnDate,
                    Status = r.Status,
                    TotalRefundAmount = r.TotalRefundAmount,
                    Items = r.Items.Select(i => new SalesReturnItemDto
                    {
                        SalesReturnItemId = i.SalesReturnItemId,
                        ProductId = i.ProductId,
                        ProductName = i.Product.Name,
                        Quantity = i.Quantity,
                        Price = i.Price,
                        Reason = i.Reason,
                        RefundAmount = i.RefundAmount
                    }).ToList()
                })
                .ToListAsync();
        }

        public async Task<SalesReturnDto?> GetByIdAsync(Guid id)
        {
            return (await GetAllAsync()).FirstOrDefault(r => r.SalesReturnId == id);
        }

        public async Task<SalesReturnDto> CreateAsync(CreateSalesReturnDto dto)
        {
            if (dto.Items == null || dto.Items.Count == 0)
                throw new InvalidOperationException("At least one item is required.");

            var salesOrder = await _context.SalesOrders
                .FirstOrDefaultAsync(o => o.SalesOrderId == dto.SalesOrderId && o.TenantId == _currentUser.TenantId);

            if (salesOrder == null)
                throw new InvalidOperationException("Sales order not found.");

            if (salesOrder.Status == "Draft" || salesOrder.Status == "Cancelled")
                throw new InvalidOperationException("Only Confirmed (or later) orders can have returns.");

            var salesReturn = new SalesReturn
            {
                TenantId = _currentUser.TenantId,
                ReturnNumber = await GenerateReturnNumberAsync(),
                SalesOrderId = salesOrder.SalesOrderId,
                CustomerId = salesOrder.CustomerId,
                WarehouseId = salesOrder.WarehouseId,
                ReturnDate = DateTime.UtcNow,
                Status = "Requested",
                CreatedByUserId = _currentUser.UserId,
                CreatedAt = DateTime.UtcNow
            };

            decimal total = 0;
            foreach (var item in dto.Items)
            {
                var refund = item.Price * item.Quantity;
                total += refund;

                salesReturn.Items.Add(new SalesReturnItem
                {
                    ProductId = item.ProductId,
                    Quantity = item.Quantity,
                    Price = item.Price,
                    Reason = item.Reason,
                    RefundAmount = refund
                });
            }
            salesReturn.TotalRefundAmount = total;

            _context.SalesReturns.Add(salesReturn);
            await _context.SaveChangesAsync();

            await _auditLog.LogAsync("Created", "SalesReturn", salesReturn.SalesReturnId, newValue: salesReturn.ReturnNumber);

            return await GetByIdAsync(salesReturn.SalesReturnId)
                ?? throw new InvalidOperationException("Failed to load created return.");
        }

        public async Task<SalesReturnDto> UpdateStatusAsync(Guid returnId, string newStatus)
        {
            if (!ValidStatuses.Contains(newStatus))
                throw new InvalidOperationException($"Invalid status '{newStatus}'.");

            var salesReturn = await _context.SalesReturns
                .Include(r => r.Items)
                .FirstOrDefaultAsync(r => r.SalesReturnId == returnId && r.TenantId == _currentUser.TenantId);

            if (salesReturn == null)
                throw new InvalidOperationException("Return not found.");

            if (salesReturn.Status != "Requested")
                throw new InvalidOperationException("Only Requested returns can be approved or rejected.");

            if (newStatus == "Approved")
            {
                using var transaction = await _context.Database.BeginTransactionAsync();

                foreach (var item in salesReturn.Items)
                {
                    var inventory = await _context.Inventories.FirstOrDefaultAsync(i =>
                        i.TenantId == _currentUser.TenantId &&
                        i.ProductId == item.ProductId &&
                        i.WarehouseId == salesReturn.WarehouseId &&
                        i.VariantId == null);

                    if (inventory == null)
                    {
                        inventory = new Inventory
                        {
                            TenantId = _currentUser.TenantId,
                            ProductId = item.ProductId,
                            WarehouseId = salesReturn.WarehouseId,
                            QuantityAvailable = 0
                        };
                        _context.Inventories.Add(inventory);
                    }

                    inventory.QuantityAvailable += item.Quantity;
                    inventory.LastUpdated = DateTime.UtcNow;

                    _context.StockMovements.Add(new StockMovement
                    {
                        TenantId = _currentUser.TenantId,
                        ProductId = item.ProductId,
                        WarehouseId = salesReturn.WarehouseId,
                        MovementType = "Sales Return",
                        QuantityChange = item.Quantity,
                        ReferenceType = "SalesReturn",
                        ReferenceId = salesReturn.SalesReturnId,
                        CreatedByUserId = _currentUser.UserId,
                        CreatedAt = DateTime.UtcNow
                    });
                }

                await _context.SaveChangesAsync();
                await transaction.CommitAsync();
            }

            salesReturn.Status = newStatus;
            await _context.SaveChangesAsync();

            await _auditLog.LogAsync("StatusChanged", "SalesReturn", salesReturn.SalesReturnId, newValue: newStatus);

            return await GetByIdAsync(returnId)
                ?? throw new InvalidOperationException("Failed to reload return.");
        }

        private async Task<string> GenerateReturnNumberAsync()
        {
            var count = await _context.SalesReturns.CountAsync(r => r.TenantId == _currentUser.TenantId);
            return $"RET-{(count + 1):D5}";
        }
    }
}