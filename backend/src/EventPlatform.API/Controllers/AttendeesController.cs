using EventPlatform.Application.DTOs.Registration;
using EventPlatform.Application.Interfaces;
using EventPlatform.Application.Services;
using EventPlatform.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "OrgAdmin")]
public sealed class AttendeesController(
    IRegistrationManagementService registrationService,
    ICurrentUserService currentUser) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<PagedResult<RegistrationDto>>> GetAttendees(
        [FromQuery] Guid? eventId,
        [FromQuery] Guid? ticketCategoryId,
        [FromQuery] RegistrationStatus? status,
        [FromQuery] string? search,
        [FromQuery] DateOnly? fromDate,
        [FromQuery] DateOnly? toDate,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        var result = await registrationService.GetRegistrationsAsync(
            currentUser.RequireOrganizationId(),
            eventId,
            ticketCategoryId,
            status,
            search,
            fromDate,
            toDate,
            page,
            pageSize,
            cancellationToken);
        return Ok(result);
    }

    [HttpGet("export")]
    public async Task<IActionResult> ExportCsv(
        [FromQuery] Guid? eventId,
        [FromQuery] Guid? ticketCategoryId,
        [FromQuery] RegistrationStatus? status,
        [FromQuery] string? search,
        CancellationToken cancellationToken)
    {
        var (fileName, content) = await registrationService.ExportCsvAsync(
            currentUser.RequireOrganizationId(),
            eventId,
            ticketCategoryId,
            status,
            search,
            cancellationToken);
        return File(content, "text/csv; charset=utf-8", fileName);
    }
}
