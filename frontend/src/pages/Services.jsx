import { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import api from '../api/axios'

// ── Formulaire création service ────────────────────────────
const ServiceForm = ({ onCreated, onClose }) => {
  const [form, setForm] = useState({
    name: '', bed_capacity: '', criticality_level: 1, manager: ''
  })
  const [staffList, setStaffList] = useState([])
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    api.get('/staff/staff/').then((res) => setStaffList(res.data))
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
      await api.post('/services/services/', {
        ...form,
        manager: form.manager || null,
        bed_capacity: parseInt(form.bed_capacity),
        criticality_level: parseInt(form.criticality_level),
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
            <h5 className="modal-title">Nouveau service</h5>
            <button className="btn-close" onClick={onClose} />
          </div>
          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              {error && <div className="alert alert-danger py-2">{error}</div>}

              <div className="row g-3">
                <div className="col-12">
                  <label className="form-label">Nom du service</label>
                  <input
                    name="name" className="form-control"
                    value={form.name} onChange={handleChange} required
                  />
                </div>
                <div className="col-6">
                  <label className="form-label">Capacité lits</label>
                  <input
                    name="bed_capacity" type="number" min="1"
                    className="form-control"
                    value={form.bed_capacity} onChange={handleChange} required
                  />
                </div>
                <div className="col-6">
                  <label className="form-label">Niveau de criticité</label>
                  <select
                    name="criticality_level" className="form-select"
                    value={form.criticality_level} onChange={handleChange}
                  >
                    <option value={1}>1 — Faible</option>
                    <option value={2}>2 — Modéré</option>
                    <option value={3}>3 — Élevé</option>
                    <option value={4}>4 — Critique</option>
                    <option value={5}>5 — Urgence vitale</option>
                  </select>
                </div>
                <div className="col-12">
                  <label className="form-label">Responsable (optionnel)</label>
                  <select
                    name="manager" className="form-select"
                    value={form.manager} onChange={handleChange}
                  >
                    <option value="">— Aucun —</option>
                    {staffList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.first_name} {s.last_name}
                      </option>
                    ))}
                  </select>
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

// ── Détail service ─────────────────────────────────────────
const ServiceDetail = ({ service, onClose }) => {
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get(`/services/services/${service.id}/`).then((res) => {
      setDetail(res.data)
      setLoading(false)
    })
  }, [service.id])

  const criticalityBadge = (level) => {
    const colors = ['', 'success', 'info', 'warning', 'danger', 'dark']
    const labels = ['', 'Faible', 'Modéré', 'Élevé', 'Critique', 'Urgence vitale']
    return (
      <span className={`badge bg-${colors[level]}`}>{labels[level]}</span>
    )
  }

  return (
    <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog modal-lg">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">{service.name}</h5>
            <button className="btn-close" onClick={onClose} />
          </div>
          <div className="modal-body">
            {loading ? (
              <div className="text-center py-4">
                <span className="spinner-border text-primary" />
              </div>
            ) : (
              <>
                {/* Infos générales */}
                <ul className="list-group list-group-flush mb-4">
                  <li className="list-group-item d-flex justify-content-between">
                    <span className="text-muted">Capacité lits</span>
                    <span>{detail.bed_capacity}</span>
                  </li>
                  <li className="list-group-item d-flex justify-content-between">
                    <span className="text-muted">Criticité</span>
                    {criticalityBadge(detail.criticality_level)}
                  </li>
                  <li className="list-group-item d-flex justify-content-between">
                    <span className="text-muted">Responsable</span>
                    <span>{detail.manager_name || '—'}</span>
                  </li>
                </ul>

                {/* Unités de soin */}
                <h6 className="fw-bold mb-2">Unités de soin</h6>
                {detail.care_units?.length > 0 ? (
                  <div className="d-flex flex-wrap gap-2 mb-4">
                    {detail.care_units.map((u) => (
                      <span key={u.id} className="badge bg-primary">{u.name}</span>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted small mb-4">Aucune unité de soin</p>
                )}

                {/* Staff assigné */}
                <h6 className="fw-bold mb-2">Staff actuellement assigné</h6>
                {detail.staff_assignments?.filter(a => !a.end_date).length > 0 ? (
                  <ul className="list-group">
                    {detail.staff_assignments
                      .filter((a) => !a.end_date)
                      .map((a) => (
                        <li key={a.id} className="list-group-item d-flex justify-content-between">
                          <span>{a.staff_name}</span>
                          <span className="text-muted small">depuis {a.start_date}</span>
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
  )
}

// ── Page principale ────────────────────────────────────────
const Services = () => {
  const [services, setServices] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [selectedService, setSelectedService] = useState(null)

  const fetchServices = async () => {
    setLoading(true)
    try {
      const res = await api.get('/services/services/')
      setServices(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchServices() }, [])

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer ce service ?')) return
    await api.delete(`/services/services/${id}/`)
    fetchServices()
  }

  const criticalityBadge = (level) => {
    const colors = ['', 'success', 'info', 'warning', 'danger', 'dark']
    const labels = ['', 'Faible', 'Modéré', 'Élevé', 'Critique', 'Urgence vitale']
    return (
      <span className={`badge bg-${colors[level]}`}>{labels[level]}</span>
    )
  }

  const filtered = services.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <>
      <Navbar />
      <div className="container-fluid px-4 py-4">

        {/* Header */}
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <h5 className="fw-bold mb-0">Gestion des services</h5>
            <span className="text-muted small">{services.length} service(s) au total</span>
          </div>
          <button className="btn btn-primary d-flex align-items-center gap-1" onClick={() => setShowForm(true)}>
            <i className="bi bi-plus-lg" />
            Nouveau service
          </button>
        </div>

        {/* Recherche */}
        <div className="mb-3">
          <input
            type="text"
            className="form-control w-auto"
            placeholder="Rechercher un service..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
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
                    <th>Responsable</th>
                    <th>Capacité lits</th>
                    <th>Unités de soin</th>
                    <th>Criticité</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center text-muted py-4">
                        Aucun service trouvé
                      </td>
                    </tr>
                  ) : (
                    filtered.map((s) => (
                      <tr key={s.id}>
                        <td className="fw-semibold">{s.name}</td>
                        <td>{s.manager_name || '—'}</td>
                        <td>{s.bed_capacity}</td>
                        <td>
                          <span className="badge bg-secondary">
                            {s.care_units?.length ?? 0} unité(s)
                          </span>
                        </td>
                        <td>{criticalityBadge(s.criticality_level)}</td>
                        <td>
                          <button
                            className="btn btn-sm btn-outline-primary me-2"
                            onClick={() => setSelectedService(s)}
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
        <ServiceForm onCreated={fetchServices} onClose={() => setShowForm(false)} />
      )}
      {selectedService && (
        <ServiceDetail
          service={selectedService}
          onClose={() => setSelectedService(null)}
        />
      )}
    </>
  )
}

export default Services
