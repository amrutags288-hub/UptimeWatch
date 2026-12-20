import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

export default function Layout() {
  const { user, signOut } = useAuth();
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-pulse" aria-hidden="true" />UptimeWatch</div>
        <nav>
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/monitors">Monitors</NavLink>
          <NavLink to="/incidents">Incidents</NavLink>
        </nav>
        <div className="sidebar-foot">
          <div className="who">{user?.name}<small>{user?.email}</small></div>
          <button className="btn ghost-light" onClick={signOut}>Sign out</button>
        </div>
      </aside>
      <main className="main"><Outlet /></main>
    </div>
  );
}
