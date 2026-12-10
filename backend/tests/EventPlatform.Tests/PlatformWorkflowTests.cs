using EventPlatform.Application.DTOs.Event;
using EventPlatform.Application.DTOs.FormBuilder;
using EventPlatform.Application.DTOs.Registration;
using EventPlatform.Application.DTOs.Ticket;
using EventPlatform.Application.Interfaces;
using EventPlatform.Application.Services;
using EventPlatform.Domain.Entities;
using EventPlatform.Domain.Enums;
using EventPlatform.Domain.Exceptions;
using EventPlatform.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Tests;

public sealed class PlatformWorkflowTests
{
    private sealed class NoOpEmailService : IEmailService
    {
        public List<(string To, string Subject)> Sent { get; } = [];

        public Task SendEmailAsync(string toEmail, string subject, string htmlBody, CancellationToken cancellationToken = default)
        {
            Sent.Add((toEmail, subject));
            return Task.CompletedTask;
        }
    }

    private sealed class NoOpFileStorageService : IFileStorageService
    {
        public Task<string> SaveFileAsync(Stream content, string originalFileName, string folder, CancellationToken cancellationToken = default)
            => Task.FromResult($"/uploads/{folder}/{originalFileName}");

        public Task DeleteFileAsync(string? relativeUrl, CancellationToken cancellationToken = default)
            => Task.CompletedTask;
    }

