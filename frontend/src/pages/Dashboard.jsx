import { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import api from '../api/axios'

const StatCard = ({ title, value, icon, color }) => (
  <div className="col-md-3 mb-4">
    <div className="card border-0 shadow-sm h-100">
      <div className="card-body d-flex align-items-center gap-3">
        <div
          className={`rounded-circle bg-${color} bg-opacity-10 d-flex align-items-center justify-content-center`}
          style={{ width: 56, height: 56, flexShrink: 0 }}
        >
          <i className={`bi ${icon} text-${color}`} style={{ fontSize: 22 }} />
        </div>
        <div>
          <div className="text-muted small">{title}</div>
          <div className="fs-3 fw-bold">
            {value ?? <span className="spinner-border spinner-border-sm" />}
          </div>
        </div>
      </div>
    </div>
  </div>
)

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalStaff: null,
    activeStaff: null,
    totalServices: null,
    shiftsToday: null,
    ongoingAbsences: null,
    understaffedShifts: null,
  })

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [
          staffRes,
          activeStaffRes,
          servicesRes,
          shiftsTodayRes,
          absencesRes,
          understaffedRes,
        ] = await Promise.all([
          api.get('/staff/staff/'),
          api.get('/staff/staff/active/'),
          api.get('/services/services/'),
          api.get('/planning/shifts/today/'),
          api.get('/absences/absences/ongoing/'),
          api.get('/planning/shifts/understaffed/'),
        ])

        setStats({
          totalStaff: staffRes.data.length,
          activeStaff: activeStaffRes.data.length,
          totalServices: servicesRes.data.length,
          shiftsToday: shiftsTodayRes.data.length,
          ongoingAbsences: absencesRes.data.length,
          understaffedShifts: understaffedRes.data.length,
        })
      } catch (err) {
        console.error('Erreur chargement stats :', err)
      }
    }

    fetchStats()
  }, [])

  return (
    <>
      <Navbar />
      <div className="container-fluid px-4 py-4">

        <h5 className="fw-bold mb-1">Tableau de bord</h5>
        <p className="text-muted mb-4">
          {new Date().toLocaleDateString('fr-FR', {
            weekday: 'long', year: 'numeric',
            month: 'long', day: 'numeric'
          })}
        </p>

        {/* Stats principales */}
        <div className="row">
          <StatCard
            title="Staff total"
            value={stats.totalStaff}
            icon="bi-people-fill"
            color="primary"
          />
          <StatCard
            title="Staff actif"
            value={stats.activeStaff}
            icon="bi-person-check-fill"
            color="success"
          />
          <StatCard
            title="Services"
            value={stats.totalServices}
            icon="bi-hospital-fill"
            color="info"
          />
          <StatCard
            title="Gardes aujourd'hui"
            value={stats.shiftsToday}
            icon="bi-calendar-check"
            color="warning"
          />
        </div>

        {/* Stats alertes */}
        <div className="row mt-2">
          <StatCard
            title="Absences en cours"
            value={stats.ongoingAbsences}
            icon="bi-person-x-fill"
            color="danger"
          />
          <StatCard
            title="Gardes sous-effectif"
            value={stats.understaffedShifts}
            icon="bi-exclamation-triangle-fill"
            color="warning"
          />
        </div>

        {/* Alertes visuelles */}
        {stats.understaffedShifts > 0 && (
          <div className="alert alert-warning d-flex align-items-center gap-2 mt-2" role="alert">
            <i className="bi bi-exclamation-triangle-fill" />
            <span>
              <strong>{stats.understaffedShifts} garde(s)</strong> sont actuellement en sous-effectif.
            </span>
          </div>
        )}

        {stats.ongoingAbsences > 0 && (
          <div className="alert alert-danger d-flex align-items-center gap-2" role="alert">
            <i className="bi bi-person-x-fill" />
            <span>
              <strong>{stats.ongoingAbsences} membre(s)</strong> du staff sont actuellement absents.
            </span>
          </div>
        )}

      </div>
    </>
  )
}

export default Dashboard
