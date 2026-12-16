import { useEffect, useState, type SubmitEventHandler } from "react";

import { createCategory, deleteCategory, getCategories, updateCategory, type Category } from "../api/categoryApi";
import { useSelector } from "react-redux";
import { selectCurrentUser } from "../slices/authSlice";
export default function CategoriesPage() {
    const [categories, setCategories] = useState<Category[]>([]);
    const [name, setName] = useState("");
    const [isActive, setIsActive] = useState(true);
    const [error, setError] = useState("");

    const loadCategories = async () => {
        try {
            const data = await getCategories();
            setCategories(data);
        } catch {
            setError("Не вдалося завантажити категорії.");
        }
    };

    useEffect(() => {
        loadCategories();
    }, []);

     const handleCreate: SubmitEventHandler<HTMLFormElement> = async (e) => {
        e.preventDefault();
        try {
            await createCategory({ name, isActive });
            setName("");
            setIsActive(true);
            loadCategories();
        } catch {
            setError("Не вдалося створити категорію.");
        }
    };

    const handleToggleActive = async (category: Category) => {
        try {
            await updateCategory(category.id, { name: category.name, isActive: !category.isActive });
            loadCategories();
        } catch {
            setError("Не вдалося оновити категорію.");
        }
    };

    const handleDelete = async (id: string) => {
        try {
            await deleteCategory(id);
            loadCategories();
        } catch {
            setError("Не вдалося видалити категорію.");
        }
    };
    const user = useSelector(selectCurrentUser);
    const admin = user?.role === "Admin";

    return (
        <div className="min-h-[calc(100dvh-92px)] bg-[#fcfaf7] font-['Inter',system-ui,sans-serif] text-[#564a41]">
            <div className="max-w-[720px] mx-auto px-4 sm:px-8 py-10">
                <h1 className="font-['Space_Grotesk',system-ui,sans-serif] text-[#201711] text-3xl font-bold m-0 mb-6">Категорії</h1>

                {admin && <form onSubmit={handleCreate} className="flex flex-wrap items-center gap-3 mb-6 border border-[#e6ded2] rounded-[16px] p-4 bg-white">
                    <input
                        aria-label="Назва категорії" placeholder="Назва категорії"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="flex-1 min-w-[150px] border border-[#e6ded2] rounded-[10px] px-3 py-2 text-[13.5px] outline-none focus:border-[#b8742e]"
                    />
                    <label className="flex items-center gap-2 text-[13.5px] text-[#201711]">
                        <input
                            type="checkbox"
                            checked={isActive}
                            onChange={(e) => setIsActive(e.target.checked)}
                            className="accent-[#b8742e]"
                        />
                        Активна
                    </label>
                    <button type="submit" className="bg-[#99541d] hover:bg-[#793f13] text-white rounded-[10px] px-4 py-2 text-[13px] font-medium transition-colors cursor-pointer">Додати</button>
                </form>}

                {error && <p role="alert" className="text-[13px] text-[#914b15] mb-4">{error}</p>}

                <ul className="border border-[#e6ded2] rounded-[16px] bg-white divide-y divide-[#e6ded2] list-none m-0 p-0">
                    {categories.map((category) => (
                        <li key={category.id} className="flex items-center justify-between gap-3 p-4 text-[14px] text-[#201711]">
                            <span>{category.name} — {category.isActive ? "активна" : "неактивна"}</span>
                            {admin && <span className="flex flex-wrap items-center gap-2">
                                <button onClick={() => handleToggleActive(category)} className="border border-[#e6ded2] hover:border-[#b8742e] text-[#201711] rounded-[10px] px-3 py-1.5 text-[12.5px] font-medium transition-colors cursor-pointer">
                                    {category.isActive ? "Деактивувати" : "Активувати"}
                                </button>
                                <button onClick={() => handleDelete(category.id)} className="text-[#564a41] hover:text-[#914b15] text-[12.5px] font-medium cursor-pointer">Видалити</button>
                            </span>}
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}
