import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Link, useNavigate, useParams } from 'react-router-dom'
import './App.css'

const API = 'http://127.0.0.1:5000'

function authHeaders() {
  const id = localStorage.getItem('uid')
  return id ? { 'X-User-Id': id, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' }
}
async function api(path, opts = {}) {
  const res = await fetch(API + path, { ...opts, headers: { ...authHeaders(), ...(opts.headers || {}) } })
  return res
}

// ============== LOGIN ==============
function Login() {
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ username: '', email: '', password: '', role: 'creator' })
  const [err, setErr] = useState('')
  const navigate = useNavigate()

  async function onSubmit(e) {
    e.preventDefault()
    setErr('')
    const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register'
    const res = await api(endpoint, { method: 'POST', body: JSON.stringify(form) })
    const data = await res.json()
    if (!res.ok) { setErr(data.error || 'failed'); return }
    localStorage.setItem('uid', data.token || data.user.id)
    navigate('/dashboard')
  }
  return (
    <div className="center">
      <div className="card" style={{ maxWidth: 400, margin: '0 auto' }}>
        <h2>{mode === 'login' ? 'Welcome back' : 'Create account'}</h2>
        {err && <div className="alert error">{err}</div>}
        <form onSubmit={onSubmit}>
          <label>Username</label>
          <input value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} required />
          {mode === 'register' && (
            <>
              <label>Email</label>
              <input value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} type="email" />
              <label>Role</label>
              <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
                <option value="creator">Creator (Teacher)</option>
                <option value="student">Student</option>
              </select>
            </>
          )}
          <label>Password</label>
          <input value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} type="password" required />
          <button className="mt-1" style={{ width: '100%' }}>{mode === 'login' ? 'Sign in' : 'Register'}</button>
        </form>
        <p className="hint mt-1">
          {mode === 'login' ? "Don't have an account? " : "Already have an account? "}
          <button onClick={() => setMode(mode === 'login' ? 'register' : 'login')} style={{ background: 'none', color: '#2563eb', padding: 0 }}>
            {mode === 'login' ? 'Register' : 'Sign in'}
          </button>
        </p>
      </div>
    </div>
  )
}

