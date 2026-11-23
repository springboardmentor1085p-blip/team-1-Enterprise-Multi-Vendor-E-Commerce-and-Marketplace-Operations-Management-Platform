
import React, { useEffect, useState } from "react";
import "../admin/styles/Admin.css";
import { getVendors, updateVendorStatus } from "../../api/client";

function ManageVendors() {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchVendors = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getVendors();
      const list = data?.content || (Array.isArray(data) ? data : []);
      setVendors(list);
    } catch (err) {
      console.error("Failed to load vendors:", err);
      setError("Could not load vendors. Is the backend running?");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVendors();
  }, []);

  const handleStatus = async (vendorId, status) => {
    try {
      await updateVendorStatus(vendorId, status);
      await fetchVendors();
      alert(`Vendor ${status} successfully.`);
    } catch (err) {
      alert(err.message || "Failed to update vendor status.");
    }
  };

  return (
    <div className="admin-container">
      <h1>Manage Vendors</h1>

      {error && <div className="admin-error">{error}</div>}

      {loading ? (
        <p>Loading vendors...</p>
      ) : vendors.length === 0 ? (
        <p>No vendors found.</p>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Store Name</th>
                <th>Email</th>
                <th>Status</th>
                <th>Commission</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {vendors.map(vendor => (
                <tr key={vendor.vendorId || vendor.id}>
                  <td>{vendor.businessName || vendor.storeName || "—"}</td>
                  <td>{vendor.user?.email || vendor.email || "—"}</td>
                  <td>
                    <span className={`vendor-status-badge ${(vendor.status || "").toLowerCase()}`}>
                      {vendor.status || "UNKNOWN"}
                    </span>
                  </td>
                  <td>{vendor.commissionRate ? `${vendor.commissionRate}%` : "—"}</td>
                  <td>
                    <button
                      onClick={() => handleStatus(vendor.vendorId || vendor.id, "APPROVED")}
                      disabled={vendor.status === "APPROVED"}
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => handleStatus(vendor.vendorId || vendor.id, "SUSPENDED")}
                      disabled={vendor.status === "SUSPENDED"}
                    >
                      Suspend
                    </button>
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

export default ManageVendors;
