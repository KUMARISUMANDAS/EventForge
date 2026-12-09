using EventPlatform.Application.DTOs.Ticket;
using EventPlatform.Application.Interfaces;
using EventPlatform.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.API.Controllers;

[ApiController]
[Route("api/events/{eventId:guid}/tickets")]
[Authorize(Roles = "OrgAdmin")]
public sealed class TicketCategoriesController(
    ITicketCategoryService ticketCategoryService,
    ICurrentUserService currentUser) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<TicketCategoryDto>>> GetAll(Guid eventId, CancellationToken cancellationToken)
    {
        var tickets = await ticketCategoryService.GetByEventAsync(currentUser.RequireOrganizationId(), eventId, cancellationToken);
        return Ok(tickets);
    }

    [HttpPost]
    public async Task<ActionResult<TicketCategoryDto>> Create(
        Guid eventId,
        [FromBody] CreateOrUpdateTicketCategoryRequest request,
        CancellationToken cancellationToken)
    {
        var created = await ticketCategoryService.CreateAsync(currentUser.RequireOrganizationId(), eventId, request, cancellationToken);
        return Ok(created);
    }

    [HttpPut("{ticketId:guid}")]
    public async Task<ActionResult<TicketCategoryDto>> Update(
        Guid eventId,
        Guid ticketId,
        [FromBody] CreateOrUpdateTicketCategoryRequest request,
        CancellationToken cancellationToken)
    {
        var updated = await ticketCategoryService.UpdateAsync(currentUser.RequireOrganizationId(), eventId, ticketId, request, cancellationToken);
        return Ok(updated);
    }

    [HttpDelete("{ticketId:guid}")]
    public async Task<IActionResult> Delete(Guid eventId, Guid ticketId, CancellationToken cancellationToken)
    {
        await ticketCategoryService.DeleteAsync(currentUser.RequireOrganizationId(), eventId, ticketId, cancellationToken);
        return NoContent();
    }
}
