using System.Data;
using EventPlatform.Application.Interfaces;
using EventPlatform.Domain.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace EventPlatform.Infrastructure.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options)
    : IdentityDbContext<ApplicationUser, IdentityRole<Guid>, Guid>(options), IAppDbContext
{
    public DbSet<Organization> Organizations => Set<Organization>();
    public DbSet<Event> Events => Set<Event>();
    public DbSet<EventLandingPage> EventLandingPages => Set<EventLandingPage>();
    public DbSet<RegistrationFormField> RegistrationFormFields => Set<RegistrationFormField>();
    public DbSet<TicketCategory> TicketCategories => Set<TicketCategory>();
    public DbSet<Registration> Registrations => Set<Registration>();
    public DbSet<RegistrationTicket> RegistrationTickets => Set<RegistrationTicket>();
    public DbSet<RegistrationFieldValue> RegistrationFieldValues => Set<RegistrationFieldValue>();

    public async Task<IDbContextTransaction?> BeginSerializableTransactionAsync(CancellationToken cancellationToken = default)
    {
        if (!Database.IsRelational())
        {
            return null;
        }

        return await Database.BeginTransactionAsync(IsolationLevel.Serializable, cancellationToken);
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        var now = DateTime.UtcNow;

        foreach (var entry in ChangeTracker.Entries<BaseEntity>())
        {
            if (entry.State == EntityState.Added)
            {
                entry.Entity.CreatedAt = now;
                entry.Entity.UpdatedAt = now;
            }
            else if (entry.State == EntityState.Modified)
            {
                entry.Entity.UpdatedAt = now;
            }
        }

        foreach (var entry in ChangeTracker.Entries<ApplicationUser>())
        {
            if (entry.State == EntityState.Added)
            {
                entry.Entity.CreatedAt = now;
                entry.Entity.UpdatedAt = now;
            }
            else if (entry.State == EntityState.Modified)
            {
                entry.Entity.UpdatedAt = now;
            }
        }

        return base.SaveChangesAsync(cancellationToken);
    }

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<Organization>(e =>
        {
            e.ToTable("Organizations");
            e.HasKey(x => x.Id);
            e.Property(x => x.Name).HasMaxLength(150).IsRequired();
            e.Property(x => x.Slug).HasMaxLength(180).IsRequired();
            e.Property(x => x.Email).HasMaxLength(200).IsRequired();
            e.Property(x => x.Phone).HasMaxLength(30).IsRequired();
            e.Property(x => x.LogoUrl).HasMaxLength(500);
            e.Property(x => x.Website).HasMaxLength(300);
            e.Property(x => x.Description).HasMaxLength(2000);
            e.HasIndex(x => x.Slug).IsUnique();
            e.HasIndex(x => x.Email);
        });

        builder.Entity<ApplicationUser>(e =>
        {
            e.Property(x => x.FullName).HasMaxLength(120).IsRequired();
            e.HasOne(x => x.Organization)
                .WithMany(o => o.Users)
                .HasForeignKey(x => x.OrganizationId)
                .OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => x.OrganizationId);
        });

        builder.Entity<Event>(e =>
        {
            e.ToTable("Events");
            e.HasKey(x => x.Id);
            e.Property(x => x.Title).HasMaxLength(200).IsRequired();
            e.Property(x => x.Slug).HasMaxLength(220).IsRequired();
            e.Property(x => x.Description).HasMaxLength(8000).IsRequired();
            e.Property(x => x.Category).HasMaxLength(100).IsRequired();
            e.Property(x => x.OnlineMeetingUrl).HasMaxLength(500);
            e.Property(x => x.BannerImageUrl).HasMaxLength(500);
            e.Property(x => x.LogoImageUrl).HasMaxLength(500);
            e.Property(x => x.PromoVideoUrl).HasMaxLength(500);
            e.Property(x => x.Venue).HasMaxLength(200);
            e.Property(x => x.FullAddress).HasMaxLength(400);
            e.Property(x => x.City).HasMaxLength(100);
            e.Property(x => x.State).HasMaxLength(100);
            e.Property(x => x.Country).HasMaxLength(100);
            e.Property(x => x.OrganizerName).HasMaxLength(150).IsRequired();
            e.Property(x => x.ContactEmail).HasMaxLength(200).IsRequired();
            e.Property(x => x.ContactNumber).HasMaxLength(30).IsRequired();

            e.HasIndex(x => x.Slug).IsUnique();
            e.HasIndex(x => new { x.OrganizationId, x.Status });
            e.HasIndex(x => x.StartDate);

            e.HasOne(x => x.Organization)
                .WithMany(o => o.Events)
                .HasForeignKey(x => x.OrganizationId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<EventLandingPage>(e =>
        {
            e.ToTable("EventLandingPages");
            e.HasKey(x => x.Id);
            e.Property(x => x.TemplateKey).HasMaxLength(40).IsRequired();
            e.Property(x => x.ThemePrimaryColor).HasMaxLength(20).IsRequired();
            e.Property(x => x.ThemeAccentColor).HasMaxLength(20).IsRequired();
            e.Property(x => x.BackgroundColor).HasMaxLength(20).IsRequired();
            e.Property(x => x.FontFamily).HasMaxLength(80).IsRequired();
            e.Property(x => x.HeroHeadline).HasMaxLength(250).IsRequired();
            e.Property(x => x.HeroSubheadline).HasMaxLength(500);

            e.HasIndex(x => x.EventId).IsUnique();
            e.HasOne(x => x.Event)
                .WithOne(ev => ev.LandingPage)
                .HasForeignKey<EventLandingPage>(x => x.EventId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<RegistrationFormField>(e =>
        {
            e.ToTable("RegistrationFormFields");
            e.HasKey(x => x.Id);
            e.Property(x => x.Label).HasMaxLength(150).IsRequired();
            e.Property(x => x.FieldKey).HasMaxLength(80).IsRequired();
            e.Property(x => x.Placeholder).HasMaxLength(200);

            e.HasIndex(x => new { x.EventId, x.DisplayOrder });
            e.HasOne(x => x.Event)
                .WithMany(ev => ev.FormFields)
                .HasForeignKey(x => x.EventId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<TicketCategory>(e =>
        {
            e.ToTable("TicketCategories");
            e.HasKey(x => x.Id);
            e.Property(x => x.Name).HasMaxLength(120).IsRequired();
            e.Property(x => x.Description).HasMaxLength(500);
            e.Property(x => x.Price).HasPrecision(18, 2);
            e.Property(x => x.RowVersion).IsRowVersion();

            e.HasIndex(x => x.EventId);
            e.HasOne(x => x.Event)
                .WithMany(ev => ev.TicketCategories)
                .HasForeignKey(x => x.EventId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<Registration>(e =>
        {
            e.ToTable("Registrations");
            e.HasKey(x => x.Id);
            e.Property(x => x.ReferenceNumber).HasMaxLength(40).IsRequired();
            e.Property(x => x.FullName).HasMaxLength(150).IsRequired();
            e.Property(x => x.Email).HasMaxLength(200).IsRequired();
            e.Property(x => x.MobileNumber).HasMaxLength(30).IsRequired();

            e.HasIndex(x => x.ReferenceNumber).IsUnique();
            e.HasIndex(x => new { x.EventId, x.Email });
            e.HasIndex(x => x.RegisteredAt);

            e.HasOne(x => x.Event)
                .WithMany(ev => ev.Registrations)
                .HasForeignKey(x => x.EventId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<RegistrationTicket>(e =>
        {
            e.ToTable("RegistrationTickets");
            e.HasKey(x => x.Id);
            e.Property(x => x.UnitPrice).HasPrecision(18, 2);

            e.HasOne(x => x.Registration)
                .WithMany(r => r.Tickets)
                .HasForeignKey(x => x.RegistrationId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasOne(x => x.TicketCategory)
                .WithMany(t => t.RegistrationTickets)
                .HasForeignKey(x => x.TicketCategoryId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<RegistrationFieldValue>(e =>
        {
            e.ToTable("RegistrationFieldValues");
            e.HasKey(x => x.Id);
            e.Property(x => x.FieldLabel).HasMaxLength(150).IsRequired();
            e.Property(x => x.FieldKey).HasMaxLength(80).IsRequired();
            e.Property(x => x.FieldValue).HasMaxLength(4000).IsRequired();

            e.HasOne(x => x.Registration)
                .WithMany(r => r.FieldValues)
                .HasForeignKey(x => x.RegistrationId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasOne(x => x.FormField)
                .WithMany()
                .HasForeignKey(x => x.FormFieldId)
                .OnDelete(DeleteBehavior.NoAction);
        });
    }
}
