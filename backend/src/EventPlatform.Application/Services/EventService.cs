using System.Text.Json;
using EventPlatform.Application.Common;
using EventPlatform.Application.DTOs.Event;
using EventPlatform.Application.Interfaces;
using EventPlatform.Domain.Entities;
using EventPlatform.Domain.Enums;
using EventPlatform.Domain.Exceptions;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Application.Services;

public interface IEventService
{
    Task<List<EventDto>> GetEventsAsync(Guid organizationId, string? search, EventStatus? status, string? category, CancellationToken cancellationToken = default);
    Task<EventDto> GetEventByIdAsync(Guid organizationId, Guid eventId, CancellationToken cancellationToken = default);
    Task<EventDto> CreateEventAsync(Guid organizationId, CreateOrUpdateEventRequest request, CancellationToken cancellationToken = default);
    Task<EventDto> UpdateEventAsync(Guid organizationId, Guid eventId, CreateOrUpdateEventRequest request, CancellationToken cancellationToken = default);
    Task DeleteEventAsync(Guid organizationId, Guid eventId, CancellationToken cancellationToken = default);
    Task<EventDto> UpdateStatusAsync(Guid organizationId, Guid eventId, UpdateEventStatusRequest request, CancellationToken cancellationToken = default);
    Task<string> UploadMediaAsync(Guid organizationId, Guid eventId, string mediaType, Stream fileStream, string fileName, CancellationToken cancellationToken = default);
}

