import { useAuth } from '../context/AuthContext'
import { Link, useLocation } from 'react-router-dom'

const Navbar = () => {
  const { logout } = useAuth()
  const location = useLocation()

  const links = [
    { path: '/',                 label: 'Dashboard',       icon: 'bi-grid' },
    { path: '/staff',            label: 'Staff',           icon: 'bi-people' },
    { path: '/services',         label: 'Services',        icon: 'bi-hospital' },
    { path: '/planning',         label: 'Planning',        icon: 'bi-calendar3' },
    { path: '/planning-maitre',  label: 'Planning Maître', icon: 'bi-calendar-week' },
    { path: '/absences',         label: 'Absences',        icon: 'bi-person-x' },
  ]

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-primary px-4">
      <span className="navbar-brand fw-bold d-flex align-items-center gap-2">
        <i className="bi bi-heart-pulse-fill" />
        HospiPlan
      </span>

      <div className="collapse navbar-collapse">
        <ul className="navbar-nav me-auto">
          {links.map((link) => (
            <li className="nav-item" key={link.path}>
              <Link
                to={link.path}
                className={`nav-link d-flex align-items-center gap-1 ${location.pathname === link.path ? 'active fw-bold' : ''}`}
              >
                <i className={`bi ${link.icon}`} />
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        <button className="btn btn-outline-light btn-sm d-flex align-items-center gap-1" onClick={logout}>
          <i className="bi bi-box-arrow-right" />
          Déconnexion
        </button>
      </div>
    </nav>
  )
}

export default Navbar
