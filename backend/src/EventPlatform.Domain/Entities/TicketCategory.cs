using System.ComponentModel.DataAnnotations.Schema;
using EventPlatform.Domain.Enums;

namespace EventPlatform.Domain.Entities;

public class TicketCategory : BaseEntity
{
    public Guid EventId { get; set; }
    public Event Event { get; set; } = null!;

    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public decimal Price { get; set; }
    public int TotalQuantity { get; set; }
    public int SoldQuantity { get; set; }
    public DateTime? SaleStartDate { get; set; }
    public DateTime? SaleEndDate { get; set; }
    public TicketStatus Status { get; set; } = TicketStatus.Active;

    public byte[] RowVersion { get; set; } = [];

    [NotMapped]
    public int RemainingQuantity => Math.Max(0, TotalQuantity - SoldQuantity);

    public ICollection<RegistrationTicket> RegistrationTickets { get; set; } = [];
}
