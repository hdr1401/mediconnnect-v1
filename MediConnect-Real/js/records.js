const Records = {
  async getForPatient(patientId) {
    const client = requireSupabase();
    const { data, error } = await client
      .from('medical_records')
      .select('*')
      .eq('patient_id', patientId)
      .order('visit_date', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async create(recordObj) {
    const client = requireSupabase();
    const recId = 'REC-' + Date.now();
    const payload = { id: recId, ...recordObj, finalized: true, amendments: [] };
    const { error } = await client.from('medical_records').insert(payload);
    if (error) throw error;

    await DB.addNotification({
      userId: payload.patient_id,
      role: 'patient',
      title: 'New Medical Record Added',
      message: `${payload.hospital_name} (${payload.doctor_name}) added a clinical record.`,
      link: 'medical-history.html'
    });

    await DB.addAuditLog({
      actor: `${payload.doctor_name} (${payload.hospital_name})`,
      role: 'hospital',
      action: 'RECORD_CREATED',
      targetId: recId,
      details: `Finalized clinical record for ${payload.patient_id}`
    });
    return payload;
  },

  async addAmendment(recordId, doctorName, note) {
    const client = requireSupabase();
    const { data: rec } = await client.from('medical_records').select('amendments').eq('id', recordId).single();
    const updated = [...(rec?.amendments || []), { date: new Date().toISOString().split('T')[0], doctorName, note }];
    const { error } = await client.from('medical_records').update({ amendments: updated }).eq('id', recordId);
    if (error) throw error;

    await DB.addAuditLog({
      actor: doctorName,
      role: 'hospital',
      action: 'RECORD_AMENDED',
      targetId: recordId,
      details: note
    });
  }
};
