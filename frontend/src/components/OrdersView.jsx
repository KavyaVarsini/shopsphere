import { useMemo, useState } from "react";

const STATUS_FILTERS = ["all", "completed", "pending", "cancelled"];

const STATUS_BADGE_MAP = {
  completed: "badge badge-success",
  pending: "badge badge-warning",
  cancelled: "badge badge-danger",
};

const OrdersView = ({
  orders,
  isReadOnly = false,
  onOpenNewOrder,
  onUpdateStatus,
  onDeleteOrder,
  updatingOrderId,
}) => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesStatus = statusFilter === "all" || order.status === statusFilter;
      const customerName = order.userId?.name || "";
      const customerEmail = order.userId?.email || "";
      const matchesSearch =
        !query ||
        order.product.toLowerCase().includes(query) ||
        customerName.toLowerCase().includes(query) ||
        customerEmail.toLowerCase().includes(query);
      return matchesStatus && matchesSearch;
    });
  }, [orders, search, statusFilter]);

  return (
    <div className="panel-card" style={{ gap: "1.15rem" }}>
      <div className="toolbar">
        <div className="toolbar-filters">
          <input
            type="search"
            className="form-control search-input"
            placeholder="Search order product or customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="filter-pills" role="tablist" aria-label="Order status">
            {STATUS_FILTERS.map((status) => (
              <button
                key={status}
                type="button"
                className={`filter-pill ${statusFilter === status ? "active" : ""}`}
                onClick={() => setStatusFilter(status)}
              >
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={isReadOnly}
          title={isReadOnly ? "Read-only in Demo Admin mode" : undefined}
          onClick={onOpenNewOrder}
        >
          + New Order
        </button>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="empty-state-container">
          <p className="empty-state-text">No orders match your current filter.</p>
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
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((order) => (
                <tr key={order._id}>
                  <td>
                    <strong>{order.product}</strong>
                  </td>
                  <td>
                    <div>{order.userId?.name || "Customer"}</div>
                    {order.userId?.email && (
                      <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                        {order.userId.email}
                      </div>
                    )}
                  </td>
                  <td>{order.month}</td>
                  <td style={{ fontWeight: 700, color: "var(--accent-gold-bright)" }}>
                    ₹ {Number(order.amount).toLocaleString("en-IN")}
                  </td>
                  <td>
                    <span className={STATUS_BADGE_MAP[order.status] || "badge badge-neutral"}>
                      {order.status}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <select
                        className="status-select"
                        aria-label={`Change status for ${order.product}`}
                        value={order.status}
                        disabled={isReadOnly || updatingOrderId === order._id}
                        title={isReadOnly ? "Read-only in Demo Admin mode" : undefined}
                        onChange={(e) => onUpdateStatus(order._id, e.target.value)}
                      >
                        <option value="completed">completed</option>
                        <option value="pending">pending</option>
                        <option value="cancelled">cancelled</option>
                      </select>
                      <button
                        type="button"
                        className="btn btn-danger-ghost"
                        style={{ padding: "0.35rem 0.65rem", fontSize: "0.78rem" }}
                        disabled={isReadOnly || updatingOrderId === order._id}
                        title={isReadOnly ? "Read-only in Demo Admin mode" : undefined}
                        onClick={() => onDeleteOrder(order._id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default OrdersView;
