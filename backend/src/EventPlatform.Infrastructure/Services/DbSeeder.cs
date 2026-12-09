using System.Text.Json;
using EventPlatform.Domain.Entities;
using EventPlatform.Domain.Enums;
using EventPlatform.Infrastructure.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace EventPlatform.Infrastructure.Services;

public static class DbSeeder
{
    public static async Task SeedAsync(IServiceProvider services, CancellationToken cancellationToken = default)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole<Guid>>>();
        var config = scope.ServiceProvider.GetRequiredService<IConfiguration>();
        var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger("DbSeeder");

        if (db.Database.IsRelational())
        {
            await db.Database.MigrateAsync(cancellationToken);
        }

        foreach (var role in new[] { "OrgAdmin", "PlatformAdmin" })
        {
            if (!await roleManager.RoleExistsAsync(role))
            {
                await roleManager.CreateAsync(new IdentityRole<Guid>(role));
            }
        }

        if (!config.GetValue("Seed:EnableDemoData", false))
        {
            return;
        }

        // Seed Platform Admin
        const string adminEmail = "admin@eventplatform.test";
        if (await userManager.FindByEmailAsync(adminEmail) is null)
        {
            var admin = new ApplicationUser
            {
                UserName = adminEmail,
                Email = adminEmail,
                FullName = "Platform Administrator",
                EmailConfirmed = true,
                IsActive = true
            };
            var res = await userManager.CreateAsync(admin, "Admin@123!");
            if (res.Succeeded)
            {
                await userManager.AddToRoleAsync(admin, "PlatformAdmin");
            }
        }

        // Seed Demo Organization + Events if empty
        if (await db.Organizations.AnyAsync(cancellationToken))
        {
            return;
        }

        logger.LogInformation("Seeding demo organization and sample event data...");

        var org = new Organization
        {
            Name = "Addon Tech Community",
            Slug = "addon-tech-community",
            Email = "demo@addonshareware.test",
            Phone = "+91 9876543210",
            Description = "Hosting developer summits, hackathons, and cloud architecture workshops across India.",
            Website = "https://addonshareware.example.com",
            IsActive = true
        };
        db.Organizations.Add(org);
        await db.SaveChangesAsync(cancellationToken);

        var orgUser = new ApplicationUser
        {
            UserName = "demo@addonshareware.test",
            Email = "demo@addonshareware.test",
            FullName = "Aarav Sharma",
            PhoneNumber = "+91 9876543210",
            OrganizationId = org.Id,
            EmailConfirmed = true,
            IsActive = true
        };
        var userRes = await userManager.CreateAsync(orgUser, "DemoOrg@123!");
        if (userRes.Succeeded)
        {
            await userManager.AddToRoleAsync(orgUser, "OrgAdmin");
        }

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var publishedEvent = new Event
        {
            OrganizationId = org.Id,
            Title = "Annual Tech Conference 2026",
            Slug = "annual-tech-conference-2026",
            Description = "Join 500+ engineers, architects, and product builders for a full-day summit covering .NET 10, React 19, distributed cloud systems, and AI engineering.",
            Category = "Technology",
            EventMode = EventMode.Hybrid,
            OnlineMeetingUrl = "https://meet.example.com/annual-tech-2026",
            StartDate = today.AddDays(21),
            EndDate = today.AddDays(21),
            StartTime = new TimeOnly(9, 30),
            EndTime = new TimeOnly(18, 0),
            Venue = "Grand Convention Center",
            FullAddress = "100 Innovation Boulevard, Tech Park",
            City = "Bengaluru",
            State = "Karnataka",
            Country = "India",
            OrganizerName = "Addon Tech Community",
            ContactEmail = "events@addonshareware.test",
            ContactNumber = "+91 9876543210",
            MaximumCapacity = 300,
            Status = EventStatus.Published,
            IsRegistrationOpen = true
        };

