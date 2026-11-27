import React, { useEffect, useMemo, useState } from "react";
import { Search, Store, Clock3, Ban, RefreshCw, Check, Pause } from "lucide-react";
import "./styles/Admin.css";
import { getVendors, updateVendorStatus } from "../../api/client";

const vendorStatus = (vendor) => (vendor.status || "pending").toString().toLowerCase();
const vendorName = (vendor) => vendor.businessName || vendor.storeName || vendor.name || "Unnamed store";
const vendorEmail = (vendor) => vendor.user?.email || vendor.email || "";

function ManageVendors() {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");

  const fetchVendors = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getVendors();
      const list = data?.content || (Array.isArray(data) ? data : []);
      setVendors(list);
    } catch (fetchError) {
      setError(fetchError.message || "Could not load vendors. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchVendors(); }, []);

  const counts = useMemo(() => ({
    total: vendors.length,
    pending: vendors.filter((vendor) => ["pending", "submitted"].includes(vendorStatus(vendor))).length,
    approved: vendors.filter((vendor) => ["approved", "active"].includes(vendorStatus(vendor))).length,
    suspended: vendors.filter((vendor) => ["suspended", "rejected", "inactive"].includes(vendorStatus(vendor))).length
  }), [vendors]);

  const filteredVendors = useMemo(() => vendors.filter((vendor) => {
    const status = vendorStatus(vendor);
    const matchesQuery = `${vendorName(vendor)} ${vendorEmail(vendor)} ${vendor.vendorId || vendor.id || ""}`.toLowerCase().includes(query.trim().toLowerCase());
    const matchesStatus = filter === "all" || (filter === "pending" ? ["pending", "submitted"].includes(status) : filter === "approved" ? ["approved", "active"].includes(status) : ["suspended", "rejected", "inactive"].includes(status));
    return matchesQuery && matchesStatus;
  }), [vendors, query, filter]);

  const handleStatus = async (vendor, nextStatus) => {
    const id = vendor.vendorId || vendor.id;
    if (!id) {
      setError("This vendor record is missing its ID, so its status cannot be updated.");
      return;
    }
    setSavingId(id);
    setError("");
    setNotice("");
    try {
      await updateVendorStatus(id, nextStatus);
      setNotice(`${vendorName(vendor)} was ${nextStatus === "APPROVED" ? "approved" : "suspended"}.`);
      await fetchVendors();
    } catch (updateError) {
      setError(updateError.message || "Vendor status could not be updated. Please try again.");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="customer-admin-page vendor-admin-page">
      <section className="customer-admin-heading">
        <div><span className="admin-page-eyebrow">PARTNERS</span><h1>Vendors</h1><p>Review applications and manage the sellers in your marketplace.</p></div>
        <button type="button" className="customer-refresh-button" onClick={fetchVendors} disabled={loading}><RefreshCw size={16} className={loading ? "is-spinning" : ""} />Refresh</button>
      </section>

      <section className="customer-metrics vendor-metrics" aria-label="Vendor summary">
        <article className="customer-metric-card"><span className="customer-metric-icon"><Store size={19} /></span><div><small>Total vendors</small><strong>{counts.total}</strong></div></article>
        <article className="customer-metric-card"><span className="customer-metric-icon pending"><Clock3 size={19} /></span><div><small>Awaiting review</small><strong>{counts.pending}</strong></div></article>
        <article className="customer-metric-card"><span className="customer-metric-icon active"><Store size={19} /></span><div><small>Approved stores</small><strong>{counts.approved}</strong></div></article>
        <article className="customer-metric-card"><span className="customer-metric-icon inactive"><Ban size={19} /></span><div><small>Suspended</small><strong>{counts.suspended}</strong></div></article>
      </section>

      <section className="customer-directory-card">
        <header className="customer-directory-heading"><div><h2>Vendor directory</h2><p>Find a store, review its standing, or take action on an application.</p></div><span className="customer-result-count">{filteredVendors.length} {filteredVendors.length === 1 ? "vendor" : "vendors"}</span></header>
        <div className="customer-directory-toolbar">
          <label className="customer-search"><Search size={17} /><input type="search" aria-label="Search vendors" placeholder="Search store, email, or ID..." value={query} onChange={(event) => setQuery(event.target.value)} /></label>
          <label className="customer-filter-label"><span>Status</span><select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">All vendors</option><option value="pending">Awaiting review</option><option value="approved">Approved</option><option value="suspended">Suspended</option></select></label>
        </div>
        {error && <div className="customer-message customer-error" role="alert">{error}</div>}
        {notice && <div className="vendor-notice" role="status">{notice}</div>}
        {loading ? <div className="customer-message">Loading vendor accounts…</div> : filteredVendors.length === 0 ? (
          <div className="customer-empty"><span><Store size={22} /></span><strong>{vendors.length ? "No matching vendors" : "No vendor applications yet"}</strong><p>{vendors.length ? "Try another search or status filter." : "New vendor applications will appear here for review."}</p>{vendors.length > 0 && <button type="button" onClick={() => { setQuery(""); setFilter("all"); }}>Clear filters</button>}</div>
        ) : (
          <div className="customer-table-wrap"><table className="customer-table vendor-table"><thead><tr><th>Store</th><th>Commission</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filteredVendors.map((vendor, index) => {
            const status = vendorStatus(vendor);
            const id = vendor.vendorId || vendor.id || index;
            const approved = ["approved", "active"].includes(status);
            const suspended = ["suspended", "rejected", "inactive"].includes(status);
            return <tr key={id}><td><div className="customer-identity"><span className="customer-initial"><Store size={16} /></span><span><strong>{vendorName(vendor)}</strong><small>{vendorEmail(vendor) || `Vendor ID: ${id}`}</small></span></div></td><td>{vendor.commissionRate != null ? `${vendor.commissionRate}%` : "—"}</td><td><span className={`customer-status ${approved ? "is-active" : suspended ? "is-inactive" : "is-pending"}`}><i />{status.replace(/\b\w/g, (letter) => letter.toUpperCase())}</span></td><td><div className="vendor-actions"><button type="button" className="vendor-approve-action" disabled={approved || savingId === id} onClick={() => handleStatus(vendor, "APPROVED")}><Check size={14} />Approve</button><button type="button" className="vendor-suspend-action" disabled={suspended || savingId === id} onClick={() => handleStatus(vendor, "SUSPENDED")}><Pause size={14} />Suspend</button></div></td></tr>;
          })}</tbody></table></div>
        )}
      </section>
    </div>
  );
}

export default ManageVendors;
