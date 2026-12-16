import { useEffect, useState } from "react";
import { clearCart, getCart, removeCartItem, updateCartItem, type Cart } from "../api/Cart";


export default function CartPage() {
    const [cart, setCart] = useState<Cart | null>(null);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        getCart()
            .then(data => { if (active) setCart(data); })
            .catch(() => { if (active) setError("Не вдалося завантажити кошик."); });
        return () => { active = false; };
    }, []);

    const handleQuantityChange = async (productId: string, quantity: number) => {
        try {
            const updated = await updateCartItem(productId, { quantity, specialRequests: null });
            setCart(updated);
        } catch {
            setError("Не вдалося оновити позицію.");
        }
    };

    const handleRemove = async (productId: string) => {
        try {
            const updated = await removeCartItem(productId);
            setCart(updated);
        } catch {
            setError("Не вдалося видалити позицію.");
        }
    };

    const handleClear = async () => {
        try {
            await clearCart();
            setCart(await getCart());
        } catch {
            setError("Не вдалося очистити кошик.");
        }
    };

    if (!cart) {
        return <p>{error || "Завантаження..."}</p>;
    }

    return (
        <div className="min-h-[calc(100dvh-92px)] bg-[#fcfaf7] font-['Inter',system-ui,sans-serif] text-[#564a41]">
            <div className="max-w-[720px] mx-auto px-4 sm:px-8 py-10">
                <h1 className="font-['Space_Grotesk',system-ui,sans-serif] text-[#201711] text-3xl font-bold m-0 mb-6">Кошик</h1>

                {error && <p role="alert" className="text-[13px] text-[#914b15] mb-4">{error}</p>}

                <ul className="border border-[#e6ded2] rounded-[16px] bg-white divide-y divide-[#e6ded2] list-none m-0 p-0 mb-6">
                    {!cart.items.length && <li className="p-5">Кошик порожній.</li>}
                    {cart.items.map((item) => (
                        <li key={item.productId} className="flex flex-wrap items-center gap-3 p-4">
                            <div className="flex-1 min-w-[160px]">
                                <p className="text-[14px] font-semibold text-[#201711] m-0">{item.productName} — {item.price} грн</p>
                                <p className="text-[12px] m-0 mt-0.5 text-[#564a41]">{item.isAvailable ? "Доступний" : "Недоступний"}</p>
                                {item.specialRequests && <p className="text-[12px] text-[#564a41] m-0 mt-0.5">Побажання: {item.specialRequests}</p>}
                            </div>
                            <input aria-label="Кількість" className="border border-[#e6ded2] rounded-[10px] px-2 py-1.5 w-20"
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
                            <button onClick={() => handleRemove(item.productId)} className="text-[#564a41] hover:text-[#914b15] text-[12.5px] font-medium cursor-pointer">Видалити</button>
                        </li>
                    ))}
                </ul>

                <div className="flex items-center justify-between border border-[#e6ded2] rounded-[16px] p-5 bg-white">
                    <p className="text-[15px] font-semibold text-[#201711] m-0">Сума: {cart.totalAmount}</p>
                    <button onClick={handleClear} className="border border-[#e6ded2] hover:border-[#b8742e] text-[#201711] rounded-[10px] px-4 py-2 text-[13px] font-medium transition-colors cursor-pointer">Очистити кошик</button>
                </div>
            </div>
        </div>
    );
}
