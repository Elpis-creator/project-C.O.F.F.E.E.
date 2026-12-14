import { useEffect, useState } from "react";
import { clearCart, getCart, removeCartItem, updateCartItem, type Cart } from "../api/Cart";


export default function CartPage() {
    const [cart, setCart] = useState<Cart | null>(null);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        getCart()
            .then(data => { if (active) setCart(data); })
            .catch(() => { if (active) setError("Failed to load cart."); });
        return () => { active = false; };
    }, []);

    const handleQuantityChange = async (productId: string, quantity: number) => {
        try {
            const updated = await updateCartItem(productId, { quantity, specialRequests: null });
            setCart(updated);
        } catch {
            setError("Failed to update item.");
        }
    };

    const handleRemove = async (productId: string) => {
        try {
            const updated = await removeCartItem(productId);
            setCart(updated);
        } catch {
            setError("Failed to remove item.");
        }
    };

    const handleClear = async () => {
        try {
            await clearCart();
            setCart(await getCart());
        } catch {
            setError("Failed to clear cart.");
        }
    };

    if (!cart) {
        return <p>{error || "Завантаження..."}</p>;
    }

    return (
        <div>
            <h1>Кошик</h1>

            {error && <p>{error}</p>}

            <ul>
                {cart.items.map((item) => (
                    <li key={item.productId}>
                        <p>{item.productName} — {item.price} грн</p>
                        <p>{item.isAvailable ? "Доступний" : "Недоступний"}</p>
                        <input
                            key={item.quantity}
                            type="number"
                            min={1}
                            max={100}
                            defaultValue={item.quantity}
                            onKeyDown={e => {
                                if (e.key === "Enter") e.currentTarget.blur();
                            }}
                            onBlur={e => {
                                const input = e.currentTarget;
                                const quantity = input.valueAsNumber;
                                input.value = String(item.quantity);
                                if (Number.isInteger(quantity) && quantity >= 1 && quantity <= 100
                                    && quantity !== item.quantity) {
                                    void handleQuantityChange(item.productId, quantity);
                                }
                            }}
                        />
                        {item.specialRequests && <p>Побажання: {item.specialRequests}</p>}
                        <button onClick={() => handleRemove(item.productId)}>Видалити</button>
                    </li>
                ))}
            </ul>

            <p>Сума: {cart.totalAmount}</p>

            <button onClick={handleClear}>Очистити кошик</button>
        </div>
    );
}
