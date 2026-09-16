using InventorySaaS_Application.Application.DTOs;
using InventorySaaS_Application.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System;
using System.Threading.Tasks;

namespace InventorySaaS_Application.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = RoleNames.SuperAdmin)]
    public class SuperAdminController : ControllerBase
    {
        private readonly SuperAdminService _service;

        public SuperAdminController(SuperAdminService service)
        {
            _service = service;
        }

        [HttpGet("organizations")]
        public async Task<IActionResult> GetAllOrganizations()
        {
            return Ok(await _service.GetAllOrganizationsAsync());
        }

        [HttpPut("organizations/{id}")]
        public async Task<IActionResult> UpdateOrganization(Guid id, [FromBody] UpdateOrganizationDto dto)
        {
            var updated = await _service.UpdateOrganizationAsync(id, dto);
            if (updated == null) return NotFound();
            return Ok(updated);
        }

        [HttpDelete("organizations/{id}")]
        public async Task<IActionResult> DeleteOrganization(Guid id)
        {
            var deleted = await _service.DeleteOrganizationAsync(id);
            if (!deleted) return NotFound();
            return NoContent();
        }

        [HttpPost("organizations/{id}/impersonate")]
        public async Task<IActionResult> Impersonate(Guid id)
        {
            try
            {
                var result = await _service.ImpersonateAsync(id);
                return Ok(result);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ex.Message);
            }
        }
    }
}