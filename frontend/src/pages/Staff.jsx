import { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import api from '../api/axios'

// ── Formulaire création staff ──────────────────────────────
const StaffForm = ({ onCreated, onClose }) => {
  const [form, setForm] = useState({
    first_name: '', last_name: '', email: '', phone: '', is_active: true,
    role_ids: [],
    specialty_ids: [],
  })
  const [roles, setRoles] = useState([])
  const [specialties, setSpecialties] = useState([])
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    Promise.all([
      api.get('/staff/roles/'),
      api.get('/staff/specialties/'),
    ]).then(([rolesRes, specsRes]) => {
      setRoles(rolesRes.data)
      setSpecialties(specsRes.data)
    })
  }, [])

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  const toggleItem = (field, id) => {
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].includes(id)
        ? prev[field].filter((x) => x !== id)
        : [...prev[field], id],
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const { role_ids, specialty_ids, ...staffData } = form
      const res = await api.post('/staff/staff/', staffData)
      const staffId = res.data.id

      await Promise.all([
        ...role_ids.map((roleId) =>
          api.post('/staff/staff-roles/', { staff: staffId, role: roleId })
        ),
        ...specialty_ids.map((specId) =>
          api.post('/staff/staff-specialties/', { staff: staffId, specialty: specId })
        ),
      ])

      onCreated()
      onClose()
    } catch (err) {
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
            <h5 className="modal-title">Nouveau membre du staff</h5>
            <button className="btn-close" onClick={onClose} />
          </div>
          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              {error && <div className="alert alert-danger py-2">{error}</div>}

              <div className="row g-3">
                <div className="col-6">
                  <label className="form-label">Prénom</label>
                  <input
                    name="first_name" className="form-control"
                    value={form.first_name} onChange={handleChange} required
                  />
                </div>
                <div className="col-6">
                  <label className="form-label">Nom</label>
                  <input
                    name="last_name" className="form-control"
                    value={form.last_name} onChange={handleChange} required
                  />
                </div>
                <div className="col-12">
                  <label className="form-label">Email</label>
                  <input
                    name="email" type="email" className="form-control"
                    value={form.email} onChange={handleChange} required
                  />
                </div>
                <div className="col-12">
                  <label className="form-label">Téléphone</label>
                  <input
                    name="phone" className="form-control"
                    value={form.phone} onChange={handleChange}
                  />
                </div>

                {/* Rôles */}
                <div className="col-12">
                  <label className="form-label">Rôles</label>
                  <div
                    className="border rounded p-2"
                    style={{ maxHeight: 120, overflowY: 'auto' }}
                  >
                    {roles.map((r) => (
                      <div key={r.id} className="form-check">
                        <input
                          type="checkbox"
                          className="form-check-input"
                          id={`role-${r.id}`}
                          checked={form.role_ids.includes(r.id)}
                          onChange={() => toggleItem('role_ids', r.id)}
                        />
                        <label className="form-check-label" htmlFor={`role-${r.id}`}>
                          {r.name}
                        </label>
                      </div>
                    ))}
                    {roles.length === 0 && (
                      <span className="text-muted small">Chargement...</span>
                    )}
                  </div>
                </div>

                {/* Spécialités */}
                <div className="col-12">
                  <label className="form-label">Spécialités</label>
                  <div
                    className="border rounded p-2"
                    style={{ maxHeight: 120, overflowY: 'auto' }}
                  >
                    {specialties.map((s) => (
                      <div key={s.id} className="form-check">
                        <input
                          type="checkbox"
                          className="form-check-input"
                          id={`spec-${s.id}`}
                          checked={form.specialty_ids.includes(s.id)}
                          onChange={() => toggleItem('specialty_ids', s.id)}
                        />
                        <label className="form-check-label" htmlFor={`spec-${s.id}`}>
                          {s.name}
                        </label>
                      </div>
                    ))}
                    {specialties.length === 0 && (
                      <span className="text-muted small">Chargement...</span>
                    )}
                  </div>
                </div>

                <div className="col-12">
                  <div className="form-check">
                    <input
                      name="is_active" type="checkbox" className="form-check-input"
                      checked={form.is_active} onChange={handleChange} id="isActive"
                    />
                    <label className="form-check-label" htmlFor="isActive">Actif</label>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Annuler
              </button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? <span className="spinner-border spinner-border-sm me-2" /> : null}
                Créer
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

