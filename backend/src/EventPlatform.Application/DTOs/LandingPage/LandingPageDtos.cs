using System.ComponentModel.DataAnnotations;
using System.Text.Json;

namespace EventPlatform.Application.DTOs.LandingPage;

public sealed class LandingPageSectionDto
{
    [Required, MaxLength(80)]
    public string Id { get; set; } = string.Empty;

    [Required, MaxLength(50)]
    public string Type { get; set; } = string.Empty; // about, schedule, speakers, sponsors, venue, faqs, contact

    [Required, MaxLength(150)]
    public string Title { get; set; } = string.Empty;

    public bool IsVisible { get; set; } = true;
    public int Order { get; set; }
    public JsonElement Content { get; set; }
}

public sealed class EventLandingPageDto
{
    public Guid EventId { get; set; }
    public string TemplateKey { get; set; } = "modern";
    public string ThemePrimaryColor { get; set; } = "#4f46e5";
    public string ThemeAccentColor { get; set; } = "#0ea5e9";
    public string BackgroundColor { get; set; } = "#ffffff";
    public string FontFamily { get; set; } = "Inter";
    public string HeroHeadline { get; set; } = string.Empty;
    public string? HeroSubheadline { get; set; }
    public List<string> Highlights { get; set; } = [];
    public List<LandingPageSectionDto> Sections { get; set; } = [];
    public DateTime UpdatedAt { get; set; }
}

public sealed class UpdateLandingPageRequest
{
    [Required, MaxLength(40)]
    public string TemplateKey { get; set; } = "modern";

    [Required, MaxLength(20)]
    public string ThemePrimaryColor { get; set; } = "#4f46e5";

    [Required, MaxLength(20)]
    public string ThemeAccentColor { get; set; } = "#0ea5e9";

    [Required, MaxLength(20)]
    public string BackgroundColor { get; set; } = "#ffffff";

    [Required, MaxLength(80)]
    public string FontFamily { get; set; } = "Inter";

    [Required, MaxLength(250)]
    public string HeroHeadline { get; set; } = string.Empty;

    [MaxLength(500)]
    public string? HeroSubheadline { get; set; }

    public List<string> Highlights { get; set; } = [];
    public List<LandingPageSectionDto> Sections { get; set; } = [];
}
