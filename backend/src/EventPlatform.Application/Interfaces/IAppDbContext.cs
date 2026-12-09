using EventPlatform.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace EventPlatform.Application.Interfaces;

public interface IAppDbContext
{
    DbSet<Organization> Organizations { get; }
    DbSet<ApplicationUser> Users { get; }
    DbSet<Event> Events { get; }
    DbSet<EventLandingPage> EventLandingPages { get; }
    DbSet<RegistrationFormField> RegistrationFormFields { get; }
    DbSet<TicketCategory> TicketCategories { get; }
    DbSet<Registration> Registrations { get; }
    DbSet<RegistrationTicket> RegistrationTickets { get; }
    DbSet<RegistrationFieldValue> RegistrationFieldValues { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
    Task<IDbContextTransaction?> BeginSerializableTransactionAsync(CancellationToken cancellationToken = default);
}
