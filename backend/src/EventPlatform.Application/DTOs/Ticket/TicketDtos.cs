using System.ComponentModel.DataAnnotations;
using EventPlatform.Domain.Enums;

namespace EventPlatform.Application.DTOs.Ticket;

public sealed class TicketCategoryDto
{
    public Guid Id { get; set; }
    public Guid EventId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public decimal Price { get; set; }
    public int TotalQuantity { get; set; }
    public int SoldQuantity { get; set; }
    public int RemainingQuantity { get; set; }
    public DateTime? SaleStartDate { get; set; }
    public DateTime? SaleEndDate { get; set; }
    public TicketStatus Status { get; set; }
    public bool IsCurrentlyAvailable { get; set; }
    public DateTime CreatedAt { get; set; }
}

public sealed class CreateOrUpdateTicketCategoryRequest
{
    [Required, MaxLength(120)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(500)]
    public string? Description { get; set; }

    [Range(0, 1000000)]
    public decimal Price { get; set; }

    [Range(1, 1000000)]
    public int TotalQuantity { get; set; }

    public DateTime? SaleStartDate { get; set; }
    public DateTime? SaleEndDate { get; set; }
    public TicketStatus Status { get; set; } = TicketStatus.Active;
}
