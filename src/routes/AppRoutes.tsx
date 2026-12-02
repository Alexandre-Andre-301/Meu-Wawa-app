import { BrowserRouter, Routes, Route } from "react-router-dom";

import { LoginPage } from "../pages/public/Login/login"
// depois vais importar Signup, Dashboard...

export function AppRoutes() {
    return (
        <BrowserRouter>
            <Routes>

                <Route
                    path="/login"
                    element={<LoginPage />}
                />

            </Routes>
        </BrowserRouter>
    );
}