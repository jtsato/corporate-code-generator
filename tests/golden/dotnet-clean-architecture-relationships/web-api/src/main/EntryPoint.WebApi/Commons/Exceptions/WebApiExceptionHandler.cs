using System.Text.Json;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Commons.Localization;
using Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Commons.Models;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;

namespace Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Commons.Exceptions;

public sealed class WebApiExceptionHandler : IExceptionHandler
{
    private const string JsonPathPrefix = "$.";

    private readonly ILogger<WebApiExceptionHandler> logger;

    public WebApiExceptionHandler(ILogger<WebApiExceptionHandler> logger)
    {
        this.logger = logger;
    }

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(httpContext);
        ArgumentNullException.ThrowIfNull(exception);

        var locale = LocaleNegotiation.Negotiate(httpContext.Request.Headers.AcceptLanguage.ToString());
        var status = exception switch
        {
            ValidationException validation => ToStatus(StatusCodes.Status400BadRequest, validation, locale),
            ConflictException conflict => ToStatus(StatusCodes.Status409Conflict, conflict, locale),
            NotFoundException notFound => ToStatus(StatusCodes.Status404NotFound, notFound, locale),
            BadHttpRequestException { InnerException: JsonException json } =>
                ToStatus(StatusCodes.Status400BadRequest, new ValidationException(ViolationsAt(json.Path)), locale),
            BadHttpRequestException badRequest => ToStatus(badRequest.StatusCode, new ValidationException([]), locale),
            _ => null,
        };

        if (status is null)
        {
            logger.LogError(exception, "Unhandled exception.");
            status = new ResponseStatus
            {
                Code = StatusCodes.Status500InternalServerError,
                Message = MessageCatalog.Translate(locale, "common.error.internal-server-error", "Internal server error."),
                Fields = [],
            };
        }

        httpContext.Response.StatusCode = status.Code;
        httpContext.Response.Headers.ContentLanguage = locale;
        await httpContext.Response.WriteAsJsonAsync(status, cancellationToken);

        return true;
    }

    private static ResponseStatus ToStatus(int code, CoreException exception, string locale)
    {
        IReadOnlyList<FieldViolation> violations = exception switch
        {
            ValidationException validation => validation.Violations,
            ConflictException conflict => conflict.Violations,
            _ => [],
        };

        return new ResponseStatus
        {
            Code = code,
            Message = MessageCatalog.Translate(locale, exception.MessageKey, exception.Message),
            Fields = [.. violations.Select(violation => new ResponseStatusField { Name = violation.Field, Message = MessageCatalog.Translate(locale, violation.MessageKey, violation.DefaultMessage) })],
        };
    }

    private static IReadOnlyList<FieldViolation> ViolationsAt(string? path)
    {
        if (path is null || !path.StartsWith(JsonPathPrefix, StringComparison.Ordinal))
        {
            return [];
        }

        var field = path[JsonPathPrefix.Length..];

        if (field.Length == 0 || !char.IsAsciiLetter(field[0]) || !field.All(character => char.IsAsciiLetterOrDigit(character) || character == '_'))
        {
            return [];
        }

        return [new FieldViolation(field, "common.error.invalid-value", "Invalid value.")];
    }
}