public sealed class EventService(
    IAppDbContext db,
    IFileStorageService fileStorageService) : IEventService
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public async Task<List<EventDto>> GetEventsAsync(
        Guid organizationId,
        string? search,
        EventStatus? status,
        string? category,
        CancellationToken cancellationToken = default)
    {
        var query = db.Events.AsNoTracking()
            .AsSplitQuery()
            .Include(e => e.Organization)
            .Include(e => e.TicketCategories)
            .Include(e => e.Registrations)
            .Where(e => e.OrganizationId == organizationId);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(e =>
                e.Title.ToLower().Contains(term) ||
                e.Category.ToLower().Contains(term) ||
                (e.City != null && e.City.ToLower().Contains(term)) ||
                (e.Venue != null && e.Venue.ToLower().Contains(term)));
        }

        if (status.HasValue)
        {
            query = query.Where(e => e.Status == status.Value);
        }

        if (!string.IsNullOrWhiteSpace(category))
        {
            var cat = category.Trim().ToLower();
            query = query.Where(e => e.Category.ToLower() == cat);
        }

        var events = await query.OrderByDescending(e => e.CreatedAt).ToListAsync(cancellationToken);
        return events.Select(MapToDto).ToList();
    }

    public async Task<EventDto> GetEventByIdAsync(Guid organizationId, Guid eventId, CancellationToken cancellationToken = default)
    {
        var ev = await db.Events.AsNoTracking()
            .AsSplitQuery()
            .Include(e => e.Organization)
            .Include(e => e.TicketCategories)
            .Include(e => e.Registrations)
            .FirstOrDefaultAsync(e => e.Id == eventId && e.OrganizationId == organizationId, cancellationToken)
            ?? throw new NotFoundException("Event not found.");

        return MapToDto(ev);
    }

    public async Task<EventDto> CreateEventAsync(
        Guid organizationId,
        CreateOrUpdateEventRequest request,
        CancellationToken cancellationToken = default)
    {
        ValidateEventDates(request);

        var org = await db.Organizations.AsNoTracking()
            .FirstOrDefaultAsync(o => o.Id == organizationId, cancellationToken)
            ?? throw new NotFoundException("Organization not found.");

        var slug = await EnsureUniqueSlugAsync(request.Slug ?? request.Title, null, cancellationToken);

        var ev = new Event
        {
            OrganizationId = organizationId,
            Title = request.Title.Trim(),
            Slug = slug,
            Description = request.Description.Trim(),
            Category = request.Category.Trim(),
            EventMode = request.EventMode,
            OnlineMeetingUrl = request.OnlineMeetingUrl?.Trim(),
            BannerImageUrl = request.BannerImageUrl?.Trim(),
            LogoImageUrl = request.LogoImageUrl?.Trim(),
            GalleryImageUrlsJson = JsonSerializer.Serialize(request.GalleryImageUrls ?? [], JsonOptions),
            PromoVideoUrl = request.PromoVideoUrl?.Trim(),
            StartDate = request.StartDate,
            EndDate = request.EndDate,
            StartTime = request.StartTime,
            EndTime = request.EndTime,
            Venue = request.Venue?.Trim(),
            FullAddress = request.FullAddress?.Trim(),
            City = request.City?.Trim(),
            State = request.State?.Trim(),
            Country = request.Country?.Trim(),
            OrganizerName = request.OrganizerName.Trim(),
            ContactEmail = request.ContactEmail.Trim(),
            ContactNumber = request.ContactNumber.Trim(),
            MaximumCapacity = request.MaximumCapacity,
            Status = EventStatus.Draft,
            IsRegistrationOpen = true
        };

        ev.LandingPage = CreateDefaultLandingPage(ev);
        ev.FormFields = CreateDefaultFormFields(ev.Id);
        ev.TicketCategories.Add(new TicketCategory
        {
            EventId = ev.Id,
            Name = "General Admission",
            Description = "Standard complimentary attendee pass",
            Price = 0,
            TotalQuantity = request.MaximumCapacity,
            SoldQuantity = 0,
            Status = TicketStatus.Active
        });

        db.Events.Add(ev);
        await db.SaveChangesAsync(cancellationToken);

        var dto = MapToDto(ev);
        dto.OrganizationName = org.Name;
        return dto;
    }

    public async Task<EventDto> UpdateEventAsync(
        Guid organizationId,
        Guid eventId,
        CreateOrUpdateEventRequest request,
        CancellationToken cancellationToken = default)
    {
        ValidateEventDates(request);

        var ev = await db.Events
            .AsSplitQuery()
            .Include(e => e.Organization)
            .Include(e => e.TicketCategories)
            .Include(e => e.Registrations)
            .FirstOrDefaultAsync(e => e.Id == eventId && e.OrganizationId == organizationId, cancellationToken)
            ?? throw new NotFoundException("Event not found.");

        if (!string.IsNullOrWhiteSpace(request.Slug))
        {
            ev.Slug = await EnsureUniqueSlugAsync(request.Slug, ev.Id, cancellationToken);
        }

        ev.Title = request.Title.Trim();
        ev.Description = request.Description.Trim();
        ev.Category = request.Category.Trim();
        ev.EventMode = request.EventMode;
        ev.OnlineMeetingUrl = request.OnlineMeetingUrl?.Trim();
        ev.BannerImageUrl = request.BannerImageUrl?.Trim();
        ev.LogoImageUrl = request.LogoImageUrl?.Trim();
        ev.GalleryImageUrlsJson = JsonSerializer.Serialize(request.GalleryImageUrls ?? [], JsonOptions);
        ev.PromoVideoUrl = request.PromoVideoUrl?.Trim();
        ev.StartDate = request.StartDate;
        ev.EndDate = request.EndDate;
        ev.StartTime = request.StartTime;
        ev.EndTime = request.EndTime;
        ev.Venue = request.Venue?.Trim();
        ev.FullAddress = request.FullAddress?.Trim();
        ev.City = request.City?.Trim();
        ev.State = request.State?.Trim();
        ev.Country = request.Country?.Trim();
        ev.OrganizerName = request.OrganizerName.Trim();
        ev.ContactEmail = request.ContactEmail.Trim();
        ev.ContactNumber = request.ContactNumber.Trim();
        ev.MaximumCapacity = request.MaximumCapacity;

        await db.SaveChangesAsync(cancellationToken);
        return MapToDto(ev);
    }

    public async Task DeleteEventAsync(Guid organizationId, Guid eventId, CancellationToken cancellationToken = default)
    {
        var ev = await db.Events
            .FirstOrDefaultAsync(e => e.Id == eventId && e.OrganizationId == organizationId, cancellationToken)
            ?? throw new NotFoundException("Event not found.");

        db.Events.Remove(ev);
        await db.SaveChangesAsync(cancellationToken);
    }

    public async Task<EventDto> UpdateStatusAsync(
        Guid organizationId,
        Guid eventId,
        UpdateEventStatusRequest request,
        CancellationToken cancellationToken = default)
    {
        var ev = await db.Events
            .AsSplitQuery()
            .Include(e => e.Organization)
            .Include(e => e.TicketCategories)
            .Include(e => e.Registrations)
            .FirstOrDefaultAsync(e => e.Id == eventId && e.OrganizationId == organizationId, cancellationToken)
            ?? throw new NotFoundException("Event not found.");

        if (request.Status.HasValue)
        {
            if (request.Status.Value == EventStatus.Published && ev.TicketCategories.Count == 0)
            {
                throw new BadRequestException("Add at least one ticket category before publishing the event.");
            }
            ev.Status = request.Status.Value;
        }

        if (request.IsRegistrationOpen.HasValue)
        {
            ev.IsRegistrationOpen = request.IsRegistrationOpen.Value;
        }

        await db.SaveChangesAsync(cancellationToken);
        return MapToDto(ev);
    }

    public async Task<string> UploadMediaAsync(
        Guid organizationId,
        Guid eventId,
        string mediaType,
        Stream fileStream,
        string fileName,
        CancellationToken cancellationToken = default)
    {
        var ev = await db.Events
            .FirstOrDefaultAsync(e => e.Id == eventId && e.OrganizationId == organizationId, cancellationToken)
            ?? throw new NotFoundException("Event not found.");

        var url = await fileStorageService.SaveFileAsync(fileStream, fileName, $"events/{ev.Id}", cancellationToken);

        switch (mediaType.ToLowerInvariant())
        {
            case "banner":
                await fileStorageService.DeleteFileAsync(ev.BannerImageUrl, cancellationToken);
                ev.BannerImageUrl = url;
                break;
            case "logo":
                await fileStorageService.DeleteFileAsync(ev.LogoImageUrl, cancellationToken);
                ev.LogoImageUrl = url;
                break;
            case "gallery":
                var list = ParseStringList(ev.GalleryImageUrlsJson);
                list.Add(url);
                ev.GalleryImageUrlsJson = JsonSerializer.Serialize(list, JsonOptions);
                break;
            default:
                throw new BadRequestException("Invalid media type. Use 'banner', 'logo', or 'gallery'.");
        }

        await db.SaveChangesAsync(cancellationToken);
        return url;
    }

    internal static EventDto MapToDto(Event ev)
    {
        var activeRegs = ev.Registrations.Where(r => r.Status != RegistrationStatus.Cancelled).ToList();
        var soldTickets = ev.TicketCategories.Sum(t => t.SoldQuantity);

        return new EventDto
        {
            Id = ev.Id,
            OrganizationId = ev.OrganizationId,
            OrganizationName = ev.Organization?.Name ?? string.Empty,
            Title = ev.Title,
            Slug = ev.Slug,
            Description = ev.Description,
            Category = ev.Category,
            EventMode = ev.EventMode,
            OnlineMeetingUrl = ev.OnlineMeetingUrl,
            BannerImageUrl = ev.BannerImageUrl,
            LogoImageUrl = ev.LogoImageUrl,
            GalleryImageUrls = ParseStringList(ev.GalleryImageUrlsJson),
            PromoVideoUrl = ev.PromoVideoUrl,
            StartDate = ev.StartDate,
            EndDate = ev.EndDate,
            StartTime = ev.StartTime,
            EndTime = ev.EndTime,
            Venue = ev.Venue,
            FullAddress = ev.FullAddress,
            City = ev.City,
            State = ev.State,
            Country = ev.Country,
            OrganizerName = ev.OrganizerName,
            ContactEmail = ev.ContactEmail,
            ContactNumber = ev.ContactNumber,
            MaximumCapacity = ev.MaximumCapacity,
            Status = ev.Status,
            IsRegistrationOpen = ev.IsRegistrationOpen,
            TotalRegistrations = activeRegs.Count,
            TotalTicketsSold = soldTickets,
            CreatedAt = ev.CreatedAt,
            UpdatedAt = ev.UpdatedAt
        };
    }

    private async Task<string> EnsureUniqueSlugAsync(string rawSlug, Guid? currentEventId, CancellationToken cancellationToken)
    {
        var baseSlug = SlugGenerator.Generate(rawSlug);
        var slug = baseSlug;
        var counter = 1;
        while (await db.Events.AnyAsync(e => e.Slug == slug && (!currentEventId.HasValue || e.Id != currentEventId.Value), cancellationToken))
        {
            slug = $"{baseSlug}-{counter++}";
        }
        return slug;
    }

    private static void ValidateEventDates(CreateOrUpdateEventRequest request)
    {
        if (request.EndDate < request.StartDate)
        {
            throw new BadRequestException("End date cannot be earlier than start date.");
        }

        if (request.EndDate == request.StartDate && request.EndTime <= request.StartTime)
        {
            throw new BadRequestException("End time must be after start time on single-day events.");
        }

        if (request.EventMode != EventMode.Online && string.IsNullOrWhiteSpace(request.Venue))
        {
            throw new BadRequestException("Venue is required for offline or hybrid events.");
        }
    }

    private static List<string> ParseStringList(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return [];
        try
        {
            return JsonSerializer.Deserialize<List<string>>(json, JsonOptions) ?? [];
        }
        catch
        {
            return [];
        }
    }

    internal static EventLandingPage CreateDefaultLandingPage(Event ev)
    {
        var defaultSections = new object[]
        {
            new
            {
                id = "sec-about",
                type = "about",
                title = "About the Event",
                isVisible = true,
                order = 0,
                content = new { body = ev.Description }
            },
            new
            {
                id = "sec-schedule",
                type = "schedule",
                title = "Event Schedule",
                isVisible = true,
                order = 1,
                content = new
                {
                    items = new[]
                    {
                        new { time = ev.StartTime.ToString("HH:mm"), title = "Registration & Welcome", speaker = ev.OrganizerName, description = "Check-in and opening remarks." },
                        new { time = ev.EndTime.ToString("HH:mm"), title = "Closing & Networking", speaker = ev.OrganizerName, description = "Wrap-up and community networking." }
                    }
                }
            },
            new
            {
                id = "sec-speakers",
                type = "speakers",
                title = "Speakers / Guests",
                isVisible = true,
                order = 2,
                content = new { items = Array.Empty<object>() }
            },
            new
            {
                id = "sec-sponsors",
                type = "sponsors",
                title = "Sponsors",
                isVisible = false,
                order = 3,
                content = new { items = Array.Empty<object>() }
            },
            new
            {
                id = "sec-venue",
                type = "venue",
                title = "Venue Details",
                isVisible = true,
                order = 4,
                content = new
                {
                    venueName = ev.Venue ?? "Online Event",
                    address = string.Join(", ", new[] { ev.FullAddress, ev.City, ev.State, ev.Country }.Where(s => !string.IsNullOrWhiteSpace(s))),
                    directionsNote = ev.EventMode == EventMode.Online ? "Joining link will be shared upon confirmation." : "Doors open 30 minutes prior to start time."
                }
            },
            new
            {
                id = "sec-faqs",
                type = "faqs",
                title = "Frequently Asked Questions",
                isVisible = true,
                order = 5,
                content = new
                {
                    items = new[]
                    {
                        new { question = "Who can attend this event?", answer = "Everyone interested is welcome to register while seats are available." }
                    }
                }
            },
            new
            {
                id = "sec-contact",
                type = "contact",
                title = "Contact Information",
                isVisible = true,
                order = 6,
                content = new
                {
                    organizerName = ev.OrganizerName,
                    email = ev.ContactEmail,
                    phone = ev.ContactNumber
                }
            }
        };

        return new EventLandingPage
        {
            EventId = ev.Id,
            TemplateKey = "modern",
            ThemePrimaryColor = "#4f46e5",
            ThemeAccentColor = "#0ea5e9",
            BackgroundColor = "#f8fafc",
            FontFamily = "Inter",
            HeroHeadline = ev.Title,
            HeroSubheadline = $"{ev.Category} • {ev.StartDate:MMM dd, yyyy}",
            HighlightsJson = JsonSerializer.Serialize(new[] { "Instant Confirmation", "Limited Seats", ev.EventMode.ToString() }, JsonOptions),
            SectionsJson = JsonSerializer.Serialize(defaultSections, JsonOptions)
        };
    }

    private static List<RegistrationFormField> CreateDefaultFormFields(Guid eventId) =>
    [
        new RegistrationFormField
        {
            EventId = eventId,
            Label = "Organization / College",
            FieldKey = "organization_or_college",
            FieldType = FormFieldType.ShortText,
            Placeholder = "e.g., Addon Shareware / IIT",
            IsRequired = false,
            DisplayOrder = 0
        },
        new RegistrationFormField
        {
            EventId = eventId,
            Label = "Role / Designation",
            FieldKey = "designation",
            FieldType = FormFieldType.ShortText,
            Placeholder = "e.g., Software Developer / Student",
            IsRequired = false,
            DisplayOrder = 1
        }
    ];
}
