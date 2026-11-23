
import React, { useEffect, useState } from "react";
import "../admin/styles/Admin.css";
import { apiRequest } from "../../api/client";

function ManageCustomers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchCustomers = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest("/users");
      const list = data?.content || (Array.isArray(data) ? data : []);
      // Filter only customers
      setCustomers(list.filter(u =>
        u.roles?.some(r => r.includes("CUSTOMER")) || u.role === "customer"
      ));
    } catch (err) {
      // Fallback: try localStorage if backend doesn't have /users endpoint
      console.warn("Backend /users not available, using localStorage:", err);
      try {
        const saved = JSON.parse(localStorage.getItem("users") || "[]");
        setCustomers(Array.isArray(saved) ? saved.filter(u => u.role === "customer") : []);
      } catch {
        setError("Could not load customers.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  return (
    <div className="admin-container">
      <h1>Manage Customers</h1>

      {error && <div className="admin-error">{error}</div>}

      {loading ? (
        <p>Loading customers...</p>
      ) : customers.length === 0 ? (
        <p>No customers found.</p>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {customers.map(customer => (
                <tr key={customer.userId || customer.id}>
                  <td>{customer.fullName || customer.name || "—"}</td>
                  <td>{customer.email}</td>
                  <td>{customer.phone || "—"}</td>
                  <td>
                    <span className={`vendor-status-badge ${customer.active !== false ? "approved" : "suspended"}`}>
                      {customer.active !== false ? "Active" : "Inactive"}
                    </span>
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

export default ManageCustomers;
