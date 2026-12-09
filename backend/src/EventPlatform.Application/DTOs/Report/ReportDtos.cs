using EventPlatform.Application.DTOs.Event;
using EventPlatform.Application.DTOs.Registration;

namespace EventPlatform.Application.DTOs.Report;

public sealed class DailyTrendPointDto
{
    public string Date { get; set; } = string.Empty;
    public int Registrations { get; set; }
    public int TicketsSold { get; set; }
}

public sealed class DashboardSummaryDto
{
    public int TotalEvents { get; set; }
    public int PublishedEvents { get; set; }
    public int DraftEvents { get; set; }
    public int TotalRegistrations { get; set; }
    public int TotalTicketsSold { get; set; }
    public List<EventDto> UpcomingEvents { get; set; } = [];
    public List<EventDto> PastEvents { get; set; } = [];
    public List<RegistrationDto> RecentRegistrations { get; set; } = [];
    public List<DailyTrendPointDto> RegistrationTrend { get; set; } = [];
}

public sealed class EventRegistrationReportItemDto
{
    public Guid EventId { get; set; }
    public string EventTitle { get; set; } = string.Empty;
    public string EventSlug { get; set; } = string.Empty;
    public int TotalRegistrations { get; set; }
    public int ConfirmedRegistrations { get; set; }
    public int PendingPaymentRegistrations { get; set; }
    public int CancelledRegistrations { get; set; }
    public int MaximumCapacity { get; set; }
    public int TicketsSold { get; set; }
    public int TicketsRemaining { get; set; }
}

public sealed class TicketCategorySalesReportItemDto
{
    public Guid TicketCategoryId { get; set; }
    public Guid EventId { get; set; }
    public string EventTitle { get; set; } = string.Empty;
    public string TicketName { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public int TotalQuantity { get; set; }
    public int SoldQuantity { get; set; }
    public int RemainingQuantity { get; set; }
}

public sealed class ReportsOverviewDto
{
    public int TotalRegistrations { get; set; }
    public int TotalTicketsSold { get; set; }
    public int TotalAvailableTickets { get; set; }
    public List<EventRegistrationReportItemDto> EventWiseRegistrations { get; set; } = [];
    public List<TicketCategorySalesReportItemDto> TicketCategorySales { get; set; } = [];
    public List<DailyTrendPointDto> RegistrationTrends { get; set; } = [];
}
