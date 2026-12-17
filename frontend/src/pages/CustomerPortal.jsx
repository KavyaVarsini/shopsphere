import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../api/api";
import BrandLogo from "../components/BrandLogo";
import "../styles/dashboard.css";

const CATEGORIES = [
  "All",
  "Laptops",
  "Smartphones",
  "Audio",
  "Tablets & Wearables",
  "Workspace",
  "Accessories",
];

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const STATUS_BADGE_MAP = {
  completed: "badge badge-success",
  pending: "badge badge-warning",
  cancelled: "badge badge-danger",
};

const CustomerPortal = ({ user, onLogout }) => {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [placingId, setPlacingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadPortal = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const [productsRes, ordersRes] = await Promise.all([
        api.get("/products"),
        api.get("/orders/my"),
      ]);
      setProducts(productsRes.data);
      setOrders(ordersRes.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load store data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPortal();
  }, [loadPortal]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCat = category === "All" || p.category === category;
      const matchesQuery =
        !query ||
        p.name.toLowerCase().includes(query) ||
        (p.description || "").toLowerCase().includes(query);
      return matchesCat && matchesQuery;
    });
  }, [products, search, category]);

  const handleOrderProduct = async (product) => {
    setPlacingId(product._id);
    setError("");
    setNotice("");
    const currentMonth = MONTHS[new Date().getMonth()] || "Jan";

    try {
      await api.post("/orders", {
        product: product.name,
        amount: product.price,
        status: "completed",
        month: currentMonth,
      });
      setNotice(`Order placed for ${product.name}!`);
      await loadPortal();
    } catch (err) {
      setError(err.response?.data?.message || "Could not place order");
    } finally {
      setPlacingId(null);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <span>Loading ShopSphere Store...</span>
      </div>
    );
  }

  return (
    <div className="main-content" style={{ minHeight: "100vh", background: "var(--bg-canvas)" }}>
      <header className="topbar">
        <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
          <div className="sidebar-logo" aria-hidden="true">
            <BrandLogo size={22} />
          </div>
          <div>
            <h1 className="topbar-heading">ShopSphere Storefront</h1>
            <p className="topbar-subtitle">
              Welcome, {user?.name || "Customer"} — browse products and track your orders
            </p>
          </div>
        </div>
        <div className="topbar-actions">
          <button type="button" className="btn btn-danger-ghost" onClick={onLogout}>
            Sign Out
          </button>
        </div>
      </header>

      <main className="page-body" style={{ maxWidth: "1280px", width: "100%", margin: "0 auto" }}>
        {error && <div className="dashboard-error-banner">{error}</div>}
        {notice && (
          <div
            className="toast-item"
            style={{ borderColor: "rgba(16, 185, 129, 0.45)", justifyContent: "space-between" }}
          >
            <span>{notice}</span>
          </div>
        )}

        <div className="panel-card">
          <div className="toolbar">
            <div className="toolbar-filters">
              <input
                type="search"
                className="form-control search-input"
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <div className="filter-pills">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`filter-pill ${category === cat ? "active" : ""}`}
                    onClick={() => setCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="products-grid">
          {filteredProducts.map((product) => (
            <div key={product._id} className="product-card">
              <div>
                <div className="product-card-top">
                  <span className="badge badge-neutral">{product.category}</span>
                  <span className="product-sku">{product.sku}</span>
                </div>
                <h3 className="product-name">{product.name}</h3>
                <p className="product-desc">
                  {product.description || "Available for immediate order."}
                </p>
              </div>
              <div className="product-card-footer">
                <div className="product-price">
                  ₹ {Number(product.price).toLocaleString("en-IN")}
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={product.stock <= 0 || placingId === product._id}
                  onClick={() => handleOrderProduct(product)}
                >
                  {product.stock <= 0
                    ? "Out of Stock"
                    : placingId === product._id
                      ? "Ordering..."
                      : "Order Now"}
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">My Order History</h3>
              <p className="panel-subtitle">{orders.length} total orders</p>
            </div>
          </div>

          {orders.length === 0 ? (
            <div className="empty-state-container">
              <p className="empty-state-text">You have not placed any orders yet.</p>
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Month</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order._id}>
                      <td><strong>{order.product}</strong></td>
                      <td>{order.month}</td>
                      <td style={{ fontWeight: 700, color: "var(--accent-gold-bright)" }}>
                        ₹ {Number(order.amount).toLocaleString("en-IN")}
                      </td>
                      <td>
                        <span className={STATUS_BADGE_MAP[order.status] || "badge badge-neutral"}>
                          {order.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default CustomerPortal;
