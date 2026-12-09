using EventPlatform.Application.DTOs.FormBuilder;
using EventPlatform.Application.Interfaces;
using EventPlatform.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.API.Controllers;

[ApiController]
[Route("api/events/{eventId:guid}/form-fields")]
[Authorize(Roles = "OrgAdmin")]
public sealed class FormFieldsController(
    IFormBuilderService formBuilderService,
    ICurrentUserService currentUser) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<FormFieldDto>>> Get(Guid eventId, CancellationToken cancellationToken)
    {
        var fields = await formBuilderService.GetFormFieldsAsync(currentUser.RequireOrganizationId(), eventId, cancellationToken);
        return Ok(fields);
    }

    [HttpPut]
    public async Task<ActionResult<List<FormFieldDto>>> Save(
        Guid eventId,
        [FromBody] SaveFormFieldsRequest request,
        CancellationToken cancellationToken)
    {
        var fields = await formBuilderService.SaveFormFieldsAsync(currentUser.RequireOrganizationId(), eventId, request, cancellationToken);
        return Ok(fields);
    }
}
