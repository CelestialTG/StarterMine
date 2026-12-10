namespace YZI.Inspector.Detection;

/// <summary>Thrown when a rule database cannot be loaded or is invalid.</summary>
public sealed class RuleDatabaseException : Exception
{
    public RuleDatabaseException(string message) : base(message) { }
    public RuleDatabaseException(string message, Exception inner) : base(message, inner) { }
}
