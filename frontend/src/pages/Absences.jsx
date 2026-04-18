import { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import api from '../api/axios'

// ── Helpers ────────────────────────────────────────────────
const formatDate = (d) =>
  new Date(d).toLocaleDateString('fr-FR', {
    day: '2-digit', month: '2-digit', year: 'numeric'
  })

const StatusBadge = ({ absence }) => {
  if (absence.is_ongoing) {
    return <span className="badge bg-danger">En cours</span>
  }
  if (absence.actual_end_date) {
    return <span className="badge bg-success">Terminée</span>
  }
  return <span className="badge bg-warning text-dark">Planifiée</span>
}

// ── Formulaire création absence ────────────────────────────
const AbsenceForm = ({ onCreated, onClose }) => {
  const [form, setForm] = useState({
    staff: '',
    absence_type: '',
    start_date: '',
    expected_end_date: '',
    actual_end_date: '',
    is_planned: true,
  })
  const [staffList, setStaffList] = useState([])
  const [absenceTypes, setAbsenceTypes] = useState([])
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    Promise.all([
      api.get('/staff/staff/'),
      api.get('/absences/absence-types/'),
    ]).then(([staffRes, typesRes]) => {
      setStaffList(staffRes.data)
      setAbsenceTypes(typesRes.data)
    })
  }, [])

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      await api.post('/absences/absences/', {
        ...form,
        actual_end_date: form.actual_end_date || null,
      })
      onCreated()
      onClose()
    } catch {
      setError('Erreur lors de la création')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">Déclarer une absence</h5>
            <button className="btn-close" onClick={onClose} />
          </div>
          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              {error && <div className="alert alert-danger py-2">{error}</div>}
              <div className="row g-3">
                <div className="col-12">
                  <label className="form-label">Membre du staff</label>
                  <select
                    name="staff" className="form-select"
                    value={form.staff} onChange={handleChange} required
                  >
                    <option value="">— Sélectionner —</option>
                    {staffList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.first_name} {s.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-12">
                  <label className="form-label">Type d'absence</label>
                  <select
                    name="absence_type" className="form-select"
                    value={form.absence_type} onChange={handleChange} required
                  >
                    <option value="">— Sélectionner —</option>
                    {absenceTypes.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>
                <div className="col-6">
                  <label className="form-label">Date de début</label>
                  <input
                    name="start_date" type="date" className="form-control"
                    value={form.start_date} onChange={handleChange} required
                  />
                </div>
                <div className="col-6">
                  <label className="form-label">Fin prévue</label>
                  <input
                    name="expected_end_date" type="date" className="form-control"
                    value={form.expected_end_date} onChange={handleChange} required
                  />
                </div>
                <div className="col-12">
                  <label className="form-label">Fin réelle (optionnel)</label>
                  <input
                    name="actual_end_date" type="date" className="form-control"
                    value={form.actual_end_date} onChange={handleChange}
                  />
                </div>
                <div className="col-12">
                  <div className="form-check">
                    <input
                      name="is_planned" type="checkbox" className="form-check-input"
                      id="isPlanned" checked={form.is_planned} onChange={handleChange}
                    />
                    <label className="form-check-label" htmlFor="isPlanned">
                      Absence planifiée
                    </label>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Annuler
              </button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading && <span className="spinner-border spinner-border-sm me-2" />}
                Déclarer
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

// ── Modal clôturer une absence ─────────────────────────────
const CloseAbsenceModal = ({ absence, onUpdated, onClose }) => {
  const [actualEndDate, setActualEndDate] = useState(
    new Date().toISOString().split('T')[0]
  )
  const [loading, setLoading] = useState(false)

  const handleSubmit = async () => {
    setLoading(true)
    try {
      await api.patch(`/absences/absences/${absence.id}/`, {
        actual_end_date: actualEndDate
      })
      onUpdated()
      onClose()
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">Clôturer l'absence</h5>
            <button className="btn-close" onClick={onClose} />
          </div>
          <div className="modal-body">
            <p className="text-muted small mb-3">
              Staff : <strong>{absence.staff_name}</strong>
            </p>
            <label className="form-label">Date de fin réelle</label>
            <input
              type="date" className="form-control"
              value={actualEndDate}
              onChange={(e) => setActualEndDate(e.target.value)}
            />
          </div>
          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={onClose}>Annuler</button>
            <button
              className="btn btn-success"
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading && <span className="spinner-border spinner-border-sm me-2" />}
              Confirmer le retour
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Page principale ────────────────────────────────────────
const Absences = () => {
  const [absences, setAbsences] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [showForm, setShowForm] = useState(false)
  const [closing, setClosing] = useState(null)

  const fetchAbsences = async () => {
    setLoading(true)
    try {
      const endpoint =
        filter === 'ongoing' ? '/absences/absences/ongoing/'
        : filter === 'unplanned' ? '/absences/absences/unplanned/'
        : '/absences/absences/'
      const res = await api.get(endpoint)
      setAbsences(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchAbsences() }, [filter])

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer cette absence ?')) return
    await api.delete(`/absences/absences/${id}/`)
    fetchAbsences()
  }

  return (
    <>
      <Navbar />
      <div className="container-fluid px-4 py-4">

        {/* Header */}
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <h5 className="fw-bold mb-0">Gestion des absences</h5>
            <span className="text-muted small">{absences.length} absence(s) affichée(s)</span>
          </div>
          <button className="btn btn-primary d-flex align-items-center gap-1" onClick={() => setShowForm(true)}>
            <i className="bi bi-plus-lg" />
            Déclarer une absence
          </button>
        </div>

        {/* Filtres */}
        <div className="btn-group mb-4">
          {[
            { key: 'all', label: 'Toutes' },
            { key: 'ongoing', label: 'En cours' },
            { key: 'unplanned', label: 'Non planifiées' },
          ].map((f) => (
            <button
              key={f.key}
              className={`btn btn-outline-primary ${filter === f.key ? 'active' : ''}`}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Table */}
        {loading ? (
          <div className="text-center py-5">
            <span className="spinner-border text-primary" />
          </div>
        ) : (
          <div className="card shadow-sm border-0">
            <div className="table-responsive">
              <table className="table table-hover mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Staff</th>
                    <th>Type</th>
                    <th>Début</th>
                    <th>Fin prévue</th>
                    <th>Fin réelle</th>
                    <th>Planifiée</th>
                    <th>Statut</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {absences.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center text-muted py-4">
                        Aucune absence trouvée
                      </td>
                    </tr>
                  ) : (
                    absences.map((a) => (
                      <tr key={a.id}>
                        <td className="fw-semibold">{a.staff_name}</td>
                        <td>{a.absence_type_name}</td>
                        <td>{formatDate(a.start_date)}</td>
                        <td>{formatDate(a.expected_end_date)}</td>
                        <td>{a.actual_end_date ? formatDate(a.actual_end_date) : '—'}</td>
                        <td>
                          <span className={`badge ${a.is_planned ? 'bg-info' : 'bg-warning text-dark'}`}>
                            {a.is_planned ? 'Oui' : 'Non'}
                          </span>
                        </td>
                        <td><StatusBadge absence={a} /></td>
                        <td>
                          {a.is_ongoing && (
                            <button
                              className="btn btn-sm btn-outline-success me-2"
                              onClick={() => setClosing(a)}
                            >
                              Clôturer
                            </button>
                          )}
                          <button
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDelete(a.id)}
                          >
                            Supprimer
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      {showForm && (
        <AbsenceForm onCreated={fetchAbsences} onClose={() => setShowForm(false)} />
      )}
      {closing && (
        <CloseAbsenceModal
          absence={closing}
          onUpdated={fetchAbsences}
          onClose={() => setClosing(null)}
        />
      )}
    </>
  )
}

export default Absences
