namespace project_coffee.Exceptions;

public sealed class QuantityValidationException : Exception
{
    public QuantityValidationException(string message)
        : base(message)
    {
    }
}