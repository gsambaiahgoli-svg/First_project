import React, { useEffect, useMemo, useState, useCallback } from "react";
import debounce from "lodash.debounce";
import "./App.css";

export default function App() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState("list");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [editingProduct, setEditingProduct] = useState(null);

  useEffect(() => {
    fetch("/products.json")
      .then((res) => res.json())
      .then((data) => setProducts(data))
      .catch((err) => console.error("Failed to load products.json", err))
      .finally(() => setLoading(false));
  }, []);

  const updateDebouncedSearch = useCallback(
    debounce((value) => setDebouncedSearch(value), 500),
    []
  );

  function handleSearchChange(e) {
    setSearch(e.target.value);
    updateDebouncedSearch(e.target.value);
    setPage(1);
  }

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => p.name.toLowerCase().includes(q));
  }, [products, debouncedSearch]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  const initialFormState = {
    id: null,
    name: "",
    price: "",
    category: "",
    stock: "",
    description: "",
    isActive: true,
  };

  function handleCreate() {
    setEditingProduct(initialFormState);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function startEdit(product) {
    setEditingProduct(product);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingProduct(null);
  }

  function handleFormChange(e) {
    const { name, value } = e.target;
    setEditingProduct(prev => ({ ...prev, [name]: value }));
  }

  function handleSave(e) {
    e.preventDefault();
    if (editingProduct.id) {
      // Update existing product
      setProducts(prev => prev.map(p => p.id === editingProduct.id ? { ...editingProduct, price: Number(editingProduct.price), stock: Number(editingProduct.stock || 0) } : p));
    } else {
      // Add new product
      const maxId = products.reduce((m, x) => Math.max(m, x.id || 0), 0);
      const newProduct = { ...editingProduct, id: maxId + 1, price: Number(editingProduct.price), stock: Number(editingProduct.stock || 0), createdAt: new Date().toISOString() };
      setProducts(prev => [newProduct, ...prev]);
    }
    setEditingProduct(null);
  }

  function removeProduct(id) {
    if (!window.confirm("Delete this product?")) return;
    setProducts((prev) => prev.filter((p) => p.id !== id));
  }

  return (
    <div className="container">
      <header className="header">
        <h1>Product Manager</h1>
        <div className="view-toggle">
          <button onClick={handleCreate}>
            Create Product
          </button>
          <button
            onClick={() => setView("list")}
            className={view === "list" ? "active" : ""}
          >
            List
          </button>
          <button
            onClick={() => setView("card")}
            className={view === "card" ? "active" : ""}
          >
            Card
          </button>
        </div>
      </header>

      {editingProduct && (
        <section className="form-section">
          <h2>{editingProduct.id ? "Edit Product" : "Add Product"}</h2>
            <form onSubmit={handleSave} className="form-grid">
              <label>
                Name *
                <input name="name" value={editingProduct.name} onChange={handleFormChange} required />
              </label>
              <label>
                Price (₹) *
                <input name="price" type="number" value={editingProduct.price} onChange={handleFormChange} required />
              </label>
              <label>
                Category *
                <input name="category" value={editingProduct.category} onChange={handleFormChange} required />
              </label>
              <label>
                Stock
                <input name="stock" type="number" value={editingProduct.stock} onChange={handleFormChange} />
              </label>
              <label className="full-width">
                Description
                <textarea name="description" value={editingProduct.description} onChange={handleFormChange}></textarea>
              </label>
              <div className="buttons">
                <button type="button" onClick={cancelEdit}>Cancel</button>
                <button type="submit">Save</button>
              </div>
            </form>
        </section>
      )}

      <section className="controls">
        <input
          placeholder="Search by name..."
          value={search}
          onChange={handleSearchChange}
        />
        <select
          value={pageSize}
          onChange={(e) => {
            setPageSize(Number(e.target.value));
            setPage(1);
          }}
        >
          <option value={4}>4</option>
          <option value={8}>8</option>
          <option value={12}>12</option>
        </select>
      </section>

      {loading ? (
        <div>Loading...</div>
      ) : (
        <section>
          {view === "list" ? (
            <table className="product-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Active</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map((p) => (
                  <tr key={p.id}>
                    <td>{p.id}</td>
                    <td>{p.name}</td>
                    <td>{p.category}</td>
                    <td>₹{p.price}</td>
                    <td>{p.stock}</td>
                    <td>{p.isActive ? "Yes" : "No"}</td>
                    <td>
                      <button onClick={() => startEdit(p)}>Edit</button>
                      <button onClick={() => removeProduct(p.id)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="card-grid">
              {paginated.map((p) => (
                <div key={p.id} className="card">
                  <h3>{p.name}</h3>
                  <p>
                    <b>Category:</b> {p.category}
                  </p>
                  <p>
                    <b>Price:</b> ₹{p.price}
                  </p>
                  <p>
                    <b>Stock:</b> {p.stock}
                  </p>
                  <p>{p.description}</p>
                  <div className="card-buttons">
                    <button onClick={() => startEdit(p)}>Edit</button>
                    <button onClick={() => removeProduct(p.id)}>Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="pagination">
            <button onClick={() => setPage(1)} disabled={page === 1}>
              First
            </button>
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              Prev
            </button>
            <span>
              Page {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
            >
              Next
            </button>
            <button
              onClick={() => setPage(totalPages)}
              disabled={page === totalPages}
            >
              Last
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
