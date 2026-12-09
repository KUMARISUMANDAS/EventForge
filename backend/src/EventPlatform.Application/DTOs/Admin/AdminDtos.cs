namespace EventPlatform.Application.DTOs.Admin;

public sealed class AdminOverviewDto
{
    public int TotalOrganizations { get; set; }
    public int ActiveOrganizations { get; set; }
    public int TotalEvents { get; set; }
    public int PublishedEvents { get; set; }
    public int TotalRegistrations { get; set; }
}

public sealed class AdminOrganizationDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public bool IsActive { get; set; }
    public int EventCount { get; set; }
    public int TotalRegistrations { get; set; }
    public DateTime CreatedAt { get; set; }
}

public sealed class AdminEventDto
{
    public Guid Id { get; set; }
    public Guid OrganizationId { get; set; }
    public string OrganizationName { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public int RegistrationCount { get; set; }
    public DateOnly StartDate { get; set; }
}