        var jsonOpts = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        publishedEvent.LandingPage = new EventLandingPage
        {
            EventId = publishedEvent.Id,
            TemplateKey = "modern",
            ThemePrimaryColor = "#4f46e5",
            ThemeAccentColor = "#0ea5e9",
            BackgroundColor = "#f8fafc",
            FontFamily = "Inter",
            HeroHeadline = "Annual Tech Conference 2026",
            HeroSubheadline = "Build Resilient Full-Stack Systems at Scale • Bengaluru & Live Stream",
            HighlightsJson = JsonSerializer.Serialize(new[]
            {
                "12+ Industry Speakers",
                "Hands-on .NET & React Workshops",
                "Networking Lunch & Certificates"
            }, jsonOpts),
            SectionsJson = JsonSerializer.Serialize(new object[]
            {
                new { id = "sec-about", type = "about", title = "About the Event", isVisible = true, order = 0, content = new { body = publishedEvent.Description } },
                new { id = "sec-schedule", type = "schedule", title = "Event Schedule", isVisible = true, order = 1, content = new { items = new[] {
                    new { time = "09:30", title = "Keynote: Modern Cloud Architecture", speaker = "Ananya Verma", description = "Designing multi-tenant SaaS platforms on .NET 10." },
                    new { time = "11:30", title = "Frontend Performance at Scale", speaker = "Rohan Kulkarni", description = "React + TypeScript patterns for responsive dashboards." },
                    new { time = "14:30", title = "SQL Server Concurrency Deep Dive", speaker = "Vikram Nair", description = "Preventing overselling with transactions." }
                } } },
                new { id = "sec-speakers", type = "speakers", title = "Speakers / Guests", isVisible = true, order = 2, content = new { items = new[] {
                    new { name = "Ananya Verma", role = "Principal Architect, CloudScale", bio = "12+ years building high-throughput APIs." },
                    new { name = "Rohan Kulkarni", role = "Staff Frontend Engineer", bio = "Design systems and accessible web apps." }
                } } },
                new { id = "sec-sponsors", type = "sponsors", title = "Sponsors", isVisible = true, order = 3, content = new { items = new[] {
                    new { name = "Addon Shareware", tier = "Platinum" },
                    new { name = "DevCloud India", tier = "Gold" }
                } } },
                new { id = "sec-venue", type = "venue", title = "Venue Details", isVisible = true, order = 4, content = new { venueName = "Grand Convention Center", address = "100 Innovation Boulevard, Tech Park, Bengaluru", directionsNote = "Metro access via Tech Park Station (Gate 2)." } },
                new { id = "sec-faqs", type = "faqs", title = "FAQs", isVisible = true, order = 5, content = new { items = new[] {
                    new { question = "Is registration free?", answer = "General Admission and Student passes are 100% free." },
                    new { question = "Will I get a confirmation pass?", answer = "Yes, you receive a unique Reference ID and downloadable QR pass immediately." }
                } } },
                new { id = "sec-contact", type = "contact", title = "Contact Information", isVisible = true, order = 6, content = new { organizerName = "Addon Tech Community", email = "events@addonshareware.test", phone = "+91 9876543210" } }
            }, jsonOpts)
        };

        publishedEvent.FormFields =
        [
            new RegistrationFormField
            {
                EventId = publishedEvent.Id,
                Label = "College / Company",
                FieldKey = "organization_name",
                FieldType = FormFieldType.ShortText,
                Placeholder = "e.g., Addon Shareware Pvt. Ltd.",
                IsRequired = true,
                DisplayOrder = 0
            },
            new RegistrationFormField
            {
                EventId = publishedEvent.Id,
                Label = "Role / Track Interest",
                FieldKey = "track_interest",
                FieldType = FormFieldType.Dropdown,
                IsRequired = true,
                DisplayOrder = 1,
                OptionsJson = JsonSerializer.Serialize(new[] { "Backend (.NET)", "Frontend (React)", "Full-Stack", "Student / Fresher" }, jsonOpts)
            },
            new RegistrationFormField
            {
                EventId = publishedEvent.Id,
                Label = "Attendance Mode",
                FieldKey = "attendance_mode",
                FieldType = FormFieldType.Radio,
                IsRequired = true,
                DisplayOrder = 2,
                OptionsJson = JsonSerializer.Serialize(new[] { "In-Person (Bengaluru)", "Virtual Live Stream" }, jsonOpts)
            }
        ];

