using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.UnitTest.Core.Commons.Exceptions;

public sealed class ConflictExceptionTests
{
    [Fact]
    public void KeepsItsKeyItsMessageAndItsViolations()
    {
        var violation = new FieldViolation("field", "key.violation", "Violation text.");

        var exception = new ConflictException("key.conflict", "Conflict text.", [violation]);

        Assert.Equal("key.conflict", exception.MessageKey);
        Assert.Equal("Conflict text.", exception.Message);
        Assert.Equal([violation], exception.Violations);
    }

    [Fact]
    public void CopiesTheViolationsItIsGiven()
    {
        var violations = new List<FieldViolation> { new("field", "key.violation", "Violation text.") };

        var exception = new ConflictException("key.conflict", "Conflict text.", violations);
        violations.Clear();

        Assert.Single(exception.Violations);
    }

    [Fact]
    public void RejectsMissingViolations()
    {
        Assert.Throws<ArgumentNullException>(() => new ConflictException("key.conflict", "Conflict text.", null!));
    }
}
