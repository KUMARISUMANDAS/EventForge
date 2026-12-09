using EventPlatform.Application.DTOs.Report;
using EventPlatform.Application.Interfaces;
using EventPlatform.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "OrgAdmin")]
public sealed class DashboardController(
    IReportService reportService,
    ICurrentUserService currentUser) : ControllerBase
{
    [HttpGet("summary")]
    public async Task<ActionResult<DashboardSummaryDto>> GetSummary(CancellationToken cancellationToken)
    {
        var summary = await reportService.GetDashboardSummaryAsync(currentUser.RequireOrganizationId(), cancellationToken);
        return Ok(summary);
    }
}
