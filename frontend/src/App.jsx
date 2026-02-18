import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './index.css';

const API_URL = 'http://localhost:5000/api';

function App() {
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [authData, setAuthData] = useState({ email: '', password: '' });

  const [view, setView] = useState('list');
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // Filters & Pagination
  const [page, setPage] = useState(1);
  const [jumpPage, setJumpPage] = useState(''); // NEW: For the input box
  const [totalPages, setTotalPages] = useState(0);
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortField, setSortField] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('DESC');

  const [formData, setFormData] = useState({});

  useEffect(() => {
    if (user) fetchIncidents();
  }, [user, page, search, severityFilter, statusFilter, startDate, endDate, sortField, sortOrder]);

  const handleAuth = async (e) => {
    e.preventDefault();
    try {
      const endpoint = authMode === 'login' ? '/login' : '/register';
      const res = await axios.post(`${API_URL}${endpoint}`, authData);
      if (authMode === 'register') {
        alert("Registration successful! Please login.");
        setAuthMode('login');
      } else {
        setUser(res.data.user);
      }
    } catch (err) {
      alert(err.response?.data?.error || "Authentication failed");
    }
  };

  const fetchIncidents = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/incidents`, {
        params: { page, search, severity: severityFilter, status: statusFilter, startDate, endDate, sort: sortField, order: sortOrder }
      });
      setIncidents(res.data.data);
      setTotalPages(res.data.totalPages);
    } catch (err) {
      console.error("Error", err);
    }
    setLoading(false);
  };

  // NEW: Handle Jump to Page
  const handleJump = (e) => {
    e.preventDefault();
    const p = parseInt(jumpPage);
    if (p >= 1 && p <= totalPages) {
      setPage(p);
      setJumpPage(''); // Clear input after jumping
    } else {
      alert(`Please enter a page between 1 and ${totalPages}`);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (view === 'create') {
        await axios.post(`${API_URL}/incidents`, formData);
      } else if (view === 'edit') {
        await axios.patch(`${API_URL}/incidents/${formData.id}`, formData);
      }
      setView('list');
      fetchIncidents();
    } catch (err) {
      alert("Error saving incident");
    }
  };

  const openCreate = () => {
    setFormData({ title: '', service: 'Backend', severity: 'SEV4', status: 'OPEN', owner: user.email, summary: '' });
    setView('create');
  };

  const handleSort = (field) => {
    if (sortField === field) setSortOrder(sortOrder === 'ASC' ? 'DESC' : 'ASC');
    else { setSortField(field); setSortOrder('ASC'); }
  };

  if (!user) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <h1>Incident Manager</h1>
          <h2>{authMode === 'login' ? 'Welcome Back' : 'Create Account'}</h2>
          <form onSubmit={handleAuth}>
            <div className="form-group">
              <label>Email Address</label>
              <input type="email" required value={authData.email} onChange={e => setAuthData({...authData, email: e.target.value})} />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input type="password" required value={authData.password} onChange={e => setAuthData({...authData, password: e.target.value})} />
            </div>
            <button className="btn-primary full-width">{authMode === 'login' ? 'Login' : 'Register'}</button>
          </form>
          <p className="auth-switch" onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}>
            {authMode === 'login' ? "New here? Create an account" : "Already have an account? Login"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="header-left">
          <h1>Incident Manager</h1>
          <span className="user-badge">{user.email}</span>
        </div>
        <div className="header-right">
          {view === 'list' && <button onClick={openCreate} className="btn-primary">+ New Incident</button>}
          <button onClick={() => setUser(null)} className="btn-secondary">Logout</button>
        </div>
      </header>

      <div className="main-content">
        {view === 'list' ? (
          <div className="list-view">
            {/* FILTER BAR */}
            <div className="filter-bar">
              <div className="filter-group search-group">
                <input placeholder="Search incidents..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              <div className="filter-group">
                <select onChange={(e) => setSeverityFilter(e.target.value)}><option value="">All Severities</option><option value="SEV1">SEV1 (Critical)</option><option value="SEV2">SEV2 (High)</option><option value="SEV3">SEV3 (Medium)</option><option value="SEV4">SEV4 (Low)</option></select>
              </div>
              <div className="filter-group">
                <select onChange={(e) => setStatusFilter(e.target.value)}><option value="">All Statuses</option><option value="OPEN">OPEN</option><option value="MITIGATED">MITIGATED</option><option value="RESOLVED">RESOLVED</option></select>
              </div>
              <div className="filter-group date-group">
                <input type="date" onChange={(e) => setStartDate(e.target.value)} title="Start Date" />
                <span className="to-text">to</span>
                <input type="date" onChange={(e) => setEndDate(e.target.value)} title="End Date" />
              </div>
            </div>

            {loading ? <div className="loading">Loading data...</div> : (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th onClick={() => handleSort('title')} className="sortable">Title {sortField === 'title' && (sortOrder === 'ASC' ? '↑' : '↓')}</th>
                      <th onClick={() => handleSort('service')} className="sortable">Service {sortField === 'service' && (sortOrder === 'ASC' ? '↑' : '↓')}</th>
                      <th onClick={() => handleSort('severity')} className="sortable">Severity {sortField === 'severity' && (sortOrder === 'ASC' ? '↑' : '↓')}</th>
                      <th onClick={() => handleSort('status')} className="sortable">Status {sortField === 'status' && (sortOrder === 'ASC' ? '↑' : '↓')}</th>
                      <th onClick={() => handleSort('createdAt')} className="sortable">Date {sortField === 'createdAt' && (sortOrder === 'ASC' ? '↑' : '↓')}</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {incidents.map((inc) => (
                      <tr key={inc.id}>
                        <td className="fw-bold">{inc.title}</td>
                        <td>{inc.service}</td>
                        <td><span className={`badge ${inc.severity}`}>{inc.severity}</span></td>
                        <td><span className={`status-dot ${inc.status.toLowerCase()}`}></span> {inc.status}</td>
                        <td className="date-cell">{new Date(inc.createdAt).toLocaleDateString()}</td>
                        <td><button className="btn-sm" onClick={() => { setFormData(inc); setView('edit'); }}>Edit</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            
            {/* PAGINATION */}
            <div className="pagination-bar">
              <div className="pagination-controls">
                <button disabled={page === 1} onClick={() => setPage(page - 1)} className="page-btn">Previous</button>
                <span className="page-info">Page <strong>{page}</strong> of {totalPages}</span>
                <button disabled={page === totalPages} onClick={() => setPage(page + 1)} className="page-btn">Next</button>
              </div>
              
              {/* JUMP TO PAGE FORM */}
              <form onSubmit={handleJump} className="jump-form">
                <span>Go to:</span>
                <input 
                  type="number" 
                  min="1" 
                  max={totalPages} 
                  value={jumpPage} 
                  onChange={(e) => setJumpPage(e.target.value)} 
                  placeholder="#"
                />
                <button type="submit" className="go-btn">→</button>
              </form>
            </div>
          </div>
        ) : (
          <div className="form-view">
            <div className="form-card">
              <div className="form-header">
                <h2>{view === 'create' ? 'Create New Incident' : 'Edit Incident'}</h2>
                <button onClick={() => setView('list')} className="close-btn">×</button>
              </div>
              <form onSubmit={handleSave}>
                <div className="form-grid">
                  <div className="form-group full">
                    <label>Title</label><input value={formData.title || ''} onChange={e => setFormData({...formData, title: e.target.value})} required placeholder="e.g. API Latency Spike" />
                  </div>
                  <div className="form-group">
                    <label>Service</label><select value={formData.service || 'Backend'} onChange={e => setFormData({...formData, service: e.target.value})}><option>Auth</option><option>Payment</option><option>Backend</option><option>Frontend</option><option>Database</option></select>
                  </div>
                  <div className="form-group">
                    <label>Severity</label><select value={formData.severity || 'SEV4'} onChange={e => setFormData({...formData, severity: e.target.value})}><option>SEV1</option><option>SEV2</option><option>SEV3</option><option>SEV4</option></select>
                  </div>
                  <div className="form-group">
                    <label>Status</label><select value={formData.status || 'OPEN'} onChange={e => setFormData({...formData, status: e.target.value})}><option>OPEN</option><option>MITIGATED</option><option>RESOLVED</option></select>
                  </div>
                  <div className="form-group">
                    <label>Owner</label><input value={formData.owner || ''} disabled className="disabled-input" />
                  </div>
                  <div className="form-group full">
                    <label>Summary</label><textarea rows="4" value={formData.summary || ''} onChange={e => setFormData({...formData, summary: e.target.value})} placeholder="Describe the incident details..." />
                  </div>
                </div>
                <div className="form-actions">
                  <button type="button" onClick={() => setView('list')} className="btn-secondary">Cancel</button>
                  <button type="submit" className="btn-primary">Save Changes</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;