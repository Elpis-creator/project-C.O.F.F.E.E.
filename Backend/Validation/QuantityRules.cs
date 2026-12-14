using project_coffee.Models.DTOs.Requests;

using project_coffee.Exceptions;

namespace project_coffee.Validation;

public static class QuantityRules
{
    public const int MinQuantity = 1;
    public const int MaxQuantity = 100;
    public const int MinCartUpdateQuantity = 0;

    public static void ValidateQuantity(int quantity)
    {
        if (quantity < MinQuantity || quantity > MaxQuantity)
        {
            throw new QuantityValidationException(
                $"Quantity must be between {MinQuantity} and {MaxQuantity}."
            );
        }
    }

    public static void ValidateCartUpdateQuantity(int quantity)
    {
        if (quantity < MinCartUpdateQuantity || quantity > MaxQuantity)
        {
            throw new QuantityValidationException(
                $"Cart quantity must be between {MinCartUpdateQuantity} and {MaxQuantity}."
            );
        }
    }

    public static int CalculateCombinedQuantity(
        int currentQuantity,
        int addedQuantity)
    {
        ValidateQuantity(currentQuantity);
        ValidateQuantity(addedQuantity);

        long combinedQuantity = (long)currentQuantity + addedQuantity;

        if (combinedQuantity > MaxQuantity)
        {
            throw new QuantityValidationException(
                $"Total product quantity cannot exceed {MaxQuantity}."
            );
        }

        return (int)combinedQuantity;
    }

    public static void ValidateOrderItems(
        List<OrderItemRequestDto>? items)
    {
        if (items == null || items.Count == 0)
        {
            throw new QuantityValidationException(
                "Order must contain at least one item."
            );
        }

        var productIds = new HashSet<Guid>();

        foreach (var item in items)
        {
            if (item == null)
            {
                throw new QuantityValidationException(
                    "Order item cannot be null."
                );
            }

            ValidateQuantity(item.Quantity);

            if (!productIds.Add(item.ProductId))
            {
                throw new QuantityValidationException(
                    "Duplicate products are not allowed in an order."
                );
            }
        }
    }
}
