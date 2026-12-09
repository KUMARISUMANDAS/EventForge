namespace EventPlatform.Domain.Entities;

public class EventLandingPage : BaseEntity
{
    public Guid EventId { get; set; }
    public Event Event { get; set; } = null!;

    public string TemplateKey { get; set; } = "modern";
    public string ThemePrimaryColor { get; set; } = "#4f46e5";
    public string ThemeAccentColor { get; set; } = "#0ea5e9";
    public string BackgroundColor { get; set; } = "#ffffff";
    public string FontFamily { get; set; } = "Inter";

    public string HeroHeadline { get; set; } = string.Empty;
    public string? HeroSubheadline { get; set; }
    public string HighlightsJson { get; set; } = "[]";
    public string SectionsJson { get; set; } = "[]";
}
