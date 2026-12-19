import { useMemo, useState } from "react";

const CATEGORIES = [
  "All",
  "Laptops",
  "Smartphones",
  "Audio",
  "Tablets & Wearables",
  "Workspace",
  "Accessories",
];

const ProductsView = ({
  products,
  isReadOnly = false,
  onOpenAddProduct,
  onOrderProduct,
  onRestockProduct,
}) => {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory =
        selectedCategory === "All" || product.category === selectedCategory;
      const matchesSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.sku.toLowerCase().includes(query) ||
        (product.description || "").toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [products, search, selectedCategory]);

  const getStockBadge = (stock) => {
    if (stock <= 0) return { label: "Out of Stock", cls: "badge badge-danger" };
    if (stock <= 10) return { label: `Low Stock (${stock})`, cls: "badge badge-warning" };
    return { label: `In Stock (${stock})`, cls: "badge badge-success" };
  };

  return (
    <>
      <div className="panel-card">
        <div className="toolbar">
          <div className="toolbar-filters">
            <input
              type="search"
              className="form-control search-input"
              placeholder="Search products or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div className="filter-pills" role="tablist" aria-label="Product categories">
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  className={`filter-pill ${selectedCategory === category ? "active" : ""}`}
                  onClick={() => setSelectedCategory(category)}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            disabled={isReadOnly}
            title={isReadOnly ? "Read-only in Demo Admin mode" : undefined}
            onClick={onOpenAddProduct}
          >
            + Add Product
          </button>
        </div>
      </div>

      {filteredProducts.length === 0 ? (
        <div className="empty-state-container">
          <p className="empty-state-text">No products match your current filter.</p>
        </div>
      ) : (
        <div className="products-grid">
          {filteredProducts.map((product) => {
            const stockBadge = getStockBadge(product.stock);
            return (
              <div key={product._id} className="product-card">
                <div>
                  <div className="product-card-top">
                    <span className="badge badge-neutral">{product.category}</span>
                    <span className="product-sku">{product.sku}</span>
                  </div>
                  <h3 className="product-name">{product.name}</h3>
                  <p className="product-desc">
                    {product.description || "Catalog item ready for fulfillment."}
                  </p>
                </div>

                <div className="product-card-footer">
                  <div>
                    <div className="product-price">
                      ₹ {Number(product.price).toLocaleString("en-IN")}
                    </div>
                    <div style={{ marginTop: "0.35rem" }}>
                      <span className={stockBadge.cls}>{stockBadge.label}</span>
                    </div>
                  </div>

                  {product.stock > 0 ? (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={isReadOnly}
                      title={isReadOnly ? "Read-only in Demo Admin mode" : undefined}
                      onClick={() => onOrderProduct(product)}
                    >
                      Create Order
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={isReadOnly}
                      title={isReadOnly ? "Read-only in Demo Admin mode" : undefined}
                      onClick={() => onRestockProduct(product)}
                    >
                      Restock +10
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
};

export default ProductsView;
