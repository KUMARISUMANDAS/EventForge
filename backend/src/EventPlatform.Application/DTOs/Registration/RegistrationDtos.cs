using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.DTOs.Event;
using EventPlatform.Application.DTOs.FormBuilder;
using EventPlatform.Application.DTOs.LandingPage;
using EventPlatform.Application.DTOs.Ticket;
using EventPlatform.Domain.Enums;

namespace EventPlatform.Application.DTOs.Registration;

public sealed class PublicEventDetailDto
{
    public EventDto Event { get; set; } = null!;
    public string? OrganizationLogoUrl { get; set; }
    public string? OrganizationDescription { get; set; }
    public EventLandingPageDto LandingPage { get; set; } = null!;
    public List<FormFieldDto> FormFields { get; set; } = [];
    public List<TicketCategoryDto> TicketCategories { get; set; } = [];
    public int RemainingEventCapacity { get; set; }
    public bool CanRegister { get; set; }
    public string? RegistrationClosedReason { get; set; }
}

public sealed class PublicRegistrationFieldAnswerRequest
{
    public Guid? FormFieldId { get; set; }

    [Required, MaxLength(80)]
    public string FieldKey { get; set; } = string.Empty;

    [MaxLength(150)]
    public string FieldLabel { get; set; } = string.Empty;

    [MaxLength(4000)]
    public string FieldValue { get; set; } = string.Empty;
}

public sealed class PublicRegisterRequest
{
    [Required, MaxLength(150)]
    public string FullName { get; set; } = string.Empty;

    [Required, EmailAddress, MaxLength(200)]
    public string Email { get; set; } = string.Empty;

    [Required, Phone, MaxLength(30)]
    public string MobileNumber { get; set; } = string.Empty;

    [Required]
    public Guid TicketCategoryId { get; set; }

    [Range(1, 20)]
    public int NumberOfTickets { get; set; } = 1;

    public List<PublicRegistrationFieldAnswerRequest> FieldAnswers { get; set; } = [];
}

public sealed class RegistrationTicketDto
{
    public Guid TicketCategoryId { get; set; }
    public string TicketCategoryName { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
}

public sealed class RegistrationFieldValueDto
{
    public Guid? FormFieldId { get; set; }
    public string FieldLabel { get; set; } = string.Empty;
    public string FieldKey { get; set; } = string.Empty;
    public string FieldValue { get; set; } = string.Empty;
}

public sealed class RegistrationDto
{
    public Guid Id { get; set; }
    public Guid EventId { get; set; }
    public string EventTitle { get; set; } = string.Empty;
    public string EventSlug { get; set; } = string.Empty;
    public string ReferenceNumber { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string MobileNumber { get; set; } = string.Empty;
    public RegistrationStatus Status { get; set; }
    public DateTime RegisteredAt { get; set; }
    public bool IsPaymentPending { get; set; }
    public string? Notice { get; set; }
    public List<RegistrationTicketDto> Tickets { get; set; } = [];
    public List<RegistrationFieldValueDto> FieldValues { get; set; } = [];
}

public sealed class UpdateRegistrationStatusRequest
{
    [Required]
    public RegistrationStatus Status { get; set; }
}

public sealed class PagedResult<T>
{
    public IReadOnlyList<T> Items { get; set; } = [];
    public int TotalCount { get; set; }
    public int Page { get; set; }
    public int PageSize { get; set; }
}