        var generalTicket = new TicketCategory
        {
            EventId = publishedEvent.Id,
            Name = "General Admission",
            Description = "Full access to all main-stage sessions and networking",
            Price = 0,
            TotalQuantity = 150,
            SoldQuantity = 2,
            Status = TicketStatus.Active
        };
        var silverTicket = new TicketCategory
        {
            EventId = publishedEvent.Id,
            Name = "Silver Pass",
            Description = "Includes workshop access and digital resource kit",
            Price = 0,
            TotalQuantity = 80,
            SoldQuantity = 1,
            Status = TicketStatus.Active
        };
        var vipTicket = new TicketCategory
        {
            EventId = publishedEvent.Id,
            Name = "VIP Pass",
            Description = "Reserved front-row seating and speaker dinner (paid integration pending)",
            Price = 499,
            TotalQuantity = 30,
            SoldQuantity = 0,
            Status = TicketStatus.Active
        };

        publishedEvent.TicketCategories = [generalTicket, silverTicket, vipTicket];

        var draftEvent = new Event
        {
            OrganizationId = org.Id,
            Title = "Frontend Architecture Bootcamp",
            Slug = "frontend-architecture-bootcamp",
            Description = "Hands-on workshop on TypeScript, state management, and design systems.",
            Category = "Workshop",
            EventMode = EventMode.Online,
            OnlineMeetingUrl = "https://meet.example.com/frontend-bootcamp",
            StartDate = today.AddDays(40),
            EndDate = today.AddDays(40),
            StartTime = new TimeOnly(14, 0),
            EndTime = new TimeOnly(17, 30),
            OrganizerName = "Addon Tech Community",
            ContactEmail = "events@addonshareware.test",
            ContactNumber = "+91 9876543210",
            MaximumCapacity = 100,
            Status = EventStatus.Draft,
            IsRegistrationOpen = true,
            TicketCategories =
            [
                new TicketCategory
                {
                    Name = "General Admission",
                    Description = "Free online workshop pass",
                    Price = 0,
                    TotalQuantity = 100,
                    SoldQuantity = 0,
                    Status = TicketStatus.Active
                }
            ]
        };

        db.Events.AddRange(publishedEvent, draftEvent);
        await db.SaveChangesAsync(cancellationToken);

        db.Registrations.AddRange(
            new Registration
            {
                EventId = publishedEvent.Id,
                ReferenceNumber = "REG-2026-DEMO01",
                FullName = "Priya Nair",
                Email = "priya.nair@example.com",
                MobileNumber = "+91 9811122233",
                Status = RegistrationStatus.Confirmed,
                RegisteredAt = DateTime.UtcNow.AddDays(-2),
                Tickets = [new RegistrationTicket { TicketCategoryId = generalTicket.Id, Quantity = 2, UnitPrice = 0 }],
                FieldValues =
                [
                    new RegistrationFieldValue { FieldLabel = "College / Company", FieldKey = "organization_name", FieldValue = "Bengaluru Institute of Tech" },
                    new RegistrationFieldValue { FieldLabel = "Role / Track Interest", FieldKey = "track_interest", FieldValue = "Full-Stack" },
                    new RegistrationFieldValue { FieldLabel = "Attendance Mode", FieldKey = "attendance_mode", FieldValue = "In-Person (Bengaluru)" }
                ]
            },
            new Registration
            {
                EventId = publishedEvent.Id,
                ReferenceNumber = "REG-2026-DEMO02",
                FullName = "Karthik Rao",
                Email = "karthik.rao@example.com",
                MobileNumber = "+91 9822233344",
                Status = RegistrationStatus.Confirmed,
                RegisteredAt = DateTime.UtcNow.AddDays(-1),
                Tickets = [new RegistrationTicket { TicketCategoryId = silverTicket.Id, Quantity = 1, UnitPrice = 0 }],
                FieldValues =
                [
                    new RegistrationFieldValue { FieldLabel = "College / Company", FieldKey = "organization_name", FieldValue = "NextGen Systems" },
                    new RegistrationFieldValue { FieldLabel = "Role / Track Interest", FieldKey = "track_interest", FieldValue = "Backend (.NET)" },
                    new RegistrationFieldValue { FieldLabel = "Attendance Mode", FieldKey = "attendance_mode", FieldValue = "Virtual Live Stream" }
                ]
            });

        await db.SaveChangesAsync(cancellationToken);
    }
}
