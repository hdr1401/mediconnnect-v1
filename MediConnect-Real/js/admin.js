const AdminModule = {
  async updateHospitalStatus(hospitalId, status) {
    const client = requireSupabase();
    const { data: hosp, error } = await client
      .from('hospitals')
      .update({ status })
      .eq('id', hospitalId)
      .select()
      .single();
    if (error) throw error;

    await DB.addAuditLog({
      actor: window.ACTIVE_SESSION?.name || 'Super Admin',
      role: 'admin',
      action: 'HOSPITAL_' + status.toUpperCase(),
      targetId: hospitalId,
      details: `Changed ${hosp.name} status to ${status}`
    });
  }
};
