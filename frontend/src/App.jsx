import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import CustomerPortal from "./pages/CustomerPortal";
import socket from "./socket/socket";

const readStoredAuth = () => {
  const token = localStorage.getItem("token");
  if (!token) return null;
  try {
    const rawUser = localStorage.getItem("user");
    return {
      token,
      user: rawUser ? JSON.parse(rawUser) : { name: "Admin User", role: "admin" },
    };
  } catch {
    return { token, user: { name: "Admin User", role: "admin" } };
  }
};

function App() {
  const [auth, setAuth] = useState(readStoredAuth);

  const handleAuthSuccess = (user) => {
    setAuth({
      token: localStorage.getItem("token"),
      user: user || { name: "User", role: "user" },
    });
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    socket.disconnect();
    setAuth(null);
  };

  useEffect(() => {
    const onUnauthorized = () => {
      localStorage.removeItem("user");
      socket.disconnect();
      setAuth(null);
    };

    window.addEventListener("auth:unauthorized", onUnauthorized);
    return () => window.removeEventListener("auth:unauthorized", onUnauthorized);
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={
            auth ? (
              <Navigate to="/" replace />
            ) : (
              <Login onLogin={handleAuthSuccess} />
            )
          }
        />
        <Route
          path="/"
          element={
            !auth ? (
              <Navigate to="/login" replace />
            ) : ["admin", "demo_admin"].includes(auth.user?.role) ? (
              <Dashboard onLogout={handleLogout} />
            ) : (
              <CustomerPortal user={auth.user} onLogout={handleLogout} />
            )
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
