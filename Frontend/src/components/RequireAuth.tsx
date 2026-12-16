import { useSelector } from "react-redux";
import { Navigate, Outlet } from "react-router-dom";
import { selectCurrentUser } from "../slices/authSlice";

export function RequireAuth({ admin = false }: { admin?: boolean }) {
    const user = useSelector(selectCurrentUser);
    if (!user) return <Navigate to="/auth/login" replace />;
    if (admin && user.role !== "Admin") return <Navigate to="/" replace />;
    return <Outlet />;
}
