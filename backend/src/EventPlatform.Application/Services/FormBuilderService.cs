using System.Text.Json;
using EventPlatform.Application.Common;
using EventPlatform.Application.DTOs.FormBuilder;
using EventPlatform.Application.Interfaces;
using EventPlatform.Domain.Entities;
using EventPlatform.Domain.Enums;
using EventPlatform.Domain.Exceptions;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Application.Services;

public interface IFormBuilderService
{
    Task<List<FormFieldDto>> GetFormFieldsAsync(Guid organizationId, Guid eventId, CancellationToken cancellationToken = default);
    Task<List<FormFieldDto>> SaveFormFieldsAsync(Guid organizationId, Guid eventId, SaveFormFieldsRequest request, CancellationToken cancellationToken = default);
}

public sealed class FormBuilderService(IAppDbContext db) : IFormBuilderService
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public async Task<List<FormFieldDto>> GetFormFieldsAsync(Guid organizationId, Guid eventId, CancellationToken cancellationToken = default)
    {
        var exists = await db.Events.AsNoTracking()
            .AnyAsync(e => e.Id == eventId && e.OrganizationId == organizationId, cancellationToken);
        if (!exists) throw new NotFoundException("Event not found.");

        var fields = await db.RegistrationFormFields.AsNoTracking()
            .Where(f => f.EventId == eventId)
            .OrderBy(f => f.DisplayOrder)
            .ToListAsync(cancellationToken);

        return fields.Select(Map).ToList();
    }

    public async Task<List<FormFieldDto>> SaveFormFieldsAsync(
        Guid organizationId,
        Guid eventId,
        SaveFormFieldsRequest request,
        CancellationToken cancellationToken = default)
    {
        var exists = await db.Events.AsNoTracking()
            .AnyAsync(e => e.Id == eventId && e.OrganizationId == organizationId, cancellationToken);
        if (!exists) throw new NotFoundException("Event not found.");

        var existingFields = await db.RegistrationFormFields
            .Where(f => f.EventId == eventId)
            .ToListAsync(cancellationToken);

        // Detach historical RegistrationFieldValue links for deleted fields so registration records remain intact
        var incomingIds = request.Fields.Where(f => f.Id.HasValue).Select(f => f.Id!.Value).ToHashSet();
        var toDelete = existingFields.Where(f => !incomingIds.Contains(f.Id)).ToList();
        if (toDelete.Count > 0)
        {
            var deleteIds = toDelete.Select(d => d.Id).ToHashSet();
            var linkedValues = await db.RegistrationFieldValues
                .Where(v => v.FormFieldId.HasValue && deleteIds.Contains(v.FormFieldId.Value))
                .ToListAsync(cancellationToken);
            foreach (var v in linkedValues)
            {
                v.FormFieldId = null;
            }
            db.RegistrationFormFields.RemoveRange(toDelete);
        }

        var usedKeys = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        for (var i = 0; i < request.Fields.Count; i++)
        {
            var item = request.Fields[i];
            if ((item.FieldType is FormFieldType.Dropdown or FormFieldType.Radio or FormFieldType.Checkbox) &&
                item.Options.Count == 0)
            {
                throw new BadRequestException($"Field '{item.Label}' requires at least one option.");
            }

            var baseKey = SlugGenerator.Generate(string.IsNullOrWhiteSpace(item.FieldKey) ? item.Label : item.FieldKey).Replace('-', '_');
            var key = baseKey;
            var suffix = 1;
            while (!usedKeys.Add(key))
            {
                key = $"{baseKey}_{suffix++}";
            }

            var entity = item.Id.HasValue ? existingFields.FirstOrDefault(f => f.Id == item.Id.Value) : null;
            if (entity is null)
            {
                entity = new RegistrationFormField { EventId = eventId };
                db.RegistrationFormFields.Add(entity);
            }

            entity.Label = item.Label.Trim();
            entity.FieldKey = key;
            entity.FieldType = item.FieldType;
            entity.Placeholder = item.Placeholder?.Trim();
            entity.IsRequired = item.IsRequired;
            entity.DisplayOrder = i;
            entity.OptionsJson = JsonSerializer.Serialize(item.Options.Where(o => !string.IsNullOrWhiteSpace(o)).Select(o => o.Trim()).ToList(), JsonOptions);
            entity.ValidationRulesJson = item.ValidationRules is not null
                ? JsonSerializer.Serialize(item.ValidationRules, JsonOptions)
                : null;
        }

        await db.SaveChangesAsync(cancellationToken);

        var updated = await db.RegistrationFormFields.AsNoTracking()
            .Where(f => f.EventId == eventId)
            .OrderBy(f => f.DisplayOrder)
            .ToListAsync(cancellationToken);

        return updated.Select(Map).ToList();
    }

    internal static FormFieldDto Map(RegistrationFormField f)
    {
        List<string> options = [];
        ValidationRulesDto? rules = null;

        if (!string.IsNullOrWhiteSpace(f.OptionsJson))
        {
            try { options = JsonSerializer.Deserialize<List<string>>(f.OptionsJson, JsonOptions) ?? []; } catch { }
        }

        if (!string.IsNullOrWhiteSpace(f.ValidationRulesJson))
        {
            try { rules = JsonSerializer.Deserialize<ValidationRulesDto>(f.ValidationRulesJson, JsonOptions); } catch { }
        }

        return new FormFieldDto
        {
            Id = f.Id,
            Label = f.Label,
            FieldKey = f.FieldKey,
            FieldType = f.FieldType,
            Placeholder = f.Placeholder,
            IsRequired = f.IsRequired,
            DisplayOrder = f.DisplayOrder,
            Options = options,
            ValidationRules = rules
        };
    }
}
