namespace EventPlatform.Domain.Exceptions;

public abstract class AppException(string message, int statusCode) : Exception(message)
{
    public int StatusCode { get; } = statusCode;
}

public sealed class NotFoundException(string message) : AppException(message, 404);

public sealed class ForbiddenException(string message = "You do not have permission to access this resource.")
    : AppException(message, 403);

public sealed class ConflictException(string message) : AppException(message, 409);

public sealed class BadRequestException(string message) : AppException(message, 400);

public sealed class UnauthorizedAppException(string message = "Invalid credentials or unauthorized.")
    : AppException(message, 401);
