import React, { useEffect, useState } from "react";
import {
  register,
  login,
  getScholarships,
  createScholarship,
  applyToScholarship,
  getEmployerApplications,
  updateApplicationStatus,
} from "./api";
import "./index.css";

export default function App() {
  const [auth, setAuth] = useState(null); // {token, role, email}
  const [view, setView] = useState("list"); // list | employer
  const [scholarships, setScholarships] = useState([]);
  const [showLoginRole, setShowLoginRole] = useState(null); // employer | user
  const [isRegister, setIsRegister] = useState(false);

  useEffect(() => { loadScholarships(); }, []);
  async function loadScholarships() {
    try { setScholarships(await getScholarships()); } catch (e) { console.error(e); }
  }

  async function handleAuthSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const email = form.email.value.trim();
    const password = form.password.value;
    try {
      let data;
      if (isRegister) {
        data = await register({ email, password, role: showLoginRole });
      } else {
        data = await login({ email, password });
        if (showLoginRole && data.role !== showLoginRole) {
          // If they logged with the other role, let them switch quickly:
          // try to register the missing role silently? No—clear message + switch link
          alert(`This account currently has role "${data.role}". Switch role below or register "${showLoginRole}" using the same email.`);
        }
      }
      setAuth({ token: data.access_token, role: data.role, email: data.email });
      setShowLoginRole(null);
      if (data.role === "employer") setView("employer"); else setView("list");
    } catch (err) {
      alert(isRegister ? "Register failed" : "Login failed");
    }
  }

  function openEmployerLogin() {
    setIsRegister(false);
    setShowLoginRole("employer");
  }
  function openUserLogin() {
    setIsRegister(false);
    setShowLoginRole("user");
  }
  function logout() { setAuth(null); setView("list"); }

  return (
    <div className="page">
      {/* Header */}
      <header className="header">
        <h1 className="brand">Scholarships</h1>
        <div className="toolbar">
          {!auth ? (
            <>
              <button className="btn" onClick={openEmployerLogin}>Employer login</button>
              <button className="btn" onClick={openUserLogin}>User login</button>
            </>
          ) : (
            <>
              <span>Logged in as <b>{auth.email}</b> ({auth.role})</span>
              {auth.role === "employer" && (
                <button className="btn" onClick={() => setView("employer")}>Employer panel</button>
              )}
              <button className="btn" onClick={logout}>Logout</button>
            </>
          )}
        </div>
      </header>

      {/* Auth modal */}
      {showLoginRole && (
        <Modal onClose={() => setShowLoginRole(null)}>
          <h2 className="modal-title">
            {isRegister ? "Register" : "Login"} as {showLoginRole}
          </h2>

          {/* Switch role inside the modal */}
          <div className="role-switch">
            <button
              className={`pill ${showLoginRole === "employer" ? "active" : ""}`}
              onClick={() => setShowLoginRole("employer")}
              type="button"
            >Employer</button>
            <button
              className={`pill ${showLoginRole === "user" ? "active" : ""}`}
              onClick={() => setShowLoginRole("user")}
              type="button"
            >User</button>
          </div>

          <form className="form" onSubmit={handleAuthSubmit}>
            <label className="row">
              <span className="label">Email</span>
              <input name="email" type="email" required className="input" />
            </label>
            <label className="row">
              <span className="label">Password</span>
              <input name="password" type="password" required className="input" />
            </label>
            <button className="btn primary" type="submit">
              {isRegister ? "Register" : "Login"}
            </button>
          </form>

          <button className="link"
            onClick={() => setIsRegister(!isRegister)}>
            {isRegister ? "Have an account? Login" : "Need an account? Register"}
          </button>

          <p className="hint">
            You can register the <b>same email</b> for both roles.
            If you already have a user account but want to post, switch to <em>Employer</em> and register.
          </p>
        </Modal>
      )}

      {/* Main content */}
      <main className="main">
        {auth?.role === "employer" && view === "employer" ? (
          <EmployerPanel
            auth={auth}
            onPost={async () => {
              alert("Scholarship created");
              await loadScholarships();
            }}
          />
        ) : (
          <ScholarshipList
            scholarships={scholarships}
            onRefresh={loadScholarships}
            auth={auth}
            openEmployerLogin={openEmployerLogin}
            onApply={async (sid, message) => {
              if (!auth || auth.role !== "user") {
                alert("Please sign in as a User to apply.");
                openUserLogin();
                return;
              }
              try { await applyToScholarship(auth.token, sid, message); alert("Application sent!"); }
              catch (e) { alert(e.message); }
            }}
          />
        )}
      </main>
    </div>
  );
}

