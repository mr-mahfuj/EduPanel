import { useEffect, useState } from "react";
import { apiGet, apiPost } from "../../api/api";

export default function Enrollments() {
  const [enrollments, setEnrollments] = useState([]);
  const [classes, setClasses] = useState([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRows, setTotalRows] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [showJoinForm, setShowJoinForm] = useState(false);
  const [form, setForm] = useState({ class_id: "" });
  const [joinCode, setJoinCode] = useState("");
  const [joiningClass, setJoiningClass] = useState(null);
  const [loading, setLoading] = useState(true);
  const loggedUser = JSON.parse(localStorage.getItem("loggedUser") || "{}");

  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    loadEnrollments();
  }, [page, search]);

  async function loadEnrollments() {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit)
      });
      if (search.trim()) {
        params.set("search", search.trim());
      }

      const data = await apiGet(`/api/enrollments?${params.toString()}`);

      if (Array.isArray(data)) {
        setEnrollments(data);
        setTotalRows(data.length);
        setTotalPages(Math.max(1, Math.ceil(data.length / limit)));
      } else {
        setEnrollments(data.data || []);
        setTotalRows(data.pagination?.total || 0);
        setTotalPages(data.pagination?.totalPages || 1);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function loadClasses() {
    try {
      const data = await apiGet("/api/classes");
      setClasses(data);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleEnroll() {
    if (!form.class_id) return alert("Please select a class");
    try {
      const data = await apiPost("/api/enrollments", { class_id: form.class_id });
      if (data.id) {
        setShowForm(false);
        setForm({ class_id: "" });
        alert("Enrollment successful! Now enter the class join code to access the class.");
        loadEnrollments();
      }
    } catch (err) {
      alert(err.message || "Failed to enroll");
    }
  }

  async function handleJoinWithCode() {
    if (!joinCode.trim()) return alert("Please enter the join code");
    try {
      const data = await apiPost("/api/classes/join", { join_code: joinCode.toUpperCase() });
      if (data.message === "Joined successfully") {
        alert("Successfully joined the class!");
        setShowJoinForm(false);
        setJoinCode("");
        setJoiningClass(null);
        setPage(1);
        loadEnrollments();
      }
    } catch (err) {
      alert(err.message || "Failed to join class");
    }
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div className="search-input">
          <span>🔍</span>
          <input
            placeholder="Search enrollments..."
            value={search}
            onChange={e => {
              setPage(1);
              setSearch(e.target.value);
            }}
          />
        </div>
        {loggedUser.role === "student" && (
          <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ Enroll</button>
        )}
      </div>

      {showForm && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)",
          display: "flex", alignItems: "center", justifyContent: "center", zIndex: 999
        }}>
          <div className="card" style={{ width: 480 }}>
            <h3 style={{ marginBottom: 20 }}>Enroll in a Class</h3>
            <div className="form-group">
              <label className="form-label">Select Class</label>
              <select className="form-input" value={form.class_id} onChange={e => setForm({ ...form, class_id: e.target.value })}>
                <option value="">Select Class</option>
                {classes.map(c => (
                  <option key={c.id} value={c.id}>{c.name} - {c.Subject?.name}</option>
                ))}
              </select>
            </div>
            <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", marginTop: 8 }}>
              <button className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEnroll}>Enroll</button>
            </div>
          </div>
        </div>
      )}

      {showJoinForm && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)",
          display: "flex", alignItems: "center", justifyContent: "center", zIndex: 999
        }}>
          <div className="card" style={{ width: 400 }}>
            <h3 style={{ marginBottom: 8 }}>Join Class with Code</h3>
            <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", marginBottom: 20 }}>
              {joiningClass ? `Enter the join code for ${joiningClass.Class?.name}` : "Enter the class join code"}
            </p>
            <div className="form-group">
              <label className="form-label">Join Code</label>
              <input
                className="form-input"
                placeholder="e.g. ABC123"
                value={joinCode}
                onChange={e => setJoinCode(e.target.value)}
                style={{ textTransform: "uppercase", letterSpacing: "0.2em", fontSize: "1.2rem", textAlign: "center" }}
              />
            </div>
            <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", marginTop: 8 }}>
              <button className="btn btn-outline" onClick={() => {
                setShowJoinForm(false);
                setJoinCode("");
                setJoiningClass(null);
              }}>Cancel</button>
              <button className="btn btn-primary" onClick={handleJoinWithCode}>Join</button>
            </div>
          </div>
        </div>
      )}

      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Class</th>
              <th>Subject</th>
              <th>Status</th>
              <th>Enrolled At</th>
              {loggedUser.role === "student" && <th>Action</th>}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={loggedUser.role === "student" ? 6 : 5} style={{ textAlign: "center", color: "var(--text-muted)" }}>Loading...</td></tr>
            ) : enrollments.length === 0 ? (
              <tr><td colSpan={loggedUser.role === "student" ? 6 : 5} style={{ textAlign: "center", color: "var(--text-muted)" }}>No enrollments found</td></tr>
            ) : enrollments.map(e => (
              <tr key={e.id}>
                <td>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{
                      width: 34, height: 34, borderRadius: "50%",
                      background: "var(--info)", display: "flex",
                      alignItems: "center", justifyContent: "center",
                      fontWeight: 700, fontSize: "0.85rem", color: "#fff"
                    }}>
                      {e.User?.name?.charAt(0)?.toUpperCase()}
                    </div>
                    <span style={{ fontWeight: 500 }}>{e.User?.name}</span>
                  </div>
                </td>
                <td style={{ fontWeight: 500 }}>{e.Class?.name}</td>
                <td><span className="badge">{e.Class?.Subject?.code || "-"}</span></td>
                <td>
                  <span className="badge" style={{ background: e.joined_at ? "#e8f7ee" : "#fff4e5", color: e.joined_at ? "#0f7a2f" : "#9a6700" }}>
                    {e.joined_at ? "Joined" : "Awaiting Join Code"}
                  </span>
                </td>
                <td style={{ color: "var(--text-muted)" }}>
                  {new Date(e.createdAt).toLocaleDateString()}
                </td>
                {loggedUser.role === "student" && (
                  <td>
                    {!e.joined_at && (
                      <button
                        className="btn btn-primary"
                        style={{ padding: "6px 14px", fontSize: "0.8rem" }}
                        onClick={() => {
                          setJoiningClass(e);
                          setShowJoinForm(true);
                        }}
                      >
                        Enter Code
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", marginTop: 16, gap: 8, fontSize: "0.85rem", color: "var(--text-muted)" }}>
        <span>Rows per page: {limit}</span>
        <span>{totalRows} total</span>
        <span>Page {page} of {totalPages}</span>
        <button
          className="btn btn-outline"
          style={{ padding: "4px 10px" }}
          disabled={page <= 1 || loading}
          onClick={() => setPage(prev => Math.max(1, prev - 1))}
        >
          ‹
        </button>
        <button
          className="btn btn-outline"
          style={{ padding: "4px 10px" }}
          disabled={page >= totalPages || loading}
          onClick={() => setPage(prev => Math.min(totalPages, prev + 1))}
        >
          ›
        </button>
      </div>
    </div>
  );
}