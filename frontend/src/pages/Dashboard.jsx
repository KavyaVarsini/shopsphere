import { useState, useEffect, useCallback, useRef } from "react";
import api from "../api/api";
import socket from "../socket/socket";
import MonthlySales from "../components/MonthlySales";
import TopCustomers from "../components/TopCustomers";
import ProductsView from "../components/ProductsView";
import OrdersView from "../components/OrdersView";
import AutomationView from "../components/AutomationView";
import BrandLogo from "../components/BrandLogo";
import OrderModal from "../components/OrderModal";
import ProductModal from "../components/ProductModal";
import "../styles/dashboard.css";

const NAV_ITEMS = [
  {
    id: "overview",
    label: "Overview",
    subtitle: "Revenue analytics, sales trends, and top spenders",
  },
  {
    id: "products",
    label: "Products",
    subtitle: "Manage catalog pricing, inventory levels, and quick orders",
  },
  {
    id: "orders",
    label: "Orders",
    subtitle: "Track order fulfillment, update statuses, and record sales",
  },
  {
    id: "automation",
    label: "Auto Sync",
    subtitle: "Weekly customer injection and 3-day 10-20 order batch scheduler",
  },
];

const STATUS_BADGE_MAP = {
  completed: "badge badge-success",
  pending: "badge badge-warning",
  cancelled: "badge badge-danger",
};

const getStoredAdmin = () => {
  try {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : { name: "Admin User", role: "admin" };
  } catch {
    return { name: "Admin User", role: "admin" };
  }
};

