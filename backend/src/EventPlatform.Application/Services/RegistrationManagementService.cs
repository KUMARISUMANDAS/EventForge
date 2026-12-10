using System.Text;
using EventPlatform.Application.DTOs.Registration;
using EventPlatform.Application.Interfaces;
using EventPlatform.Domain.Entities;
using EventPlatform.Domain.Enums;
using EventPlatform.Domain.Exceptions;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Application.Services;

public interface IRegistrationManagementService
{
    Task<PagedResult<RegistrationDto>> GetRegistrationsAsync(
        Guid organizationId,
        Guid? eventId,
        Guid? ticketCategoryId,
        RegistrationStatus? status,
        string? search,
        DateOnly? fromDate,
        DateOnly? toDate,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default);
    Task<RegistrationDto> GetByIdAsync(Guid organizationId, Guid registrationId, CancellationToken cancellationToken = default);
    Task<RegistrationDto> UpdateStatusAsync(Guid organizationId, Guid registrationId, RegistrationStatus newStatus, CancellationToken cancellationToken = default);
    Task<RegistrationDto> CancelAsync(Guid organizationId, Guid registrationId, CancellationToken cancellationToken = default);
    Task<(string FileName, byte[] Content)> ExportCsvAsync(
        Guid organizationId,
        Guid? eventId,
        Guid? ticketCategoryId,
        RegistrationStatus? status,
        string? search,
        CancellationToken cancellationToken = default);
}

