
import React, { useEffect, useState } from "react";
import "../admin/styles/Admin.css";
import { apiRequest } from "../../api/client";

function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchOrders = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest("/orders");
      const list = data?.content || (Array.isArray(data) ? data : []);
      setOrders(list);
    } catch (err) {
      // Fallback to localStorage
      console.warn("Backend /orders not available, using localStorage:", err);
      try {
        const saved = JSON.parse(localStorage.getItem("orders") || "[]");
        setOrders(Array.isArray(saved) ? saved : []);
      } catch {
        setError("Could not load orders.");
      }
    } finally {
      setLoading(false);
    }
  };

  const updateOrderStatus = async (id, status) => {
    try {
      await apiRequest(`/orders/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await fetchOrders();
    } catch (err) {
      // Fallback: update in localStorage
      const saved = JSON.parse(localStorage.getItem("orders") || "[]");
      const updated = saved.map(o => o.id === id ? { ...o, status } : o);
      localStorage.setItem("orders", JSON.stringify(updated));
      await fetchOrders();
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  return (
    <div className="admin-container">
      <h1>Manage Orders</h1>

      {error && <div className="admin-error">{error}</div>}

      {loading ? (
        <p>Loading orders...</p>
      ) : orders.length === 0 ? (
        <p>No orders found.</p>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Update</th>
              </tr>
            </thead>
            <tbody>
              {orders.map(order => (
                <tr key={order.orderId || order.id}>
                  <td>#{String(order.orderId || order.id || "").slice(-6)}</td>
                  <td>{order.customerName || order.user?.fullName || "Customer"}</td>
                  <td>₹{Number(order.totalAmount || order.total || 0).toLocaleString("en-IN")}</td>
                  <td>
                    <span className={`vendor-status-badge ${(order.status || "pending").toLowerCase()}`}>
                      {order.status || "Pending"}
                    </span>
                  </td>
                  <td>
                    <select
                      value={order.status || "PENDING"}
                      onChange={e => updateOrderStatus(order.orderId || order.id, e.target.value)}
                    >
                      <option value="PENDING">Pending</option>
                      <option value="PROCESSING">Processing</option>
                      <option value="SHIPPED">Shipped</option>
                      <option value="DELIVERED">Delivered</option>
                      <option value="CANCELLED">Cancelled</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AdminOrders;
