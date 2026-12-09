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
public sealed class RegistrationsController(
    IRegistrationManagementService registrationService,
    ICurrentUserService currentUser) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<PagedResult<RegistrationDto>>> GetAll(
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

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<RegistrationDto>> GetById(Guid id, CancellationToken cancellationToken)
    {
        var item = await registrationService.GetByIdAsync(currentUser.RequireOrganizationId(), id, cancellationToken);
        return Ok(item);
    }

    [HttpPatch("{id:guid}/status")]
    public async Task<ActionResult<RegistrationDto>> UpdateStatus(
        Guid id,
        [FromBody] UpdateRegistrationStatusRequest request,
        CancellationToken cancellationToken)
    {
        var updated = await registrationService.UpdateStatusAsync(currentUser.RequireOrganizationId(), id, request.Status, cancellationToken);
        return Ok(updated);
    }

    [HttpPost("{id:guid}/cancel")]
    public async Task<ActionResult<RegistrationDto>> Cancel(Guid id, CancellationToken cancellationToken)
    {
        var updated = await registrationService.CancelAsync(currentUser.RequireOrganizationId(), id, cancellationToken);
        return Ok(updated);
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
