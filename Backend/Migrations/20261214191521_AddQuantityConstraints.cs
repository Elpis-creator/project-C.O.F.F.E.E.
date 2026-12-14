using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace project_coffee.Migrations
{
    /// <inheritdoc />
    public partial class AddQuantityConstraints : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddCheckConstraint(
                name: "CK_OrderProduct_Quantity",
                table: "OrderProduct",
                sql: "\"Quantity\" BETWEEN 1 AND 100");

            migrationBuilder.AddCheckConstraint(
                name: "CK_CartItem_Quantity",
                table: "CartItem",
                sql: "\"Quantity\" BETWEEN 1 AND 100");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_OrderProduct_Quantity",
                table: "OrderProduct");

            migrationBuilder.DropCheckConstraint(
                name: "CK_CartItem_Quantity",
                table: "CartItem");
        }
    }
}
