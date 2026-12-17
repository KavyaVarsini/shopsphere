import { useState } from "react";
import api from "../api/api";

const CATEGORIES = [
  "Laptops",
  "Smartphones",
  "Audio",
  "Tablets & Wearables",
  "Workspace",
  "Accessories",
];

const ProductModal = ({ onClose, onCreated }) => {
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [category, setCategory] = useState("Accessories");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("15");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const parsedPrice = Number(price);
    const parsedStock = Number(stock);

    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setError("Price must be a non-negative number.");
      return;
    }
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      setError("Stock must be a non-negative whole number.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post("/products", {
        name: name.trim(),
        sku: sku.trim().toUpperCase(),
        category,
        price: parsedPrice,
        stock: parsedStock,
        description: description.trim(),
      });
      onCreated(res.data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to add product");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="add-product-title">
      <div className="modal-card">
        <div className="modal-header">
          <h3 id="add-product-title" className="modal-title">Add Catalog Product</h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close modal">
            ×
          </button>
        </div>

        {error && <div className="login-error">{error}</div>}

        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="prod-name">Product Name</label>
            <input
              id="prod-name"
              className="form-control"
              type="text"
              placeholder="e.g. AirPods Pro 3"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="modal-row">
            <div className="form-group">
              <label className="form-label" htmlFor="prod-sku">SKU</label>
              <input
                id="prod-sku"
                className="form-control"
                type="text"
                placeholder="SS-AUD-004"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="prod-category">Category</label>
              <select
                id="prod-category"
                className="form-control"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="modal-row">
            <div className="form-group">
              <label className="form-label" htmlFor="prod-price">Price (₹)</label>
              <input
                id="prod-price"
                className="form-control"
                type="number"
                min="0"
                step="1"
                placeholder="24900"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="prod-stock">Initial Stock</label>
              <input
                id="prod-stock"
                className="form-control"
                type="number"
                min="0"
                step="1"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="prod-desc">Description</label>
            <input
              id="prod-desc"
              className="form-control"
              type="text"
              placeholder="Short product highlight..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Adding..." : "Save Product"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProductModal;
