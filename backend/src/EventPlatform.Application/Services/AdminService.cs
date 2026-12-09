using EventPlatform.Application.DTOs.Admin;
using EventPlatform.Application.Interfaces;
using EventPlatform.Domain.Enums;
using EventPlatform.Domain.Exceptions;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Application.Services;

public interface IAdminService
{
    Task<AdminOverviewDto> GetOverviewAsync(CancellationToken cancellationToken = default);
    Task<List<AdminOrganizationDto>> GetOrganizationsAsync(CancellationToken cancellationToken = default);
    Task<AdminOrganizationDto> ToggleOrganizationActiveAsync(Guid organizationId, CancellationToken cancellationToken = default);
    Task<List<AdminEventDto>> GetEventsAsync(CancellationToken cancellationToken = default);
    Task<AdminEventDto> TakedownEventAsync(Guid eventId, CancellationToken cancellationToken = default);
}

public sealed class AdminService(IAppDbContext db) : IAdminService
{
    public async Task<AdminOverviewDto> GetOverviewAsync(CancellationToken cancellationToken = default)
    {
        return new AdminOverviewDto
        {
            TotalOrganizations = await db.Organizations.CountAsync(cancellationToken),
            ActiveOrganizations = await db.Organizations.CountAsync(o => o.IsActive, cancellationToken),
            TotalEvents = await db.Events.CountAsync(cancellationToken),
            PublishedEvents = await db.Events.CountAsync(e => e.Status == EventStatus.Published, cancellationToken),
            TotalRegistrations = await db.Registrations.CountAsync(r => r.Status != RegistrationStatus.Cancelled, cancellationToken)
        };
    }

    public async Task<List<AdminOrganizationDto>> GetOrganizationsAsync(CancellationToken cancellationToken = default)
    {
        var orgs = await db.Organizations.AsNoTracking()
            .Include(o => o.Events).ThenInclude(e => e.Registrations)
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync(cancellationToken);

        return orgs.Select(o => new AdminOrganizationDto
        {
            Id = o.Id,
            Name = o.Name,
            Email = o.Email,
            Phone = o.Phone,
            IsActive = o.IsActive,
            EventCount = o.Events.Count,
            TotalRegistrations = o.Events.Sum(e => e.Registrations.Count(r => r.Status != RegistrationStatus.Cancelled)),
            CreatedAt = o.CreatedAt
        }).ToList();
    }

    public async Task<AdminOrganizationDto> ToggleOrganizationActiveAsync(Guid organizationId, CancellationToken cancellationToken = default)
    {
        var org = await db.Organizations
            .Include(o => o.Events).ThenInclude(e => e.Registrations)
            .FirstOrDefaultAsync(o => o.Id == organizationId, cancellationToken)
            ?? throw new NotFoundException("Organization not found.");

        org.IsActive = !org.IsActive;
        await db.SaveChangesAsync(cancellationToken);

        return new AdminOrganizationDto
        {
            Id = org.Id,
            Name = org.Name,
            Email = org.Email,
            Phone = org.Phone,
            IsActive = org.IsActive,
            EventCount = org.Events.Count,
            TotalRegistrations = org.Events.Sum(e => e.Registrations.Count(r => r.Status != RegistrationStatus.Cancelled)),
            CreatedAt = org.CreatedAt
        };
    }

    public async Task<List<AdminEventDto>> GetEventsAsync(CancellationToken cancellationToken = default)
    {
        var events = await db.Events.AsNoTracking()
            .Include(e => e.Organization)
            .Include(e => e.Registrations)
            .OrderByDescending(e => e.CreatedAt)
            .ToListAsync(cancellationToken);

        return events.Select(e => new AdminEventDto
        {
            Id = e.Id,
            OrganizationId = e.OrganizationId,
            OrganizationName = e.Organization.Name,
            Title = e.Title,
            Slug = e.Slug,
            Category = e.Category,
            Status = e.Status.ToString(),
            RegistrationCount = e.Registrations.Count(r => r.Status != RegistrationStatus.Cancelled),
            StartDate = e.StartDate
        }).ToList();
    }

    public async Task<AdminEventDto> TakedownEventAsync(Guid eventId, CancellationToken cancellationToken = default)
    {
        var ev = await db.Events
            .Include(e => e.Organization)
            .Include(e => e.Registrations)
            .FirstOrDefaultAsync(e => e.Id == eventId, cancellationToken)
            ?? throw new NotFoundException("Event not found.");

        ev.Status = EventStatus.Cancelled;
        ev.IsRegistrationOpen = false;
        await db.SaveChangesAsync(cancellationToken);

        return new AdminEventDto
        {
            Id = ev.Id,
            OrganizationId = ev.OrganizationId,
            OrganizationName = ev.Organization.Name,
            Title = ev.Title,
            Slug = ev.Slug,
            Category = ev.Category,
            Status = ev.Status.ToString(),
            RegistrationCount = ev.Registrations.Count(r => r.Status != RegistrationStatus.Cancelled),
            StartDate = ev.StartDate
        };
    }
}
