import { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import api from '../api/axios'

// ── Helpers ────────────────────────────────────────────────
const formatDatetime = (dt) =>
  new Date(dt).toLocaleString('fr-FR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  })

const StaffingBadge = ({ assigned, min, max }) => {
  const isUnder = assigned < min
  const isFull = max && assigned >= max
  if (isUnder) return <span className="badge bg-danger"><i className="bi bi-exclamation-triangle-fill me-1" />{assigned}/{min} min</span>
  if (isFull) return <span className="badge bg-secondary">Complet {assigned}/{max}</span>
  return <span className="badge bg-success">{assigned}/{min} min</span>
}

// ── Formulaire création shift ──────────────────────────────
const ShiftForm = ({ onCreated, onClose }) => {
  const [form, setForm] = useState({
    care_unit: '', shift_type: '',
    start_datetime: '', end_datetime: '',
    min_staff: 1, max_staff: ''
  })
  const [careUnits, setCareUnits] = useState([])
  const [shiftTypes, setShiftTypes] = useState([])
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    Promise.all([
      api.get('/services/care-units/'),
      api.get('/planning/shift-types/'),
    ]).then(([cuRes, stRes]) => {
      setCareUnits(cuRes.data)
      setShiftTypes(stRes.data)
    })
  }, [])

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      await api.post('/planning/shifts/', {
        ...form,
        min_staff: parseInt(form.min_staff),
        max_staff: form.max_staff ? parseInt(form.max_staff) : null,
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
            <h5 className="modal-title">Nouveau shift</h5>
            <button className="btn-close" onClick={onClose} />
          </div>
          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              {error && <div className="alert alert-danger py-2">{error}</div>}
              <div className="row g-3">
                <div className="col-12">
                  <label className="form-label">Unité de soin</label>
                  <select
                    name="care_unit" className="form-select"
                    value={form.care_unit} onChange={handleChange} required
                  >
                    <option value="">— Sélectionner —</option>
                    {careUnits.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="col-12">
                  <label className="form-label">Type de shift</label>
                  <select
                    name="shift_type" className="form-select"
                    value={form.shift_type} onChange={handleChange} required
                  >
                    <option value="">— Sélectionner —</option>
                    {shiftTypes.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.duration_hours}h)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-6">
                  <label className="form-label">Début</label>
                  <input
                    name="start_datetime" type="datetime-local"
                    className="form-control"
                    value={form.start_datetime} onChange={handleChange} required
                  />
                </div>
                <div className="col-6">
                  <label className="form-label">Fin</label>
                  <input
                    name="end_datetime" type="datetime-local"
                    className="form-control"
                    value={form.end_datetime} onChange={handleChange} required
                  />
                </div>
                <div className="col-6">
                  <label className="form-label">Staff minimum</label>
                  <input
                    name="min_staff" type="number" min="1"
                    className="form-control"
                    value={form.min_staff} onChange={handleChange} required
                  />
                </div>
                <div className="col-6">
                  <label className="form-label">Staff maximum (optionnel)</label>
                  <input
                    name="max_staff" type="number" min="1"
                    className="form-control"
                    value={form.max_staff} onChange={handleChange}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Annuler
              </button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading && <span className="spinner-border spinner-border-sm me-2" />}
                Créer
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

// ── Modal assignation staff ────────────────────────────────
const AssignModal = ({ shift, onUpdated, onClose }) => {
  const [staffList, setStaffList] = useState([])
  const [selectedStaffId, setSelectedStaffId] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    api.get('/staff/staff/active/').then((res) => setStaffList(res.data))
  }, [])

  const handleAssign = async () => {
    if (!selectedStaffId) return
    setLoading(true)
    setError(null)
    try {
      await api.post(`/planning/shifts/${shift.id}/assign/`, {
        staff_id: selectedStaffId
      })
      onUpdated()
      onClose()
    } catch (err) {
      setError(err.response?.data?.error || "Erreur lors de l'assignation")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">Assigner un staff</h5>
            <button className="btn-close" onClick={onClose} />
          </div>
          <div className="modal-body">
            {error && <div className="alert alert-danger py-2">{error}</div>}
            <p className="text-muted small mb-3">
              Shift : <strong>{shift.shift_type_name}</strong> — {shift.care_unit_name}
            </p>
            <label className="form-label">Sélectionner un membre du staff</label>
            <select
              className="form-select"
              value={selectedStaffId}
              onChange={(e) => setSelectedStaffId(e.target.value)}
            >
              <option value="">— Sélectionner —</option>
              {staffList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.first_name} {s.last_name}
                </option>
              ))}
            </select>
          </div>
          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={onClose}>Annuler</button>
            <button
              className="btn btn-primary"
              onClick={handleAssign}
              disabled={!selectedStaffId || loading}
            >
              {loading && <span className="spinner-border spinner-border-sm me-2" />}
              Assigner
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Détail shift ───────────────────────────────────────────
const ShiftDetail = ({ shift, onUpdated, onClose }) => {
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showAssign, setShowAssign] = useState(false)

  const fetchDetail = () => {
    setLoading(true)
    api.get(`/planning/shifts/${shift.id}/`).then((res) => {
      setDetail(res.data)
      setLoading(false)
    })
  }

  useEffect(() => { fetchDetail() }, [shift.id])

  const handleUnassign = async (staffId) => {
    await api.delete(`/planning/shifts/${shift.id}/unassign/`, {
      data: { staff_id: staffId }
    })
    fetchDetail()
    onUpdated()
  }

  return (
    <>
      <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
        <div className="modal-dialog modal-lg">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">
                {shift.shift_type_name} — {shift.care_unit_name}
              </h5>
              <button className="btn-close" onClick={onClose} />
            </div>
            <div className="modal-body">
              {loading ? (
                <div className="text-center py-4">
                  <span className="spinner-border text-primary" />
                </div>
              ) : (
                <>
                  {/* Infos shift */}
                  <ul className="list-group list-group-flush mb-4">
                    <li className="list-group-item d-flex justify-content-between">
                      <span className="text-muted">Début</span>
                      <span>{formatDatetime(detail.start_datetime)}</span>
                    </li>
                    <li className="list-group-item d-flex justify-content-between">
                      <span className="text-muted">Fin</span>
                      <span>{formatDatetime(detail.end_datetime)}</span>
                    </li>
                    <li className="list-group-item d-flex justify-content-between">
                      <span className="text-muted">Effectif</span>
                      <StaffingBadge
                        assigned={detail.assignments?.length}
                        min={detail.min_staff}
                        max={detail.max_staff}
                      />
                    </li>
                    <li className="list-group-item d-flex justify-content-between">
                      <span className="text-muted">Sous-effectif</span>
                      <span>
                        {detail.is_understaffed
                          ? <span className="text-danger fw-bold d-flex align-items-center gap-1"><i className="bi bi-exclamation-triangle-fill" />Oui</span>
                          : <span className="text-success d-flex align-items-center gap-1"><i className="bi bi-check-circle-fill" />Non</span>}
                      </span>
                    </li>
                  </ul>

                  {/* Staff assigné */}
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <h6 className="fw-bold mb-0">Staff assigné</h6>
                    <button
                      className="btn btn-sm btn-outline-primary d-flex align-items-center gap-1"
                      onClick={() => setShowAssign(true)}
                    >
                      <i className="bi bi-plus-lg" />Assigner
                    </button>
                  </div>

                  {detail.assignments?.length > 0 ? (
                    <ul className="list-group">
                      {detail.assignments.map((a) => (
                        <li
                          key={a.id}
                          className="list-group-item d-flex justify-content-between align-items-center"
                        >
                          <span>{a.staff_name}</span>
                          <button
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleUnassign(a.staff)}
                          >
                            Retirer
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted small">Aucun staff assigné</p>
                  )}
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={onClose}>Fermer</button>
            </div>
          </div>
        </div>
      </div>

      {showAssign && (
        <AssignModal
          shift={shift}
          onUpdated={() => { fetchDetail(); onUpdated() }}
          onClose={() => setShowAssign(false)}
        />
      )}
    </>
  )
}

// ── Page principale ────────────────────────────────────────
const Planning = () => {
  const [shifts, setShifts] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [showForm, setShowForm] = useState(false)
  const [selectedShift, setSelectedShift] = useState(null)

  const fetchShifts = async () => {
    setLoading(true)
    try {
      const endpoint =
        filter === 'today' ? '/planning/shifts/today/'
        : filter === 'understaffed' ? '/planning/shifts/understaffed/'
        : '/planning/shifts/'
      const res = await api.get(endpoint)
      setShifts(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchShifts() }, [filter])

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer ce shift ?')) return
    await api.delete(`/planning/shifts/${id}/`)
    fetchShifts()
  }

  return (
    <>
      <Navbar />
      <div className="container-fluid px-4 py-4">

        {/* Header */}
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <h5 className="fw-bold mb-0">Planning des gardes</h5>
            <span className="text-muted small">{shifts.length} shift(s) affiché(s)</span>
          </div>
          <button className="btn btn-primary d-flex align-items-center gap-1" onClick={() => setShowForm(true)}>
            <i className="bi bi-plus-lg" />
            Nouveau shift
          </button>
        </div>

        {/* Filtres */}
        <div className="btn-group mb-4">
          {[
            { key: 'all', label: 'Tous' },
            { key: 'today', label: "Aujourd'hui" },
            { key: 'understaffed', label: 'Sous-effectif' },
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
                    <th>Type</th>
                    <th>Unité de soin</th>
                    <th>Début</th>
                    <th>Fin</th>
                    <th>Effectif</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {shifts.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center text-muted py-4">
                        Aucun shift trouvé
                      </td>
                    </tr>
                  ) : (
                    shifts.map((s) => (
                      <tr key={s.id}>
                        <td className="fw-semibold">{s.shift_type_name}</td>
                        <td>{s.care_unit_name}</td>
                        <td>{formatDatetime(s.start_datetime)}</td>
                        <td>{formatDatetime(s.end_datetime)}</td>
                        <td>
                          <StaffingBadge
                            assigned={s.assigned_count}
                            min={s.min_staff}
                            max={s.max_staff}
                          />
                        </td>
                        <td>
                          <button
                            className="btn btn-sm btn-outline-primary me-2"
                            onClick={() => setSelectedShift(s)}
                          >
                            Voir
                          </button>
                          <button
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDelete(s.id)}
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
        <ShiftForm onCreated={fetchShifts} onClose={() => setShowForm(false)} />
      )}
      {selectedShift && (
        <ShiftDetail
          shift={selectedShift}
          onUpdated={fetchShifts}
          onClose={() => setSelectedShift(null)}
        />
      )}
    </>
  )
}

export default Planning
