using EventPlatform.Application.DTOs.Ticket;
using EventPlatform.Application.Interfaces;
using EventPlatform.Domain.Entities;
using EventPlatform.Domain.Enums;
using EventPlatform.Domain.Exceptions;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Application.Services;

public interface ITicketCategoryService
{
    Task<List<TicketCategoryDto>> GetByEventAsync(Guid organizationId, Guid eventId, CancellationToken cancellationToken = default);
    Task<TicketCategoryDto> CreateAsync(Guid organizationId, Guid eventId, CreateOrUpdateTicketCategoryRequest request, CancellationToken cancellationToken = default);
    Task<TicketCategoryDto> UpdateAsync(Guid organizationId, Guid eventId, Guid ticketId, CreateOrUpdateTicketCategoryRequest request, CancellationToken cancellationToken = default);
    Task DeleteAsync(Guid organizationId, Guid eventId, Guid ticketId, CancellationToken cancellationToken = default);
}

public sealed class TicketCategoryService(IAppDbContext db) : ITicketCategoryService
{
    public async Task<List<TicketCategoryDto>> GetByEventAsync(Guid organizationId, Guid eventId, CancellationToken cancellationToken = default)
    {
        var exists = await db.Events.AsNoTracking()
            .AnyAsync(e => e.Id == eventId && e.OrganizationId == organizationId, cancellationToken);
        if (!exists) throw new NotFoundException("Event not found.");

        var list = await db.TicketCategories.AsNoTracking()
            .Where(t => t.EventId == eventId)
            .OrderBy(t => t.Price)
            .ThenBy(t => t.CreatedAt)
            .ToListAsync(cancellationToken);

        return list.Select(t => Map(t, DateTime.UtcNow)).ToList();
    }

    public async Task<TicketCategoryDto> CreateAsync(
        Guid organizationId,
        Guid eventId,
        CreateOrUpdateTicketCategoryRequest request,
        CancellationToken cancellationToken = default)
    {
        var ev = await db.Events.AsNoTracking()
            .FirstOrDefaultAsync(e => e.Id == eventId && e.OrganizationId == organizationId, cancellationToken)
            ?? throw new NotFoundException("Event not found.");

        ValidateSaleWindow(request);

        var ticket = new TicketCategory
        {
            EventId = ev.Id,
            Name = request.Name.Trim(),
            Description = request.Description?.Trim(),
            Price = request.Price,
            TotalQuantity = request.TotalQuantity,
            SoldQuantity = 0,
            SaleStartDate = request.SaleStartDate,
            SaleEndDate = request.SaleEndDate,
            Status = request.Status
        };

        db.TicketCategories.Add(ticket);
        await db.SaveChangesAsync(cancellationToken);

        return Map(ticket, DateTime.UtcNow);
    }

    public async Task<TicketCategoryDto> UpdateAsync(
        Guid organizationId,
        Guid eventId,
        Guid ticketId,
        CreateOrUpdateTicketCategoryRequest request,
        CancellationToken cancellationToken = default)
    {
        var ticket = await db.TicketCategories
            .Include(t => t.Event)
            .FirstOrDefaultAsync(t => t.Id == ticketId && t.EventId == eventId && t.Event.OrganizationId == organizationId, cancellationToken)
            ?? throw new NotFoundException("Ticket category not found.");

        ValidateSaleWindow(request);

        if (request.TotalQuantity < ticket.SoldQuantity)
        {
            throw new BadRequestException($"Total quantity cannot be less than already sold tickets ({ticket.SoldQuantity}).");
        }

        ticket.Name = request.Name.Trim();
        ticket.Description = request.Description?.Trim();
        ticket.Price = request.Price;
        ticket.TotalQuantity = request.TotalQuantity;
        ticket.SaleStartDate = request.SaleStartDate;
        ticket.SaleEndDate = request.SaleEndDate;

        if (ticket.TotalQuantity == ticket.SoldQuantity)
        {
            ticket.Status = TicketStatus.SoldOut;
        }
        else if (request.Status == TicketStatus.SoldOut && ticket.RemainingQuantity > 0)
        {
            ticket.Status = TicketStatus.Active;
        }
        else
        {
            ticket.Status = request.Status;
        }

        await db.SaveChangesAsync(cancellationToken);
        return Map(ticket, DateTime.UtcNow);
    }

    public async Task DeleteAsync(Guid organizationId, Guid eventId, Guid ticketId, CancellationToken cancellationToken = default)
    {
        var ticket = await db.TicketCategories
            .Include(t => t.Event)
            .FirstOrDefaultAsync(t => t.Id == ticketId && t.EventId == eventId && t.Event.OrganizationId == organizationId, cancellationToken)
            ?? throw new NotFoundException("Ticket category not found.");

        var hasRegistrations = await db.RegistrationTickets.AnyAsync(rt => rt.TicketCategoryId == ticket.Id, cancellationToken);
        if (hasRegistrations)
        {
            throw new ConflictException("Cannot delete a ticket category that already has registrations. Pause it instead.");
        }

        db.TicketCategories.Remove(ticket);
        await db.SaveChangesAsync(cancellationToken);
    }

    private static void ValidateSaleWindow(CreateOrUpdateTicketCategoryRequest request)
    {
        if (request.SaleStartDate.HasValue && request.SaleEndDate.HasValue && request.SaleEndDate.Value < request.SaleStartDate.Value)
        {
            throw new BadRequestException("Ticket sale end date cannot be earlier than sale start date.");
        }
    }

    internal static TicketCategoryDto Map(TicketCategory t, DateTime utcNow)
    {
        var inWindow = (!t.SaleStartDate.HasValue || t.SaleStartDate.Value <= utcNow) &&
                       (!t.SaleEndDate.HasValue || t.SaleEndDate.Value >= utcNow);
        var available = t.Status == TicketStatus.Active && t.RemainingQuantity > 0 && inWindow;

        return new TicketCategoryDto
        {
            Id = t.Id,
            EventId = t.EventId,
            Name = t.Name,
            Description = t.Description,
            Price = t.Price,
            TotalQuantity = t.TotalQuantity,
            SoldQuantity = t.SoldQuantity,
            RemainingQuantity = t.RemainingQuantity,
            SaleStartDate = t.SaleStartDate,
            SaleEndDate = t.SaleEndDate,
            Status = t.RemainingQuantity == 0 ? TicketStatus.SoldOut : t.Status,
            IsCurrentlyAvailable = available,
            CreatedAt = t.CreatedAt
        };
    }
}
