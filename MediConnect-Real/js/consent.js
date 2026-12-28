const Consent = {
  async getLatest(hospitalId, patientId) {
    const client = requireSupabase();
    const { data } = await client
      .from('consents')
      .select('*')
      .eq('hospital_id', hospitalId)
      .eq('patient_id', patientId)
      .order('created_at', { ascending: false })
      .limit(1);
    return data && data.length ? data[0] : null;
  },

  async requestAccess({ hospitalId, hospitalName, patientId, patientName, purpose, categories, duration }) {
    const client = requireSupabase();
    const req = {
      id: 'CON-' + Date.now(),
      patient_id: patientId,
      patient_name: patientName,
      hospital_id: hospitalId,
      hospital_name: hospitalName,
      purpose,
      categories,
      duration,
      status: 'Awaiting Consent'
    };
    const { error } = await client.from('consents').insert(req);
    if (error) throw error;

    await DB.addNotification({
      userId: patientId,
      role: 'patient',
      title: 'New Hospital Access Request',
      message: `${hospitalName} requested access (${purpose}).`,
      link: 'consent-management.html'
    });

    await DB.addAuditLog({
      actor: hospitalName,
      role: 'hospital',
      action: 'CONSENT_REQUESTED',
      targetId: patientId,
      details: `Requested ${categories.join(', ')} for ${duration}`
    });
    return req;
  },

  async updateStatus(consentId, newStatus) {
    const client = requireSupabase();
    const { data: c, error } = await client
      .from('consents')
      .update({ status: newStatus })
      .eq('id', consentId)
      .select()
      .single();
    if (error) throw error;

    await DB.addNotification({
      userId: c.hospital_id,
      role: 'hospital',
      title: `Consent ${newStatus}`,
      message: `${c.patient_name} (${c.patient_id}) updated access to: ${newStatus}`,
      link: 'patient-search.html'
    });

    await DB.addAuditLog({
      actor: c.patient_name,
      role: 'patient',
      action: 'CONSENT_' + newStatus.toUpperCase().replace(/\s+/g, '_'),
      targetId: c.hospital_id,
      details: `Consent ${c.id} changed to ${newStatus}`
    });
  }
};
