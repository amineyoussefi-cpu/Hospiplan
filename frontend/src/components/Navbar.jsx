import { useAuth } from '../context/AuthContext'
import { Link, useLocation } from 'react-router-dom'

const Navbar = () => {
  const { logout } = useAuth()
  const location = useLocation()

  const links = [
    { path: '/', label: 'Dashboard' },
    { path: '/staff', label: 'Staff' },
    { path: '/services', label: 'Services' },
    { path: '/planning', label: 'Planning' },
    { path: '/absences', label: 'Absences' },
  ]

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-primary px-4">
      <span className="navbar-brand fw-bold">🏥 HospiPlan</span>

      <div className="collapse navbar-collapse">
        <ul className="navbar-nav me-auto">
          {links.map((link) => (
            <li className="nav-item" key={link.path}>
              <Link
                to={link.path}
                className={`nav-link ${location.pathname === link.path ? 'active fw-bold' : ''}`}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        <button className="btn btn-outline-light btn-sm" onClick={logout}>
          Déconnexion
        </button>
      </div>
    </nav>
  )
}

export default Navbar
