import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity, AlertCircle, ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Calendar,
  CalendarCheck2, CalendarDays, Check, CheckCheck, CheckCircle2, ChevronDown,
  ChevronLeft, ChevronRight, Circle, Clock3, Cloud, ExternalLink, Eye, EyeOff,
  Flag, FolderOpen, GraduationCap, LayoutDashboard, ListTodo, Loader2, LockKeyhole,
  LogOut, Mail, Menu, MoreHorizontal, Pencil, Plus, RefreshCcw, Search, Settings2,
  ShieldCheck, Sparkles, Target, Trash2, UserRound, Wifi, X
} from 'lucide-react';
import { getServer, getToken, hasServer, isDesktop, request, saveServer, setToken } from './lib/api.js';

const STATUS = {
  pendiente: { text: 'Pendiente', className: 'warning' },
  en_progreso: { text: 'En progreso', className: 'info' },
  completada: { text: 'Completada', className: 'success' }
};
const PRIORITY = {
  baja: { text: 'Baja', className: 'low' },
  media: { text: 'Media', className: 'medium' },
  alta: { text: 'Alta', className: 'high' }
};
const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const LONG_MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const EMPTY_TASK = { title: '', course: '', description: '', dueDate: '', priority: 'media', status: 'pendiente' };

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
function displayDate(date) {
  if (!date) return 'Sin fecha';
  const [y, m, d] = date.split('-').map(Number);
  return new Intl.DateTimeFormat('es-SV', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(y, m - 1, d));
}
function daysLeft(key) {
  if (!key) return null;
  const [y, m, d] = key.split('-').map(Number);
  const target = new Date(y, m - 1, d, 12);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  return Math.round((target - today) / 86400000);
}
function dueLabel(key) {
  if (!key) return 'Sin fecha de entrega';
  const remaining = daysLeft(key);
  if (remaining < 0) return `Venció hace ${Math.abs(remaining)} día${remaining === -1 ? '' : 's'}`;
  if (remaining === 0) return 'Vence hoy';
  if (remaining === 1) return 'Vence mañana';
  return displayDate(key);
}
function initials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase() || '').join('') || 'TF';
}
function Logo({ light = false }) {
  return <div className={`brand ${light ? 'brand-light' : ''}`}>
    <span className="brand-mark"><CheckCheck size={23} strokeWidth={3} /></span>
    <span className="brand-word">task<span>flow</span><small>.</small></span>
  </div>;
}
function Pill({ variant = 'status', value }) {
  const item = (variant === 'priority' ? PRIORITY : STATUS)[value];
  return item ? <span className={`pill ${variant} ${item.className}`}>
    {variant === 'priority' ? <Flag size={12} /> : <span className="status-dot" />}
    {item.text}
  </span> : null;
}
function Spinner({ label = 'Cargando...' }) {
  return <div className="center-loader"><Loader2 className="spin" size={30} /><span>{label}</span></div>;
}
function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onClose, 4200);
    return () => clearTimeout(timer);
  }, [toast, onClose]);
  if (!toast) return null;
  return <div role="status" className={`toast ${toast.type === 'error' ? 'toast-error' : ''}`}>
    {toast.type === 'error' ? <AlertCircle size={19} /> : <CheckCircle2 size={19} />}
    <span>{toast.message}</span><button type="button" aria-label="Cerrar aviso" onClick={onClose}><X size={16} /></button>
  </div>;
}
function ServerSetup({ onSaved, onCancel, current = '' }) {
  const [value, setValue] = useState(current || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    setLoading(true); setError('');
    try {
      const raw = value.trim().replace(/\/+$/, '');
      const url = new URL(raw);
      if ((url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) || url.pathname !== '/' || url.search || url.hash || url.username || url.password) {
        throw new Error('Ingresa una URL HTTPS válida, sin /api ni rutas adicionales.');
      }
      const response = await request('/health', { base: url.origin, token: null });
      if (!response.ok) throw new Error('El servidor no está disponible.');
      saveServer(url.origin);
      onSaved();
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }
  return <div className="setup-screen">
    <div className="setup-card">
      <Logo />
      <div className="setup-icon"><Cloud size={30} /></div>
      <span className="eyebrow">VERSIÓN DE ESCRITORIO</span>
      <h1>Conectemos tu espacio de trabajo.</h1>
      <p>TaskFlow utiliza el mismo servidor que la versión web para que tus cuentas y actividades se mantengan sincronizadas.</p>
      <form onSubmit={submit} className="field-stack">
        <label htmlFor="server-url">Dirección de tu aplicación web</label>
        <div className="input-with-icon"><Cloud size={18} /><input id="server-url" type="url" value={value} onChange={e => setValue(e.target.value)} required placeholder="https://taskflow-lab3.onrender.com" /></div>
        <span className="field-hint">Usa el enlace público de Render o http://localhost:4000 para pruebas locales.</span>
        {error && <div className="form-error"><AlertCircle size={16} />{error}</div>}
        <button className="btn primary wide" type="submit" disabled={loading}>{loading ? <Loader2 size={17} className="spin" /> : <Wifi size={17} />}{loading ? 'Comprobando conexión...' : 'Conectar a TaskFlow'}</button>
      </form>
      {onCancel && <button className="text-button center" onClick={onCancel} type="button"><ArrowLeft size={15} /> Volver a TaskFlow</button>}
      <div className="setup-foot"><ShieldCheck size={16} /> No ingreses aquí la contraseña de MongoDB; solo la URL de tu aplicación.</div>
    </div>
  </div>;
}
function AuthScreen({ onAuth, error, busy, onServer }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState('');
  function switchMode(next) { setMode(next); setLocalError(''); }
  function submit(event) {
    event.preventDefault(); setLocalError('');
    if (mode === 'register' && password !== confirm) { setLocalError('Las contraseñas no coinciden.'); return; }
    onAuth(mode, { name, email, password });
  }
  return <div className="auth-layout">
    <section className="auth-aside">
      <div className="aside-top"><Logo light /><span className="aside-tag"><Sparkles size={13} /> ORGANIZA MEJOR</span></div>
      <div className="aside-main">
        <span className="aside-eyebrow">TU SEMESTRE, BAJO CONTROL</span>
        <h1>Menos pendientes.<br /><em>Más logros.</em></h1>
        <p>Un lugar para organizar tus actividades, recordar entregas y avanzar hacia tus metas académicas.</p>
        <div className="mock-scene">
          <div className="mock-back"></div>
          <div className="mock-board">
            <div className="mock-board-top"><span className="mock-date"><CalendarDays size={15} /> Mi semana</span><span className="mock-dots">•••</span></div>
            <div className="mock-bar-title"></div>
            <div className="mock-mini-row"><span className="mock-check done"><Check size={13} /></span><div><b>Preparar presentación</b><small>Arquitectura de Software</small></div><span className="mock-day">Hoy</span></div>
            <div className="mock-mini-row"><span className="mock-check" /><div><b>Entregar laboratorio</b><small>Aplicaciones Multiplataforma</small></div><span className="mock-day blue">Jueves</span></div>
            <div className="mock-mini-row"><span className="mock-check" /><div><b>Estudiar para parcial</b><small>Análisis Numérico</small></div><span className="mock-day">Viernes</span></div>
          </div>
          <div className="mock-float"><span className="mock-float-icon"><Check size={20} /></span><div><b>¡Buen trabajo!</b><small>Una actividad completada</small></div></div>
        </div>
      </div>
      <div className="aside-bottom"><span>Diseñado para quienes siempre tienen algo por aprender.</span><span>© 2026 TaskFlow</span></div>
    </section>
    <main className="auth-content">
      <div className="auth-mobile-logo"><Logo /></div>
      <div className="auth-form-wrap">
        <div className="auth-topline">{mode === 'login' ? '¿Aún no tienes cuenta?' : '¿Ya tienes cuenta?'} <button className="link-button" type="button" onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'Regístrate' : 'Inicia sesión'}</button></div>
        <span className="auth-icon"><GraduationCap size={23} /></span>
        <h2>{mode === 'login' ? '¡Qué gusto verte de nuevo!' : 'Tu próximo logro comienza aquí'}</h2>
        <p className="auth-subtitle">{mode === 'login' ? 'Inicia sesión para continuar donde te quedaste.' : 'Crea tu cuenta y comienza a organizar tus entregas.'}</p>
        <form onSubmit={submit} className="auth-form">
          {mode === 'register' && <div className="field-stack"><label htmlFor="auth-name">Nombre completo</label><div className="input-with-icon"><UserRound size={17}/><input id="auth-name" autoComplete="name" required minLength={2} maxLength={70} placeholder="Tu nombre" value={name} onChange={e => setName(e.target.value)} /></div></div>}
          <div className="field-stack"><label htmlFor="auth-email">Correo electrónico</label><div className="input-with-icon"><Mail size={17}/><input id="auth-email" type="email" autoComplete="email" required placeholder="nombre@correo.com" value={email} onChange={e => setEmail(e.target.value)} /></div></div>
          <div className="field-stack"><label htmlFor="auth-password">Contraseña</label><div className="input-with-icon"><LockKeyhole size={17}/><input id="auth-password" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={mode === 'register' ? 8 : undefined} placeholder="Mínimo 8 caracteres" value={password} onChange={e => setPassword(e.target.value)} /><button type="button" className="password-toggle" aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setShowPassword(v => !v)}>{showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div></div>
          {mode === 'register' && <div className="field-stack"><label htmlFor="auth-confirm">Confirmar contraseña</label><div className="input-with-icon"><LockKeyhole size={17}/><input id="auth-confirm" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required placeholder="Repite tu contraseña" value={confirm} onChange={e => setConfirm(e.target.value)} /></div></div>}
          {(error || localError) && <div className="form-error"><AlertCircle size={17}/>{localError || error}</div>}
          <button className="btn primary wide auth-submit" type="submit" disabled={busy}>{busy ? <Loader2 size={18} className="spin" /> : null}{busy ? 'Procesando...' : mode === 'login' ? 'Iniciar sesión' : 'Crear mi cuenta'}{!busy && <ArrowRight size={18}/>}</button>
        </form>
        <p className="auth-security"><ShieldCheck size={16}/> Tu información es privada y está protegida.</p>
        {isDesktop && <button type="button" className="server-link" onClick={onServer}><Settings2 size={16}/> Configurar servidor</button>}
      </div>
    </main>
  </div>;
}
function Sidebar({ page, setPage, user, logout, open, close }) {
  const nav = [
    { id: 'dashboard', text: 'Mi resumen', icon: LayoutDashboard },
    { id: 'tasks', text: 'Mis actividades', icon: ListTodo },
    { id: 'calendar', text: 'Calendario', icon: CalendarDays }
  ];
  return <><aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
    <div className="sidebar-head"><Logo light /><button type="button" className="mobile-close" aria-label="Cerrar menú" onClick={close}><X size={20}/></button></div>
    <div className="sidebar-workspace"><span className="workspace-icon"><GraduationCap size={20}/></span><div><small>MI ESPACIO</small><b>Universidad</b></div><ChevronDown size={15}/></div>
    <div className="sidebar-label">MENÚ PRINCIPAL</div>
    <nav className="sidebar-nav" aria-label="Navegación principal">
      {nav.map(item => <button className={page === item.id ? 'active' : ''} type="button" key={item.id} onClick={() => {setPage(item.id);close();}}><item.icon size={19}/>{item.text}{page === item.id && <span className="nav-indicator" />}</button>)}
    </nav>
    <div className="sidebar-bottom">
      <div className="sidebar-motivation"><div className="motivation-icon"><Target size={19}/></div><strong>Un paso a la vez.</strong><p>Los grandes resultados empiezan con pequeñas tareas.</p><div className="motivation-stars">✦ ✧ ✦</div></div>
      <button className="sidebar-profile" type="button" onClick={logout} title="Cerrar sesión"><span className="user-avatar">{initials(user?.name)}</span><span className="profile-text"><b>{user?.name}</b><small>Cerrar sesión</small></span><LogOut size={17}/></button>
    </div>
  </aside>{open && <button type="button" className="sidebar-backdrop" aria-label="Cerrar menú" onClick={close}/>}</>;
}
function Header({ page, user, onNew, menu, onServer }) {
  const title = page === 'dashboard' ? 'Panel de inicio' : page === 'tasks' ? 'Mis actividades' : 'Mi calendario';
  return <header className="topbar">
    <div className="topbar-left"><button type="button" className="mobile-menu icon-button" onClick={menu} aria-label="Abrir menú"><Menu size={22}/></button><span className="breadcrumb">Mi espacio <ChevronRight size={15}/> <strong>{title}</strong></span></div>
    <div className="topbar-right">{isDesktop && <button type="button" title="Configurar servidor" className="icon-button top-settings" onClick={onServer}><Settings2 size={18}/></button>}<span className="top-divider"/><div className="top-user"><span className="top-avatar">{initials(user?.name)}</span><div><b>{user?.name?.split(' ')[0]}</b><small>Estudiante</small></div></div><button className="btn primary top-add" onClick={onNew} type="button"><Plus size={18}/><span>Nueva actividad</span></button></div>
  </header>;
}
function StatCard({ label, value, icon: Icon, tint, note, accent }) {
  return <div className={`stat-card ${accent ? 'stat-card-accent' : ''}`}><div className="stat-top"><span>{label}</span><span className={`stat-icon ${tint}`}><Icon size={21}/></span></div><div className="stat-value">{value.toString().padStart(2, '0')}</div><div className="stat-note">{note}</div></div>;
}
function TaskRow({ task, onDetail, onEdit, onDelete, compact = false }) {
  const overdue = task.status !== 'completada' && task.dueDate && daysLeft(task.dueDate) < 0;
  return <article className={`task-row ${compact ? 'task-row-compact' : ''}`}>
    <button type="button" aria-label={`Ver ${task.title}`} className={`task-state ${task.status === 'completada' ? 'checked' : ''}`} onClick={() => onDetail(task)}>{task.status === 'completada' ? <Check size={16}/> : <Circle size={20}/>}</button>
    <button type="button" className="task-main" onClick={() => onDetail(task)}><strong className={task.status === 'completada' ? 'finished' : ''}>{task.title}</strong><small><BookOpen size={13}/>{task.course}</small></button>
    <div className="task-row-meta"><Pill variant="priority" value={task.priority}/><Pill value={task.status}/><span className={`task-date ${overdue ? 'overdue' : ''}`}><Calendar size={14}/>{task.dueDate ? displayDate(task.dueDate) : 'Sin fecha'}</span></div>
    <div className="task-actions"><button aria-label={`Editar ${task.title}`} title="Editar" type="button" onClick={() => onEdit(task)}><Pencil size={17}/></button><button aria-label={`Eliminar ${task.title}`} title="Eliminar" type="button" onClick={() => onDelete(task)}><Trash2 size={17}/></button></div>
  </article>;
}
function EmptyState({ filtered, onNew }) {
  return <div className="empty-state"><span className="empty-illustration"><FolderOpen size={38}/></span><h3>{filtered ? 'No encontramos resultados' : 'Aquí comienzan tus próximos logros'}</h3><p>{filtered ? 'Prueba con otro término o ajusta los filtros.' : 'Todavía no has registrado actividades. Crea la primera y empieza a organizar tu semestre.'}</p>{!filtered && <button className="btn primary" type="button" onClick={onNew}><Plus size={17}/> Crear actividad</button>}</div>;
}
function Dashboard({ tasks, user, onNew, onPage, onDetail, onEdit, onDelete }) {
  const now = new Date();
  const complete = tasks.filter(t => t.status === 'completada').length;
  const pending = tasks.filter(t => t.status === 'pendiente').length;
  const doing = tasks.filter(t => t.status === 'en_progreso').length;
  const overdue = tasks.filter(t => t.status !== 'completada' && t.dueDate && daysLeft(t.dueDate) < 0).length;
  const percentage = tasks.length ? Math.round(complete * 100 / tasks.length) : 0;
  const upcoming = tasks.filter(t => t.status !== 'completada').sort((a,b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999')).slice(0, 4);
  const recent = [...tasks].sort((a,b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 5);
  const day = new Intl.DateTimeFormat('es-SV', { weekday: 'long', day: 'numeric', month: 'long' }).format(now);
  return <div className="page-content">
    <div className="page-heading"><div><span className="eyebrow">TU ESPACIO ACADÉMICO</span><h1>Hola, {user.name.split(' ')[0]} <span className="wave">✦</span></h1><p>Este es tu resumen del {day}. ¡Sigue avanzando!</p></div><div className="date-chip"><CalendarDays size={17}/>{new Intl.DateTimeFormat('es-SV', {day:'2-digit',month:'short',year:'numeric'}).format(now)}</div></div>
    <section className="hero-banner"><div className="hero-copy"><span><Sparkles size={15}/> CADA AVANCE CUENTA</span><h2>Haz que cada día<br/>valga la pena.</h2><p>Organiza tus pendientes, establece prioridades y enfócate en lo que importa.</p><button className="hero-button" onClick={onNew} type="button">Agregar actividad <ArrowUpRight size={17}/></button></div><div className="hero-art" aria-hidden="true"><span className="hero-orbit orbit-one"/><span className="hero-orbit orbit-two"/><div className="hero-ticket ticket-back"><div/><div/><div/></div><div className="hero-ticket ticket-front"><span className="ticket-icon"><Check size={22}/></span><div className="ticket-lines"><i/><i/><i/></div><span className="ticket-star">✦</span></div><span className="hero-circle circle-a"/><span className="hero-circle circle-b"/></div></section>
    <div className="stats-grid"><StatCard label="Total de actividades" value={tasks.length} icon={BookOpen} tint="violet" note="Registradas en tu espacio"/><StatCard label="Pendientes" value={pending} icon={Clock3} tint="orange" note="Por comenzar"/><StatCard label="En progreso" value={doing} icon={Activity} tint="sky" note="En las que estás trabajando"/><StatCard label="Completadas" value={complete} icon={CheckCircle2} tint="mint" note="¡Buen trabajo!"/></div>
    <div className="dashboard-panels"><section className="panel recent-panel"><div className="panel-heading"><div><h3>Actividad reciente</h3><p>Accede rápidamente a tus tareas.</p></div><button className="panel-link" type="button" onClick={() => onPage('tasks')}>Ver todas <ArrowRight size={16}/></button></div>{recent.length ? <div className="recent-list">{recent.map(t => <TaskRow key={t.id} task={t} onDetail={onDetail} onEdit={onEdit} onDelete={onDelete} compact/>)}</div> : <EmptyState onNew={onNew}/>}</section>
    <section className="panel progress-panel"><div className="panel-heading"><div><h3>Tu progreso</h3><p>Así va tu semestre.</p></div><span className="panel-trophy">✦</span></div><div className="progress-circle" style={{'--progress':`${percentage}%`}}><div><strong>{percentage}%</strong><span>Completado</span></div></div><div className="progress-legend"><span><i className="legend-done"/> Completadas <b>{complete}</b></span><span><i className="legend-doing"/> En progreso <b>{doing}</b></span><span><i className="legend-pending"/> Pendientes <b>{pending}</b></span></div>{overdue > 0 && <div className="overdue-note"><AlertCircle size={17}/> {overdue} {overdue === 1 ? 'actividad vencida' : 'actividades vencidas'} por revisar.</div>}</section></div>
    <section className="panel upcoming-panel"><div className="panel-heading"><div><h3>Próximas entregas</h3><p>Mantén tus fechas importantes a la vista.</p></div><button className="panel-link" onClick={() => onPage('calendar')} type="button">Ir al calendario <ArrowRight size={16}/></button></div>{upcoming.length ? <div className="upcoming-cards">{upcoming.map(t => <button type="button" key={t.id} className="upcoming-item" onClick={() => onDetail(t)}><span className="upcoming-calendar"><CalendarDays size={20}/></span><span><b>{t.title}</b><small>{t.course}</small></span><span className={daysLeft(t.dueDate) < 0 ? 'upcoming-bad' : ''}>{dueLabel(t.dueDate)}</span><ChevronRight size={17}/></button>)}</div> : <p className="quiet-empty">No tienes entregas pendientes por ahora.</p>}</section>
  </div>;
}
function TasksPage({ tasks, onNew, onDetail, onEdit, onDelete }) {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('todos');
  const [priority, setPriority] = useState('todas');
  const [sort, setSort] = useState('recientes');
  const filtered = useMemo(() => {
    const text = search.toLocaleLowerCase('es').trim();
    const rows = tasks.filter(task => (status === 'todos' || task.status === status) && (priority === 'todas' || task.priority === priority) && (!text || `${task.title} ${task.course} ${task.description}`.toLocaleLowerCase('es').includes(text)));
    rows.sort((a,b) => {
      if (sort === 'fecha') return (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99');
      if (sort === 'prioridad') return ({alta:0,media:1,baja:2}[a.priority] - {alta:0,media:1,baja:2}[b.priority]);
      return new Date(b.updatedAt) - new Date(a.updatedAt);
    });
    return rows;
  }, [tasks, status, priority, search, sort]);
  return <div className="page-content"><div className="page-heading"><div><span className="eyebrow">ORGANIZA TU DÍA</span><h1>Mis actividades</h1><p>Administra tus tareas, fechas de entrega y prioridades.</p></div><button type="button" className="btn primary heading-add" onClick={onNew}><Plus size={18}/> Nueva actividad</button></div>
    <div className="panel tasks-panel"><div className="panel-heading task-panel-heading"><div><h3>Todas las actividades <span className="counter">{tasks.length}</span></h3><p>Encuentra rápidamente lo que necesitas.</p></div></div><div className="task-toolbar"><div className="search-field"><Search size={18}/><input aria-label="Buscar actividades" placeholder="Buscar por título o asignatura..." value={search} onChange={e => setSearch(e.target.value)}/></div><select aria-label="Filtrar por estado" value={status} onChange={e => setStatus(e.target.value)}><option value="todos">Todos los estados</option><option value="pendiente">Pendientes</option><option value="en_progreso">En progreso</option><option value="completada">Completadas</option></select><select aria-label="Filtrar por prioridad" value={priority} onChange={e => setPriority(e.target.value)}><option value="todas">Todas las prioridades</option><option value="alta">Alta prioridad</option><option value="media">Media prioridad</option><option value="baja">Baja prioridad</option></select><select aria-label="Ordenar" value={sort} onChange={e => setSort(e.target.value)}><option value="recientes">Más recientes</option><option value="fecha">Fecha más próxima</option><option value="prioridad">Prioridad</option></select></div>
    <div className="task-list-head"><span>ACTIVIDAD</span><span>PRIORIDAD / ESTADO / FECHA</span><span>ACCIONES</span></div>
    {filtered.length ? <div className="task-list">{filtered.map(task => <TaskRow key={task.id} task={task} onDetail={onDetail} onEdit={onEdit} onDelete={onDelete}/>)}</div> : <EmptyState filtered={tasks.length > 0} onNew={onNew}/>}<div className="task-list-footer">Mostrando {filtered.length} de {tasks.length} actividades</div></div>
  </div>;
}
function CalendarPage({ tasks, onDetail, onNew }) {
  const now = new Date();
  const [month, setMonth] = useState(new Date(now.getFullYear(), now.getMonth(), 1));
  const [selected, setSelected] = useState(dateKey(now));
  const offset = (month.getDay() + 6) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cellDates = Array.from({length: Math.ceil((offset + days) / 7) * 7}, (_,i) => new Date(month.getFullYear(), month.getMonth(), i - offset + 1));
  const byDay = useMemo(() => tasks.reduce((all,task) => { if(task.dueDate) (all[task.dueDate] ??= []).push(task); return all; }, {}), [tasks]);
  const selectedTasks = byDay[selected] || [];
  function move(n) { setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1)); }
  return <div className="page-content"><div className="page-heading"><div><span className="eyebrow">PLANIFICA CON TIEMPO</span><h1>Mi calendario</h1><p>Visualiza tus entregas y organiza tus próximas semanas.</p></div><button className="btn primary heading-add" type="button" onClick={onNew}><Plus size={18}/> Nueva actividad</button></div>
    <div className="calendar-layout"><section className="panel calendar-panel"><div className="calendar-head"><div><span className="eyebrow">CALENDARIO DE ENTREGAS</span><h3>{LONG_MONTHS[month.getMonth()]} <span>{month.getFullYear()}</span></h3></div><div className="calendar-controls"><button type="button" onClick={() => { setMonth(new Date(now.getFullYear(),now.getMonth(),1));setSelected(dateKey(now)); }} className="btn outline small">Hoy</button><button type="button" title="Mes anterior" onClick={() => move(-1)}><ChevronLeft size={19}/></button><button type="button" title="Mes siguiente" onClick={() => move(1)}><ChevronRight size={19}/></button></div></div><div className="calendar-grid">{WEEKDAYS.map(day => <div key={day} className="weekday">{day}</div>)}{cellDates.map((d,i) => { const key = dateKey(d); const items = byDay[key] || []; return <button type="button" key={`${key}-${i}`} className={`calendar-cell ${d.getMonth() !== month.getMonth() ? 'other-month' : ''} ${selected === key ? 'selected' : ''} ${key === dateKey(now) ? 'today' : ''}`} onClick={() => {setSelected(key); if(d.getMonth() !== month.getMonth())setMonth(new Date(d.getFullYear(),d.getMonth(),1));}}><span>{d.getDate()}</span>{items.length > 0 && <div className="calendar-dots">{items.slice(0, 3).map(t => <i key={t.id} className={`cal-dot ${t.status}`}/>)}</div>}</button>; })}</div><div className="calendar-legend"><span><i className="cal-dot pendiente"/> Pendiente</span><span><i className="cal-dot en_progreso"/> En progreso</span><span><i className="cal-dot completada"/> Completada</span></div></section>
    <aside className="panel calendar-day-panel"><div className="day-panel-icon"><CalendarCheck2 size={24}/></div><span className="eyebrow">DÍA SELECCIONADO</span><h3>{displayDate(selected)}</h3><p>{selectedTasks.length ? `${selectedTasks.length} entrega${selectedTasks.length === 1 ? '' : 's'} programada${selectedTasks.length === 1 ? '' : 's'}` : 'Sin entregas programadas'}</p><div className="day-tasks">{selectedTasks.map(t => <button type="button" key={t.id} onClick={() => onDetail(t)}><span className={`day-task-bar ${t.priority}`}/><div><b>{t.title}</b><small>{t.course}</small></div><ChevronRight size={16}/></button>)}</div>{selectedTasks.length === 0 && <div className="day-empty"><Calendar size={38}/><span>¡Tienes el día despejado!</span></div>}</aside></div>
  </div>;
}
function TaskModal({ initial, busy, error, onClose, onSave }) {
  const [form, setForm] = useState(() => initial ? { ...EMPTY_TASK, ...initial, dueDate: initial.dueDate || '' } : { ...EMPTY_TASK });
  function update(key, value) { setForm(v => ({...v,[key]:value})); }
  function submit(e) {e.preventDefault();onSave({title:form.title,course:form.course,description:form.description,dueDate:form.dueDate || null,priority:form.priority,status:form.status});}
  return <div className="modal-backdrop" onMouseDown={e => {if(e.target === e.currentTarget && !busy) onClose();}}><div className="modal-card" role="dialog" aria-modal="true" aria-label={initial ? 'Editar actividad' : 'Nueva actividad'}><div className="modal-top"><span className="modal-icon"><BookOpen size={22}/></span><button className="icon-button" aria-label="Cerrar" type="button" onClick={onClose} disabled={busy}><X size={21}/></button></div><h2>{initial ? 'Editar actividad' : 'Nueva actividad'}</h2><p className="modal-sub">{initial ? 'Actualiza la información y guarda los cambios.' : 'Agrega una tarea para mantener tu semestre en orden.'}</p><form onSubmit={submit} className="task-form"><div className="field-stack"><label htmlFor="task-title">Título de la actividad <span>*</span></label><input id="task-title" autoFocus maxLength={100} minLength={3} required placeholder="Ej. Entregar proyecto final" value={form.title} onChange={e => update('title', e.target.value)}/></div><div className="field-stack"><label htmlFor="task-course">Asignatura <span>*</span></label><input id="task-course" maxLength={70} minLength={2} required placeholder="Ej. Desarrollo Multiplataforma" value={form.course} onChange={e => update('course', e.target.value)}/></div><div className="field-stack"><label htmlFor="task-description">Descripción (opcional)</label><textarea id="task-description" rows={3} maxLength={1000} placeholder="¿Qué necesitas hacer para completar esta actividad?" value={form.description} onChange={e => update('description', e.target.value)}/></div><div className="form-pair"><div className="field-stack"><label htmlFor="task-date">Fecha de entrega</label><input id="task-date" type="date" value={form.dueDate} onChange={e => update('dueDate',e.target.value)}/></div><div className="field-stack"><label htmlFor="task-priority">Prioridad</label><select id="task-priority" value={form.priority} onChange={e => update('priority',e.target.value)}><option value="baja">Baja</option><option value="media">Media</option><option value="alta">Alta</option></select></div></div><div className="field-stack"><label htmlFor="task-status">Estado</label><select id="task-status" value={form.status} onChange={e => update('status',e.target.value)}><option value="pendiente">Pendiente</option><option value="en_progreso">En progreso</option><option value="completada">Completada</option></select></div>{error && <div className="form-error"><AlertCircle size={17}/>{error}</div>}<div className="modal-actions"><button type="button" className="btn outline" onClick={onClose} disabled={busy}>Cancelar</button><button type="submit" className="btn primary" disabled={busy}>{busy ? <Loader2 size={17} className="spin"/> : <Check size={18}/>} {initial ? 'Guardar cambios' : 'Crear actividad'}</button></div></form></div></div>;
}
function TaskDetail({ task, onClose, onEdit, onDelete }) {
  return <div className="modal-backdrop" onMouseDown={e => {if(e.target === e.currentTarget)onClose();}}><div className="modal-card detail-card" role="dialog" aria-modal="true" aria-label="Detalle de actividad"><div className="modal-top"><span className="modal-icon"><BookOpen size={22}/></span><button className="icon-button" type="button" aria-label="Cerrar" onClick={onClose}><X size={21}/></button></div><div className="detail-pills"><Pill value={task.status}/><Pill variant="priority" value={task.priority}/></div><h2>{task.title}</h2><p className="modal-sub">Registrada en tu espacio académico.</p><div className="detail-info"><div><BookOpen size={19}/><span><small>Asignatura</small><b>{task.course}</b></span></div><div><CalendarDays size={19}/><span><small>Fecha de entrega</small><b>{task.dueDate ? displayDate(task.dueDate) : 'Sin fecha asignada'}</b></span></div><div><Clock3 size={19}/><span><small>Última modificación</small><b>{new Intl.DateTimeFormat('es-SV',{day:'numeric',month:'long',year:'numeric'}).format(new Date(task.updatedAt))}</b></span></div></div><div className="detail-description"><strong>Descripción</strong><p>{task.description || 'No se ha añadido una descripción.'}</p></div><div className="modal-actions"><button type="button" className="btn danger-ghost" onClick={() => onDelete(task)}><Trash2 size={17}/> Eliminar</button><button type="button" className="btn primary" onClick={() => onEdit(task)}><Pencil size={17}/> Editar actividad</button></div></div></div>;
}
function DeleteDialog({ task, busy, onCancel, onConfirm }) {
  return <div className="modal-backdrop confirm-layer"><div className="confirm-card" role="alertdialog" aria-modal="true" aria-label="Eliminar actividad"><span className="confirm-icon"><Trash2 size={26}/></span><h2>¿Eliminar esta actividad?</h2><p>Se eliminará <strong>{task.title}</strong> de forma permanente. Esta acción no se puede deshacer.</p><div className="modal-actions"><button className="btn outline" onClick={onCancel} disabled={busy}>Cancelar</button><button className="btn danger" onClick={onConfirm} disabled={busy}>{busy ? <Loader2 className="spin" size={17}/> : <Trash2 size={17}/>} Eliminar</button></div></div></div>;
}
export default function App() {
  const [serverReady, setServerReady] = useState(hasServer());
  const [configuring, setConfiguring] = useState(false);
  const [tokenState, setTokenState] = useState(getToken());
  const [user, setUser] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(Boolean(getToken()));
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [page, setPage] = useState('dashboard');
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [detail, setDetail] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formBusy, setFormBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [toast, setToast] = useState(null);
  const notice = useCallback((message, type = 'success') => setToast({ message, type, id: Date.now() }), []);

  useEffect(() => {
    if (!serverReady || !tokenState) { setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    Promise.all([request('/auth/me', {token:tokenState}), request('/tasks', {token:tokenState})])
      .then(([auth, taskData]) => { if(!cancelled){setUser(auth.user);setTasks(taskData.tasks);} })
      .catch(err => { if(cancelled)return; if(err.status === 401){setToken(null);setTokenState(null);setAuthError('Tu sesión expiró. Inicia sesión nuevamente.');}else{setAuthError(err.message);setToken(null);setTokenState(null);} })
      .finally(() => { if(!cancelled)setLoading(false); });
    return () => { cancelled = true; };
  }, [serverReady, tokenState]);

  async function auth(mode, data) {
    setAuthBusy(true);setAuthError('');
    try {
      const result = await request(mode === 'register' ? '/auth/register' : '/auth/login', {method:'POST',body:data,token:null});
      setToken(result.token);
      setUser(result.user);
      setTasks([]);
      setTokenState(result.token);
      setPage('dashboard');
      notice(mode === 'register' ? '¡Tu cuenta fue creada! Bienvenido a TaskFlow.' : '¡Bienvenido de nuevo!');
    } catch(err) {setAuthError(err.message);} finally {setAuthBusy(false);}
  }
  function logout() {setToken(null);setTokenState(null);setUser(null);setTasks([]);setDetail(null);setPage('dashboard');setAuthError('');}
  function openNew() {setEditing(null);setDetail(null);setFormError('');setFormOpen(true);}
  function openEdit(task) {setEditing(task);setDetail(null);setFormError('');setFormOpen(true);}
  function openDelete(task) {setDetail(null);setDeleting(task);}
  async function saveTask(value) {
    setFormBusy(true);setFormError('');
    try {
      const data = await request(editing ? `/tasks/${editing.id}` : '/tasks', {method:editing ? 'PUT' : 'POST',body:value});
      setTasks(old => editing ? old.map(t => t.id === editing.id ? data.task : t) : [data.task, ...old]);
      setFormOpen(false);setEditing(null);
      notice(editing ? 'Los cambios fueron guardados correctamente.' : 'Actividad creada correctamente.');
    } catch(err) {setFormError(err.message);} finally {setFormBusy(false);}
  }
  async function deleteTask() {
    if(!deleting)return;
    setFormBusy(true);
    try {await request(`/tasks/${deleting.id}`,{method:'DELETE'});setTasks(old => old.filter(t => t.id !== deleting.id));setDeleting(null);notice('Actividad eliminada correctamente.');}
    catch(err){notice(err.message,'error');}finally{setFormBusy(false);}
  }
  function updateServer() {setToken(null);setTokenState(null);setUser(null);setServerReady(hasServer());setConfiguring(false);notice('Conexión configurada correctamente.');}
  const resetConfig = () => setConfiguring(true);
  if (configuring || !serverReady) return <><ServerSetup current={getServer()} onSaved={updateServer} onCancel={serverReady ? () => setConfiguring(false) : null}/><Toast toast={toast} onClose={() => setToast(null)}/></>;
  if (loading) return <div className="loading-screen"><Logo/><Spinner label="Preparando tu espacio..."/></div>;
  if (!user) return <><AuthScreen onAuth={auth} busy={authBusy} error={authError} onServer={resetConfig}/><Toast toast={toast} onClose={() => setToast(null)}/></>;
  return <div className="app-shell"><Sidebar user={user} page={page} setPage={setPage} logout={logout} open={menuOpen} close={() => setMenuOpen(false)}/><div className="app-main"><Header page={page} user={user} onNew={openNew} menu={() => setMenuOpen(true)} onServer={resetConfig}/>{page === 'dashboard' ? <Dashboard tasks={tasks} user={user} onNew={openNew} onPage={setPage} onDetail={setDetail} onEdit={openEdit} onDelete={openDelete}/> : page === 'tasks' ? <TasksPage tasks={tasks} onNew={openNew} onDetail={setDetail} onEdit={openEdit} onDelete={openDelete}/> : <CalendarPage tasks={tasks} onDetail={setDetail} onNew={openNew}/>}<footer className="app-footer"><span>TaskFlow · Laboratorio 3</span><span><span className="online-dot"/> Conectado a tu espacio académico</span></footer></div>
  {formOpen && <TaskModal key={editing?.id || 'new'} initial={editing} busy={formBusy} error={formError} onClose={() => setFormOpen(false)} onSave={saveTask}/>}
  {detail && <TaskDetail task={detail} onClose={() => setDetail(null)} onEdit={openEdit} onDelete={openDelete}/>}
  {deleting && <DeleteDialog task={deleting} busy={formBusy} onCancel={() => setDeleting(null)} onConfirm={deleteTask}/>}
  <Toast toast={toast} onClose={() => setToast(null)}/></div>;
}
