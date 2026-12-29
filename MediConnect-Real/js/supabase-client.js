/* =========================================
   MEDICONNECT — REAL SUPABASE CLIENT & DATABASE LAYER
   100% Real PostgreSQL + Auth + Storage (Zero Demo/Mock Data)
   ========================================= */

// STEP 1: Paste your Supabase Project URL & Anon Public Key below
const SUPABASE_URL = 'https://sxxxykuuhqgkngkoefgg.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_7l7axvjmGV5syitpCSB91Q_UsWNKIN3';

const sb = (window.supabase && !SUPABASE_URL.includes('YOUR_PROJECT_ID'))
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

function requireSupabase() {
  if (!sb) {
    throw new Error('Supabase is not configured. Add your SUPABASE_URL and SUPABASE_ANON_KEY in js/supabase-client.js.');
  }
  return sb;
}

const DB = {
  isConfigured() {
    return Boolean(sb);
  },

  async getSessionProfile() {
    const client = requireSupabase();
    const { data: { session }, error } = await client.auth.getSession();
    if (error || !session) {
      if (error) console.error('Auth session error:', error.message);
      return null;
    }

    const user = session.user;
    const role = user.user_metadata?.role || 'patient';

    if (role === 'patient') {
      const { data, error: pErr } = await client.from('patients').select('*').eq('user_id', user.id).single();
      if (pErr || !data) {
        console.error('Patients table error:', pErr?.message || 'No row for user_id: ' + user.id);
        return null;
      }
      return { role: 'patient', authId: user.id, id: data.id, name: data.full_name, email: data.email, mobile: data.mobile, profile: data };
    }
    if (role === 'hospital') {
      const { data, error: hErr } = await client.from('hospitals').select('*').eq('user_id', user.id).single();
      if (hErr || !data) {
        console.error('Hospitals table error:', hErr?.message || 'No row for user_id: ' + user.id);
        return null;
      }
      return { role: 'hospital', authId: user.id, id: data.id, name: data.name, email: data.email, status: data.status, profile: data };
    }
    if (role === 'admin') {
      return { role: 'admin', authId: user.id, id: user.id, name: user.user_metadata?.full_name || 'Super Admin', email: user.email };
    }
    return null;
  },

  async generatePatientId() {
    const client = requireSupabase();
    const { count } = await client.from('patients').select('*', { count: 'exact', head: true });
    const nextNum = String((count || 0) + 1).padStart(5, '0');
    return `MED-${new Date().getFullYear()}-${nextNum}`;
  },

  async addAuditLog({ actor, role, action, targetId, details }) {
    const client = requireSupabase();
    await client.from('audit_logs').insert({
      id: 'AUD-' + Date.now(),
      actor,
      role,
      action,
      target_id: targetId,
      details
    });
  },

  async addNotification({ userId, role, title, message, link = '#' }) {
    const client = requireSupabase();
    await client.from('notifications').insert({
      id: 'NOTIF-' + Date.now(),
      target_id: userId,
      role,
      title,
      message,
      link,
      read: false
    });
  },

  async getNotifications(role, targetId) {
    const client = requireSupabase();
    let query = client.from('notifications').select('*').eq('role', role).order('created_at', { ascending: false }).limit(10);
    if (targetId && role !== 'admin') {
      query = query.eq('target_id', targetId);
    }
    const { data } = await query;
    return data || [];
  },

  async markAllNotificationsRead(role, targetId) {
    const client = requireSupabase();
    let query = client.from('notifications').update({ read: true }).eq('role', role);
    if (targetId && role !== 'admin') {
      query = query.eq('target_id', targetId);
    }
    await query;
  },

  async uploadMedicalReport(patientId, file) {
    const client = requireSupabase();
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `${patientId}/${Date.now()}_${safeName}`;
    const { data, error } = await client.storage.from('medical-reports').upload(path, file, {
      cacheControl: '3600',
      upsert: false
    });
    if (error) throw error;
    return data.path;
  },

  // 1. Patient search karega + check karega ki is hospital ke paas consent hai ya nahi
  async searchPatientWithConsent(query, hospitalId) {
    const client = requireSupabase();
    const q = query.trim();
    if (!q) return null;

    // Patient registered hai ya nahi check karo
    const { data: patient, error } = await client
      .from('patients')
      .select('id, full_name, mobile, email, blood_group')
      .or(`id.ilike.%${q}%,mobile.ilike.%${q}%,email.ilike.%${q}%`)
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error('Patient search error:', error);
      throw error;
    }
    if (!patient) return null; // Not registered

    // Consent status check karo
    const { data: consent, error: cErr } = await client
      .from('consents')
      .select('id, status')
      .eq('patient_id', patient.id)
      .eq('hospital_id', hospitalId)
      .maybeSingle();

    if (cErr) {
      console.error('Consent check error:', cErr);
      throw cErr;
    }

    return {
      patient,
      consentStatus: consent ? consent.status : 'None' // 'None' | 'Pending' | 'Approved' | 'Rejected'
    };
  },

  // 2. Hospital consent request bhejega
  async requestPatientConsent(patientId, hospitalId) {
    const client = requireSupabase();
    const { error } = await client
      .from('consents')
      .upsert(
        { patient_id: patientId, hospital_id: hospitalId, status: 'Pending' },
        { onConflict: 'patient_id,hospital_id' }
      );
    if (error) throw error;
    return true;
  },

  // 3. Patient ko apni pending consent requests dikhengi
  async getPendingConsents(patientId) {
    const client = requireSupabase();
    const { data, error } = await client
      .from('consents')
      .select('id, status, hospital_id, hospitals(name, email)')
      .eq('patient_id', patientId)
      .eq('status', 'Pending');

    if (error) throw error;
    return data || [];
  },

  // 4. Patient Approve ya Reject karega
  async respondToConsent(consentId, decision) {
    // decision = 'Approved' ya 'Rejected'
    const client = requireSupabase();
    const { error } = await client
      .from('consents')
      .update({ status: decision })
      .eq('id', consentId);

    if (error) throw error;
    return true;
  },

  async getReportSignedUrl(filePath) {
    const client = requireSupabase();
    const { data, error } = await client.storage.from('medical-reports').createSignedUrl(filePath, 300);
    if (error) throw error;
    return data.signedUrl;
  }
};
