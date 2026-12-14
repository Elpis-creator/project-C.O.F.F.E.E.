using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using project_coffee.Models;
using project_coffee.Validation;

namespace project_coffee.Configurations;

public class CartItemConfiguration : IEntityTypeConfiguration<CartItem>
{
    public void Configure(EntityTypeBuilder<CartItem> builder)
    {
        builder.ToTable("CartItem", table => table.HasCheckConstraint(
            "CK_CartItem_Quantity",
            $"\"Quantity\" BETWEEN {QuantityRules.MinQuantity} AND {QuantityRules.MaxQuantity}"));
        builder.HasKey(ci => new { ci.CartId, ci.ProductId });

        builder.HasOne(ci => ci.Cart)
            .WithMany(c => c.CartItems)
            .HasForeignKey(ci => ci.CartId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(ci => ci.Product)
            .WithMany()
            .HasForeignKey(ci => ci.ProductId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