// ── Détail staff ───────────────────────────────────────────
const StaffDetail = ({ staff, onClose }) => (
  <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
    <div className="modal-dialog">
      <div className="modal-content">
        <div className="modal-header">
          <h5 className="modal-title">{staff.first_name} {staff.last_name}</h5>
          <button className="btn-close" onClick={onClose} />
        </div>
        <div className="modal-body">
          <ul className="list-group list-group-flush">
            <li className="list-group-item d-flex justify-content-between">
              <span className="text-muted">Email</span>
              <span>{staff.email}</span>
            </li>
            <li className="list-group-item d-flex justify-content-between">
              <span className="text-muted">Téléphone</span>
              <span>{staff.phone || '—'}</span>
            </li>
            <li className="list-group-item d-flex justify-content-between">
              <span className="text-muted">Statut</span>
              <span className={`badge ${staff.is_active ? 'bg-success' : 'bg-secondary'}`}>
                {staff.is_active ? 'Actif' : 'Inactif'}
              </span>
            </li>
            <li className="list-group-item d-flex justify-content-between">
              <span className="text-muted">Rôles</span>
              <span>
                {staff.roles?.length > 0
                  ? staff.roles.map((r) => (
                      <span key={r.id} className="badge bg-primary me-1">{r.name}</span>
                    ))
                  : '—'}
              </span>
            </li>
            <li className="list-group-item d-flex justify-content-between">
              <span className="text-muted">Spécialités</span>
              <span>
                {staff.specialties?.length > 0
                  ? staff.specialties.map((s) => (
                      <span key={s.id} className="badge bg-info me-1">{s.name}</span>
                    ))
                  : '—'}
              </span>
            </li>
            <li className="list-group-item d-flex justify-content-between">
              <span className="text-muted">Créé le</span>
              <span>
                {staff.created_at ? new Date(staff.created_at).toLocaleDateString('fr-FR') : '—'}
              </span>
            </li>
          </ul>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Fermer</button>
        </div>
      </div>
    </div>
  </div>
)

// ── Page principale ────────────────────────────────────────
const Staff = () => {
  const [staffList, setStaffList] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [selectedStaff, setSelectedStaff] = useState(null)
  const [filterActive, setFilterActive] = useState('all')

  const fetchStaff = async () => {
    setLoading(true)
    try {
      const res = await api.get('/staff/staff/')
      setStaffList(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchStaff() }, [])

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer ce membre du staff ?')) return
    await api.delete(`/staff/staff/${id}/`)
    fetchStaff()
  }

  const filtered = staffList
    .filter((s) => {
      if (filterActive === 'active') return s.is_active
      if (filterActive === 'inactive') return !s.is_active
      return true
    })
    .filter((s) =>
      `${s.first_name} ${s.last_name} ${s.email}`
        .toLowerCase()
        .includes(search.toLowerCase())
    )

  return (
    <>
      <Navbar />
      <div className="container-fluid px-4 py-4">

        {/* Header */}
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <h5 className="fw-bold mb-0">Gestion du staff</h5>
            <span className="text-muted small">{staffList.length} membre(s) au total</span>
          </div>
          <button className="btn btn-primary d-flex align-items-center gap-1" onClick={() => setShowForm(true)}>
            <i className="bi bi-plus-lg" />
            Nouveau membre
          </button>
        </div>

        {/* Filtres */}
        <div className="d-flex gap-3 mb-3">
          <input
            type="text"
            className="form-control w-auto"
            placeholder="Rechercher..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="form-select w-auto"
            value={filterActive}
            onChange={(e) => setFilterActive(e.target.value)}
          >
            <option value="all">Tous</option>
            <option value="active">Actifs</option>
            <option value="inactive">Inactifs</option>
          </select>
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
                    <th>Nom</th>
                    <th>Email</th>
                    <th>Téléphone</th>
                    <th>Rôles</th>
                    <th>Statut</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center text-muted py-4">
                        Aucun membre trouvé
                      </td>
                    </tr>
                  ) : (
                    filtered.map((s) => (
                      <tr key={s.id}>
                        <td className="fw-semibold">
                          {s.first_name} {s.last_name}
                        </td>
                        <td>{s.email}</td>
                        <td>{s.phone || '—'}</td>
                        <td>
                          {s.roles?.map((r) => (
                            <span key={r.id} className="badge bg-primary me-1">{r.name}</span>
                          ))}
                        </td>
                        <td>
                          <span className={`badge ${s.is_active ? 'bg-success' : 'bg-secondary'}`}>
                            {s.is_active ? 'Actif' : 'Inactif'}
                          </span>
                        </td>
                        <td>
                          <button
                            className="btn btn-sm btn-outline-primary me-2"
                            onClick={() => setSelectedStaff(s)}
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
        <StaffForm onCreated={fetchStaff} onClose={() => setShowForm(false)} />
      )}
      {selectedStaff && (
        <StaffDetail staff={selectedStaff} onClose={() => setSelectedStaff(null)} />
      )}
    </>
  )
}

export default Staff
