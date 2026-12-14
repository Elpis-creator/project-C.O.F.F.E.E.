using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;
using project_coffee.Validation;

namespace project_coffee.Models.DTOs.Requests;

public record OrderItemRequestDto(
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

public record CreateOrderRequestDto(
    [Required]
    [MinLength(1, ErrorMessage = "Order must contain at least one item.")]
    List<OrderItemRequestDto> Items,

    DateTime ExpectedPickupTime
);
