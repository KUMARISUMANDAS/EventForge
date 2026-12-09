using EventPlatform.Application.DTOs.Registration;
using EventPlatform.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.API.Controllers;

[ApiController]
[Route("api/public/events")]
[AllowAnonymous]
public sealed class PublicEventsController(IPublicEventService publicEventService) : ControllerBase
{
    [HttpGet("{slug}")]
    public async Task<ActionResult<PublicEventDetailDto>> GetBySlug(string slug, CancellationToken cancellationToken)
    {
        var detail = await publicEventService.GetPublicEventBySlugAsync(slug, cancellationToken);
        return Ok(detail);
    }

    [HttpPost("{slug}/register")]
    public async Task<ActionResult<RegistrationDto>> Register(
        string slug,
        [FromBody] PublicRegisterRequest request,
        CancellationToken cancellationToken)
    {
        var registration = await publicEventService.RegisterAsync(slug, request, cancellationToken);
        return Ok(registration);
    }

    [HttpGet("{slug}/confirmation/{referenceNumber}")]
    public async Task<ActionResult<RegistrationDto>> GetConfirmation(
        string slug,
        string referenceNumber,
        CancellationToken cancellationToken)
    {
        var registration = await publicEventService.GetConfirmationAsync(slug, referenceNumber, cancellationToken);
        return Ok(registration);
    }
}
