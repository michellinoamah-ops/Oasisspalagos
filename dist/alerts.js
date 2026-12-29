const sdk = 'https://www.gstatic.com/firebasejs/11.10.0';

export function setupAlerts(app, uid) {
  const panel = document.querySelector('#alert-panel');
  const status = panel.querySelector('p');
  const enable = panel.querySelector('button');
  const list = panel.querySelector('ul');
  const name = panel.querySelector('input');
  const storageKey = 'oasis-device-' + uid;
  let active = true;
  let invoke;
  let key;
  let busy = false;
  name.value = /Android/i.test(navigator.userAgent) ? 'Android phone' :
    /iPhone|iPad/.test(navigator.userAgent) ? 'iPhone or iPad' : 'My computer';

  async function run(task) {
    if (busy || !active) return;
    busy = true;
    panel.querySelectorAll('button').forEach(button => button.disabled = true);
    try {
      await task();
    } catch (error) {
      if (active) status.textContent = error.userMessage ||
        'Could not complete this action. Check the Firebase deployment, connection and permissions.';
    } finally {
      busy = false;
      if (active) {
        panel.querySelectorAll('button').forEach(button => button.disabled = false);
        enable.disabled = !key;
      }
    }
  }

  async function refresh(message) {
    const { data } = await invoke({ action: 'list' });
    if (!active) return;
    key = data.key;
    const here = localStorage.getItem(storageKey);
    const registered = data.devices.some(device => device.id === here);
    const supported = 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;
    if (!supported) key = '';
    enable.textContent = registered ? 'Refresh this device' : 'Enable notifications';
    status.textContent = message || (registered ? 'This device is registered.' : 'Enable alerts on a trusted device.');
    if (!supported) status.textContent = 'Use a supported browser over HTTPS. On iPhone, open Oasis Staff from your Home Screen.';
    else if (!key) status.textContent = 'Add the public Web Push key in Firebase to enable alerts.';
    else if (Notification.permission === 'denied') status.textContent = 'Allow notifications in browser settings, then enable alerts here.';
    list.replaceChildren();
    for (const device of data.devices) {
      const item = document.createElement('li');
      item.style.marginBlock = '12px';
      item.append(device.label + (device.id === here ? ' (this device) ' : ' '));
      for (const action of ['test', 'remove']) {
        const button = document.createElement('button');
        button.type = 'button';
        button.style.margin = '4px';
        button.textContent = action === 'test' ? 'Send test' : 'Remove device';
        button.onclick = () => run(async () => {
          if (action === 'remove' && !confirm('Stop booking alerts on ' + device.label + '?')) return;
          const result = await invoke({ action, id: device.id });
          if (action === 'remove' && device.id === here) localStorage.removeItem(storageKey);
          await refresh(action === 'remove' ? 'Device removed.' :
            result.data.sent ? 'Test sent. Check the selected device.' : 'Registration expired. Enable alerts again.');
        });
        item.append(button);
      }
      list.append(item);
    }
  }

  enable.onclick = () => run(async () => {
    if (!name.value.trim()) {
      status.textContent = 'Enter a name for this device.';
      return;
    }
    if (await Notification.requestPermission() !== 'granted') {
      status.textContent = 'Allow notifications in your browser to receive alerts.';
      return;
    }
    status.textContent = 'Registering this device…';
    const messaging = await import(sdk + '/firebase-messaging.js');
    if (!await messaging.isSupported()) {
      status.textContent = 'This browser cannot register for push notifications.';
      return;
    }
    const registration = await navigator.serviceWorker.register('/oasis-push.js');
    await navigator.serviceWorker.ready;
    const token = await messaging.getToken(messaging.getMessaging(app), {
      vapidKey: key, serviceWorkerRegistration: registration
    });
    if (!active) return;
    const old = localStorage.getItem(storageKey);
    const { data } = await invoke({ action: 'register', token, label: name.value.trim() });
    localStorage.setItem(storageKey, data.id);
    if (old && old !== data.id) await invoke({ action: 'remove', id: old });
    await refresh('Enabled. Use Send test to check delivery.');
  });
  status.textContent = 'Checking devices…';
  run(async () => {
    const functions = await import(sdk + '/firebase-functions.js');
    if (!active) return;
    invoke = functions.httpsCallable(functions.getFunctions(app), 'oasisDevices');
    await refresh();
  });
  return () => {
    active = false;
    list.replaceChildren();
    name.value = '';
    status.textContent = '';
    enable.onclick = null;
    enable.disabled = true;
    panel.open = false;
  };
}