const Dashboard = ({ onLogout }) => {
  const [activeTab, setActiveTab] = useState("overview");
  const [summary, setSummary] = useState({
    totalRevenue: 0,
    totalOrders: 0,
    completedOrders: 0,
    pendingOrders: 0,
    averageOrderValue: 0,
    totalProducts: 0,
  });
  const [monthlySales, setMonthlySales] = useState([]);
  const [topCustomers, setTopCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [automationStatus, setAutomationStatus] = useState(null);
  const [runningBatchMode, setRunningBatchMode] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [socketConnected, setSocketConnected] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [orderModalProduct, setOrderModalProduct] = useState(null);
  const [showProductModal, setShowProductModal] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);

  const toastIdRef = useRef(0);
  const adminUser = getStoredAdmin();

  const pushToast = useCallback((message) => {
    const id = ++toastIdRef.current;
    setToasts((prev) => [...prev.slice(-2), { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const loadDashboard = useCallback(async (showSpinner = false) => {
    try {
      if (showSpinner) {
        setLoading(true);
      }
      setError("");

      const [summaryRes, salesRes, customersRes, productsRes, ordersRes, usersRes, automationRes] =
        await Promise.all([
          api.get("/analytics/summary"),
          api.get("/analytics/monthly-sales"),
          api.get("/analytics/top-customers"),
          api.get("/products"),
          api.get("/orders"),
          api.get("/users"),
          api.get("/automation/status"),
        ]);

      setSummary(summaryRes.data);
      setMonthlySales(salesRes.data);
      setTopCustomers(customersRes.data);
      setProducts(productsRes.data);
      setOrders(ordersRes.data);
      setUsers(usersRes.data);
      setAutomationStatus(automationRes.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load dashboard data");
    } finally {
      if (showSpinner) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadDashboard(true);

    const handleConnect = () => setSocketConnected(true);
    const handleDisconnect = () => setSocketConnected(false);
    const handleNewOrder = (order) => {
      if (order?.product) {
        pushToast(`Live update: ${order.product} (₹ ${Number(order.amount).toLocaleString("en-IN")})`);
      }
      loadDashboard(false);
    };

    socket.auth = { token: localStorage.getItem("token") };
    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleDisconnect);
    socket.on("new-order", handleNewOrder);
    socket.connect();

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleDisconnect);
      socket.off("new-order", handleNewOrder);
      socket.disconnect();
    };
  }, [loadDashboard, pushToast]);

  const handleOpenNewOrder = (product = null) => {
    setOrderModalProduct(product);
    setShowOrderModal(true);
  };

  const handleUpdateOrderStatus = async (orderId, status) => {
    setUpdatingOrderId(orderId);
    try {
      await api.patch(`/orders/${orderId}/status`, { status });
      pushToast(`Order status updated to "${status}"`);
      await loadDashboard(false);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update order status");
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleDeleteOrder = async (orderId) => {
    setUpdatingOrderId(orderId);
    try {
      await api.delete(`/orders/${orderId}`);
      pushToast("Order removed");
      await loadDashboard(false);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete order");
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleRestockProduct = async (product) => {
    try {
      await api.patch(`/products/${product._id}`, { stock: product.stock + 10 });
      pushToast(`Restocked ${product.name} (+10 units)`);
      await loadDashboard(false);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to restock product");
    }
  };

  const handleRunAutomationBatch = async (mode) => {
    setRunningBatchMode(mode);
    setError("");
    try {
      const res = await api.post("/automation/run", { mode });
      const { customersAdded, ordersAdded } = res.data.result || {};
      setAutomationStatus(res.data.status);
      pushToast(`Injected ${customersAdded || 0} customers and ${ordersAdded || 0} orders`);
      await loadDashboard(false);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to run data injection batch");
    } finally {
      setRunningBatchMode(null);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <span>Loading ShopSphere workspace...</span>
      </div>
    );
  }

  const currentNav = NAV_ITEMS.find((item) => item.id === activeTab) || NAV_ITEMS[0];
  const lowStockCount = products.filter((p) => p.stock <= 10).length;
  const recentOrders = orders.slice(0, 5);
  const isReadOnly = adminUser?.role === "demo_admin";

  const renderNavIcon = (id) => {
    if (id === "overview") {
      return (
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
        </svg>
      );
    }
    if (id === "products") {
      return (
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        </svg>
      );
    }
    if (id === "automation") {
      return (
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
    }
    return (
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
      </svg>
    );
  };

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div>
          <div className="sidebar-brand">
            <div className="sidebar-logo" aria-hidden="true">
              <BrandLogo size={22} />
            </div>
            <div>
              <h2 className="sidebar-title">ShopSphere</h2>
              <p className="sidebar-subtitle">Admin Operations</p>
            </div>
          </div>

          <nav className="sidebar-nav" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const badgeCount =
                item.id === "products"
                  ? products.length
                  : item.id === "orders"
                    ? orders.length
                    : null;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-item ${activeTab === item.id ? "active" : ""}`}
                  onClick={() => setActiveTab(item.id)}
                >
                  <span className="nav-item-left">
                    {renderNavIcon(item.id)}
                    <span>{item.label}</span>
                  </span>
                  {badgeCount !== null && <span className="nav-count">{badgeCount}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="admin-profile">
            <div className="admin-avatar">
              {(adminUser.name || "A").charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="admin-name">{adminUser.name || "Admin User"}</div>
              <div className="admin-role">
                {isReadOnly ? "Demo Admin (Read-Only)" : "Main Admin"}
              </div>
            </div>
          </div>
          {onLogout && (
            <button type="button" className="btn btn-danger-ghost" onClick={onLogout}>
              Sign Out
            </button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="main-content">
        {/* Mobile Navigation */}
        <div className="mobile-nav">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`filter-pill ${activeTab === item.id ? "active" : ""}`}
              onClick={() => setActiveTab(item.id)}
            >
              {item.label}
            </button>
          ))}
          {onLogout && (
            <button type="button" className="filter-pill" onClick={onLogout}>
              Sign Out
            </button>
          )}
        </div>

        {/* Topbar */}
        <header className="topbar">
          <div>
            <h1 className="topbar-heading">{currentNav.label}</h1>
            <p className="topbar-subtitle">{currentNav.subtitle}</p>
          </div>
          <div className="topbar-actions">
            <div className={`live-pill ${socketConnected ? "connected" : ""}`}>
              <span className="live-dot"></span>
              <span>{socketConnected ? "Live Sync On" : "Reconnecting"}</span>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={isReadOnly}
              title={isReadOnly ? "Read-only in Demo Admin mode" : undefined}
              onClick={() => setShowProductModal(true)}
            >
              + Product
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={isReadOnly}
              title={isReadOnly ? "Read-only in Demo Admin mode" : undefined}
              onClick={() => handleOpenNewOrder(null)}
            >
              + New Order
            </button>
          </div>
        </header>

        <main className="page-body">
          {isReadOnly && (
            <div className="demo-readonly-banner" role="status">
              <span>
                <strong>Demo Admin Mode (Read-Only):</strong> You can inspect all analytics, products, and orders. Creating, editing, or deleting records requires the Main Admin account.
              </span>
            </div>
          )}
          {error && (
            <div className="dashboard-error-banner" role="alert">
              <span>{error}</span>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => loadDashboard(true)}
              >
                Retry
              </button>
            </div>
          )}

          {activeTab === "overview" && (
            <>
              {/* KPI Grid */}
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-card-header">
                    <h3 className="stat-card-title">Total Revenue</h3>
                    <div className="stat-icon-container revenue-icon">
                      <svg className="stat-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                  </div>
                  <div className="stat-value gold-text">
                    ₹ {Number(summary.totalRevenue || 0).toLocaleString("en-IN")}
                  </div>
                  <p className="stat-description">
                    Avg. order ₹ {Number(summary.averageOrderValue || 0).toLocaleString("en-IN")}
                  </p>
                </div>

                <div className="stat-card">
                  <div className="stat-card-header">
                    <h3 className="stat-card-title">Orders</h3>
                    <div className="stat-icon-container orders-icon">
                      <svg className="stat-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                      </svg>
                    </div>
                  </div>
                  <div className="stat-value">{summary.totalOrders}</div>
                  <p className="stat-description">
                    {summary.completedOrders} completed · {summary.pendingOrders} pending
                  </p>
                </div>

                <div className="stat-card">
                  <div className="stat-card-header">
                    <h3 className="stat-card-title">Catalog Products</h3>
                    <div className="stat-icon-container products-icon">
                      <svg className="stat-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                      </svg>
                    </div>
                  </div>
                  <div className="stat-value">{products.length}</div>
                  <p className="stat-description">
                    {lowStockCount} item{lowStockCount === 1 ? "" : "s"} low or out of stock
                  </p>
                </div>

                <div className="stat-card">
                  <div className="stat-card-header">
                    <h3 className="stat-card-title">Active Months</h3>
                    <div className="stat-icon-container customers-icon">
                      <svg className="stat-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                  </div>
                  <div className="stat-value">
                    {monthlySales.reduce((sum, month) => sum + (month.totalSales > 0 ? 1 : 0), 0)} / 12
                  </div>
                  <p className="stat-description">
                    {topCustomers.length} top spending customers
                  </p>
                </div>
              </div>

              {/* Charts + Top Customers */}
              <div className="charts-grid">
                <div className="panel-card">
                  <div className="panel-header">
                    <div>
                      <h3 className="panel-title">Monthly Sales Performance</h3>
                      <p className="panel-subtitle">Completed revenue across Jan – Dec</p>
                    </div>
                    <span className="badge badge-neutral">Real-time</span>
                  </div>
                  <div className="chart-content">
                    <MonthlySales data={monthlySales} />
                  </div>
                </div>

                <div className="panel-card">
                  <div className="panel-header">
                    <div>
                      <h3 className="panel-title">Top Customers</h3>
                      <p className="panel-subtitle">Highest lifetime spenders</p>
                    </div>
                    <span className="badge badge-warning">Top 5</span>
                  </div>
                  <TopCustomers customers={topCustomers} />
                </div>
              </div>

              {/* Recent Orders Preview */}
              <div className="panel-card">
                <div className="panel-header">
                  <div>
                    <h3 className="panel-title">Recent Orders</h3>
                    <p className="panel-subtitle">Latest transactions across the store</p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setActiveTab("orders")}
                  >
                    Manage All Orders
                  </button>
                </div>

                {recentOrders.length === 0 ? (
                  <div className="empty-state-container">
                    <p className="empty-state-text">No orders recorded yet.</p>
                  </div>
                ) : (
                  <div className="table-wrapper">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th>Customer</th>
                          <th>Month</th>
                          <th>Amount</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recentOrders.map((order) => (
                          <tr key={order._id}>
                            <td><strong>{order.product}</strong></td>
                            <td>{order.userId?.name || "Customer"}</td>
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
            </>
          )}

          {activeTab === "products" && (
            <ProductsView
              products={products}
              isReadOnly={isReadOnly}
              onOpenAddProduct={() => setShowProductModal(true)}
              onOrderProduct={(product) => handleOpenNewOrder(product)}
              onRestockProduct={handleRestockProduct}
            />
          )}

          {activeTab === "orders" && (
            <OrdersView
              orders={orders}
              isReadOnly={isReadOnly}
              onOpenNewOrder={() => handleOpenNewOrder(null)}
              onUpdateStatus={handleUpdateOrderStatus}
              onDeleteOrder={handleDeleteOrder}
              updatingOrderId={updatingOrderId}
            />
          )}

          {activeTab === "automation" && (
            <AutomationView
              status={automationStatus}
              isReadOnly={isReadOnly}
              runningMode={runningBatchMode}
              onTrigger={handleRunAutomationBatch}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      {showOrderModal && (
        <OrderModal
          products={products}
          users={users}
          initialProduct={orderModalProduct}
          onClose={() => setShowOrderModal(false)}
          onCreated={() => {
            if (!socketConnected) {
              pushToast("Order submitted");
            }
            loadDashboard(false);
          }}
        />
      )}

      {showProductModal && (
        <ProductModal
          onClose={() => setShowProductModal(false)}
          onCreated={(product) => {
            pushToast(`Added product "${product.name}"`);
            loadDashboard(false);
          }}
        />
      )}

      {/* Toasts */}
      {toasts.length > 0 && (
        <div className="toast-container" aria-live="polite">
          {toasts.map((toast) => (
            <div key={toast.id} className="toast-item">
              <span className="toast-dot"></span>
              <span>{toast.message}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
