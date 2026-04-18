import { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import api from '../api/axios'

// ── Helpers ────────────────────────────────────────────────
const DAYS_FR = ['DIM', 'LUN', 'MAR', 'MER', 'JEU', 'VEN', 'SAM']
const MONTHS_FR = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin',
                   'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc']

const getDaysInRange = (start, end) => {
  const days = []
  const current = new Date(start)
  while (current <= new Date(end)) {
    days.push(new Date(current))
    current.setDate(current.getDate() + 1)
  }
  return days
}

const getWeekRange = (offset = 0) => {
  const today = new Date()
  const monday = new Date(today)
  monday.setDate(today.getDate() - today.getDay() + 1 + offset * 7)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  return {
    start: monday.toISOString().split('T')[0],
    end: sunday.toISOString().split('T')[0],
  }
}

const formatDateLabel = (date) =>
  `${date.getDate()} ${MONTHS_FR[date.getMonth()]}`

const shiftColor = (shiftTypeName) => {
  const name = shiftTypeName?.toLowerCase() || ''
  if (name.includes('nuit')) return { bg: '#6366f1', label: 'N' }
  if (name.includes('matin')) return { bg: '#10b981', label: 'M' }
  if (name.includes('après') || name.includes('aprem')) return { bg: '#3b82f6', label: 'A' }
  if (name.includes('soir')) return { bg: '#8b5cf6', label: 'S' }
  return { bg: '#64748b', label: '?' }
}

const serviceAbbr = (name) => {
  if (!name) return '?'
  return name.substring(0, 4).toUpperCase()
}

// ── Composant badge shift ──────────────────────────────────
const ShiftBadge = ({ assignment, onClick }) => {
  const color = shiftColor(assignment.shift_type_name)
  return (
    <div
      onClick={() => onClick(assignment)}
      title={`${assignment.shift_type_name} — ${assignment.care_unit_name}`}
      style={{
        backgroundColor: color.bg,
        color: 'white',
        borderRadius: 6,
        padding: '2px 5px',
        fontSize: 11,
        fontWeight: 600,
        cursor: 'pointer',
        whiteSpace: 'nowrap',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        minWidth: 44,
        lineHeight: 1.3,
      }}
    >
      <span>{serviceAbbr(assignment.care_unit_name)}</span>
      <span style={{ fontSize: 9, opacity: 0.85 }}>{color.label}</span>
    </div>
  )
}

