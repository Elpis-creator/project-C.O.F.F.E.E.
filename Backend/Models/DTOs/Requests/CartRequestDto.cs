using System.Text.Json.Serialization;
using System.ComponentModel.DataAnnotations;
using project_coffee.Validation;

namespace project_coffee.Models.DTOs.Requests;

public record AddCartItemRequestDto(
    Guid ProductId,
    [property: JsonRequired, JsonNumberHandling(JsonNumberHandling.Strict)]
    [Range(
        QuantityRules.MinQuantity,
        QuantityRules.MaxQuantity,
        ErrorMessage = "Quantity must be between 1 and 100."
    )]
    int Quantity,

    string? SpecialRequests
);

public record UpdateCartItemRequestDto(
    [property: JsonRequired, JsonNumberHandling(JsonNumberHandling.Strict)]
    [Range(
        QuantityRules.MinCartUpdateQuantity,
        QuantityRules.MaxQuantity,
        ErrorMessage = "Quantity must be between 0 and 100."
    )]
    int Quantity,

    string? SpecialRequests
);
