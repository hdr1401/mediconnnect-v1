const Auth = {
  togglePassword(inputId, btn) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const isPass = input.type === 'password';
    input.type = isPass ? 'text' : 'password';
    btn.innerHTML = `<i data-lucide="${isPass ? 'eye-off' : 'eye'}" style="width:16px;height:16px;"></i>`;
    if (window.lucide) lucide.createIcons();
  },

  async login(email, password, expectedRole) {
    const client = requireSupabase();
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;

    const role = data.user.user_metadata?.role;
    if (role !== expectedRole) {
      await client.auth.signOut();
      throw new Error(`This account belongs to the ${role || 'other'} portal, not ${expectedRole}.`);
    }

    if (expectedRole === 'hospital') {
      const { data: hosp } = await client.from('hospitals').select('status, name').eq('user_id', data.user.id).single();
      if (!hosp) throw new Error('Hospital profile not found.');
      if (hosp.status === 'Pending') {
        await client.auth.signOut();
        throw new Error('Your hospital application is still Pending Super Admin verification.');
      }
      if (hosp.status !== 'Active') {
        await client.auth.signOut();
        throw new Error(`Access blocked: Hospital status is ${hosp.status}.`);
      }
    }

    UI.toast('Signed in successfully!', 'success');
    setTimeout(() => (window.location.href = `${expectedRole}-dashboard.html`), 350);
  },

  async registerPatient({ name, dob, gender, mobile, email, password, bloodGroup = 'Not Specified' }) {
    const client = requireSupabase();
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: { data: { role: 'patient', full_name: name } }
    });
    if (error) throw error;

    const patientId = await DB.generatePatientId();
    const age = Math.max(0, new Date().getFullYear() - new Date(dob).getFullYear());

    const { error: dbErr } = await client.from('patients').insert({
      id: patientId,
      user_id: data.user.id,
      full_name: name.trim(),
      dob,
      age,
      gender,
      mobile: mobile.trim(),
      email: email.trim(),
      blood_group: bloodGroup,
      allergies: []
    });
    if (dbErr) throw dbErr;

    await DB.addAuditLog({
      actor: name.trim(),
      role: 'patient',
      action: 'PATIENT_REGISTERED',
      targetId: patientId,
      details: 'New patient account created via Supabase Auth'
    });

    return { id: patientId, emailConfirmationRequired: !data.session };
  },

  async registerHospital({ name, regNumber, type, location, contact, email, password }) {
    const client = requireSupabase();
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: { data: { role: 'hospital', full_name: name } }
    });
    if (error) throw error;

    const hospId = 'HOSP-' + Date.now();
    const { error: dbErr } = await client.from('hospitals').insert({
      id: hospId,
      user_id: data.user.id,
      name: name.trim(),
      reg_number: regNumber.trim(),
      facility_type: type,
      location: location.trim(),
      contact: contact.trim(),
      email: email.trim(),
      status: 'Pending'
    });
    if (dbErr) throw dbErr;

    await DB.addAuditLog({
      actor: name.trim(),
      role: 'hospital',
      action: 'HOSPITAL_APPLIED',
      targetId: hospId,
      details: `Submitted registration (${regNumber}) for Admin verification`
    });

    // Sign out until Admin approves
    await client.auth.signOut();
    return { id: hospId };
  }
};
