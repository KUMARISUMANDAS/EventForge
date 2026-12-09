using EventPlatform.Application.DTOs.Admin;
using EventPlatform.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "PlatformAdmin")]
public sealed class AdminController(IAdminService adminService) : ControllerBase
{
    [HttpGet("overview")]
    public async Task<ActionResult<AdminOverviewDto>> GetOverview(CancellationToken cancellationToken)
    {
        return Ok(await adminService.GetOverviewAsync(cancellationToken));
    }

    [HttpGet("organizations")]
    public async Task<ActionResult<List<AdminOrganizationDto>>> GetOrganizations(CancellationToken cancellationToken)
    {
        return Ok(await adminService.GetOrganizationsAsync(cancellationToken));
    }

    [HttpPatch("organizations/{id:guid}/toggle-active")]
    public async Task<ActionResult<AdminOrganizationDto>> ToggleOrganizationActive(Guid id, CancellationToken cancellationToken)
    {
        return Ok(await adminService.ToggleOrganizationActiveAsync(id, cancellationToken));
    }

    [HttpGet("events")]
    public async Task<ActionResult<List<AdminEventDto>>> GetEvents(CancellationToken cancellationToken)
    {
        return Ok(await adminService.GetEventsAsync(cancellationToken));
    }

    [HttpPatch("events/{id:guid}/takedown")]
    public async Task<ActionResult<AdminEventDto>> TakedownEvent(Guid id, CancellationToken cancellationToken)
    {
        return Ok(await adminService.TakedownEventAsync(id, cancellationToken));
    }
}
