using EventPlatform.Application.DTOs.Organization;
using EventPlatform.Application.Interfaces;
using EventPlatform.Domain.Exceptions;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Application.Services;

public interface IOrganizationService
{
    Task<OrganizationProfileDto> GetProfileAsync(Guid organizationId, CancellationToken cancellationToken = default);
    Task<OrganizationProfileDto> UpdateProfileAsync(Guid organizationId, UpdateOrganizationProfileRequest request, CancellationToken cancellationToken = default);
    Task<OrganizationProfileDto> UpdateLogoAsync(Guid organizationId, Stream logoStream, string fileName, CancellationToken cancellationToken = default);
}

public sealed class OrganizationService(
    IAppDbContext db,
    IFileStorageService fileStorageService) : IOrganizationService
{
    public async Task<OrganizationProfileDto> GetProfileAsync(Guid organizationId, CancellationToken cancellationToken = default)
    {
        var org = await db.Organizations.AsNoTracking()
            .FirstOrDefaultAsync(o => o.Id == organizationId, cancellationToken)
            ?? throw new NotFoundException("Organization not found.");

        return Map(org);
    }

    public async Task<OrganizationProfileDto> UpdateProfileAsync(
        Guid organizationId,
        UpdateOrganizationProfileRequest request,
        CancellationToken cancellationToken = default)
    {
        var org = await db.Organizations
            .FirstOrDefaultAsync(o => o.Id == organizationId, cancellationToken)
            ?? throw new NotFoundException("Organization not found.");

        org.Name = request.Name.Trim();
        org.Email = request.Email.Trim().ToLowerInvariant();
        org.Phone = request.Phone.Trim();
        org.Description = request.Description?.Trim();
        org.Website = request.Website?.Trim();

        await db.SaveChangesAsync(cancellationToken);
        return Map(org);
    }

    public async Task<OrganizationProfileDto> UpdateLogoAsync(
        Guid organizationId,
        Stream logoStream,
        string fileName,
        CancellationToken cancellationToken = default)
    {
        var org = await db.Organizations
            .FirstOrDefaultAsync(o => o.Id == organizationId, cancellationToken)
            ?? throw new NotFoundException("Organization not found.");

        var oldLogo = org.LogoUrl;
        org.LogoUrl = await fileStorageService.SaveFileAsync(logoStream, fileName, "org-logos", cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        await fileStorageService.DeleteFileAsync(oldLogo, cancellationToken);

        return Map(org);
    }

    private static OrganizationProfileDto Map(Domain.Entities.Organization o) => new()
    {
        Id = o.Id,
        Name = o.Name,
        Slug = o.Slug,
        Email = o.Email,
        Phone = o.Phone,
        LogoUrl = o.LogoUrl,
        Description = o.Description,
        Website = o.Website,
        IsActive = o.IsActive,
        CreatedAt = o.CreatedAt
    };
}