public sealed class RegistrationManagementService(IAppDbContext db) : IRegistrationManagementService
{
    public async Task<PagedResult<RegistrationDto>> GetRegistrationsAsync(
        Guid organizationId,
        Guid? eventId,
        Guid? ticketCategoryId,
        RegistrationStatus? status,
        string? search,
        DateOnly? fromDate,
        DateOnly? toDate,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = BuildFilteredQuery(organizationId, eventId, ticketCategoryId, status, search, fromDate, toDate);
        var total = await query.CountAsync(cancellationToken);

        var items = await query
            .OrderByDescending(r => r.RegisteredAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        return new PagedResult<RegistrationDto>
        {
            Items = items.Select(Map).ToList(),
            TotalCount = total,
            Page = page,
            PageSize = pageSize
        };
    }

    public async Task<RegistrationDto> GetByIdAsync(Guid organizationId, Guid registrationId, CancellationToken cancellationToken = default)
    {
        var reg = await db.Registrations.AsNoTracking()
            .AsSplitQuery()
            .Include(r => r.Event)
            .Include(r => r.Tickets).ThenInclude(t => t.TicketCategory)
            .Include(r => r.FieldValues)
            .FirstOrDefaultAsync(r => r.Id == registrationId && r.Event.OrganizationId == organizationId, cancellationToken)
            ?? throw new NotFoundException("Registration not found.");

        return Map(reg);
    }

    public async Task<RegistrationDto> UpdateStatusAsync(
        Guid organizationId,
        Guid registrationId,
        RegistrationStatus newStatus,
        CancellationToken cancellationToken = default)
    {
        if (newStatus == RegistrationStatus.Cancelled)
        {
            return await CancelAsync(organizationId, registrationId, cancellationToken);
        }

        var reg = await db.Registrations
            .AsSplitQuery()
            .Include(r => r.Event)
            .Include(r => r.Tickets).ThenInclude(t => t.TicketCategory)
            .Include(r => r.FieldValues)
            .FirstOrDefaultAsync(r => r.Id == registrationId && r.Event.OrganizationId == organizationId, cancellationToken)
            ?? throw new NotFoundException("Registration not found.");

        if (reg.Status == RegistrationStatus.Cancelled)
        {
            throw new BadRequestException("Cancelled registrations cannot be reactivated.");
        }

        reg.Status = newStatus;
        await db.SaveChangesAsync(cancellationToken);
        return Map(reg);
    }

    public async Task<RegistrationDto> CancelAsync(Guid organizationId, Guid registrationId, CancellationToken cancellationToken = default)
    {
        await using var tx = await db.BeginSerializableTransactionAsync(cancellationToken);

        var reg = await db.Registrations
            .AsSplitQuery()
            .Include(r => r.Event)
            .Include(r => r.Tickets).ThenInclude(t => t.TicketCategory)
            .Include(r => r.FieldValues)
            .FirstOrDefaultAsync(r => r.Id == registrationId && r.Event.OrganizationId == organizationId, cancellationToken)
            ?? throw new NotFoundException("Registration not found.");

        if (reg.Status == RegistrationStatus.Cancelled)
        {
            return Map(reg);
        }

        reg.Status = RegistrationStatus.Cancelled;

        foreach (var rt in reg.Tickets)
        {
            rt.TicketCategory.SoldQuantity = Math.Max(0, rt.TicketCategory.SoldQuantity - rt.Quantity);
            if (rt.TicketCategory.Status == TicketStatus.SoldOut && rt.TicketCategory.RemainingQuantity > 0)
            {
                rt.TicketCategory.Status = TicketStatus.Active;
            }
        }

        await db.SaveChangesAsync(cancellationToken);
        if (tx is not null)
        {
            await tx.CommitAsync(cancellationToken);
        }

        return Map(reg);
    }

    public async Task<(string FileName, byte[] Content)> ExportCsvAsync(
        Guid organizationId,
        Guid? eventId,
        Guid? ticketCategoryId,
        RegistrationStatus? status,
        string? search,
        CancellationToken cancellationToken = default)
    {
        var regs = await BuildFilteredQuery(organizationId, eventId, ticketCategoryId, status, search, null, null)
            .OrderByDescending(r => r.RegisteredAt)
            .ToListAsync(cancellationToken);

        var dynamicHeaders = regs
            .SelectMany(r => r.FieldValues)
            .Select(v => v.FieldLabel)
            .Distinct()
            .ToList();

        var sb = new StringBuilder();
        var baseHeaders = new List<string>
        {
            "Reference Number", "Event", "Full Name", "Email", "Mobile Number",
            "Ticket Category", "Quantity", "Unit Price", "Status", "Registered At (UTC)"
        };
        baseHeaders.AddRange(dynamicHeaders);
        sb.AppendLine(string.Join(",", baseHeaders.Select(EscapeCsv)));

        foreach (var r in regs)
        {
            var primaryTicket = r.Tickets.FirstOrDefault();
            var row = new List<string>
            {
                r.ReferenceNumber,
                r.Event.Title,
                r.FullName,
                r.Email,
                r.MobileNumber,
                primaryTicket?.TicketCategory.Name ?? string.Empty,
                r.Tickets.Sum(t => t.Quantity).ToString(),
                (primaryTicket?.UnitPrice ?? 0).ToString("0.00"),
                r.Status.ToString(),
                r.RegisteredAt.ToString("yyyy-MM-dd HH:mm:ss")
            };

            foreach (var header in dynamicHeaders)
            {
                var val = r.FieldValues.FirstOrDefault(v => v.FieldLabel == header)?.FieldValue ?? string.Empty;
                row.Add(val);
            }

            sb.AppendLine(string.Join(",", row.Select(EscapeCsv)));
        }

        var fileName = $"attendees-{DateTime.UtcNow:yyyyMMdd-HHmmss}.csv";
        return (fileName, Encoding.UTF8.GetPreamble().Concat(Encoding.UTF8.GetBytes(sb.ToString())).ToArray());
    }

    private IQueryable<Registration> BuildFilteredQuery(
        Guid organizationId,
        Guid? eventId,
        Guid? ticketCategoryId,
        RegistrationStatus? status,
        string? search,
        DateOnly? fromDate,
        DateOnly? toDate)
    {
        var query = db.Registrations.AsNoTracking()
            .AsSplitQuery()
            .Include(r => r.Event)
            .Include(r => r.Tickets).ThenInclude(t => t.TicketCategory)
            .Include(r => r.FieldValues)
            .Where(r => r.Event.OrganizationId == organizationId);

        if (eventId.HasValue)
        {
            query = query.Where(r => r.EventId == eventId.Value);
        }

        if (ticketCategoryId.HasValue)
        {
            query = query.Where(r => r.Tickets.Any(t => t.TicketCategoryId == ticketCategoryId.Value));
        }

        if (status.HasValue)
        {
            query = query.Where(r => r.Status == status.Value);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(r =>
                r.FullName.ToLower().Contains(term) ||
                r.Email.ToLower().Contains(term) ||
                r.MobileNumber.ToLower().Contains(term) ||
                r.ReferenceNumber.ToLower().Contains(term));
        }

        if (fromDate.HasValue)
        {
            var fromUtc = fromDate.Value.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
            query = query.Where(r => r.RegisteredAt >= fromUtc);
        }

        if (toDate.HasValue)
        {
            var toUtc = toDate.Value.ToDateTime(TimeOnly.MaxValue, DateTimeKind.Utc);
            query = query.Where(r => r.RegisteredAt <= toUtc);
        }

        return query;
    }

    internal static RegistrationDto Map(Registration r) => new()
    {
        Id = r.Id,
        EventId = r.EventId,
        EventTitle = r.Event?.Title ?? string.Empty,
        EventSlug = r.Event?.Slug ?? string.Empty,
        ReferenceNumber = r.ReferenceNumber,
        FullName = r.FullName,
        Email = r.Email,
        MobileNumber = r.MobileNumber,
        Status = r.Status,
        RegisteredAt = r.RegisteredAt,
        IsPaymentPending = r.Status == RegistrationStatus.PendingPayment,
        Notice = r.Status == RegistrationStatus.PendingPayment
            ? "Paid ticket checkout is currently marked as Pending Payment Integration."
            : null,
        Tickets = r.Tickets.Select(t => new RegistrationTicketDto
        {
            TicketCategoryId = t.TicketCategoryId,
            TicketCategoryName = t.TicketCategory?.Name ?? string.Empty,
            Quantity = t.Quantity,
            UnitPrice = t.UnitPrice
        }).ToList(),
        FieldValues = r.FieldValues.Select(v => new RegistrationFieldValueDto
        {
            FormFieldId = v.FormFieldId,
            FieldLabel = v.FieldLabel,
            FieldKey = v.FieldKey,
            FieldValue = v.FieldValue
        }).ToList()
    };

    private static string EscapeCsv(string? value)
    {
        if (string.IsNullOrEmpty(value)) return "\"\"";
        var sanitized = value;
        if (sanitized.StartsWith('=') || sanitized.StartsWith('+') || sanitized.StartsWith('-') || sanitized.StartsWith('@'))
        {
            sanitized = "'" + sanitized;
        }
        return $"\"{sanitized.Replace("\"", "\"\"")}\"";
    }
}
