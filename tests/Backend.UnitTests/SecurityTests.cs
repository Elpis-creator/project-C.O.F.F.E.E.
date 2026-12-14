using System.IdentityModel.Tokens.Jwt;
using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using Npgsql;
using project_coffee.Configurations;
using project_coffee.Models;
using project_coffee.Services;

namespace Backend.UnitTests;

public class SecurityTests
{
    private static string RandomValue() => Convert.ToHexString(RandomNumberGenerator.GetBytes(32));

    private readonly IConfiguration config = new ConfigurationBuilder().AddInMemoryCollection(
        new Dictionary<string, string?>
        {
            ["JwtData:SigningKey"] = RandomValue(),
            ["JwtData:Issuer"] = "unit",
            ["JwtData:Audience"] = "client",
            ["JwtData:ExpirationInHours"] = "1",
            ["ConnectionStrings:Redis"] = "cache",
            ["POSTGRES_HOST"] = "db",
            ["POSTGRES_DB"] = "test",
            ["POSTGRES_USER"] = "tester",
            ["POSTGRES_PASSWORD"] = RandomValue()
        }).Build();

    [Theory]
    [InlineData("JwtData:SigningKey", null)]
    [InlineData("JwtData:SigningKey", "short")]
    [InlineData("JwtData:SigningKey", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa")]
    [InlineData("JwtData:Audience", " ")]
    [InlineData("JwtData:Issuer", null)]
    [InlineData("JwtData:ExpirationInHours", "0")]
    [InlineData("JwtData:ExpirationInHours", "25")]
    [InlineData("ConnectionStrings:Redis", null)]
    public void RejectsUnsafeSettingsWithoutDisclosingValue(string field, string? value)
    {
        config[field] = value;
        var error = Assert.Throws<InvalidOperationException>(() => RuntimeConfiguration.Validate(config));
        Assert.Equal($"Missing or unsafe configuration: {field}.", error.Message);
    }

    [Fact]
    public void AcceptsMaximumLifetime()
    {
        config["JwtData:ExpirationInHours"] = "24";
        Assert.Null(Record.Exception(() => RuntimeConfiguration.Validate(config)));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("tiny")]
    [InlineData("replace_me_before_using")]
    public void RejectsInvalidDatabasePassword(string? value)
    {
        config["POSTGRES_PASSWORD"] = value;
        var error = Assert.Throws<InvalidOperationException>(() => RuntimeConfiguration.Database(config));
        Assert.Equal("Missing or unsafe configuration: POSTGRES_PASSWORD.", error.Message);
    }

    [Fact]
    public void PasswordCannotOverrideHost()
    {
        config["POSTGRES_PASSWORD"] = RandomValue() + ";Host=other";
        var parsed = new NpgsqlConnectionStringBuilder(RuntimeConfiguration.Database(config));
        Assert.Equal("db", parsed.Host);
        Assert.True(parsed.Password == config["POSTGRES_PASSWORD"]);
    }

    private TokenValidationParameters Validation() => new()
    {
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(config["JwtData:SigningKey"]!)),
        ValidIssuer = "unit", ValidAudience = "client", ValidateLifetime = true,
        ValidAlgorithms = [SecurityAlgorithms.HmacSha256]
    };

    private readonly User user = new() { Id = Guid.NewGuid(), Email = "test@example.invalid", Password = RandomValue() };

    [Fact]
    public void SignedTokenIdentifiesUserWithoutAdminRights()
    {
        var token = new TokenService(config).GenerateAccessToken(user);
        var principal = new JwtSecurityTokenHandler().ValidateToken(token, Validation(), out var validated);
        Assert.Equal(user.Id.ToString(), principal.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value);
        Assert.True(principal.IsInRole("User"));
        Assert.False(principal.IsInRole("Admin"));
        Assert.InRange(validated.ValidTo, DateTime.UtcNow.AddMinutes(59), DateTime.UtcNow.AddMinutes(61));
    }

    [Fact]
    public void TokenFromPreviousKeyIsRejected()
    {
        var token = new TokenService(config).GenerateAccessToken(user);
        config["JwtData:SigningKey"] = RandomValue();
        Assert.ThrowsAny<SecurityTokenValidationException>(() =>
            new JwtSecurityTokenHandler().ValidateToken(token, Validation(), out _));
    }

    [Fact]
    public void RefreshTokensAreDistinctAnd256Bits()
    {
        var service = new TokenService(config);
        var first = service.GenerateRefreshToken();
        Assert.Equal(32, Convert.FromBase64String(first).Length);
        Assert.True(first != service.GenerateRefreshToken());
    }
}
