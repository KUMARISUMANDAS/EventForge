using EventPlatform.Application.DTOs.Organization;
using EventPlatform.Application.Interfaces;
using EventPlatform.Application.Services;
using EventPlatform.Domain.Exceptions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.API.Controllers;

[ApiController]
[Route("api/organization")]
[Authorize(Roles = "OrgAdmin")]
public sealed class OrganizationsController(
    IOrganizationService organizationService,
    ICurrentUserService currentUser) : ControllerBase
{
    [HttpGet("profile")]
    public async Task<ActionResult<OrganizationProfileDto>> GetProfile(CancellationToken cancellationToken)
    {
        var result = await organizationService.GetProfileAsync(currentUser.RequireOrganizationId(), cancellationToken);
        return Ok(result);
    }

    [HttpPut("profile")]
    public async Task<ActionResult<OrganizationProfileDto>> UpdateProfile(
        [FromBody] UpdateOrganizationProfileRequest request,
        CancellationToken cancellationToken)
    {
        var result = await organizationService.UpdateProfileAsync(currentUser.RequireOrganizationId(), request, cancellationToken);
        return Ok(result);
    }

    [HttpPost("logo")]
    public async Task<ActionResult<OrganizationProfileDto>> UploadLogo(IFormFile file, CancellationToken cancellationToken)
    {
        if (file is null || file.Length == 0)
        {
            throw new BadRequestException("Logo image file is required.");
        }

        await using var stream = file.OpenReadStream();
        var result = await organizationService.UpdateLogoAsync(currentUser.RequireOrganizationId(), stream, file.FileName, cancellationToken);
        return Ok(result);
    }
}
