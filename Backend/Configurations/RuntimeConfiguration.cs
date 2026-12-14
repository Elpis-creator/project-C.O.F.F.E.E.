using System.Text;
using Npgsql;

namespace project_coffee.Configurations;

internal static class RuntimeConfiguration
{
    private static string Required(IConfiguration configuration, string name)
    {
        var value = configuration[name];
        if (string.IsNullOrWhiteSpace(value))
            throw Invalid(name);
        return value;
    }

    private static InvalidOperationException Invalid(string name) =>
        new($"Missing or unsafe configuration: {name}.");

    private static void CheckSecret(string value, string name)
    {
        var normalized = value.Trim().Replace("_", "").Replace("-", "").ToLowerInvariant();
        if (normalized.Length == 0 || normalized.StartsWith('<') || normalized.StartsWith("${")
            || normalized.Contains("placeholder") || normalized.Contains("changeme")
            || normalized.StartsWith("replace") || normalized.StartsWith("yoursecret") || normalized.StartsWith("yourpassword")
            || normalized.StartsWith("yourjwt") || normalized.StartsWith("example")
            || normalized.Distinct().Count() == 1)
            throw Invalid(name);
    }

    public static string Database(IConfiguration configuration)
    {
        var password = Required(configuration, "POSTGRES_PASSWORD");
        CheckSecret(password, "POSTGRES_PASSWORD");
        if (password.Length < 16 || password == configuration["POSTGRES_USER"])
            throw Invalid("POSTGRES_PASSWORD");

        return new NpgsqlConnectionStringBuilder
        {
            Host = Required(configuration, "POSTGRES_HOST"),
            Database = Required(configuration, "POSTGRES_DB"),
            Username = Required(configuration, "POSTGRES_USER"),
            Password = password,
            Port = 5432
        }.ConnectionString;
    }

    public static void Validate(IConfiguration configuration)
    {
        const string key = "JwtData:SigningKey";
        var signingKey = Required(configuration, key);
        CheckSecret(signingKey, key);
        if (Encoding.UTF8.GetByteCount(signingKey) < 32)
            throw Invalid(key);

        Required(configuration, "JwtData:Issuer");
        Required(configuration, "JwtData:Audience");
        if (!int.TryParse(configuration["JwtData:ExpirationInHours"], out var hours)
            || hours is < 1 or > 24)
            throw Invalid("JwtData:ExpirationInHours");
        Required(configuration, "ConnectionStrings:Redis");
    }
}
