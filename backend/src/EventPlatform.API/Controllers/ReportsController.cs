using EventPlatform.Application.DTOs.Report;
using EventPlatform.Application.Interfaces;
using EventPlatform.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "OrgAdmin")]
public sealed class ReportsController(
    IReportService reportService,
    ICurrentUserService currentUser) : ControllerBase
{
    [HttpGet("overview")]
    public async Task<ActionResult<ReportsOverviewDto>> GetOverview(
        [FromQuery] Guid? eventId,
        CancellationToken cancellationToken)
    {
        var report = await reportService.GetReportsOverviewAsync(currentUser.RequireOrganizationId(), eventId, cancellationToken);
        return Ok(report);
    }
}
