// ─────────────────────────────────────────────────────────────
// Admin Orders page – uses orderApi to list and update orders
// ─────────────────────────────────────────────────────────────
import React, { useEffect, useState } from "react";
import { orderApi } from "../../api/api";
import "../admin/styles/Admin.css";

function AdminOrders() {
  const [orders, setOrders] = useState([]);

  const fetchOrders = async () => {
    try {
      const data = await orderApi.getMyOrders();
      setOrders(data);
    } catch (e) {
      console.error(e);
      alert(e.message);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const updateOrderStatus = async (id, status) => {
    const reason = status === "CANCELLED" ? prompt("Cancellation reason (optional):") : null;
    try {
      if (status === "CANCELLED") {
        await orderApi.cancelOrder(id, reason || "User cancelled");
      } else {
        await orderApi.updateOrderStatus(id, status, "Updated via admin UI");
      }
      await fetchOrders();
    } catch (error) {
      console.error(error);
      alert(error.message);
    }
  };

  return (
    <div className="admin-container">
      <h1>Manage Orders</h1>
      <div className="admin-table-wrapper">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Customer</th>
              <th>Product</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Update</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.orderId}>
                <td>{order.orderNumber}</td>
                <td>{order.userId}</td>
                <td>{order.items?.[0]?.productNameSnapshot || "-"}</td>
                <td>₹{order.grandTotal}</td>
                <td>{order.status}</td>
                <td>
                  <select
                    value={order.status}
                    onChange={(e) => updateOrderStatus(order.orderId, e.target.value)}
                  >
                    <option value="PENDING">Pending</option>
                    <option value="CONFIRMED">Confirmed</option>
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
    </div>
  );
}

export default AdminOrders;