/* ---------- Pages ---------- */

function ScholarshipList({ scholarships, onRefresh, auth, openEmployerLogin, onApply }) {
  const [applyFor, setApplyFor] = useState(null);

  return (
    <div className="container">
      <div className="list-header">
        <h2>Scholarship posts</h2>
        <div className="list-actions">
          <button className="btn" onClick={onRefresh}>Refresh list</button>
          {/* A clear way to post from here */}
          <button
            className="btn primary"
            onClick={() => {
              if (auth?.role === "employer") {
                alert("Go to Employer panel to post.");
              } else {
                alert("Please create an Employer account or sign in as Employer to post.");
                openEmployerLogin();
              }
            }}
          >
            Post scholarship
          </button>
        </div>
      </div>

      <ul className="cards">
        {scholarships.map((s) => (
          <li key={s.id} className="card">
            <h3>{s.title}</h3>
            <p>{s.description}</p>
            <p><b>Employer:</b> {s.employer_email}</p>
            {s.deadline && <p><b>Deadline:</b> {s.deadline}</p>}
            <div className="card-actions">
              <button className="btn" onClick={() => setApplyFor(s)}>
                Apply / Message
              </button>
            </div>
          </li>
        ))}
        {scholarships.length === 0 && (
          <li className="empty">No scholarships yet. Employers can post from the Employer panel.</li>
        )}
      </ul>

      {applyFor && (
        <Modal onClose={() => setApplyFor(null)}>
          <h2 className="modal-title">Apply to {applyFor.title}</h2>
          <form className="form"
            onSubmit={(e) => {
              e.preventDefault();
              onApply(applyFor.id, e.target.message.value);
              setApplyFor(null);
            }}
          >
            <label className="row">
              <span className="label">Message</span>
              <textarea name="message" rows={6} className="input" required />
            </label>
            <div className="right">
              <button className="btn" type="button" onClick={() => setApplyFor(null)}>Cancel</button>
              <button className="btn primary" type="submit">Send</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function EmployerPanel({ auth, onPost }) {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");

  async function loadApps() {
    setLoading(true);
    try { setApps(await getEmployerApplications(auth.token)); }
    catch (e) { alert(e.message); }
    setLoading(false);
  }
  useEffect(() => { loadApps(); }, []);

  async function handleCreate(e) {
    e.preventDefault();
    try {
      await createScholarship(auth.token, { title, description, deadline });
      setTitle(""); setDescription(""); setDeadline("");
      onPost?.();
    } catch (e) { alert(e.message); }
  }

  async function handleUpdate(id, status) {
    const reply = window.prompt("Optional reply:", "");
    try { await updateApplicationStatus(auth.token, id, status, reply || null); await loadApps(); }
    catch (e) { alert(e.message); }
  }

  return (
    <div className="grid">
      <section className="panel">
        <h2>Create scholarship</h2>
        <form className="form" onSubmit={handleCreate}>
          <label className="row">
            <span className="label">Title</span>
            <input className="input" value={title} onChange={e => setTitle(e.target.value)} required />
          </label>
          <label className="row">
            <span className="label">Description</span>
            <textarea className="input" rows={5} value={description} onChange={e => setDescription(e.target.value)} required />
          </label>
          <label className="row">
            <span className="label">Deadline (optional)</span>
            <input className="input" type="date" value={deadline} onChange={e => setDeadline(e.target.value)} />
          </label>
          <div className="right"><button className="btn primary">Post scholarship</button></div>
        </form>
      </section>

      <section className="panel">
        <h2>Applications</h2>
        <button className="btn" onClick={loadApps} disabled={loading}>
          {loading ? "Loading..." : "Refresh"}
        </button>
        <ul className="cards">
          {apps.map(a => (
            <li key={a.id} className="card">
              <p><b>Scholarship ID:</b> {a.scholarship_id}</p>
              <p><b>Applicant:</b> {a.user_email}</p>
              <p><b>Message:</b> {a.message}</p>
              <p><b>Status:</b> {a.status}</p>
              {a.employer_reply && <p><b>Your reply:</b> {a.employer_reply}</p>}
              {a.status === "pending" && (
                <div className="card-actions">
                  <button className="btn" onClick={() => handleUpdate(a.id, "accepted")}>Accept</button>
                  <button className="btn" onClick={() => handleUpdate(a.id, "declined")}>Decline</button>
                </div>
              )}
            </li>
          ))}
          {apps.length === 0 && <li className="empty">No applications yet.</li>}
        </ul>
      </section>
    </div>
  );
}

/* ---------- UI primitives ---------- */

function Modal({ children, onClose }) {
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}
