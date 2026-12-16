import { useDispatch, useSelector } from "react-redux";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { logoutRequest } from "../api/authApi";
import { logout, selectCurrentUser } from "../slices/authSlice";

export default function AppLayout() {
    const user = useSelector(selectCurrentUser);
    const dispatch = useDispatch();
    const navigate = useNavigate();

    async function signOut() {
        try {
            await logoutRequest();
        } catch {
            window.alert("Не вдалося вийти. Спробуйте ще раз.");
            return;
        }
        dispatch(logout());
        navigate("/");
    }

    return <>
        <header className="bg-white border-b border-[#e6ded2]">
            <nav aria-label="Головне меню" className="max-w-[1080px] mx-auto px-4 sm:px-8 py-5 flex flex-wrap items-center justify-between gap-4">
                <Link
                    to="/"
                    className="group flex items-center gap-2.5 text-[20px] font-bold font-['Space_Grotesk',system-ui,sans-serif] text-[#201711] transition-colors duration-200"
                >
                    <div className="flex items-center gap-[4px] h-6 text-[#b8742e] group-hover:text-[#201711] transition-colors duration-200">
                        <span className="inline-block w-[3px] h-3.5 bg-current rounded-full transform -rotate-12"></span>
                        <span className="inline-block w-[3px] h-5 bg-current rounded-full transform -rotate-12"></span>
                        <span className="inline-block w-[3px] h-3.5 bg-current rounded-full transform -rotate-12"></span>
                    </div>
                    <span className="group-hover:text-[#b8742e] transition-colors duration-200">
                        C.O.F.F.E.E.
                    </span>
                </Link>
                <div className="flex flex-wrap gap-x-4 gap-y-3 items-center text-sm font-medium [&_a:hover]:underline [&_a.active]:text-[#924d18]">
                    <NavLink to="/">Головна</NavLink>
                    <NavLink to="/products">Товари</NavLink>
                    <NavLink to="/categories">Категорії</NavLink>
                    {user ? <>
                        <NavLink to="/cart">Кошик</NavLink>
                        <NavLink to="/orders">Мої замовлення</NavLink>
                        {user.role === "Admin" && <NavLink to="/admin/orders">Усі замовлення</NavLink>}
                        <NavLink to="/profile">Профіль</NavLink>
                        <button onClick={signOut}>Вийти</button>
                    </> : <>
                        <NavLink to="/auth/login">Увійти</NavLink>
                        <NavLink to="/auth/register">Реєстрація</NavLink>
                    </>}
                </div>
            </nav>
        </header>
        <main><Outlet /></main>
    </>;
}
