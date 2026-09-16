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
    public class SuperAdminService
    {
        private readonly AppDbContext _context;
        private readonly IJwtService _jwtService;

        public SuperAdminService(AppDbContext context, IJwtService jwtService)
        {
            _context = context;
            _jwtService = jwtService;
        }

        // "System" organization (jahan khud Owner rehta hai) list mein nahi dikhani —
        // wo koi business tenant nahi hai
        public async Task<List<OrganizationAdminDto>> GetAllOrganizationsAsync()
        {
            var organizations = await _context.Organizations
                .Where(o => o.Name != "System")
                .ToListAsync();

            var result = new List<OrganizationAdminDto>();

            foreach (var org in organizations)
            {
                var users = await _context.Users
                    .Where(u => u.TenantId == org.OrganizationId)
                    .Include(u => u.UserRoles).ThenInclude(ur => ur.Role)
                    .ToListAsync();

                var admin = users.FirstOrDefault(u =>
                    u.UserRoles.Any(ur => ur.Role.Name == RoleNames.CompanyAdmin));

                result.Add(new OrganizationAdminDto
                {
                    OrganizationId = org.OrganizationId,
                    Name = org.Name,
                    Status = org.Status,
                    Currency = org.Currency,
                    CreatedAt = org.CreatedAt,
                    CompanyAdminName = admin?.FullName,
                    CompanyAdminEmail = admin?.Email,
                    TotalUsers = users.Count
                });
            }

            return result.OrderByDescending(o => o.CreatedAt).ToList();
        }

        public async Task<OrganizationAdminDto?> UpdateOrganizationAsync(Guid organizationId, UpdateOrganizationDto dto)
        {
            var org = await _context.Organizations.FirstOrDefaultAsync(o => o.OrganizationId == organizationId);
            if (org == null) return null;

            org.Name = dto.Name;
            if (!string.IsNullOrWhiteSpace(dto.Currency))
                org.Currency = dto.Currency;

            await _context.SaveChangesAsync();

            var orgs = await GetAllOrganizationsAsync();
            return orgs.FirstOrDefault(o => o.OrganizationId == organizationId);
        }

        // Soft delete — Organization ke andar Users/Products/Orders sab already
        // TenantId se linked hain, hard delete data integrity todh dega
        public async Task<bool> DeleteOrganizationAsync(Guid organizationId)
        {
            var org = await _context.Organizations.FirstOrDefaultAsync(o => o.OrganizationId == organizationId);
            if (org == null) return false;

            org.Status = "Inactive";
            await _context.SaveChangesAsync();

            return true;
        }

        // Us Organization ke Company Admin ki "jagah" ek token generate karta hai —
        // isi token se Super Admin us tenant ke andar poora system access kar leta hai
        public async Task<ImpersonateResponseDto> ImpersonateAsync(Guid organizationId)
        {
            var org = await _context.Organizations.FirstOrDefaultAsync(o => o.OrganizationId == organizationId);
            if (org == null)
                throw new InvalidOperationException("Organization not found.");

            var admin = await _context.Users
                .Include(u => u.UserRoles).ThenInclude(ur => ur.Role)
                .FirstOrDefaultAsync(u =>
                    u.TenantId == organizationId &&
                    u.UserRoles.Any(ur => ur.Role.Name == RoleNames.CompanyAdmin));

            if (admin == null)
                throw new InvalidOperationException("This organization has no Company Admin to impersonate.");

            var roles = admin.UserRoles.Select(ur => ur.Role.Name).ToList();
            var (token, _) = _jwtService.GenerateAccessToken(admin, roles);

            return new ImpersonateResponseDto
            {
                AccessToken = token,
                OrganizationName = org.Name
            };
        }
    }
}