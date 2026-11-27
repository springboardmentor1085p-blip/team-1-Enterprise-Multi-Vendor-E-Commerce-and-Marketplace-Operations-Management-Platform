import React, { useEffect, useMemo, useState } from "react";
import { Search, PackageCheck, Clock3, Truck, RefreshCw } from "lucide-react";
import { orderApi } from "../../api/api";
import "./styles/Admin.css";

const orderStatus = (order) => (order.status || "PENDING").toString().toUpperCase();

function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [savingId, setSavingId] = useState(null);

  const fetchOrders = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await orderApi.getAdminOrders();
      setOrders(Array.isArray(data) ? data : data?.content || []);
    } catch (fetchError) {
      setError(fetchError.message || "Could not load orders. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchOrders(); }, []);

  const counts = useMemo(() => ({
    total: orders.length,
    pending: orders.filter((order) => ["PENDING", "CONFIRMED", "PROCESSING"].includes(orderStatus(order))).length,
    shipping: orders.filter((order) => ["SHIPPED", "OUT_FOR_DELIVERY"].includes(orderStatus(order))).length,
    delivered: orders.filter((order) => orderStatus(order) === "DELIVERED").length
  }), [orders]);

  const filteredOrders = useMemo(() => orders.filter((order) => {
    const status = orderStatus(order);
    const id = order.orderNumber || order.orderId || order.id || "";
    const customer = order.userId || order.customerName || order.email || "";
    const product = order.items?.map((item) => item.productNameSnapshot || item.productName || "").join(" ") || "";
    const matchesQuery = `${id} ${customer} ${product}`.toLowerCase().includes(query.trim().toLowerCase());
    const matchesFilter = filter === "all" || (filter === "active" ? !["DELIVERED", "CANCELLED"].includes(status) : status === filter.toUpperCase());
    return matchesQuery && matchesFilter;
  }), [orders, query, filter]);

  const updateOrderStatus = async (order, status) => {
    const id = order.orderId || order.id;
    if (!id) return;
    const reason = status === "CANCELLED" ? window.prompt("Cancellation reason (optional):") : null;
    setSavingId(id);
    setError("");
    try {
      if (status === "CANCELLED") await orderApi.cancelOrder(id, reason || "Cancelled by administrator");
      else await orderApi.updateOrderStatus(id, status, "Updated via admin UI");
      await fetchOrders();
    } catch (updateError) {
      setError(updateError.message || "Order status could not be updated.");
    } finally {
      setSavingId(null);
    }
  };

  const money = (value) => Number(value || 0).toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

  return (
    <div className="customer-admin-page orders-admin-page">
      <section className="customer-admin-heading">
        <div><span className="admin-page-eyebrow">FULFILMENT</span><h1>Orders</h1><p>Track purchases and keep every order moving to the right next step.</p></div>
        <button type="button" className="customer-refresh-button" onClick={fetchOrders} disabled={loading}><RefreshCw size={16} className={loading ? "is-spinning" : ""} />Refresh</button>
      </section>
      <section className="customer-metrics order-metrics" aria-label="Order summary">
        <article className="customer-metric-card"><span className="customer-metric-icon"><PackageCheck size={19} /></span><div><small>Total orders</small><strong>{counts.total}</strong></div></article>
        <article className="customer-metric-card"><span className="customer-metric-icon pending"><Clock3 size={19} /></span><div><small>In progress</small><strong>{counts.pending}</strong></div></article>
        <article className="customer-metric-card"><span className="customer-metric-icon active"><Truck size={19} /></span><div><small>On the way</small><strong>{counts.shipping}</strong></div></article>
        <article className="customer-metric-card"><span className="customer-metric-icon inactive"><PackageCheck size={19} /></span><div><small>Delivered</small><strong>{counts.delivered}</strong></div></article>
      </section>
      <section className="customer-directory-card">
        <header className="customer-directory-heading"><div><h2>Order list</h2><p>Search orders and update their fulfilment status.</p></div><span className="customer-result-count">{filteredOrders.length} {filteredOrders.length === 1 ? "order" : "orders"}</span></header>
        <div className="customer-directory-toolbar">
          <label className="customer-search"><Search size={17} /><input type="search" aria-label="Search orders" placeholder="Search order, customer, or product..." value={query} onChange={(event) => setQuery(event.target.value)} /></label>
          <label className="customer-filter-label"><span>Status</span><select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">All orders</option><option value="active">In progress</option><option value="pending">Pending</option><option value="shipped">Shipped</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option></select></label>
        </div>
        {error && <div className="customer-message customer-error" role="alert">{error}</div>}
        {loading ? <div className="customer-message">Loading orders…</div> : filteredOrders.length === 0 ? (
          <div className="customer-empty"><span><PackageCheck size={22} /></span><strong>{orders.length ? "No matching orders" : "No orders yet"}</strong><p>{orders.length ? "Try a different search or status filter." : "New customer purchases will appear here."}</p>{orders.length > 0 && <button type="button" onClick={() => { setQuery(""); setFilter("all"); }}>Clear filters</button>}</div>
        ) : (
          <div className="customer-table-wrap"><table className="customer-table orders-table"><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Update status</th></tr></thead><tbody>{filteredOrders.map((order, index) => {
            const id = order.orderId || order.id || index;
            const status = orderStatus(order);
            const item = order.items?.[0];
            const customer = order.customerName || order.user?.name || order.email || order.userId || "Customer";
            return <tr key={id}><td><strong className="order-number">#{order.orderNumber || id}</strong><small className="order-date">{(order.placedAt || order.createdAt) ? new Date(order.placedAt || order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : ""}</small></td><td>{customer}</td><td>{item?.productNameSnapshot || item?.productName || (order.items?.length ? `${order.items.length} items` : "—")}</td><td className="order-total">{money(order.grandTotal ?? order.totalAmount)}</td><td><span className={`customer-status ${status === "DELIVERED" ? "is-active" : status === "CANCELLED" ? "is-inactive" : "is-pending"}`}><i />{status.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase())}</span></td><td><select className="order-status-select" aria-label={`Update order ${order.orderNumber || id}`} value={status} disabled={savingId === id} onChange={(event) => updateOrderStatus(order, event.target.value)}><option value="PENDING">Pending</option><option value="CONFIRMED">Confirmed</option><option value="PROCESSING">Processing</option><option value="SHIPPED">Shipped</option><option value="DELIVERED">Delivered</option><option value="CANCELLED">Cancelled</option></select></td></tr>;
          })}</tbody></table></div>
        )}
      </section>
    </div>
  );
}

export default AdminOrders;
