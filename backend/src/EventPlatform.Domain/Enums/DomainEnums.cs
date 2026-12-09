namespace EventPlatform.Domain.Enums;

public enum EventMode
{
    Offline = 0,
    Online = 1,
    Hybrid = 2
}

public enum EventStatus
{
    Draft = 0,
    Published = 1,
    Completed = 2,
    Cancelled = 3
}

public enum TicketStatus
{
    Active = 0,
    Paused = 1,
    SoldOut = 2
}

public enum RegistrationStatus
{
    Confirmed = 0,
    PendingPayment = 1,
    CheckedIn = 2,
    Cancelled = 3
}

public enum FormFieldType
{
    ShortText = 0,
    LongText = 1,
    Email = 2,
    Phone = 3,
    Number = 4,
    Dropdown = 5,
    Radio = 6,
    Checkbox = 7,
    Date = 8
}
