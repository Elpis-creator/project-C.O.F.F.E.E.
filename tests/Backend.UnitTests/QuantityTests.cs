using project_coffee.Exceptions;
using project_coffee.Models.DTOs.Requests;
using static project_coffee.Validation.QuantityRules;

namespace Backend.UnitTests;

public class QuantityTests
{
    [Theory]
    [InlineData(1)]
    [InlineData(100)]
    public void AcceptsInclusiveLimits(int quantity) =>
        Assert.Null(Record.Exception(() => ValidateQuantity(quantity)));

    [Fact]
    public void CannotAddZero() =>
        Assert.Throws<QuantityValidationException>(() => ValidateQuantity(0));

    [Fact]
    public void CannotAddNegative() =>
        Assert.Throws<QuantityValidationException>(() => ValidateQuantity(-1));

    [Fact]
    public void RejectsOneAboveLimit() =>
        Assert.Throws<QuantityValidationException>(() => ValidateQuantity(101));

    [Fact]
    public void ZeroIsAllowedForRemoval() =>
        Assert.Null(Record.Exception(() => ValidateCartUpdateQuantity(0)));

    [Theory]
    [InlineData(-1)]
    [InlineData(101)]
    public void RejectsInvalidReplacement(int quantity) =>
        Assert.Throws<QuantityValidationException>(() => ValidateCartUpdateQuantity(quantity));

    [Fact]
    public void CanReachLimitInTwoSteps() =>
        Assert.Equal(100, CalculateCombinedQuantity(73, 27));

    [Fact]
    public void RejectsExcessEvenWithValidOperands() =>
        Assert.Throws<QuantityValidationException>(() => CalculateCombinedQuantity(60, 41));

    [Fact]
    public void RejectsOverflowBeforeAdding() =>
        Assert.Throws<QuantityValidationException>(() => CalculateCombinedQuantity(1, int.MaxValue));

    [Fact]
    public void InvalidExistingQuantityCannotBeOffset() =>
        Assert.Throws<QuantityValidationException>(() => CalculateCombinedQuantity(-1, 2));

    [Fact]
    public void RejectsMissingItems() =>
        Assert.Throws<QuantityValidationException>(() => ValidateOrderItems(null));

    [Fact]
    public void RejectsEmptyOrder() =>
        Assert.Throws<QuantityValidationException>(() => ValidateOrderItems([]));

    [Fact]
    public void RejectsNullItem() =>
        Assert.Throws<QuantityValidationException>(() => ValidateOrderItems([null!]));

    [Fact]
    public void ChecksEveryItem()
    {
        List<OrderItemRequestDto> items = [new(Guid.NewGuid(), 1, null), new(Guid.NewGuid(), 0, null)];
        Assert.Throws<QuantityValidationException>(() => ValidateOrderItems(items));
    }

    [Fact]
    public void RejectsDuplicateDespiteDifferentNotes()
    {
        var id = Guid.NewGuid();
        List<OrderItemRequestDto> items = [new(id, 1, null), new(id, 2, "milk")];
        var error = Assert.Throws<QuantityValidationException>(() => ValidateOrderItems(items));
        Assert.Contains("Duplicate", error.Message);
    }

    [Fact]
    public void LimitIsPerProduct()
    {
        List<OrderItemRequestDto> items = [new(Guid.NewGuid(), 100, null), new(Guid.NewGuid(), 100, null)];
        Assert.Null(Record.Exception(() => ValidateOrderItems(items)));
    }
}
