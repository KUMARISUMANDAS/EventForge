using EventPlatform.Domain.Enums;

namespace EventPlatform.Domain.Entities;

public class RegistrationFormField : BaseEntity
{
    public Guid EventId { get; set; }
    public Event Event { get; set; } = null!;

    public string Label { get; set; } = string.Empty;
    public string FieldKey { get; set; } = string.Empty;
    public FormFieldType FieldType { get; set; } = FormFieldType.ShortText;
    public string? Placeholder { get; set; }
    public bool IsRequired { get; set; }
    public int DisplayOrder { get; set; }
    public string? OptionsJson { get; set; }
    public string? ValidationRulesJson { get; set; }
}
