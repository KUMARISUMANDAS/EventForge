using EventPlatform.Application.DTOs.Event;
using EventPlatform.Application.Interfaces;
using EventPlatform.Application.Services;
using EventPlatform.Domain.Enums;
using EventPlatform.Domain.Exceptions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "OrgAdmin")]
public sealed class EventsController(
    IEventService eventService,
    ICurrentUserService currentUser) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<EventDto>>> GetAll(
        [FromQuery] string? search,
        [FromQuery] EventStatus? status,
        [FromQuery] string? category,
        CancellationToken cancellationToken)
    {
        var items = await eventService.GetEventsAsync(currentUser.RequireOrganizationId(), search, status, category, cancellationToken);
        return Ok(items);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<EventDto>> GetById(Guid id, CancellationToken cancellationToken)
    {
        var item = await eventService.GetEventByIdAsync(currentUser.RequireOrganizationId(), id, cancellationToken);
        return Ok(item);
    }

    [HttpPost]
    public async Task<ActionResult<EventDto>> Create([FromBody] CreateOrUpdateEventRequest request, CancellationToken cancellationToken)
    {
        var created = await eventService.CreateEventAsync(currentUser.RequireOrganizationId(), request, cancellationToken);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<EventDto>> Update(Guid id, [FromBody] CreateOrUpdateEventRequest request, CancellationToken cancellationToken)
    {
        var updated = await eventService.UpdateEventAsync(currentUser.RequireOrganizationId(), id, request, cancellationToken);
        return Ok(updated);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        await eventService.DeleteEventAsync(currentUser.RequireOrganizationId(), id, cancellationToken);
        return NoContent();
    }

    [HttpPatch("{id:guid}/status")]
    public async Task<ActionResult<EventDto>> UpdateStatus(Guid id, [FromBody] UpdateEventStatusRequest request, CancellationToken cancellationToken)
    {
        var updated = await eventService.UpdateStatusAsync(currentUser.RequireOrganizationId(), id, request, cancellationToken);
        return Ok(updated);
    }

    [HttpPost("{id:guid}/media")]
    public async Task<ActionResult<object>> UploadMedia(
        Guid id,
        [FromQuery] string mediaType,
        IFormFile file,
        CancellationToken cancellationToken)
    {
        if (file is null || file.Length == 0)
        {
            throw new BadRequestException("Media image file is required.");
        }

        await using var stream = file.OpenReadStream();
        var url = await eventService.UploadMediaAsync(currentUser.RequireOrganizationId(), id, mediaType, stream, file.FileName, cancellationToken);
        return Ok(new { url });
    }
}