    private static AppDbContext CreateDbContext()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase($"EventPlatformTest-{Guid.NewGuid()}")
            .Options;
        return new AppDbContext(options);
    }

    private static async Task<(Organization OrgA, Organization OrgB)> SeedTwoOrganizationsAsync(AppDbContext db)
    {
        var orgA = new Organization
        {
            Name = "Org Alpha",
            Slug = "org-alpha",
            Email = "alpha@test.local",
            Phone = "+91 9000000001",
            IsActive = true
        };
        var orgB = new Organization
        {
            Name = "Org Beta",
            Slug = "org-beta",
            Email = "beta@test.local",
            Phone = "+91 9000000002",
            IsActive = true
        };
        db.Organizations.AddRange(orgA, orgB);
        await db.SaveChangesAsync();
        return (orgA, orgB);
    }

    [Fact]
    public async Task OrganizationIsolation_PreventsCrossOrganizationAccess()
    {
        await using var db = CreateDbContext();
        var (orgA, orgB) = await SeedTwoOrganizationsAsync(db);

        var eventService = new EventService(db, new NoOpFileStorageService());
        var ticketService = new TicketCategoryService(db);
        var formService = new FormBuilderService(db);
        var lpService = new LandingPageService(db);

        var evA = await eventService.CreateEventAsync(orgA.Id, new CreateOrUpdateEventRequest
        {
            Title = "Alpha Summit",
            Description = "Private summit",
            Category = "Tech",
            EventMode = EventMode.Online,
            StartDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(5)),
            EndDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(5)),
            StartTime = new TimeOnly(10, 0),
            EndTime = new TimeOnly(12, 0),
            OrganizerName = "Org Alpha",
            ContactEmail = "alpha@test.local",
            ContactNumber = "+91 9000000001",
            MaximumCapacity = 50
        });

        await Assert.ThrowsAsync<NotFoundException>(() => eventService.GetEventByIdAsync(orgB.Id, evA.Id));
        await Assert.ThrowsAsync<NotFoundException>(() => eventService.DeleteEventAsync(orgB.Id, evA.Id));
        await Assert.ThrowsAsync<NotFoundException>(() => lpService.GetLandingPageAsync(orgB.Id, evA.Id));
        await Assert.ThrowsAsync<NotFoundException>(() => formService.GetFormFieldsAsync(orgB.Id, evA.Id));
        await Assert.ThrowsAsync<NotFoundException>(() => ticketService.GetByEventAsync(orgB.Id, evA.Id));

        var orgBEvents = await eventService.GetEventsAsync(orgB.Id, null, null, null);
        Assert.Empty(orgBEvents);
    }

    [Fact]
    public async Task PublicRegistration_PreventsOverselling_EnforcesDynamicFields_AndRestoresOnCancel()
    {
        await using var db = CreateDbContext();
        var (orgA, _) = await SeedTwoOrganizationsAsync(db);
        var emailMock = new NoOpEmailService();

        var eventService = new EventService(db, new NoOpFileStorageService());
        var ticketService = new TicketCategoryService(db);
        var formService = new FormBuilderService(db);
        var publicService = new PublicEventService(db, emailMock);
        var regService = new RegistrationManagementService(db);

        var created = await eventService.CreateEventAsync(orgA.Id, new CreateOrUpdateEventRequest
        {
            Title = "Limited Workshop",
            Description = "Hands-on lab",
            Category = "Workshop",
            EventMode = EventMode.Offline,
            Venue = "Lab 1",
            StartDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(10)),
            EndDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(10)),
            StartTime = new TimeOnly(9, 0),
            EndTime = new TimeOnly(13, 0),
            OrganizerName = "Org Alpha",
            ContactEmail = "alpha@test.local",
            ContactNumber = "+91 9000000001",
            MaximumCapacity = 5
        });

        // Draft event must NOT be publicly accessible
        await Assert.ThrowsAsync<NotFoundException>(() => publicService.GetPublicEventBySlugAsync(created.Slug));

        // Configure small ticket tier of 2 seats + custom required form field
        var defaultTickets = await ticketService.GetByEventAsync(orgA.Id, created.Id);
        var limitedTicket = await ticketService.UpdateAsync(orgA.Id, created.Id, defaultTickets[0].Id, new CreateOrUpdateTicketCategoryRequest
        {
            Name = "General Admission",
            Price = 0,
            TotalQuantity = 2,
            Status = TicketStatus.Active
        });

        await formService.SaveFormFieldsAsync(orgA.Id, created.Id, new SaveFormFieldsRequest
        {
            Fields =
            [
                new FormFieldDto
                {
                    Label = "College Name",
                    FieldKey = "college_name",
                    FieldType = FormFieldType.ShortText,
                    IsRequired = true
                }
            ]
        });

        await eventService.UpdateStatusAsync(orgA.Id, created.Id, new UpdateEventStatusRequest { Status = EventStatus.Published });

        // Missing required dynamic field must fail
        await Assert.ThrowsAsync<BadRequestException>(() => publicService.RegisterAsync(created.Slug, new PublicRegisterRequest
        {
            FullName = "Alice",
            Email = "alice@example.com",
            MobileNumber = "+91 9800000001",
            TicketCategoryId = limitedTicket.Id,
            NumberOfTickets = 1,
            FieldAnswers = []
        }));

        // Valid 2-ticket registration succeeds and sells out the category
        var reg1 = await publicService.RegisterAsync(created.Slug, new PublicRegisterRequest
        {
            FullName = "Alice",
            Email = "alice@example.com",
            MobileNumber = "+91 9800000001",
            TicketCategoryId = limitedTicket.Id,
            NumberOfTickets = 2,
            FieldAnswers =
            [
                new PublicRegistrationFieldAnswerRequest { FieldKey = "college_name", FieldValue = "MIT" }
            ]
        });

        Assert.Equal(RegistrationStatus.Confirmed, reg1.Status);
        Assert.Single(emailMock.Sent);

        // Duplicate email rejected
        await Assert.ThrowsAsync<ConflictException>(() => publicService.RegisterAsync(created.Slug, new PublicRegisterRequest
        {
            FullName = "Alice Again",
            Email = "alice@example.com",
            MobileNumber = "+91 9800000001",
            TicketCategoryId = limitedTicket.Id,
            NumberOfTickets = 1,
            FieldAnswers = [new PublicRegistrationFieldAnswerRequest { FieldKey = "college_name", FieldValue = "MIT" }]
        }));

        // 3rd seat attempt rejected (SoldOut)
        await Assert.ThrowsAsync<BadRequestException>(() => publicService.RegisterAsync(created.Slug, new PublicRegisterRequest
        {
            FullName = "Bob",
            Email = "bob@example.com",
            MobileNumber = "+91 9800000002",
            TicketCategoryId = limitedTicket.Id,
            NumberOfTickets = 1,
            FieldAnswers = [new PublicRegistrationFieldAnswerRequest { FieldKey = "college_name", FieldValue = "IIT" }]
        }));

        // Cancel reg1 -> capacity restored -> Bob can register!
        var cancelled = await regService.CancelAsync(orgA.Id, reg1.Id);
        Assert.Equal(RegistrationStatus.Cancelled, cancelled.Status);

        var reg2 = await publicService.RegisterAsync(created.Slug, new PublicRegisterRequest
        {
            FullName = "Bob",
            Email = "bob@example.com",
            MobileNumber = "+91 9800000002",
            TicketCategoryId = limitedTicket.Id,
            NumberOfTickets = 1,
            FieldAnswers = [new PublicRegistrationFieldAnswerRequest { FieldKey = "college_name", FieldValue = "IIT" }]
        });
        Assert.Equal(RegistrationStatus.Confirmed, reg2.Status);
    }

    [Fact]
    public async Task PaidTicketRegistration_IsMarkedAsPendingPaymentIntegration()
    {
        await using var db = CreateDbContext();
        var (orgA, _) = await SeedTwoOrganizationsAsync(db);
        var eventService = new EventService(db, new NoOpFileStorageService());
        var ticketService = new TicketCategoryService(db);
        var publicService = new PublicEventService(db, new NoOpEmailService());

        var ev = await eventService.CreateEventAsync(orgA.Id, new CreateOrUpdateEventRequest
        {
            Title = "VIP Gala",
            Description = "VIP pass test",
            Category = "Conference",
            EventMode = EventMode.Online,
            StartDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(5)),
            EndDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(5)),
            StartTime = new TimeOnly(10, 0),
            EndTime = new TimeOnly(15, 0),
            OrganizerName = "Org Alpha",
            ContactEmail = "alpha@test.local",
            ContactNumber = "+91 9000000001",
            MaximumCapacity = 50
        });

        var vip = await ticketService.CreateAsync(orgA.Id, ev.Id, new CreateOrUpdateTicketCategoryRequest
        {
            Name = "VIP Pass",
            Price = 999,
            TotalQuantity = 10,
            Status = TicketStatus.Active
        });

        await eventService.UpdateStatusAsync(orgA.Id, ev.Id, new UpdateEventStatusRequest { Status = EventStatus.Published });

        var reg = await publicService.RegisterAsync(ev.Slug, new PublicRegisterRequest
        {
            FullName = "Charlie",
            Email = "charlie@example.com",
            MobileNumber = "+91 9800000003",
            TicketCategoryId = vip.Id,
            NumberOfTickets = 1,
            FieldAnswers = []
        });

        Assert.Equal(RegistrationStatus.PendingPayment, reg.Status);
        Assert.True(reg.IsPaymentPending);
    }
}
