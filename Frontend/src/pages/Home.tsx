import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { getProducts, type Product } from "../api/product";
import { addCartItem } from "../api/Cart";
import { selectCurrentUser } from "../slices/authSlice";
import ProductImage from "../components/ProductImage";

export default function HomePage() {
    const user = useSelector(selectCurrentUser);
    const navigate = useNavigate();
    const [message, setMessage] = useState("");
    const [products, setProducts] = useState<Product[]>([]);
    const [activeCategory, setActiveCategory] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadProducts = async () => {
            try {
                const data = await getProducts();
                if (!Array.isArray(data)) throw new Error();
                setProducts(data);
            } catch {
                setMessage("Не вдалося завантажити каталог.");
            } finally {
                setLoading(false);
            }
        };
        loadProducts();
    }, []);

    const handleAddToCart = async (product: Product) => {
        if (!user) return navigate("/auth/login");
        try {
            await addCartItem({productId: product.id, quantity: 1, specialRequests: null});
            setMessage(product.name + " додано до кошика.");
        } catch {
            setMessage("Не вдалося додати товар.");
        }
    };

    const categories = ["", ...new Set(products.map(p => p.categoryName).filter(Boolean))];
    const filteredProducts = !activeCategory
        ? products
        : products.filter((p) => p.categoryName === activeCategory);

    return (
        <div className="max-w-[1080px] mx-auto px-4 sm:px-8 pt-8 pb-16">
            <div className="mb-7">
                <h1 className="font-['Space_Grotesk',system-ui,sans-serif] text-[#201711] text-3xl font-bold m-0">Обери напій</h1>
                <p className="mt-1.5 text-[14px] text-[#564a41]">Переглянь меню й обери, що замовити.</p>
            </div>

            {/* Кнопки категорій */}
            <div className="flex gap-2.5 flex-wrap pb-6 scrollbar-hide">
                {categories.map((cat) => (
                    <button
                        key={cat} aria-pressed={activeCategory === cat}
                        onClick={() => setActiveCategory(cat)}
                        className={`whitespace-nowrap px-4 py-2 rounded-full border text-[13px] font-medium transition-colors cursor-pointer ${
                            activeCategory === cat
                                ? "border-[#201711] bg-[#201711] text-[#fbf6ef]"
                                : "border-[#e6ded2] bg-[#fcfaf7] text-[#201711] hover:border-[#201711]"
                        }`}
                    >
                        {cat || "Усе"}
                    </button>
                ))}
            </div>

            {message && <p role="status" className="mb-5">{message}</p>}
            {!loading && !message && !products.length && <p>Каталог порожній.</p>}
            {loading ? (
                <div className="text-center py-20 text-[#564a41]">Завантаження каталогу...</div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                    {filteredProducts.map((item) => (
                        <div key={item.id} className="border border-[#e6ded2] rounded-[16px] overflow-hidden flex flex-col bg-white hover:shadow-md transition-all">
                            <div className="h-[130px] w-full bg-gradient-to-br from-[#efe6d8] to-[#e6ded2] flex items-center justify-center text-4xl">
                                <ProductImage url={item.imageUrl} name={item.name} />
                            </div>
                            <div className="p-4 flex flex-col flex-1 gap-1.5">
                                <div className="text-[15px] font-semibold text-[#201711]">{item.name}</div>
                                <div className="text-[12.5px] text-[#564a41] leading-snug flex-1">{item.description}</div>
                                <div className="flex items-center justify-between mt-3">
                                    <span className="text-[15px] font-semibold text-[#201711]">{item.price} ₴</span>
                                    <button
                                        disabled={!item.isAvailable} onClick={() => handleAddToCart(item)}
                                        className="bg-[#99541d] hover:bg-[#793f13] text-white rounded-[10px] px-3.5 py-2 text-[13px] font-medium transition-colors cursor-pointer"
                                    >
                                        {item.isAvailable ? "Додати" : "Недоступний"}
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
