const Reminders = {
  async enable() {
    if (!('Notification' in window)) {
      UI.toast('Browser Notifications are not supported in this browser.', 'warning');
      return false;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      UI.toast('Follow-up Browser Notifications enabled!', 'success');
      new Notification('MediConnect Reminders Active', {
        body: 'You will receive browser alerts for upcoming appointments & medications.'
      });
      return true;
    }
    UI.toast('Notification permission denied.', 'danger');
    return false;
  }
};
