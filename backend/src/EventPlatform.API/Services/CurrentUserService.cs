using System.Security.Claims;
using EventPlatform.Application.Interfaces;
using EventPlatform.Domain.Exceptions;

namespace EventPlatform.API.Services;

public sealed class CurrentUserService(IHttpContextAccessor httpContextAccessor) : ICurrentUserService
{
    public Guid? UserId
    {
        get
        {
            var raw = httpContextAccessor.HttpContext?.User.FindFirstValue(ClaimTypes.NameIdentifier);
            return Guid.TryParse(raw, out var id) ? id : null;
        }
    }

    public Guid? OrganizationId
    {
        get
        {
            var raw = httpContextAccessor.HttpContext?.User.FindFirstValue("org_id");
            return Guid.TryParse(raw, out var id) ? id : null;
        }
    }

    public string? Email => httpContextAccessor.HttpContext?.User.FindFirstValue(ClaimTypes.Email);

    public bool IsPlatformAdmin =>
        httpContextAccessor.HttpContext?.User.IsInRole("PlatformAdmin") ?? false;

    public Guid RequireOrganizationId() =>
        OrganizationId ?? throw new ForbiddenException("Organization membership is required for this operation.");
}
