import { useState } from "react";
import api from "../api/api";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const OrderModal = ({ products, users, initialProduct, onClose, onCreated }) => {
  const defaultProduct = initialProduct || products[0] || null;
  const defaultCustomer = users.find((u) => u.role === "user") || users[0] || null;
  const currentMonth = MONTHS[new Date().getMonth()] || "Jan";

  const [selectedProductId, setSelectedProductId] = useState(defaultProduct?._id || "custom");
  const [productName, setProductName] = useState(defaultProduct?.name || "");
  const [amount, setAmount] = useState(defaultProduct ? String(defaultProduct.price) : "");
  const [userId, setUserId] = useState(defaultCustomer?._id || "");
  const [month, setMonth] = useState(currentMonth);
  const [status, setStatus] = useState("completed");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleProductChange = (value) => {
    setSelectedProductId(value);
    if (value === "custom") {
      setProductName("");
      setAmount("");
      return;
    }
    const found = products.find((p) => p._id === value);
    if (found) {
      setProductName(found.name);
      setAmount(String(found.price));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const parsedAmount = Number(amount);
    if (!productName.trim() || !Number.isFinite(parsedAmount) || parsedAmount < 0) {
      setError("Please provide a valid product name and non-negative amount.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post("/orders", {
        product: productName.trim(),
        amount: parsedAmount,
        month,
        status,
        ...(userId ? { userId } : {}),
      });
      onCreated(res.data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create order");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="new-order-title">
      <div className="modal-card">
        <div className="modal-header">
          <h3 id="new-order-title" className="modal-title">Create New Order</h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close modal">
            ×
          </button>
        </div>

        {error && <div className="login-error">{error}</div>}

        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="order-catalog-select">Catalog Product</label>
            <select
              id="order-catalog-select"
              className="form-control"
              value={selectedProductId}
              onChange={(e) => handleProductChange(e.target.value)}
            >
              {products.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} — ₹ {Number(p.price).toLocaleString("en-IN")}
                </option>
              ))}
              <option value="custom">Custom product...</option>
            </select>
          </div>

          {selectedProductId === "custom" && (
            <div className="form-group">
              <label className="form-label" htmlFor="order-product-name">Product Name</label>
              <input
                id="order-product-name"
                className="form-control"
                type="text"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="e.g. Studio Display 5K"
                required
              />
            </div>
          )}

          {users.length > 0 && (
            <div className="form-group">
              <label className="form-label" htmlFor="order-customer-select">Customer</label>
              <select
                id="order-customer-select"
                className="form-control"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
              >
                {users.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name} ({u.email})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="modal-row">
            <div className="form-group">
              <label className="form-label" htmlFor="order-amount">Amount (₹)</label>
              <input
                id="order-amount"
                className="form-control"
                type="number"
                min="0"
                step="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="order-month">Month</label>
              <select
                id="order-month"
                className="form-control"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
              >
                {MONTHS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="order-status">Status</label>
            <select
              id="order-status"
              className="form-control"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
            </select>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Saving..." : "Submit Order"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default OrderModal;
