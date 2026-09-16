using System;

namespace InventorySaaS_Application.Application.DTOs
{
    public class OrganizationAdminDto
    {
        public Guid OrganizationId { get; set; }
        public string Name { get; set; } = default!;
        public string Status { get; set; } = default!;
        public string Currency { get; set; } = default!;
        public DateTime CreatedAt { get; set; }
        public string? CompanyAdminName { get; set; }
        public string? CompanyAdminEmail { get; set; }
        public int TotalUsers { get; set; }
    }

    public class UpdateOrganizationDto
    {
        public string Name { get; set; } = default!;
        public string? Currency { get; set; }
    }

    public class ImpersonateResponseDto
    {
        public string AccessToken { get; set; } = default!;
        public string OrganizationName { get; set; } = default!;
    }
}