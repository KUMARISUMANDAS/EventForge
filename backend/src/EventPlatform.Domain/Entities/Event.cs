using EventPlatform.Domain.Enums;

namespace EventPlatform.Domain.Entities;

public class Event : BaseEntity
{
    public Guid OrganizationId { get; set; }
    public Organization Organization { get; set; } = null!;

    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;

    public EventMode EventMode { get; set; } = EventMode.Offline;
    public string? OnlineMeetingUrl { get; set; }

    public string? BannerImageUrl { get; set; }
    public string? LogoImageUrl { get; set; }
    public string? GalleryImageUrlsJson { get; set; }
    public string? PromoVideoUrl { get; set; }

    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }

    public string? Venue { get; set; }
    public string? FullAddress { get; set; }
    public string? City { get; set; }
    public string? State { get; set; }
    public string? Country { get; set; }

    public string OrganizerName { get; set; } = string.Empty;
    public string ContactEmail { get; set; } = string.Empty;
    public string ContactNumber { get; set; } = string.Empty;

    public int MaximumCapacity { get; set; }
    public EventStatus Status { get; set; } = EventStatus.Draft;
    public bool IsRegistrationOpen { get; set; } = true;

    public EventLandingPage? LandingPage { get; set; }
    public ICollection<RegistrationFormField> FormFields { get; set; } = [];
    public ICollection<TicketCategory> TicketCategories { get; set; } = [];
    public ICollection<Registration> Registrations { get; set; } = [];
}