// ============== DASHBOARD ==============
function Dashboard() {
  const navigate = useNavigate()
  const [quizzes, setQuizzes] = useState([])
  const [loading, setLoading] = useState(true)
  const [newTitle, setNewTitle] = useState('')

  useEffect(() => { load() }, [])
  async function load() {
    const res = await api('/api/quizzes')
    setQuizzes(await res.json())
    setLoading(false)
  }
  async function createQuiz(e) {
    e.preventDefault()
    const res = await api('/api/quizzes', { method: 'POST', body: JSON.stringify({ title: newTitle }) })
    if (res.ok) { setNewTitle(''); load() }
  }
  async function del(id) {
    if (!confirm('Delete this quiz?')) return
    await api(`/api/quizzes/${id}`, { method: 'DELETE' })
    load()
  }
  if (loading) return <div className="center">Loading...</div>
  return (
    <div className="container">
      <nav className="nav">
        <h2>Quiz Dashboard</h2>
        <button onClick={() => { localStorage.removeItem('uid'); navigate('/') }} style={{ background: 'none', border: '1px solid #d1d5db', padding: '0.4rem 0.8rem', borderRadius: 6px, cursor: 'pointer' }}>Logout</button>
      </nav>
      <div className="row">
        <form onSubmit={createQuiz} className="col" style={{ display: 'flex', gap: 0.5rem }}>
          <input value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder="New quiz title" required />
          <button>Create Quiz</button>
        </form>
        <Link to="/branches" className="btn-sm" style={{ marginLeft: 'auto', alignSelf: 'center' }}>Manage Branches</Link>
      </div>
      <h3>Your Quizzes</h3>
      {quizzes.length === 0 && <p className="hint">No quizzes yet. Create one above.</p>}
      <table>
        <thead><tr><th>Title</th><th>Questions</th><th>Links</th><th>Actions</th></tr></thead>
        <tbody>
          {quizzes.map(q => (
            <tr key={q.id}>
              <td>{q.title}</td>
              <td>{q.questions?.length || 0}</td>
              <td>{q.links?.length || 0}</td>
              <td>
                <Link to={`/quizzes/${q.id}/build`} className="btn-sm secondary">Build</Link>{' '}
                <Link to={`/quizzes/${q.id}/links`} className="btn-sm">Links</Link>{' '}
                <button className="btn-sm danger" onClick={() => del(q.id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ============== BRANCHES ==============
function Branches() {
  const [branches, setBranches] = useState([])
  const [form, setForm] = useState({ name: '', code: '' })
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [])
  async function load() {
    const res = await api('/api/branches')
    setBranches(await res.json())
    setLoading(false)
  }
  async function add(e) {
    e.preventDefault()
    await api('/api/branches', { method: 'POST', body: JSON.stringify(form) })
    setForm({ name: '', code: '' }); load()
  }
  if (loading) return <div className="center">Loading...</div>
  return (
    <div className="container">
      <nav className="nav"><Link to="/dashboard" className="btn-sm secondary">Back</Link><h2>Branches</h2></nav>
      <form onSubmit={add} className="row" style={{ maxWidth: 500 }}>
        <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Branch name (e.g. Computer Science)" required />
        <input value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} placeholder="Code (e.g. CSE)" required />
        <button>Add Branch</button>
      </form>
      <h3>Existing Branches</h3>
      <table>
        <thead><tr><th>Name</th><th>Code</th></tr></thead>
        <tbody>{branches.map(b => <tr key={b.id}><td>{b.name}</td><td className="badge">{b.code}</td></tr>)}</tbody>
      </table>
    </div>
  )
}

// ============== QUIZ BUILDER ==============
function QuizBuilder() {
  const { id } = useParams()
  const [quiz, setQuiz] = useState(null)
  const [questions, setQuestions] = useState([])
  const [branches, setBranches] = useState([])
  const [qForm, setQForm] = useState({ question_text: '', question_type: 'mcq', options: '', correct_answer: '', points: 1, branch_id: null, order_index: 0 })
  const [settings, setSettings] = useState({ shuffle: false, time_limit: 0, show_answers: false, passing_score: 60 })
  const [userFields, setUserFields] = useState([])
  const [err, setErr] = useState('')

  useEffect(() => { load() }, [id])
  async function load() {
    const [rq, rb] = await Promise.all([api(`/api/quizzes/${id}`), api('/api/branches')])
    const q = await rq.json()
    setQuiz(q)
    setQuestions(q.questions || [])
    setBranches(await rb.json())
    setSettings(JSON.parse(q.settings || '{}'))
    setUserFields(JSON.parse(q.user_fields || '[]'))
  }

  async function saveQuiz() {
    const res = await api(`/api/quizzes/${id}`, { method: 'PUT', body: JSON.stringify({ title: quiz.title, description: quiz.description, settings, user_fields: userFields, is_active: quiz.is_active }) })
    if (res.ok) { setErr(''); load() } else setErr('Failed to save')
  }
  async function addQuestion(e) {
    e.preventDefault()
    const opts = qForm.question_type === 'mcq' ? qForm.options.split(',').map(s => s.trim()).filter(Boolean) : null
    const res = await api(`/api/quizzes/${id}/questions`, { method: 'POST', body: JSON.stringify({ ...qForm, options: opts }) })
    if (res.ok) { setQForm({ question_text: '', question_type: 'mcq', options: '', correct_answer: '', points: 1, branch_id: null, order_index: 0 }); load() }
    else setErr('Failed to add question')
  }
  async function delQuestion(qid) {
    if (!confirm('Delete question?')) return
    await api(`/api/questions/${qid}`, { method: 'DELETE' }); load()
  }
  if (!quiz) return <div className="center">Loading...</div>
  return (
    <div className="container">
      <nav className="nav"><Link to="/dashboard" className="btn-sm secondary">Back</Link><h2>{quiz.title}</h2></nav>
      {err && <div className="alert error">{err}</div>}
      <div className="row" style={{ gap: 2rem }}>
        <div className="col" style={{ minWidth: 320 }}>
          <h3>Quiz Settings</h3>
          <div className="form-group">
            <label>Title</label>
            <input value={quiz.title} onChange={e => setQuiz({ ...quiz, title: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea value={quiz.description || ''} onChange={e => setQuiz({ ...quiz, description: e.target.value })} rows={3} />
          </div>
          <label className="hint">User data fields to collect (comma-separated, e.g. Student ID, Branch, Semester)</label>
          <input value={userFields.join(', ')} onChange={e => setUserFields(e.target.value.split(',').map(s => s.trim()).filter(Boolean))} />
          <div className="form-group mt-1">
            <label>Shuffle questions</label>
            <input type="checkbox" checked={settings.shuffle} onChange={e => setSettings({ ...settings, shuffle: e.target.checked })} />
          </div>
          <div className="form-group">
            <label>Time limit (minutes, 0 = none)</label>
            <input type="number" value={settings.time_limit || 0} onChange={e => setSettings({ ...settings, time_limit: Number(e.target.value) || 0 })} />
          </div>
          <div className="form-group">
            <label>Show answers after submit</label>
            <input type="checkbox" checked={settings.show_answers} onChange={e => setSettings({ ...settings, show_answers: e.target.checked })} />
          </div>
          <div className="form-group">
            <label>Passing score (%)</label>
            <input type="number" value={settings.passing_score || 60} onChange={e => setSettings({ ...settings, passing_score: Number(e.target.value) || 60 })} />
          </div>
          <div className="form-group">
            <label>Is active</label>
            <input type="checkbox" checked={quiz.is_active} onChange={e => setQuiz({ ...quiz, is_active: e.target.checked })} />
          </div>
          <button className="mt-1" style={{ width: '100%' }} onClick={saveQuiz}>Save Quiz Settings</button>
        </div>
        <div className="col">
          <h3>Questions <span className="badge">{questions.length}</span></h3>
          <form onSubmit={addQuestion} className="row" style={{ gap: 0.5rem, marginBottom: 1rem, flexDirection: 'column' }}>
            <input value={qForm.question_text} onChange={e => setQForm({ ...qForm, question_text: e.target.value })} placeholder="Question text" required />
            <select value={qForm.question_type} onChange={e => setQForm({ ...qForm, question_type: e.target.value })}>
              <option value="mcq">Multiple Choice</option>
              <option value="short_answer">Short Answer</option>
              <option value="true_false">True / False</option>
            </select>
            <input value={qForm.options} onChange={e => setQForm({ ...qForm, options: e.target.value })} placeholder="Options: A, B, C, D (mcq only)" />
            <select value={qForm.branch_id || ''} onChange={e => setQForm({ ...qForm, branch_id: e.target.value ? Number(e.target.value) : null })}>
              <option value="">Base (all branches)</option>
              {branches.map(b => <option key={b.id} value={b.id}>{b.name} ({b.code})</option>)}
            </select>
            <input value={qForm.correct_answer} onChange={e => setQForm({ ...qForm, correct_answer: e.target.value })} placeholder="Correct answer" />
            <input type="number" value={qForm.points} onChange={e => setQForm({ ...qForm, points: Number(e.target.value) || 1 })} placeholder="Points" />
            <button>Add Question</button>
          </form>
          {questions.map(q => (
            <div key={q.id} className="question-card">
              <div className="meta">#{q.order_index + 1} · {q.question_type} · {q.points} pts · {q.branch_id ? branches.find(b => b.id === q.branch_id)?.name || 'Branch' : 'All branches'}</div>
              <div style={{ fontWeight: 600, marginBottom: 0.5rem }}>{q.question_text}</div>
              {q.options && <div className="hint">Options: {q.options}</div>}
              <div className="hint">Correct: {q.correct_answer}</div>
              <button className="btn-sm danger" onClick={() => delQuestion(q.id)} style={{ marginTop: 0.5rem }}>Delete</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ============== LINKS ==============
function Links() {
  const { id } = useParams()
  const [links, setLinks] = useState([])
  const [form, setForm] = useState({ title: '', link_code: '', max_attempts: 0, expires_at: '', settings_overrides: {} })
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [id])
  async function load() {
    const res = await api(`/api/quizzes/${id}/links`)
    setLinks(await res.json())
    setLoading(false)
  }
  async function add(e) {
    e.preventDefault()
    const body = { ...form, expires_at: form.expires_at || null, settings_overrides: form.settings_overrides }
    const res = await api(`/api/quizzes/${id}/links`, { method: 'POST', body: JSON.stringify(body) })
    if (res.ok) { setForm({ title: '', link_code: '', max_attempts: 0, expires_at: '', settings_overrides: {} }); load() }
  }
  if (loading) return <div className="center">Loading...</div>
  return (
    <div className="container">
      <nav className="nav"><Link to="/dashboard" className="btn-sm secondary">Back</Link><h2>Quiz Links</h2></nav>
      <form onSubmit={add} className="row" style={{ maxWidth: 900, gap: 0.5rem, marginBottom: 1.5rem }}>
        <input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Link title (e.g. CSE Midterm)" required />
        <input value={form.link_code} onChange={e => setForm({ ...form, link_code: e.target.value })} placeholder="Custom short code (optional)" />
        <input type="number" value={form.max_attempts || 0} onChange={e => setForm({ ...form, max_attempts: Number(e.target.value) || 0 })} placeholder="Max attempts (0=unlimited)" />
        <input type="datetime-local" value={form.expires_at} onChange={e => setForm({ ...form, expires_at: e.target.value })} />
        <button>Generate Link</button>
      </form>
      <h3>Generated Links</h3>
      {links.length === 0 && <p className="hint">No links yet.</p>}
      <table>
        <thead><tr><th>Code</th><th>Title</th><th>Share URL</th><th>Attempts</th></tr></thead>
        <tbody>
          {links.map(l => (
            <tr key={l.id}>
              <td className="badge">{l.link_code}</td>
              <td>{l.title || '—'}</td>
              <td>
                <div className="link-box"><input readOnly value={`${window.location.origin}/quiz/${l.link_code}`} /><button className="btn-sm" onClick={() => navigator.clipboard.writeText(`${window.location.origin}/quiz/${l.link_code}`)}>Copy</button></div>
              </td>
              <td>{l.attempts?.length || 0}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ============== QUIZ TAKER (student) ==============
function QuizTaker() {
  const { code } = useParams()
  const [stage, setStage] = useState('config')
  const [config, setConfig] = useState(null)
  const [userData, setUserData] = useState({})
  const [branch, setBranch] = useState('')
  const [questions, setQuestions] = useState([])
  const [current, setCurrent] = useState(0)
  const [answers, setAnswers] = useState({})
  const [startTime, setStartTime] = useState(null)
  const [err, setErr] = useState('')
  const [result, setResult] = useState(null)
  const navigate = useNavigate()

  useEffect(() => { loadConfig() }, [code])
  async function loadConfig() {
    const res = await api(`/api/quiz/public/${code}`)
    if (!res.ok) { setErr(res.status === 404 ? 'Invalid quiz link' : 'Quiz not available'); return }
    setConfig(await res.json())
  }
  async function startQuiz(e) {
    e.preventDefault()
    const res = await api('/api/attempts', { method: 'POST', body: JSON.stringify({ link_code: code, user_data: userData, branch }) })
    if (!res.ok) { setErr('Failed to start'); return }
    const { attempt_id } = await res.json()
    localStorage.setItem('attempt_id', attempt_id)
    const qres = await api(`/api/attempts/${attempt_id}/questions`)
    setQuestions(await qres.json())
    setStartTime(Date.now())
    setStage('quiz')
  }
  async function submitQuiz() {
    const aid = localStorage.getItem('attempt_id')
    const res = await api(`/api/attempts/${aid}/submit`, { method: 'POST', body: JSON.stringify({ answers: Object.entries(answers).map(([qid, ans]) => ({ question_id: Number(qid), answer: ans })) }) })
    const data = await res.json()
    setResult(data)
    setStage('result')
  }
  if (!config) return <div className="center">Loading...</div>
  if (err) return <div className="center"><div className="alert error">{err}</div><button onClick={() => navigate('/')}>Home</button></div>

  if (stage === 'config') {
    return (
      <div className="center">
        <div className="card" style={{ maxWidth: 500 }}>
          <h2>{config.quiz.title}</h2>
          <p>{config.quiz.description}</p>
          <h3>Tell us about yourself</h3>
          {config.user_fields.map((f, i) => (
            <div key={i} className="form-group"><label>{f}</label><input value={userData[f] || ''} onChange={e => setUserData({ ...userData, [f]: e.target.value })} /></div>
          ))}
          {config.quiz.user_fields.length === 0 && <p className="hint">No user fields required.</p>}
          <label>Branch</label>
          <select value={branch} onChange={e => setBranch(e.target.value)}>
            <option value="">Select branch</option>
            <option value="CSE">CSE</option><option value="MECH">MECH</option><option value="ECE">ECE</option><option value="CIVIL">CIVIL</option>
          </select>
          <button className="mt-1" style={{ width: '100%' }} onClick={startQuiz}>Start Quiz</button>
        </div>
      </div>
    )
  }

  if (stage === 'quiz') {
    const q = questions[current]
    const timeLeft = config.settings.time_limit ? Math.max(0, config.settings.time_limit * 60000 - (Date.now() - startTime)) : 0
    if (timeLeft <= 0) { setStage('result'); setResult({ score: 0, total: questions.length }); }
    return (
      <div className="quiz-area">
        <div className="nav" style={{ position: 'static' }}><h2>{config.quiz.title}</h2><span className="badge">Question {current + 1} of {questions.length}</span></div>
        <div className="progress"><div style={{ width: `${((current + 1) / questions.length) * 100}%` }} /></div>
        {timeLeft > 0 && <div className="hint">Time left: {Math.ceil(timeLeft / 1000)}s</div>}
        <div className="card">
          <div style={{ fontWeight: 700, fontSize: 1.1rem, marginBottom: 1rem }}>{q.question_text}</div>
          {q.question_type === 'mcq' && (q.options || '').split(',').map((o, i) => (
            <label key={i} style={{ display: 'block', marginBottom: 0.5rem }}>
              <input type="radio" name="ans" value={o.trim()} checked={answers[q.id] === o.trim()} onChange={e => setAnswers({ ...answers, [q.id]: e.target.value })} /> {o.trim()}
            </label>
          ))}
          {q.question_type === 'true_false' && ['True', 'False'].map((o, i) => (
            <label key={i} style={{ display: 'block', marginBottom: 0.5rem }}>
              <input type="radio" name="ans" value={o} checked={answers[q.id] === o} onChange={e => setAnswers({ ...answers, [q.id]: e.target.value })} /> {o}
            </label>
          ))}
          {q.question_type === 'short_answer' && (
            <div className="form-group"><input value={answers[q.id] || ''} onChange={e => setAnswers({ ...answers, [q.id]: e.target.value })} placeholder="Your answer" /></div>
          )}
          <div className="row" style={{ marginTop: 1.5rem, gap: 0.5rem }}>
            {current > 0 && <button className="secondary" onClick={() => setCurrent(current - 1)}>Previous</button>}
            <button onClick={() => current === questions.length - 1 ? submitQuiz() : setCurrent(current + 1)}>{current === questions.length - 1 ? 'Submit Quiz' : 'Next'}</button>
          </div>
        </div>
      </div>
    )
  }

  if (stage === 'result') {
    const pct = result.total ? Math.round((result.score / result.total) * 100) : 0
    const passed = pct >= (config.settings.passing_score || 60)
    return (
      <div className="center">
        <div className="card" style={{ maxWidth: 500 }}>
          <h2>Quiz Complete</h2>
          <div className="stat"><div className="v">{result.score} / {result.total}</div><div className="hint">{pct}%</div></div>
          <div style={{ fontSize: 1.25rem, fontWeight: 700, margin: 1rem 0, color: passed ? '#166534' : '#991b1b' }}>
            {passed ? 'Passed' : 'Not passed'}
          </div>
          <button onClick={() => navigate('/')}>Take another quiz</button>
        </div>
      </div>
    )
  }
  return null
}

// ============== APP ==============
function App() {
  const token = localStorage.getItem('uid')
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={token ? <Dashboard /> : <Login />} />
        <Route path="/branches" element={token ? <Branches /> : <Login />} />
        <Route path="/quizzes/:id/build" element={token ? <QuizBuilder /> : <Login />} />
        <Route path="/quizzes/:id/links" element={token ? <Links /> : <Login />} />
        <Route path="/quiz/:code" element={<QuizTaker />} />
        <Route path="/dashboard" element={token ? <Dashboard /> : <Login />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
