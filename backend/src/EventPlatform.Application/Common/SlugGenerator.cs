using System.Text.RegularExpressions;

namespace EventPlatform.Application.Common;

public static partial class SlugGenerator
{
    public static string Generate(string input)
    {
        if (string.IsNullOrWhiteSpace(input))
        {
            return $"item-{Guid.NewGuid():N}"[..12];
        }

        var lower = input.Trim().ToLowerInvariant();
        var cleaned = NonAlphaNumericRegex().Replace(lower, "-");
        var collapsed = MultiDashRegex().Replace(cleaned, "-").Trim('-');
        return string.IsNullOrWhiteSpace(collapsed) ? $"event-{Guid.NewGuid():N}"[..12] : collapsed;
    }

    [GeneratedRegex("[^a-z0-9\\s-]")]
    private static partial Regex NonAlphaNumericRegex();

    [GeneratedRegex("[\\s-]+")]
    private static partial Regex MultiDashRegex();
}
