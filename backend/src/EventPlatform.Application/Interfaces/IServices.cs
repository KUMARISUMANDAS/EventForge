namespace EventPlatform.Application.Interfaces;

public interface ICurrentUserService
{
    Guid? UserId { get; }
    Guid? OrganizationId { get; }
    string? Email { get; }
    bool IsPlatformAdmin { get; }
    Guid RequireOrganizationId();
}

public interface IJwtTokenService
{
    string GenerateToken(Guid userId, string email, string fullName, Guid? organizationId, IEnumerable<string> roles);
}

public interface IFileStorageService
{
    Task<string> SaveFileAsync(Stream content, string originalFileName, string folder, CancellationToken cancellationToken = default);
    Task DeleteFileAsync(string? relativeUrl, CancellationToken cancellationToken = default);
}

public interface IEmailService
{
    Task SendEmailAsync(string toEmail, string subject, string htmlBody, CancellationToken cancellationToken = default);
}
