import React, { useEffect, useMemo, useState } from "react";
import { Search, Users, UserCheck, UserX, RefreshCw, Mail } from "lucide-react";
import { apiRequest } from "../../api/client";
import "./styles/Admin.css";

const getRole = (user) => (user.role || user.roles?.[0] || "").toString().toLowerCase();
const isCustomer = (user) => getRole(user).includes("customer");

function ManageCustomers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");

  const fetchCustomers = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest("/users");
      const list = data?.content || (Array.isArray(data) ? data : []);
      setCustomers(list.filter(isCustomer));
    } catch {
      try {
        const saved = JSON.parse(localStorage.getItem("users") || "[]");
        setCustomers(Array.isArray(saved) ? saved.filter(isCustomer) : []);
        if (!Array.isArray(saved)) setError("Customer data could not be loaded. Please try again.");
      } catch {
        setCustomers([]);
        setError("Customer data could not be loaded. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCustomers(); }, []);

  const activeCount = customers.filter((customer) => customer.active !== false && customer.status?.toLowerCase() !== "inactive").length;
  const filteredCustomers = useMemo(() => customers.filter((customer) => {
    const name = customer.fullName || customer.name || "";
    const isActive = customer.active !== false && customer.status?.toLowerCase() !== "inactive";
    const matchesQuery = `${name} ${customer.email || ""} ${customer.phone || ""}`.toLowerCase().includes(query.trim().toLowerCase());
    return matchesQuery && (status === "all" || (status === "active" ? isActive : !isActive));
  }), [customers, query, status]);

  return (
    <div className="customer-admin-page">
      <section className="customer-admin-heading">
        <div><span className="admin-page-eyebrow">PEOPLE</span><h1>Customers</h1><p>View and manage the people who shop with your store.</p></div>
        <button type="button" className="customer-refresh-button" onClick={fetchCustomers} disabled={loading}><RefreshCw size={16} className={loading ? "is-spinning" : ""} />Refresh</button>
      </section>

      <section className="customer-metrics" aria-label="Customer summary">
        <article className="customer-metric-card"><span className="customer-metric-icon"><Users size={19} /></span><div><small>Total customers</small><strong>{customers.length}</strong></div></article>
        <article className="customer-metric-card"><span className="customer-metric-icon active"><UserCheck size={19} /></span><div><small>Active accounts</small><strong>{activeCount}</strong></div></article>
        <article className="customer-metric-card"><span className="customer-metric-icon inactive"><UserX size={19} /></span><div><small>Inactive accounts</small><strong>{customers.length - activeCount}</strong></div></article>
      </section>

      <section className="customer-directory-card">
        <header className="customer-directory-heading"><div><h2>Customer directory</h2><p>Search accounts by name, email, or phone number.</p></div><span className="customer-result-count">{filteredCustomers.length} {filteredCustomers.length === 1 ? "customer" : "customers"}</span></header>
        <div className="customer-directory-toolbar">
          <label className="customer-search"><Search size={17} /><input type="search" aria-label="Search customers" placeholder="Search customers..." value={query} onChange={(event) => setQuery(event.target.value)} /></label>
          <label className="customer-filter-label"><span>Status</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All accounts</option><option value="active">Active</option><option value="inactive">Inactive</option></select></label>
        </div>
        {error && <div className="customer-message customer-error" role="alert">{error}</div>}
        {loading ? <div className="customer-message">Loading customer accounts…</div> : filteredCustomers.length === 0 ? (
          <div className="customer-empty"><span><Users size={22} /></span><strong>{customers.length ? "No matching customers" : "No customers yet"}</strong><p>{customers.length ? "Try another search or change the account status filter." : "Customer accounts will appear here when people register."}</p>{customers.length > 0 && <button type="button" onClick={() => { setQuery(""); setStatus("all"); }}>Clear filters</button>}</div>
        ) : (
          <div className="customer-table-wrap"><table className="customer-table"><thead><tr><th>Customer</th><th>Phone</th><th>Status</th><th aria-label="Account action" /></tr></thead><tbody>{filteredCustomers.map((customer, index) => {
            const name = customer.fullName || customer.name || "Unnamed customer";
            const isActive = customer.active !== false && customer.status?.toLowerCase() !== "inactive";
            return <tr key={customer.userId || customer.id || customer.email || index}><td><div className="customer-identity"><span className="customer-initial">{name.charAt(0).toUpperCase()}</span><span><strong>{name}</strong><small>{customer.email || "Email not provided"}</small></span></div></td><td>{customer.phone || "—"}</td><td><span className={`customer-status ${isActive ? "is-active" : "is-inactive"}`}><i />{isActive ? "Active" : "Inactive"}</span></td><td>{customer.email && <a className="customer-row-action" href={`mailto:${encodeURIComponent(customer.email)}`} aria-label={`Email ${name}`}><Mail size={16} /></a>}</td></tr>;
          })}</tbody></table></div>
        )}
      </section>
    </div>
  );
}

export default ManageCustomers;
