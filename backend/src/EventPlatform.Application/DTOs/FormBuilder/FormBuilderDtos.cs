using System.ComponentModel.DataAnnotations;
using EventPlatform.Domain.Enums;

namespace EventPlatform.Application.DTOs.FormBuilder;

public sealed class ValidationRulesDto
{
    public int? MinLength { get; set; }
    public int? MaxLength { get; set; }
    public double? Min { get; set; }
    public double? Max { get; set; }
}

public sealed class FormFieldDto
{
    public Guid? Id { get; set; }

    [Required, MaxLength(150)]
    public string Label { get; set; } = string.Empty;

    [Required, MaxLength(80)]
    public string FieldKey { get; set; } = string.Empty;

    public FormFieldType FieldType { get; set; } = FormFieldType.ShortText;

    [MaxLength(200)]
    public string? Placeholder { get; set; }

    public bool IsRequired { get; set; }
    public int DisplayOrder { get; set; }
    public List<string> Options { get; set; } = [];
    public ValidationRulesDto? ValidationRules { get; set; }
}

public sealed class SaveFormFieldsRequest
{
    [Required]
    public List<FormFieldDto> Fields { get; set; } = [];
}
