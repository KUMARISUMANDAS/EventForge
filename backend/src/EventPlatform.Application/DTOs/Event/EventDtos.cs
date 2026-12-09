using System.ComponentModel.DataAnnotations;
using EventPlatform.Domain.Enums;

namespace EventPlatform.Application.DTOs.Event;

public sealed class EventDto
{
    public Guid Id { get; set; }
    public Guid OrganizationId { get; set; }
    public string OrganizationName { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public EventMode EventMode { get; set; }
    public string? OnlineMeetingUrl { get; set; }
    public string? BannerImageUrl { get; set; }
    public string? LogoImageUrl { get; set; }
    public IReadOnlyList<string> GalleryImageUrls { get; set; } = [];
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
    public EventStatus Status { get; set; }
    public bool IsRegistrationOpen { get; set; }
    public int TotalRegistrations { get; set; }
    public int TotalTicketsSold { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public sealed class CreateOrUpdateEventRequest
{
    [Required, MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(220)]
    public string? Slug { get; set; }

    [Required, MaxLength(8000)]
    public string Description { get; set; } = string.Empty;

    [Required, MaxLength(100)]
    public string Category { get; set; } = string.Empty;

    public EventMode EventMode { get; set; } = EventMode.Offline;

    [MaxLength(500)]
    public string? OnlineMeetingUrl { get; set; }

    [MaxLength(500)]
    public string? BannerImageUrl { get; set; }

    [MaxLength(500)]
    public string? LogoImageUrl { get; set; }

    public List<string> GalleryImageUrls { get; set; } = [];

    [MaxLength(500)]
    public string? PromoVideoUrl { get; set; }

    [Required]
    public DateOnly StartDate { get; set; }

    [Required]
    public DateOnly EndDate { get; set; }

    [Required]
    public TimeOnly StartTime { get; set; }

    [Required]
    public TimeOnly EndTime { get; set; }

    [MaxLength(200)]
    public string? Venue { get; set; }

    [MaxLength(400)]
    public string? FullAddress { get; set; }

    [MaxLength(100)]
    public string? City { get; set; }

    [MaxLength(100)]
    public string? State { get; set; }

    [MaxLength(100)]
    public string? Country { get; set; }

    [Required, MaxLength(150)]
    public string OrganizerName { get; set; } = string.Empty;

    [Required, EmailAddress, MaxLength(200)]
    public string ContactEmail { get; set; } = string.Empty;

    [Required, Phone, MaxLength(30)]
    public string ContactNumber { get; set; } = string.Empty;

    [Range(1, 1000000)]
    public int MaximumCapacity { get; set; } = 100;
}

public sealed class UpdateEventStatusRequest
{
    public EventStatus? Status { get; set; }
    public bool? IsRegistrationOpen { get; set; }
}
