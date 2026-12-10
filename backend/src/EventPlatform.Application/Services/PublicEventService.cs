using System.Net;
using System.Text.RegularExpressions;
using EventPlatform.Application.DTOs.FormBuilder;
using EventPlatform.Application.DTOs.Registration;
using EventPlatform.Application.Interfaces;
using EventPlatform.Domain.Entities;
using EventPlatform.Domain.Enums;
using EventPlatform.Domain.Exceptions;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Application.Services;

public interface IPublicEventService
{
    Task<PublicEventDetailDto> GetPublicEventBySlugAsync(string slug, CancellationToken cancellationToken = default);
    Task<PublicEventDetailDto> GetPreviewByEventIdAsync(Guid organizationId, Guid eventId, CancellationToken cancellationToken = default);
    Task<RegistrationDto> RegisterAsync(string slug, PublicRegisterRequest request, CancellationToken cancellationToken = default);
    Task<RegistrationDto> GetConfirmationAsync(string slug, string referenceNumber, CancellationToken cancellationToken = default);
}

public sealed partial class PublicEventService(
    IAppDbContext db,
    IEmailService emailService) : IPublicEventService
{
    public async Task<PublicEventDetailDto> GetPublicEventBySlugAsync(string slug, CancellationToken cancellationToken = default)
    {
        var ev = await db.Events.AsNoTracking()
            .AsSplitQuery()
            .Include(e => e.Organization)
            .Include(e => e.LandingPage)
            .Include(e => e.FormFields)
            .Include(e => e.TicketCategories)
            .Include(e => e.Registrations)
            .FirstOrDefaultAsync(e => e.Slug == slug && e.Status == EventStatus.Published && e.Organization.IsActive, cancellationToken)
            ?? throw new NotFoundException("Published event not found.");

        return BuildPublicDetail(ev);
    }

    public async Task<PublicEventDetailDto> GetPreviewByEventIdAsync(Guid organizationId, Guid eventId, CancellationToken cancellationToken = default)
    {
        var ev = await db.Events.AsNoTracking()
            .AsSplitQuery()
            .Include(e => e.Organization)
            .Include(e => e.LandingPage)
            .Include(e => e.FormFields)
            .Include(e => e.TicketCategories)
            .Include(e => e.Registrations)
            .FirstOrDefaultAsync(e => e.Id == eventId && e.OrganizationId == organizationId, cancellationToken)
            ?? throw new NotFoundException("Event not found.");

        return BuildPublicDetail(ev);
    }

    public async Task<RegistrationDto> RegisterAsync(string slug, PublicRegisterRequest request, CancellationToken cancellationToken = default)
    {
        var now = DateTime.UtcNow;
        var today = DateOnly.FromDateTime(now);
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();

        await using var tx = await db.BeginSerializableTransactionAsync(cancellationToken);

        var ev = await db.Events
            .AsSplitQuery()
            .Include(e => e.Organization)
            .Include(e => e.FormFields)
            .Include(e => e.TicketCategories)
            .FirstOrDefaultAsync(e => e.Slug == slug && e.Status == EventStatus.Published && e.Organization.IsActive, cancellationToken)
            ?? throw new NotFoundException("Published event not found.");

        if (!ev.IsRegistrationOpen)
        {
            throw new BadRequestException("Registrations are closed for this event.");
        }

        if (ev.EndDate < today)
        {
            throw new BadRequestException("This event has already ended.");
        }

        var duplicateExists = await db.Registrations.AnyAsync(
            r => r.EventId == ev.Id && r.Email == normalizedEmail && r.Status != RegistrationStatus.Cancelled,
            cancellationToken);
        if (duplicateExists)
        {
            throw new ConflictException("A registration with this email address already exists for this event.");
        }

        var ticket = ev.TicketCategories.FirstOrDefault(t => t.Id == request.TicketCategoryId)
            ?? throw new NotFoundException("Selected ticket category was not found.");

        if (ticket.Status != TicketStatus.Active)
        {
            throw new BadRequestException("Selected ticket category is not currently active.");
        }

        if (ticket.SaleStartDate.HasValue && ticket.SaleStartDate.Value > now)
        {
            throw new BadRequestException("Ticket sales for this category have not started yet.");
        }

        if (ticket.SaleEndDate.HasValue && ticket.SaleEndDate.Value < now)
        {
            throw new BadRequestException("Ticket sales for this category have ended.");
        }

        if (ticket.RemainingQuantity < request.NumberOfTickets)
        {
            throw new BadRequestException($"Only {ticket.RemainingQuantity} ticket(s) remaining in '{ticket.Name}'.");
        }

        var totalEventSold = ev.TicketCategories.Sum(t => t.SoldQuantity);
        if (totalEventSold + request.NumberOfTickets > ev.MaximumCapacity)
        {
            var eventRemaining = Math.Max(0, ev.MaximumCapacity - totalEventSold);
            throw new BadRequestException($"Event capacity exceeded. Only {eventRemaining} total spot(s) remaining.");
        }

        var validatedFieldValues = ValidateDynamicFields(ev.FormFields.OrderBy(f => f.DisplayOrder).ToList(), request.FieldAnswers);

        ticket.SoldQuantity += request.NumberOfTickets;
        if (ticket.SoldQuantity >= ticket.TotalQuantity)
        {
            ticket.Status = TicketStatus.SoldOut;
        }

        var isPaid = ticket.Price > 0;
        var reference = $"REG-{now:yyyy}-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}";

        var registration = new Registration
        {
            EventId = ev.Id,
            ReferenceNumber = reference,
            FullName = request.FullName.Trim(),
            Email = normalizedEmail,
            MobileNumber = request.MobileNumber.Trim(),
            Status = isPaid ? RegistrationStatus.PendingPayment : RegistrationStatus.Confirmed,
            RegisteredAt = now,
            Tickets =
            [
                new RegistrationTicket
                {
                    TicketCategoryId = ticket.Id,
                    Quantity = request.NumberOfTickets,
                    UnitPrice = ticket.Price
                }
            ],
            FieldValues = validatedFieldValues
        };

        db.Registrations.Add(registration);
        await db.SaveChangesAsync(cancellationToken);

        if (tx is not null)
        {
            await tx.CommitAsync(cancellationToken);
        }

        var safeName = WebUtility.HtmlEncode(registration.FullName);
        var safeTitle = WebUtility.HtmlEncode(ev.Title);
        var safeRef = WebUtility.HtmlEncode(registration.ReferenceNumber);
        var paymentNote = isPaid
            ? "<p><strong>Payment Status:</strong> Pending Payment Integration. Your spot is reserved pending payment completion.</p>"
            : "<p><strong>Status:</strong> Confirmed (Complimentary / Free Registration)</p>";

        await emailService.SendEmailAsync(
            registration.Email,
            $"Registration Confirmation: {ev.Title} ({registration.ReferenceNumber})",
            $"<h2>Registration Received</h2><p>Hi {safeName},</p><p>Thank you for registering for <strong>{safeTitle}</strong>.</p><p><strong>Reference ID:</strong> {safeRef}</p><p><strong>Ticket:</strong> {WebUtility.HtmlEncode(ticket.Name)} x {request.NumberOfTickets}</p>{paymentNote}<p>Date: {ev.StartDate:MMM dd, yyyy} at {ev.StartTime:HH:mm}</p>",
            cancellationToken);

        return MapRegistration(registration, ev, ticket);
    }

    public async Task<RegistrationDto> GetConfirmationAsync(string slug, string referenceNumber, CancellationToken cancellationToken = default)
    {
        var reg = await db.Registrations.AsNoTracking()
            .AsSplitQuery()
            .Include(r => r.Event)
            .Include(r => r.Tickets).ThenInclude(t => t.TicketCategory)
            .Include(r => r.FieldValues)
            .FirstOrDefaultAsync(r => r.Event.Slug == slug && r.ReferenceNumber == referenceNumber, cancellationToken)
            ?? throw new NotFoundException("Registration confirmation not found.");

        return RegistrationManagementService.Map(reg);
    }

    private static PublicEventDetailDto BuildPublicDetail(Event ev)
    {
        var now = DateTime.UtcNow;
        var today = DateOnly.FromDateTime(now);
        var totalSold = ev.TicketCategories.Sum(t => t.SoldQuantity);
        var remainingCapacity = Math.Max(0, ev.MaximumCapacity - totalSold);
        var ticketDtos = ev.TicketCategories
            .OrderBy(t => t.Price)
            .ThenBy(t => t.CreatedAt)
            .Select(t => TicketCategoryService.Map(t, now))
            .ToList();

        string? closedReason = null;
        if (!ev.IsRegistrationOpen) closedReason = "Registrations have been closed by the organizer.";
        else if (ev.EndDate < today) closedReason = "This event has already concluded.";
        else if (remainingCapacity <= 0) closedReason = "Event capacity has been reached (Sold Out).";
        else if (!ticketDtos.Any(t => t.IsCurrentlyAvailable)) closedReason = "No ticket categories are currently available for registration.";

        var landingPage = ev.LandingPage is not null
            ? LandingPageService.Map(ev.LandingPage)
            : LandingPageService.Map(EventService.CreateDefaultLandingPage(ev));

        return new PublicEventDetailDto
        {
            Event = EventService.MapToDto(ev),
            OrganizationLogoUrl = ev.Organization?.LogoUrl,
            OrganizationDescription = ev.Organization?.Description,
            LandingPage = landingPage,
            FormFields = ev.FormFields.OrderBy(f => f.DisplayOrder).Select(FormBuilderService.Map).ToList(),
            TicketCategories = ticketDtos,
            RemainingEventCapacity = remainingCapacity,
            CanRegister = closedReason is null,
            RegistrationClosedReason = closedReason
        };
    }

    private static List<RegistrationFieldValue> ValidateDynamicFields(
        List<RegistrationFormField> fields,
        List<PublicRegistrationFieldAnswerRequest> answers)
    {
        var answerMap = answers
            .GroupBy(a => a.FieldKey, StringComparer.OrdinalIgnoreCase)
            .ToDictionary(g => g.Key, g => g.First(), StringComparer.OrdinalIgnoreCase);

        var result = new List<RegistrationFieldValue>();

        foreach (var field in fields)
        {
            answerMap.TryGetValue(field.FieldKey, out var submitted);
            var value = submitted?.FieldValue?.Trim() ?? string.Empty;

            if (field.IsRequired && string.IsNullOrWhiteSpace(value))
            {
                throw new BadRequestException($"'{field.Label}' is required.");
            }

            if (!string.IsNullOrWhiteSpace(value))
            {
                var dto = FormBuilderService.Map(field);

                if (field.FieldType == FormFieldType.Email && !EmailRegex().IsMatch(value))
                {
                    throw new BadRequestException($"'{field.Label}' must be a valid email address.");
                }

                if (field.FieldType == FormFieldType.Phone && !PhoneRegex().IsMatch(value))
                {
                    throw new BadRequestException($"'{field.Label}' must be a valid phone number.");
                }

                if (field.FieldType == FormFieldType.Number)
                {
                    if (!double.TryParse(value, out var num))
                    {
                        throw new BadRequestException($"'{field.Label}' must be a valid number.");
                    }
                    if (dto.ValidationRules?.Min is not null && num < dto.ValidationRules.Min.Value)
                    {
                        throw new BadRequestException($"'{field.Label}' must be at least {dto.ValidationRules.Min.Value}.");
                    }
                    if (dto.ValidationRules?.Max is not null && num > dto.ValidationRules.Max.Value)
                    {
                        throw new BadRequestException($"'{field.Label}' must be at most {dto.ValidationRules.Max.Value}.");
                    }
                }

                if (dto.ValidationRules?.MinLength is not null && value.Length < dto.ValidationRules.MinLength.Value)
                {
                    throw new BadRequestException($"'{field.Label}' must be at least {dto.ValidationRules.MinLength.Value} characters.");
                }

                if (dto.ValidationRules?.MaxLength is not null && value.Length > dto.ValidationRules.MaxLength.Value)
                {
                    throw new BadRequestException($"'{field.Label}' must be at most {dto.ValidationRules.MaxLength.Value} characters.");
                }

                if (field.FieldType is FormFieldType.Dropdown or FormFieldType.Radio &&
                    dto.Options.Count > 0 &&
                    !dto.Options.Contains(value, StringComparer.OrdinalIgnoreCase))
                {
                    throw new BadRequestException($"Invalid option selected for '{field.Label}'.");
                }
            }

            if (!string.IsNullOrWhiteSpace(value) || field.IsRequired)
            {
                result.Add(new RegistrationFieldValue
                {
                    FormFieldId = field.Id,
                    FieldLabel = field.Label,
                    FieldKey = field.FieldKey,
                    FieldValue = value
                });
            }
        }

        return result;
    }

    private static RegistrationDto MapRegistration(Registration r, Event ev, TicketCategory ticket) => new()
    {
        Id = r.Id,
        EventId = ev.Id,
        EventTitle = ev.Title,
        EventSlug = ev.Slug,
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
            TicketCategoryName = ticket.Name,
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

    [GeneratedRegex(@"^[^@\s]+@[^@\s]+\.[^@\s]+$")]
    private static partial Regex EmailRegex();

    [GeneratedRegex(@"^[+\d\s().-]{7,25}$")]
    private static partial Regex PhoneRegex();
}