// ── Modal génération ───────────────────────────────────────
const GenerateModal = ({ onGenerated, onClose }) => {
  const [range, setRange] = useState(getWeekRange())
  const [services, setServices] = useState([])
  const [selectedServices, setSelectedServices] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    api.get('/services/services/').then((res) => setServices(res.data))
  }, [])

  const toggleService = (id) => {
    setSelectedServices((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    )
  }

  const handleGenerate = async () => {
    setLoading(true)
    try {
      const res = await api.post('/planning/generate/', {
        start_date: range.start,
        end_date: range.end,
        service_ids: selectedServices.length > 0 ? selectedServices : null,
      })
      onGenerated(res.data, range)
      onClose()
    } catch (err) {
      alert(err.response?.data?.error || 'Erreur lors de la génération')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">Générer un planning</h5>
            <button className="btn-close" onClick={onClose} />
          </div>
          <div className="modal-body">
            <div className="row g-3">
              <div className="col-6">
                <label className="form-label">Date de début</label>
                <input
                  type="date" className="form-control"
                  value={range.start}
                  onChange={(e) => setRange((r) => ({ ...r, start: e.target.value }))}
                />
              </div>
              <div className="col-6">
                <label className="form-label">Date de fin</label>
                <input
                  type="date" className="form-control"
                  value={range.end}
                  onChange={(e) => setRange((r) => ({ ...r, end: e.target.value }))}
                />
              </div>
              <div className="col-12">
                <label className="form-label">
                  Services (laisser vide = tous)
                </label>
                <div style={{ maxHeight: 180, overflowY: 'auto' }}
                  className="border rounded p-2">
                  {services.map((s) => (
                    <div key={s.id} className="form-check">
                      <input
                        type="checkbox" className="form-check-input"
                        id={`svc-${s.id}`}
                        checked={selectedServices.includes(s.id)}
                        onChange={() => toggleService(s.id)}
                      />
                      <label className="form-check-label" htmlFor={`svc-${s.id}`}>
                        {s.name}
                      </label>
                    </div>
                  ))}
                  {services.length === 0 && (
                    <span className="text-muted small">Aucun service trouvé</span>
                  )}
                </div>
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={onClose}>Annuler</button>
            <button
              className="btn btn-primary"
              onClick={handleGenerate}
              disabled={loading}
            >
              {loading
                ? <><span className="spinner-border spinner-border-sm me-2" />Génération...</>
                : <><i className="bi bi-cpu me-1" />Générer</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Page principale ────────────────────────────────────────
const PlanningMaitre = () => {
  const [assignments, setAssignments] = useState([])
  const [staffList, setStaffList] = useState([])
  const [days, setDays] = useState([])
  const [range, setRange] = useState(getWeekRange())
  const [loading, setLoading] = useState(false)
  const [score, setScore] = useState(null)
  const [generationResult, setGenerationResult] = useState(null)
  const [showGenerateModal, setShowGenerateModal] = useState(false)
  const [weekOffset, setWeekOffset] = useState(0)
  const [search, setSearch] = useState('')

  const fetchData = async (r) => {
    setLoading(true)
    try {
      const [staffRes, assignRes] = await Promise.all([
        api.get('/staff/staff/'),
        api.get('/planning/assignments/'),
      ])
      setStaffList(staffRes.data)

      const startD = new Date(r.start)
      const endD = new Date(r.end)
      endD.setHours(23, 59, 59)

      const filtered = assignRes.data.filter((a) => {
        if (!a.shift_start) return false
        const d = new Date(a.shift_start)
        return d >= startD && d <= endD
      })
      setAssignments(filtered)
      setDays(getDaysInRange(r.start, r.end))
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const r = getWeekRange(weekOffset)
    setRange(r)
    fetchData(r)
  }, [weekOffset])

  const handleGenerated = (result, generatedRange) => {
    setGenerationResult(result)
    setScore(result.score)
    fetchData(generatedRange)
  }

  const getAssignmentsForCell = (staffId, day) => {
    const dayStr = day.toISOString().split('T')[0]
    return assignments.filter((a) => {
      const aDay = a.shift_start?.split('T')[0]
      return a.staff === staffId && aDay === dayStr
    })
  }

  const qualityScore = score ? Math.round(score.coverage_rate) : null

  const filteredStaff = staffList.filter((s) =>
    `${s.first_name} ${s.last_name}`.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <>
      <Navbar />
      <div className="container-fluid px-3 py-3">

        {/* Header */}
        <div className="d-flex justify-content-between align-items-center mb-3">
          <div>
            <h5 className="fw-bold mb-0">Planning Maître</h5>
            <span className="text-muted small">Vue par soignant</span>
          </div>
          <button
            className="btn btn-primary d-flex align-items-center gap-1"
            onClick={() => setShowGenerateModal(true)}
          >
            <i className="bi bi-cpu" />
            Générer l'IA
          </button>
        </div>

        {/* Alertes résultat génération */}
        {generationResult && (
          <>
            <div className="alert alert-success d-flex justify-content-between align-items-center py-2 mb-2">
              <span>
                <i className="bi bi-check-circle-fill me-2 text-success" />
              Planning généré : <strong>{generationResult.message}</strong>
                {qualityScore !== null && (
                  <> — Score : <strong>{qualityScore}/100</strong></>
                )}
              </span>
              <button
                className="btn-close btn-sm"
                onClick={() => setGenerationResult(null)}
              />
            </div>
            {score?.shifts_skipped > 0 && (
              <div className="alert alert-warning d-flex justify-content-between align-items-center py-2 mb-2">
                <span>
                  <i className="bi bi-exclamation-triangle-fill me-2" />
                  Attention : <strong>{score.shifts_skipped} besoin(s)</strong> n'ont pas pu être comblés.
                </span>
                <button
                  className="btn-close btn-sm"
                  onClick={() => setScore((s) => ({ ...s, shifts_skipped: 0 }))}
                />
              </div>
            )}
          </>
        )}

        {/* Barre de contrôle */}
        <div className="d-flex align-items-center gap-3 mb-3 flex-wrap">

          {/* Navigation semaine */}
          <div className="d-flex align-items-center gap-2">
            <button
              className="btn btn-outline-secondary btn-sm"
              onClick={() => setWeekOffset((o) => o - 1)}
            >← Préc.</button>
            <div className="border rounded px-3 py-1 bg-white text-center" style={{ minWidth: 160 }}>
              <small className="text-muted d-block" style={{ fontSize: 10 }}>PÉRIODE</small>
              <span className="fw-semibold" style={{ fontSize: 13 }}>
                {formatDateLabel(new Date(range.start))} — {formatDateLabel(new Date(range.end))} {new Date(range.end).getFullYear()}
              </span>
            </div>
            <button
              className="btn btn-outline-secondary btn-sm"
              onClick={() => setWeekOffset((o) => o + 1)}
            >Suiv. →</button>
          </div>

          {/* Score qualité */}
          {qualityScore !== null && (
            <div className="border rounded px-3 py-1 bg-white text-center">
              <small className="text-muted d-block" style={{ fontSize: 10 }}>INDICE DE QUALITÉ</small>
              <div className="d-flex align-items-center gap-2">
                <span className="fw-bold" style={{ fontSize: 16 }}>{qualityScore}%</span>
                <div className="progress" style={{ width: 80, height: 8 }}>
                  <div
                    className={`progress-bar ${qualityScore >= 80 ? 'bg-success' : qualityScore >= 50 ? 'bg-warning' : 'bg-danger'}`}
                    style={{ width: `${qualityScore}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Recherche */}
          <input
            type="text"
            className="form-control form-control-sm"
            style={{ maxWidth: 220 }}
            placeholder="Rechercher un soignant..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          {/* Légende */}
          <div className="d-flex gap-2 ms-auto">
            {[
              { label: 'Matin', color: '#10b981' },
              { label: 'Après-midi', color: '#3b82f6' },
              { label: 'Soir', color: '#8b5cf6' },
              { label: 'Nuit', color: '#6366f1' },
            ].map((l) => (
              <span key={l.label} className="d-flex align-items-center gap-1" style={{ fontSize: 12 }}>
                <span style={{
                  width: 12, height: 12, borderRadius: 3,
                  backgroundColor: l.color, display: 'inline-block'
                }} />
                {l.label}
              </span>
            ))}
          </div>
        </div>

        {/* Grille planning */}
        {loading ? (
          <div className="text-center py-5">
            <span className="spinner-border text-primary" />
            <p className="text-muted mt-2">Chargement du planning...</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{
              borderCollapse: 'collapse',
              width: '100%',
              minWidth: 900,
              fontSize: 13,
            }}>
              <thead>
                <tr>
                  <th style={{
                    width: 180, padding: '8px 12px',
                    background: '#f8fafc', borderBottom: '2px solid #e2e8f0',
                    textAlign: 'left', color: '#64748b',
                    position: 'sticky', left: 0, zIndex: 10,
                  }}>
                    SOIGNANT
                  </th>
                  {days.map((day) => {
                    const isWeekend = day.getDay() === 0 || day.getDay() === 6
                    const isToday = day.toDateString() === new Date().toDateString()
                    return (
                      <th key={day.toISOString()} style={{
                        padding: '6px 4px',
                        textAlign: 'center',
                        background: isToday ? '#eff6ff' : isWeekend ? '#fafafa' : '#f8fafc',
                        borderBottom: `2px solid ${isToday ? '#3b82f6' : '#e2e8f0'}`,
                        color: isToday ? '#3b82f6' : isWeekend ? '#94a3b8' : '#64748b',
                        minWidth: 90,
                      }}>
                        <div style={{ fontSize: 10, fontWeight: 700 }}>
                          {DAYS_FR[day.getDay()]}
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>
                          {formatDateLabel(day)}
                        </div>
                      </th>
                    )
                  })}
                </tr>
              </thead>

              <tbody>
                {filteredStaff.length === 0 ? (
                  <tr>
                    <td colSpan={days.length + 1} className="text-center text-muted py-5">
                      Aucun soignant trouvé
                    </td>
                  </tr>
                ) : (
                  filteredStaff.map((staff, idx) => (
                    <tr key={staff.id} style={{
                      background: idx % 2 === 0 ? '#ffffff' : '#f8fafc',
                    }}>
                      <td style={{
                        padding: '6px 12px',
                        borderBottom: '1px solid #f1f5f9',
                        position: 'sticky', left: 0, zIndex: 5,
                        background: idx % 2 === 0 ? '#ffffff' : '#f8fafc',
                      }}>
                        <div className="d-flex align-items-center gap-2">
                          <div style={{
                            width: 32, height: 32, borderRadius: '50%',
                            background: '#3b82f6', color: 'white',
                            display: 'flex', alignItems: 'center',
                            justifyContent: 'center', fontWeight: 700,
                            fontSize: 12, flexShrink: 0,
                          }}>
                            {staff.first_name[0]}{staff.last_name[0]}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 13 }}>
                              {staff.first_name} {staff.last_name}
                            </div>
                            <div style={{ fontSize: 11, color: '#94a3b8' }}>
                              {staff.roles?.[0]?.name || '—'}
                            </div>
                          </div>
                        </div>
                      </td>

                      {days.map((day) => {
                        const cellAssignments = getAssignmentsForCell(staff.id, day)
                        const isWeekend = day.getDay() === 0 || day.getDay() === 6
                        const isToday = day.toDateString() === new Date().toDateString()

                        return (
                          <td key={day.toISOString()} style={{
                            padding: '4px 3px',
                            borderBottom: '1px solid #f1f5f9',
                            borderLeft: '1px solid #f1f5f9',
                            verticalAlign: 'middle',
                            background: isToday
                              ? 'rgba(59,130,246,0.04)'
                              : isWeekend
                                ? 'rgba(0,0,0,0.01)'
                                : 'transparent',
                          }}>
                            <div className="d-flex gap-1 flex-wrap justify-content-center">
                              {cellAssignments.length > 0
                                ? cellAssignments.map((a) => (
                                    <ShiftBadge
                                      key={a.id}
                                      assignment={a}
                                      onClick={() => {}}
                                    />
                                  ))
                                : <span style={{ color: '#e2e8f0', fontSize: 18 }}>·</span>
                              }
                            </div>
                          </td>
                        )
                      })}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showGenerateModal && (
        <GenerateModal
          onGenerated={handleGenerated}
          onClose={() => setShowGenerateModal(false)}
        />
      )}
    </>
  )
}

export default PlanningMaitre
