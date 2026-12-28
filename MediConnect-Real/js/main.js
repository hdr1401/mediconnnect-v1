const UI = {
  initTheme() {
    const saved = localStorage.getItem('mc_theme') || 'light';
    document.documentElement.setAttribute('data-theme', saved);
  },
  toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('mc_theme', next);
  },
  toast(message, type = 'info') {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${message}</span><button style="background:none;border:none;color:#fff;cursor:pointer;font-size:1.1rem;" onclick="this.parentElement.remove()">&times;</button>`;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
  },
  openModal(id) { document.getElementById(id)?.classList.add('active'); },
  closeModal(id) { document.getElementById(id)?.classList.remove('active'); },
  maskPhone(phone = '') {
    const clean = String(phone).replace(/\D/g, '');
    return clean.length < 4 ? '••••••' : `+91 ••••••${clean.slice(-4)}`;
  },
  formatDate(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return isNaN(d) ? dateStr : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  },
  getStatusBadge(status) {
    const map = {
      'Access Granted': 'badge-success', 'Active': 'badge-success', 'Normal': 'badge-success', 'Approved': 'badge-success',
      'Upcoming': 'badge-primary',
      'Awaiting Consent': 'badge-warning', 'Pending': 'badge-warning', 'On Leave': 'badge-warning',
      'Access Denied': 'badge-danger', 'Consent Revoked': 'badge-danger', 'Suspended': 'badge-danger', 'Rejected': 'badge-danger', 'Cancelled': 'badge-danger',
      'Consent Expired': 'badge-neutral', 'Access Not Requested': 'badge-neutral'
    };
    return `<span class="badge ${map[status] || 'badge-neutral'}">${status}</span>`;
  }
};

const NAV_CONFIG = {
  patient: [
    { id: 'overview', label: 'Overview', href: 'patient-dashboard.html', icon: 'layout-dashboard' },
    { id: 'medical-history', label: 'Medical History', href: 'medical-history.html', icon: 'file-text' },
    { id: 'prescriptions', label: 'Prescriptions', href: 'prescriptions.html', icon: 'pill' },
    { id: 'lab-reports', label: 'Lab Reports', href: 'lab-reports.html', icon: 'flask-conical' },
    { id: 'appointments', label: 'Appointments', href: 'appointments.html', icon: 'calendar' },
    { id: 'consent', label: 'Consent Management', href: 'consent-management.html', icon: 'shield-check' },
    { id: 'ai-analyzer', label: 'AI Report Analyzer', href: 'ai-report-analyzer.html', icon: 'sparkles' },
    { id: 'emergency', label: 'Emergency SOS', href: 'emergency-sos.html', icon: 'phone-call' }
  ],
  hospital: [
    { id: 'overview', label: 'Overview', href: 'hospital-dashboard.html', icon: 'layout-dashboard' },
    { id: 'patient-search', label: 'Patient Search', href: 'patient-search.html', icon: 'search' },
    { id: 'add-record', label: 'Add Medical Record', href: 'add-medical-record.html', icon: 'file-plus' },
    { id: 'prescriptions', label: 'Prescriptions', href: 'hospital-prescriptions.html', icon: 'pill' },
    { id: 'doctors', label: 'Doctors Management', href: 'doctors.html', icon: 'stethoscope' },
    { id: 'staff', label: 'Staff Management', href: 'staff.html', icon: 'users' }
  ],
  admin: [
    { id: 'overview', label: 'Overview', href: 'admin-dashboard.html', icon: 'layout-dashboard' },
    { id: 'applications', label: 'Hospital Applications', href: 'hospital-applications.html', icon: 'building-2' },
    { id: 'hospitals', label: 'Registered Hospitals', href: 'manage-hospitals.html', icon: 'hospital' },
    { id: 'audit-logs', label: 'Audit Logs', href: 'audit-logs.html', icon: 'scroll-text' }
  ]
};

window.ACTIVE_SESSION = null;

async function initDashboardShell() {
  const shell = document.getElementById('app-shell');
  if (!shell) return;

  const requiredRole = shell.dataset.role;
  const activePage = shell.dataset.page;

  if (!DB.isConfigured()) {
    shell.innerHTML = `<div style="max-width:600px;margin:80px auto;padding:24px;" class="card">
      <h2 class="text-danger" style="margin-bottom:10px;">Supabase Configuration Required</h2>
      <p class="text-muted">Open <code>js/supabase-client.js</code> and paste your real <strong>SUPABASE_URL</strong> and <strong>SUPABASE_ANON_KEY</strong>, then reload this page.</p>
    </div>`;
    return;
  }

  let session = null;
  try {
    session = await DB.getSessionProfile();
  } catch (err) {
    UI.toast(err.message, 'danger');
  }

if (!session || session.role !== requiredRole) {
  alert('Redirect Reason -> Session: ' + JSON.stringify(session) + ' | Required: ' + requiredRole);
  return;
}


  if (requiredRole === 'hospital' && session.status !== 'Active') {
    await sb.auth.signOut();
    window.location.href = 'hospital-login.html';
    return;
  }

  window.ACTIVE_SESSION = session;
  const navItems = NAV_CONFIG[requiredRole] || [];
  const notifs = await DB.getNotifications(requiredRole, session.id);
  const unreadCount = notifs.filter(n => !n.read).length;

  const sidebarHTML = `
    <aside class="sidebar" id="sidebar">
      <div class="sidebar-brand">
        <a href="../index.html" class="brand-logo"><span class="brand-icon">+</span><span>MediConnect</span></a>
        <button class="btn-ghost btn-sm mobile-only" onclick="toggleSidebar()">✕</button>
      </div>
      <nav class="sidebar-nav">
        ${navItems.map(item => `<a href="${item.href}" class="nav-item ${item.id === activePage ? 'active' : ''}"><i data-lucide="${item.icon}"></i><span>${item.label}</span></a>`).join('')}
      </nav>
      <div class="sidebar-footer">
        <button class="nav-item logout-btn" onclick="logoutUser()"><i data-lucide="log-out"></i><span>Logout</span></button>
      </div>
    </aside>`;

  const topbarHTML = `
    <header class="topbar">
      <div class="topbar-left">
        <button class="btn-ghost btn-sm" onclick="toggleSidebar()" aria-label="Toggle Menu"><i data-lucide="menu"></i></button>
        <div>
          <h1 class="topbar-title">${shell.dataset.title || 'Dashboard'}</h1>
          ${session.role === 'patient' ? `<span class="badge badge-primary mono">${session.id}</span>` : ''}
        </div>
      </div>
      <div class="topbar-right">
        <button class="btn-ghost btn-sm" onclick="UI.toggleTheme()" title="Toggle Theme"><i data-lucide="sun-moon"></i></button>
        <div class="notif-wrapper">
          <button class="btn-ghost btn-sm notif-btn" onclick="toggleNotifDropdown()">
            <i data-lucide="bell"></i>
            ${unreadCount > 0 ? `<span class="notif-badge">${unreadCount}</span>` : ''}
          </button>
          <div class="notif-dropdown" id="notif-dropdown">
            <div class="notif-header"><strong>Notifications</strong><button class="btn-ghost btn-sm" onclick="markAllNotifsRead()">Mark all read</button></div>
            <div class="notif-list">
              ${notifs.length ? notifs.map(n => `<a href="${n.link}" class="notif-item ${n.read ? '' : 'unread'}"><div class="notif-title">${n.title}</div><div class="notif-msg">${n.message}</div></a>`).join('') : '<div class="notif-empty">No notifications yet.</div>'}
            </div>
          </div>
        </div>
        <div class="user-pill">
          <div class="avatar">${session.name.charAt(0).toUpperCase()}</div>
          <div class="user-meta"><span class="user-name">${session.name}</span><span class="user-role">${session.role.toUpperCase()}</span></div>
        </div>
      </div>
    </header>`;

  const mainContent = shell.innerHTML;
  shell.innerHTML = `${sidebarHTML}<div class="main-wrapper">${topbarHTML}<main class="page-content">${mainContent}</main></div>`;
  if (window.lucide) lucide.createIcons();

  // Notify page scripts that real Supabase session is ready
  window.dispatchEvent(new CustomEvent('mc:ready', { detail: session }));
}

function toggleSidebar() { document.getElementById('sidebar')?.classList.toggle('open'); }
function toggleNotifDropdown() { document.getElementById('notif-dropdown')?.classList.toggle('open'); }

async function markAllNotifsRead() {
  if (!window.ACTIVE_SESSION) return;
  await DB.markAllNotificationsRead(window.ACTIVE_SESSION.role, window.ACTIVE_SESSION.id);
  window.location.reload();
}

async function logoutUser() {
  const role = window.ACTIVE_SESSION?.role || 'patient';
  if (sb) await sb.auth.signOut();
  window.location.href = `${role}-login.html`;
}

document.addEventListener('DOMContentLoaded', () => {
  UI.initTheme();
  initDashboardShell();
  if (window.lucide) lucide.createIcons();
});
