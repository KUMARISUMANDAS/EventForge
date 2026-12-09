using EventPlatform.Application.Common;
using EventPlatform.Application.DTOs.Auth;
using EventPlatform.Application.Interfaces;
using EventPlatform.Domain.Entities;
using EventPlatform.Domain.Exceptions;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Application.Services;

public interface IAuthService
{
    Task<AuthResponse> RegisterOrganizationAsync(
        RegisterOrganizationRequest request,
        Stream? logoStream,
        string? logoFileName,
        CancellationToken cancellationToken = default);
    Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken cancellationToken = default);
    Task<ForgotPasswordResponse> ForgotPasswordAsync(ForgotPasswordRequest request, bool includeDevToken, CancellationToken cancellationToken = default);
    Task ResetPasswordAsync(ResetPasswordRequest request, CancellationToken cancellationToken = default);
    Task<UserSummaryDto> GetCurrentUserAsync(Guid userId, CancellationToken cancellationToken = default);
}

public sealed class AuthService(
    IAppDbContext db,
    UserManager<ApplicationUser> userManager,
    RoleManager<IdentityRole<Guid>> roleManager,
    IJwtTokenService jwtTokenService,
    IFileStorageService fileStorageService,
    IEmailService emailService) : IAuthService
{
    public async Task<AuthResponse> RegisterOrganizationAsync(
        RegisterOrganizationRequest request,
        Stream? logoStream,
        string? logoFileName,
        CancellationToken cancellationToken = default)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var existingUser = await userManager.FindByEmailAsync(normalizedEmail);
        if (existingUser is not null)
        {
            throw new ConflictException("An account with this email already exists.");
        }

        var baseSlug = SlugGenerator.Generate(request.OrganizationName);
        var slug = baseSlug;
        var suffix = 1;
        while (await db.Organizations.AnyAsync(o => o.Slug == slug, cancellationToken))
        {
            slug = $"{baseSlug}-{suffix++}";
        }

        string? logoUrl = null;
        if (logoStream is not null && !string.IsNullOrWhiteSpace(logoFileName))
        {
            logoUrl = await fileStorageService.SaveFileAsync(logoStream, logoFileName, "org-logos", cancellationToken);
        }

        var organization = new Organization
        {
            Name = request.OrganizationName.Trim(),
            Slug = slug,
            Email = normalizedEmail,
            Phone = request.Phone.Trim(),
            LogoUrl = logoUrl,
            Description = request.Description?.Trim(),
            Website = request.Website?.Trim(),
            IsActive = true
        };

        db.Organizations.Add(organization);
        await db.SaveChangesAsync(cancellationToken);

        if (!await roleManager.RoleExistsAsync("OrgAdmin"))
        {
            await roleManager.CreateAsync(new IdentityRole<Guid>("OrgAdmin"));
        }

        var user = new ApplicationUser
        {
            UserName = normalizedEmail,
            Email = normalizedEmail,
            FullName = request.FullName.Trim(),
            PhoneNumber = request.Phone.Trim(),
            OrganizationId = organization.Id,
            IsActive = true,
            EmailConfirmed = true
        };

        var createResult = await userManager.CreateAsync(user, request.Password);
        if (!createResult.Succeeded)
        {
            db.Organizations.Remove(organization);
            await db.SaveChangesAsync(cancellationToken);
            throw new BadRequestException(string.Join(" ", createResult.Errors.Select(e => e.Description)));
        }

        await userManager.AddToRoleAsync(user, "OrgAdmin");

        var roles = new[] { "OrgAdmin" };
        var token = jwtTokenService.GenerateToken(user.Id, normalizedEmail, user.FullName, organization.Id, roles);

        return new AuthResponse
        {
            Token = token,
            ExpiresAt = DateTime.UtcNow.AddDays(1),
            User = new UserSummaryDto
            {
                UserId = user.Id,
                FullName = user.FullName,
                Email = normalizedEmail,
                OrganizationId = organization.Id,
                OrganizationName = organization.Name,
                OrganizationLogoUrl = organization.LogoUrl,
                Roles = roles
            }
        };
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken cancellationToken = default)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var user = await userManager.Users
            .Include(u => u.Organization)
            .FirstOrDefaultAsync(u => u.Email == normalizedEmail, cancellationToken);

        if (user is null || !await userManager.CheckPasswordAsync(user, request.Password))
        {
            throw new UnauthorizedAppException("Invalid email or password.");
        }

        if (!user.IsActive)
        {
            throw new ForbiddenException("Your user account has been deactivated.");
        }

        if (user.Organization is not null && !user.Organization.IsActive)
        {
            throw new ForbiddenException("Your organization account has been deactivated by platform administration.");
        }

        var roles = (await userManager.GetRolesAsync(user)).ToArray();
        var token = jwtTokenService.GenerateToken(user.Id, user.Email!, user.FullName, user.OrganizationId, roles);

        return new AuthResponse
        {
            Token = token,
            ExpiresAt = DateTime.UtcNow.AddDays(1),
            User = new UserSummaryDto
            {
                UserId = user.Id,
                FullName = user.FullName,
                Email = user.Email!,
                OrganizationId = user.OrganizationId,
                OrganizationName = user.Organization?.Name,
                OrganizationLogoUrl = user.Organization?.LogoUrl,
                Roles = roles
            }
        };
    }

    public async Task<ForgotPasswordResponse> ForgotPasswordAsync(
        ForgotPasswordRequest request,
        bool includeDevToken,
        CancellationToken cancellationToken = default)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var user = await userManager.FindByEmailAsync(normalizedEmail);
        if (user is null)
        {
            return new ForgotPasswordResponse
            {
                Message = "If an account with that email exists, password reset instructions have been issued."
            };
        }

        var token = await userManager.GeneratePasswordResetTokenAsync(user);
        await emailService.SendEmailAsync(
            normalizedEmail,
            "Reset your EventForge password",
            $"<p>Hello {System.Net.WebUtility.HtmlEncode(user.FullName)},</p><p>Use the following reset token to set a new password:</p><pre>{System.Net.WebUtility.HtmlEncode(token)}</pre>",
            cancellationToken);

        return new ForgotPasswordResponse
        {
            Message = "If an account with that email exists, password reset instructions have been issued.",
            DevResetToken = includeDevToken ? token : null
        };
    }

    public async Task ResetPasswordAsync(ResetPasswordRequest request, CancellationToken cancellationToken = default)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var user = await userManager.FindByEmailAsync(normalizedEmail)
            ?? throw new BadRequestException("Invalid password reset request.");

        var result = await userManager.ResetPasswordAsync(user, request.Token, request.NewPassword);
        if (!result.Succeeded)
        {
            throw new BadRequestException(string.Join(" ", result.Errors.Select(e => e.Description)));
        }
    }

    public async Task<UserSummaryDto> GetCurrentUserAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var user = await userManager.Users
            .Include(u => u.Organization)
            .FirstOrDefaultAsync(u => u.Id == userId, cancellationToken)
            ?? throw new NotFoundException("User not found.");

        var roles = (await userManager.GetRolesAsync(user)).ToArray();

        return new UserSummaryDto
        {
            UserId = user.Id,
            FullName = user.FullName,
            Email = user.Email!,
            OrganizationId = user.OrganizationId,
            OrganizationName = user.Organization?.Name,
            OrganizationLogoUrl = user.Organization?.LogoUrl,
            Roles = roles
        };
    }
}
