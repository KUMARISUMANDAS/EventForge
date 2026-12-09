using EventPlatform.Application.DTOs.LandingPage;
using EventPlatform.Application.DTOs.Registration;
using EventPlatform.Application.Interfaces;
using EventPlatform.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.API.Controllers;

[ApiController]
[Route("api/events/{eventId:guid}/landing-page")]
[Authorize(Roles = "OrgAdmin")]
public sealed class LandingPagesController(
    ILandingPageService landingPageService,
    IPublicEventService publicEventService,
    ICurrentUserService currentUser) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<EventLandingPageDto>> Get(Guid eventId, CancellationToken cancellationToken)
    {
        var result = await landingPageService.GetLandingPageAsync(currentUser.RequireOrganizationId(), eventId, cancellationToken);
        return Ok(result);
    }

    [HttpPut]
    public async Task<ActionResult<EventLandingPageDto>> Update(
        Guid eventId,
        [FromBody] UpdateLandingPageRequest request,
        CancellationToken cancellationToken)
    {
        var result = await landingPageService.UpdateLandingPageAsync(currentUser.RequireOrganizationId(), eventId, request, cancellationToken);
        return Ok(result);
    }

    [HttpGet("preview")]
    public async Task<ActionResult<PublicEventDetailDto>> Preview(Guid eventId, CancellationToken cancellationToken)
    {
        var result = await publicEventService.GetPreviewByEventIdAsync(currentUser.RequireOrganizationId(), eventId, cancellationToken);
        return Ok(result);
    }
}
