using System.Text.Json;
using EventPlatform.Application.DTOs.LandingPage;
using EventPlatform.Application.Interfaces;
using EventPlatform.Domain.Exceptions;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Application.Services;

public interface ILandingPageService
{
    Task<EventLandingPageDto> GetLandingPageAsync(Guid organizationId, Guid eventId, CancellationToken cancellationToken = default);
    Task<EventLandingPageDto> UpdateLandingPageAsync(Guid organizationId, Guid eventId, UpdateLandingPageRequest request, CancellationToken cancellationToken = default);
}

public sealed class LandingPageService(IAppDbContext db) : ILandingPageService
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public async Task<EventLandingPageDto> GetLandingPageAsync(Guid organizationId, Guid eventId, CancellationToken cancellationToken = default)
    {
        var ev = await db.Events
            .Include(e => e.LandingPage)
            .FirstOrDefaultAsync(e => e.Id == eventId && e.OrganizationId == organizationId, cancellationToken)
            ?? throw new NotFoundException("Event not found.");

        if (ev.LandingPage is null)
        {
            ev.LandingPage = EventService.CreateDefaultLandingPage(ev);
            db.EventLandingPages.Add(ev.LandingPage);
            await db.SaveChangesAsync(cancellationToken);
        }

        return Map(ev.LandingPage);
    }

    public async Task<EventLandingPageDto> UpdateLandingPageAsync(
        Guid organizationId,
        Guid eventId,
        UpdateLandingPageRequest request,
        CancellationToken cancellationToken = default)
    {
        var ev = await db.Events
            .Include(e => e.LandingPage)
            .FirstOrDefaultAsync(e => e.Id == eventId && e.OrganizationId == organizationId, cancellationToken)
            ?? throw new NotFoundException("Event not found.");

        var lp = ev.LandingPage ?? EventService.CreateDefaultLandingPage(ev);
        if (ev.LandingPage is null)
        {
            db.EventLandingPages.Add(lp);
        }

        lp.TemplateKey = request.TemplateKey.Trim();
        lp.ThemePrimaryColor = request.ThemePrimaryColor.Trim();
        lp.ThemeAccentColor = request.ThemeAccentColor.Trim();
        lp.BackgroundColor = request.BackgroundColor.Trim();
        lp.FontFamily = request.FontFamily.Trim();
        lp.HeroHeadline = request.HeroHeadline.Trim();
        lp.HeroSubheadline = request.HeroSubheadline?.Trim();
        lp.HighlightsJson = JsonSerializer.Serialize(request.Highlights ?? [], JsonOptions);
        lp.SectionsJson = JsonSerializer.Serialize(
            request.Sections.OrderBy(s => s.Order).Select((s, idx) => new LandingPageSectionDto
            {
                Id = string.IsNullOrWhiteSpace(s.Id) ? $"sec-{idx}" : s.Id,
                Type = s.Type,
                Title = s.Title,
                IsVisible = s.IsVisible,
                Order = idx,
                Content = s.Content
            }),
            JsonOptions);

        await db.SaveChangesAsync(cancellationToken);
        return Map(lp);
    }

    internal static EventLandingPageDto Map(Domain.Entities.EventLandingPage lp)
    {
        List<string> highlights = [];
        List<LandingPageSectionDto> sections = [];

        try { highlights = JsonSerializer.Deserialize<List<string>>(lp.HighlightsJson, JsonOptions) ?? []; } catch { }
        try { sections = JsonSerializer.Deserialize<List<LandingPageSectionDto>>(lp.SectionsJson, JsonOptions) ?? []; } catch { }

        return new EventLandingPageDto
        {
            EventId = lp.EventId,
            TemplateKey = lp.TemplateKey,
            ThemePrimaryColor = lp.ThemePrimaryColor,
            ThemeAccentColor = lp.ThemeAccentColor,
            BackgroundColor = lp.BackgroundColor,
            FontFamily = lp.FontFamily,
            HeroHeadline = lp.HeroHeadline,
            HeroSubheadline = lp.HeroSubheadline,
            Highlights = highlights,
            Sections = sections.OrderBy(s => s.Order).ToList(),
            UpdatedAt = lp.UpdatedAt
        };
    }
}
