using EventPlatform.Application.DTOs.Report;
using EventPlatform.Application.Interfaces;
using EventPlatform.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Application.Services;

public interface IReportService
{
    Task<DashboardSummaryDto> GetDashboardSummaryAsync(Guid organizationId, CancellationToken cancellationToken = default);
    Task<ReportsOverviewDto> GetReportsOverviewAsync(Guid organizationId, Guid? eventId, CancellationToken cancellationToken = default);
}

public sealed class ReportService(IAppDbContext db) : IReportService
{
    public async Task<DashboardSummaryDto> GetDashboardSummaryAsync(Guid organizationId, CancellationToken cancellationToken = default)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        var events = await db.Events.AsNoTracking()
            .AsSplitQuery()
            .Include(e => e.Organization)
            .Include(e => e.TicketCategories)
            .Include(e => e.Registrations)
            .Where(e => e.OrganizationId == organizationId)
            .OrderBy(e => e.StartDate)
            .ToListAsync(cancellationToken);

        var recentRegistrations = await db.Registrations.AsNoTracking()
            .AsSplitQuery()
            .Include(r => r.Event)
            .Include(r => r.Tickets).ThenInclude(t => t.TicketCategory)
            .Include(r => r.FieldValues)
            .Where(r => r.Event.OrganizationId == organizationId)
            .OrderByDescending(r => r.RegisteredAt)
            .Take(8)
            .ToListAsync(cancellationToken);

        var trendStart = DateTime.UtcNow.Date.AddDays(-13);
        var trendRegs = await db.Registrations.AsNoTracking()
            .Include(r => r.Tickets)
            .Where(r => r.Event.OrganizationId == organizationId && r.Status != RegistrationStatus.Cancelled && r.RegisteredAt >= trendStart)
            .ToListAsync(cancellationToken);

        var trend = Enumerable.Range(0, 14)
            .Select(offset =>
            {
                var day = trendStart.AddDays(offset);
                var dayRegs = trendRegs.Where(r => r.RegisteredAt.Date == day).ToList();
                return new DailyTrendPointDto
                {
                    Date = day.ToString("MMM dd"),
                    Registrations = dayRegs.Count,
                    TicketsSold = dayRegs.Sum(r => r.Tickets.Sum(t => t.Quantity))
                };
            })
            .ToList();

        return new DashboardSummaryDto
        {
            TotalEvents = events.Count,
            PublishedEvents = events.Count(e => e.Status == EventStatus.Published),
            DraftEvents = events.Count(e => e.Status == EventStatus.Draft),
            TotalRegistrations = events.Sum(e => e.Registrations.Count(r => r.Status != RegistrationStatus.Cancelled)),
            TotalTicketsSold = events.Sum(e => e.TicketCategories.Sum(t => t.SoldQuantity)),
            UpcomingEvents = events
                .Where(e => e.EndDate >= today && e.Status != EventStatus.Cancelled)
                .OrderBy(e => e.StartDate)
                .Take(5)
                .Select(EventService.MapToDto)
                .ToList(),
            PastEvents = events
                .Where(e => e.EndDate < today || e.Status == EventStatus.Completed)
                .OrderByDescending(e => e.EndDate)
                .Take(5)
                .Select(EventService.MapToDto)
                .ToList(),
            RecentRegistrations = recentRegistrations.Select(RegistrationManagementService.Map).ToList(),
            RegistrationTrend = trend
        };
    }

    public async Task<ReportsOverviewDto> GetReportsOverviewAsync(Guid organizationId, Guid? eventId, CancellationToken cancellationToken = default)
    {
        var eventsQuery = db.Events.AsNoTracking()
            .AsSplitQuery()
            .Include(e => e.TicketCategories)
            .Include(e => e.Registrations).ThenInclude(r => r.Tickets)
            .Where(e => e.OrganizationId == organizationId);

        if (eventId.HasValue)
        {
            eventsQuery = eventsQuery.Where(e => e.Id == eventId.Value);
        }

        var events = await eventsQuery.OrderByDescending(e => e.CreatedAt).ToListAsync(cancellationToken);

        var eventWise = events.Select(e =>
        {
            var activeRegs = e.Registrations.Where(r => r.Status != RegistrationStatus.Cancelled).ToList();
            var sold = e.TicketCategories.Sum(t => t.SoldQuantity);
            return new EventRegistrationReportItemDto
            {
                EventId = e.Id,
                EventTitle = e.Title,
                EventSlug = e.Slug,
                TotalRegistrations = activeRegs.Count,
                ConfirmedRegistrations = e.Registrations.Count(r => r.Status == RegistrationStatus.Confirmed || r.Status == RegistrationStatus.CheckedIn),
                PendingPaymentRegistrations = e.Registrations.Count(r => r.Status == RegistrationStatus.PendingPayment),
                CancelledRegistrations = e.Registrations.Count(r => r.Status == RegistrationStatus.Cancelled),
                MaximumCapacity = e.MaximumCapacity,
                TicketsSold = sold,
                TicketsRemaining = Math.Max(0, e.MaximumCapacity - sold)
            };
        }).ToList();

        var ticketSales = events
            .SelectMany(e => e.TicketCategories.Select(t => new TicketCategorySalesReportItemDto
            {
                TicketCategoryId = t.Id,
                EventId = e.Id,
                EventTitle = e.Title,
                TicketName = t.Name,
                Price = t.Price,
                TotalQuantity = t.TotalQuantity,
                SoldQuantity = t.SoldQuantity,
                RemainingQuantity = t.RemainingQuantity
            }))
            .ToList();

        var trendStart = DateTime.UtcNow.Date.AddDays(-29);
        var allRegs = events
            .SelectMany(e => e.Registrations)
            .Where(r => r.Status != RegistrationStatus.Cancelled && r.RegisteredAt >= trendStart)
            .ToList();

        var trend = Enumerable.Range(0, 30)
            .Select(offset =>
            {
                var day = trendStart.AddDays(offset);
                var dayRegs = allRegs.Where(r => r.RegisteredAt.Date == day).ToList();
                return new DailyTrendPointDto
                {
                    Date = day.ToString("MMM dd"),
                    Registrations = dayRegs.Count,
                    TicketsSold = dayRegs.Sum(r => r.Tickets.Sum(t => t.Quantity))
                };
            })
            .ToList();

        return new ReportsOverviewDto
        {
            TotalRegistrations = eventWise.Sum(x => x.TotalRegistrations),
            TotalTicketsSold = ticketSales.Sum(x => x.SoldQuantity),
            TotalAvailableTickets = ticketSales.Sum(x => x.RemainingQuantity),
            EventWiseRegistrations = eventWise,
            TicketCategorySales = ticketSales,
            RegistrationTrends = trend
        };
    }
}
