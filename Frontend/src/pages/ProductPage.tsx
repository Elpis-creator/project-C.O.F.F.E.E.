import { useEffect, useState, type SubmitEventHandler } from "react";
import ProductImage from "../components/ProductImage";
import { createProduct, deleteProduct, getProducts, updateProduct, type Product, type ProductRequest } from "../api/product";
import { getCategories, type Category } from "../api/categoryApi";
import { addCartItem } from "../api/Cart";
import { useSelector } from "react-redux";
import { selectCurrentUser } from "../slices/authSlice";

export default function ProductsPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [error, setError] = useState("");

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [price, setPrice] = useState(0);
    const [imageUrl, setImageUrl] = useState("");
    const [isAvailable, setIsAvailable] = useState(true);
    const [categoryId, setCategoryId] = useState("");

    const [loading, setLoading] = useState(true);
    const loadProducts = () => getProducts()
        .then(data => {
            if (!Array.isArray(data)) throw new Error();
            setProducts(data);
        })
        .catch(() => setError("Не вдалося завантажити товари."))
        .finally(() => setLoading(false));

    useEffect(() => {
        void loadProducts();
        getCategories()
            .then(data => {
                if (!Array.isArray(data)) throw new Error();
                setCategories(data);
            })
            .catch(() => setError("Не вдалося завантажити категорії."));
    }, []);

    const handleCreate: SubmitEventHandler<HTMLFormElement> = async (e) => {
        e.preventDefault();
        try {
            const request: ProductRequest = {
                name,
                description,
                price,
                imageUrl,
                isAvailable,
                categoryId,
            };
            await createProduct(request);
            setName("");
            setDescription("");
            setPrice(0);
            setImageUrl("");
            setIsAvailable(true);
            setCategoryId("");
            loadProducts();
        } catch {
            setError("Не вдалося створити товар.");
        }
    };

    const handleToggleAvailable = async (product: Product) => {
        try {
            await updateProduct(product.id, {
                name: product.name,
                description: product.description,
                price: product.price,
                imageUrl: product.imageUrl,
                isAvailable: !product.isAvailable,
                categoryId: product.categoryId,
            });
            loadProducts();
        } catch {
            setError("Не вдалося оновити товар.");
        }
    };

    const handleDelete = async (id: string) => {
        try {
            await deleteProduct(id);
            loadProducts();
        } catch {
            setError("Не вдалося видалити товар.");
        }
    };

    const handleAddToCart = async (productId: string) => {
        try {
            await addCartItem({ productId, quantity: 1, specialRequests: null });
        } catch {
            setError("Не вдалося додати товар до кошика.");
        }
    };
    const user = useSelector(selectCurrentUser);
    const admin = user?.role === "Admin";

    return (
        <div className="min-h-[calc(100dvh-92px)] bg-[#fcfaf7] font-['Inter',system-ui,sans-serif] text-[#564a41]">
            <div className="max-w-[1080px] mx-auto px-4 sm:px-8 py-10">
                <h1 className="font-['Space_Grotesk',system-ui,sans-serif] text-[#201711] text-3xl font-bold m-0 mb-6">Товари</h1>

                {admin && <form onSubmit={handleCreate} className="flex flex-wrap items-end gap-3 mb-8 border border-[#e6ded2] rounded-[16px] p-5 bg-white">
                    <input
                        aria-label="Назва" placeholder="Назва"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="border border-[#e6ded2] rounded-[10px] px-3 py-2 text-[13.5px] outline-none focus:border-[#b8742e] flex-1 min-w-[150px]"
                    />
                    <input
                        aria-label="Опис" placeholder="Опис"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="border border-[#e6ded2] rounded-[10px] px-3 py-2 text-[13.5px] outline-none focus:border-[#b8742e] flex-1 min-w-[160px]"
                    />
                    <input
                        type="number"
                        aria-label="Ціна" placeholder="Ціна"
                        value={price}
                        onChange={(e) => setPrice(Number(e.target.value))}
                        className="border border-[#e6ded2] rounded-[10px] px-3 py-2 text-[13.5px] outline-none focus:border-[#b8742e] w-24"
                    />
                    <input
                        aria-label="URL зображення" placeholder="URL зображення"
                        value={imageUrl}
                        onChange={(e) => setImageUrl(e.target.value)}
                        className="border border-[#e6ded2] rounded-[10px] px-3 py-2 text-[13.5px] outline-none focus:border-[#b8742e] flex-1 min-w-[160px]"
                    />
                    <select aria-label="Категорія" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="border border-[#e6ded2] rounded-[10px] px-3 py-2 text-[13.5px] outline-none focus:border-[#b8742e]">
                        <option value="">Оберіть категорію</option>
                        {categories.map((category) => (
                            <option key={category.id} value={category.id}>
                                {category.name}
                            </option>
                        ))}
                    </select>
                    <label className="flex items-center gap-2 text-[13.5px] text-[#201711] pb-2">
                        <input
                            type="checkbox"
                            checked={isAvailable}
                            onChange={(e) => setIsAvailable(e.target.checked)}
                            className="accent-[#b8742e]"
                        />
                        Доступний
                    </label>
                    <button type="submit" className="bg-[#99541d] hover:bg-[#793f13] text-white rounded-[10px] px-4 py-2 text-[13px] font-medium transition-colors cursor-pointer">Додати товар</button>
                </form>}

                {error && <p role="alert" className="text-[13px] text-[#914b15] mb-4">{error}</p>}

                {loading && <p role="status">Завантаження…</p>}
                {!loading && !error && !products.length && <p>Каталог порожній.</p>}
                <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 list-none m-0 p-0">
                    {products.map((product) => (
                        <li key={product.id} className="border border-[#e6ded2] rounded-[16px] bg-white overflow-hidden flex flex-col">
                            <div className="h-32 bg-gradient-to-br from-[#efe6d8] to-[#e6ded2] flex items-center justify-center overflow-hidden text-4xl">
                                <ProductImage url={product.imageUrl} name={product.name} />
                            </div>
                            <div className="p-4 flex flex-col gap-1 flex-1">
                                <p className="text-[15px] font-semibold text-[#201711] m-0">{product.name}</p>
                                <p className="text-[12.5px] text-[#564a41] m-0">{product.description}</p>
                                <p className="text-[14px] font-semibold text-[#201711] m-0 mt-1">Ціна: {product.price} ₴</p>
                                <p className="text-[12px] text-[#564a41] m-0">Категорія: {product.categoryName}</p>
                                <p className="text-[12px] m-0 font-medium">{product.isAvailable ? "Доступний" : "Недоступний"}</p>
                                <div className="flex flex-wrap gap-2 mt-3">
                                    {user ? <button disabled={!product.isAvailable} onClick={() => handleAddToCart(product.id)} className="bg-[#99541d] hover:bg-[#793f13] text-white rounded-[10px] px-3 py-1.5 text-[12.5px] font-medium transition-colors cursor-pointer">Додати в кошик</button> : <a className="text-sm underline" href="/auth/login">Увійти для покупки</a>}
                                    {admin && <>
                                        <button onClick={() => handleToggleAvailable(product)} className="border border-[#e6ded2] hover:border-[#b8742e] text-[#201711] rounded-[10px] px-3 py-1.5 text-[12.5px] font-medium transition-colors cursor-pointer">
                                        {product.isAvailable ? "Деактивувати" : "Активувати"}
                                    </button>
                                    <button onClick={() => handleDelete(product.id)} className="text-[#564a41] hover:text-[#914b15] text-[12.5px] font-medium cursor-pointer">Видалити</button>
                                    </>}
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}
