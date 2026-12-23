namespace Io.Example.Diamond.Core.Commons.Exceptions;

public sealed record FieldViolation(string Field, string MessageKey, string DefaultMessage);
