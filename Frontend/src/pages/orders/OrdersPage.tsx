import { useEffect, useState } from "react";
import type { SubmitEventHandler } from "react";
import { createOrder, deleteOrder, getMyOrders, type CreateOrderRequest, type Order } from "../../api/order";
import { getProducts, type Product } from "../../api/product";
import { Link } from "react-router-dom";
export default function OrdersPage() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [error, setError] = useState("");

    const [productId, setProductId] = useState("");
    const [quantity, setQuantity] = useState(1);
    const [expectedPickupTime, setExpectedPickupTime] = useState("");

    const loadOrders = async () => {
        try {
            const data = await getMyOrders();
            setOrders(data);
        } catch {
            setError("Не вдалося завантажити замовлення.");
        }
    };

    const loadProducts = async () => {
        try {
            const data = await getProducts();
            setProducts(data);
        } catch {
            setError("Не вдалося завантажити товари.");
        }
    };

    useEffect(() => {
        loadOrders();
        loadProducts();
    }, []);

    const handleCreate: SubmitEventHandler<HTMLFormElement> = async (e) => {
        e.preventDefault();
        try {
            const request: CreateOrderRequest = {
                items: [
                    {
                        productId,
                        quantity,
                        specialRequests: null,
                    },
                ],
                expectedPickupTime,
            };
            await createOrder(request);
            setProductId("");
            setQuantity(1);
            setExpectedPickupTime("");
            loadOrders();
        } catch {
            setError("Не вдалося створити замовлення.");
        }
    };

    const handleDelete = async (id: string) => {
        try {
            await deleteOrder(id);
            loadOrders();
        } catch {
            setError("Не вдалося видалити замовлення.");
        }
    };

    return (
        <div className="min-h-[calc(100dvh-92px)] bg-[#fcfaf7] font-['Inter',system-ui,sans-serif] text-[#564a41]">
            <div className="max-w-[720px] mx-auto px-4 sm:px-8 py-10">
                <h1 className="font-['Space_Grotesk',system-ui,sans-serif] text-[#201711] text-3xl font-bold m-0 mb-6">Мої замовлення</h1>

                <form onSubmit={handleCreate} className="flex flex-wrap items-center gap-3 mb-8 border border-[#e6ded2] rounded-[16px] p-4 bg-white">
                    <select aria-label="Товар" value={productId} onChange={(e) => setProductId(e.target.value)} className="border border-[#e6ded2] rounded-[10px] px-3 py-2 text-[13.5px] outline-none focus:border-[#b8742e] flex-1 min-w-[160px]">
                        <option value="">Оберіть товар</option>
                        {products.map((product) => (
                            <option key={product.id} value={product.id}>
                                {product.name} — {product.price}
                            </option>
                        ))}
                    </select>
                    <input
                        type="number" aria-label="Кількість" min={1} max={100} step={1} required
                        placeholder="Кількість"
                        value={quantity}
                        onChange={(e) => setQuantity(Number(e.target.value))}
                        className="border border-[#e6ded2] rounded-[10px] px-3 py-2 text-[13.5px] outline-none focus:border-[#b8742e] w-28"
                    />
                    <input
                        type="datetime-local" aria-label="Час самовивозу" required
                        value={expectedPickupTime}
                        onChange={(e) => setExpectedPickupTime(e.target.value)}
                        className="border border-[#e6ded2] rounded-[10px] px-3 py-2 text-[13.5px] outline-none focus:border-[#b8742e]"
                    />
                    <button type="submit" className="bg-[#99541d] hover:bg-[#793f13] text-white rounded-[10px] px-4 py-2 text-[13px] font-medium transition-colors cursor-pointer">Створити замовлення</button>
                </form>

                {error && <p role="alert" className="text-[13px] text-[#914b15] mb-4">{error}</p>}

                <ul className="flex flex-col gap-4 list-none m-0 p-0">
                    {orders.map((order) => (
                        <li key={order.id} className="border border-[#e6ded2] rounded-[16px] bg-white p-5">
                            <div className="flex items-center justify-between mb-2">
                                <p className="text-[14.5px] font-semibold text-[#201711] m-0"><Link className="underline" to={"/orders/" + order.id}>Замовлення #{order.id}</Link></p>
                                <button onClick={() => handleDelete(order.id)} className="text-[#564a41] hover:text-[#914b15] text-[12.5px] font-medium cursor-pointer">Видалити</button>
                            </div>
                            <p className="text-[12.5px] text-[#564a41] m-0">Статус: {order.status}</p>
                            <p className="text-[12.5px] text-[#564a41] m-0 mb-3">Час самовивозу: {order.expectedPickupTime}</p>
                            <ul className="border-t border-[#e6ded2] pt-3 flex flex-col gap-1.5 list-none m-0 p-0">
                                {order.items.map((item) => (
                                    <li key={item.productId} className="text-[13px] text-[#201711]">
                                        {item.productName} — {item.quantity} шт. по {item.currentPrice}
                                        {item.specialRequests && <span className="text-[#564a41]"> ({item.specialRequests})</span>}
                                    </li>
                                ))}
                            </ul>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}
