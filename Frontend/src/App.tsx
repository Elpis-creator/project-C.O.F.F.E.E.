import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import LoginPage from "./pages/auth/Login";
import RegisterPage from "./pages/auth/Register";
import instance, { setAccessToken } from "./api/instance";
import { logout, setCredential } from "./slices/authSlice";
import { getMe } from "./api/authApi";
import ProductsPage from "./pages/ProductPage";
import OrdersPage from "./pages/orders/OrdersPage";
import ProfilePage from "./pages/UserProfile";
import CategoriesPage from "./pages/CategoryPage";
import OrderDetailsPage from "./pages/orders/OrderDetailsPage";
import CartPage from "./pages/CartPage";

import HomePage from "./pages/Home";
import AppLayout from "./components/AppLayout";
import { RequireAuth } from "./components/RequireAuth";
import AdminOrdersPage from "./pages/orders/AdminOrders";

function App() {
    const dispatch = useDispatch();
    const [isLoading, setIsLoading] = useState(true);
    const hasRun = useRef(false);

    useEffect(() => {
        if (hasRun.current) return;
        hasRun.current = true;

        const restoreSession = async () => {
            try {
                const response = await instance.post('/auth/refresh');
                const token = response.data.data.accessToken;
                setAccessToken(token);
                const userResponse = await getMe();
                dispatch(setCredential({ user: userResponse.data.data, token }));
            } catch {
                dispatch(logout());
            } finally {
                setIsLoading(false);
            }
        };
        restoreSession();
    }, [dispatch]);

    if (isLoading) {
        return <p role="status" className="p-8 text-center">Завантаження…</p>;
    }

    return (
        <BrowserRouter>
            <Routes>
                <Route element={<AppLayout />}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/auth/login" element={<LoginPage />} />
                    <Route path="/auth/register" element={<RegisterPage />} />
                    <Route path="/products" element={<ProductsPage />} />
                    <Route path="/categories" element={<CategoriesPage />} />
                    <Route element={<RequireAuth />}>
                        <Route path="/orders" element={<OrdersPage />} />
                        <Route path="/profile" element={<ProfilePage />} />
                        <Route path="/orders/:id" element={<OrderDetailsPage />} />
                        <Route path="/cart" element={<CartPage />} />
                    </Route>
                    <Route element={<RequireAuth admin />}>
                        <Route path="/admin/orders" element={<AdminOrdersPage />} />
                    </Route>
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

export default App;
