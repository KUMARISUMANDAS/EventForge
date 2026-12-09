using EventPlatform.Domain.Enums;

namespace EventPlatform.Domain.Entities;

public class Registration : BaseEntity
{
    public Guid EventId { get; set; }
    public Event Event { get; set; } = null!;

    public string ReferenceNumber { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string MobileNumber { get; set; } = string.Empty;
    public RegistrationStatus Status { get; set; } = RegistrationStatus.Confirmed;
    public DateTime RegisteredAt { get; set; } = DateTime.UtcNow;

    public ICollection<RegistrationTicket> Tickets { get; set; } = [];
    public ICollection<RegistrationFieldValue> FieldValues { get; set; } = [];
}

public class RegistrationTicket : BaseEntity
{
    public Guid RegistrationId { get; set; }
    public Registration Registration { get; set; } = null!;

    public Guid TicketCategoryId { get; set; }
    public TicketCategory TicketCategory { get; set; } = null!;

    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
}

public class RegistrationFieldValue : BaseEntity
{
    public Guid RegistrationId { get; set; }
    public Registration Registration { get; set; } = null!;

    public Guid? FormFieldId { get; set; }
    public RegistrationFormField? FormField { get; set; }

    public string FieldLabel { get; set; } = string.Empty;
    public string FieldKey { get; set; } = string.Empty;
    public string FieldValue { get; set; } = string.Empty;
}
