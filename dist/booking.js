// This page works with Live Server, static hosting, and a WhatsApp hand-off.

(() => {

  const form = document.querySelector('#booking-form');

  const treatment = form.elements.treatment;

  const send = document.querySelector('#request-button');

  const output = document.querySelector('#booking-result');

  const area = form.elements.area;

  const branch = form.elements.branch;

  const chat = document.querySelector('#whatsapp-booking');

  const query = new URLSearchParams(window.location.search);

  const naira = new Intl.NumberFormat('en-NG');

  const money = amount => '₦' + naira.format(amount);

  let requestKey = '';

  let submitted = false;

  let sending = false;

  if ([...treatment.options].some(option => option.value === query.get('service'))) {

    treatment.value = query.get('service');

  }

  const requestedBranch = query.get('branch');

  if ([...branch.options].some(option => option.value === requestedBranch)) {

    branch.value = requestedBranch;

  }

  if (query.get('location') === 'home') {

    form.elements.location.value = 'home';

  }

  function localDate() {

    // Lagos observes UTC+1 throughout the year.

    return new Date(Date.now() + 3600000).toISOString().slice(0, 10);

  }

  const clock = form.elements.time;

  const dateInput = form.elements.date;

  const liveChoice = document.getElementById('live-staff');

  const gpsMessage = document.getElementById('gps-message');

  const stopButton = document.getElementById('stop-location');

  const liveStatus = document.getElementById('live-status');

  let pin = null;

  let gpsVersion = 0;

  let live = null;

  let token = null;

  function populateTimes() {

    const selected = clock.value;

    const date = dateInput.value;

    const today = localDate();

    dateInput.min = today;

    clock.replaceChildren(new Option(date ? 'Choose a start time' : 'Choose a date first', ''));

    if (date >= today) {

      for (let minute = 8 * 60; minute <= 22 * 60; minute += 15) {

        const h = Math.floor(minute / 60);

        const m = String(minute % 60).padStart(2, '0');

        const value = String(h).padStart(2, '0') + ':' + m;

        if (Date.parse(date + 'T' + value + ':00+01:00') <= Date.now()) continue;

        clock.add(new Option((h % 12 || 12) + ':' + m + (h < 12 ? ' AM' : ' PM'), value));

      }

    }

    clock.value = [...clock.options].some(option => option.value === selected) ? selected : '';

    document.getElementById('time-help').textContent = !date ? 'Select a date to see Lagos start times.'

      : clock.options.length === 1 ? 'No start times remain. Choose another date.'

      : 'Lagos time. The last one-hour session starts at 10:00 PM.';

  }

  dateInput.addEventListener('input', populateTimes);

  dateInput.addEventListener('change', populateTimes);

  populateTimes();

  function mapQuery() {

    return pin ? pin.latitude + ',' + pin.longitude : area.value.trim()

      ? area.value.trim() + ', Lagos, Nigeria' : '';

  }

  function showMap() {

    const query = mapQuery();

    const panel = document.getElementById('map-panel');

    panel.hidden = !query;

    const frame = document.getElementById('address-map');

    if (!query) {

      frame.removeAttribute('src');

      return;

    }

    const encoded = encodeURIComponent(query);

    frame.src = 'https://maps.google.com/maps?q=' + encoded + '&output=embed';

    document.getElementById('map-link').href = 'https://www.google.com/maps/search/?api=1&query=' + encoded;

  }

  const clearPin = () => {

    ++gpsVersion;

    pin = null;

    document.getElementById('clear-gps').hidden = true;

    gpsMessage.textContent = '';

  };

  area.addEventListener('input', () => {

    clearPin();

    document.getElementById('map-panel').hidden = true;

  });

  area.addEventListener('change', showMap);

  document.getElementById('show-map').onclick = () => {

    showMap();

    if (!mapQuery()) gpsMessage.textContent = 'Enter the street address first.';

  };

  document.getElementById('clear-gps').onclick = () => {

    clearPin();

    showMap();

    form.dispatchEvent(new Event('input'));

  };

  document.getElementById('use-gps').onclick = () => {

    if (!navigator.geolocation) {

      gpsMessage.textContent = 'GPS is unavailable. You can still use your written address.';

      return;

    }

    const version = ++gpsVersion;

    gpsMessage.textContent = 'Waiting for location permission…';

    navigator.geolocation.getCurrentPosition(position => {

      if (version !== gpsVersion || form.elements.location.value !== 'home') return;

      pin = coordinates(position);

      document.getElementById('clear-gps').hidden = false;

      gpsMessage.textContent = 'GPS pin attached. Check the map before sending.';

      showMap();

      form.dispatchEvent(new Event('input'));

    }, () => {

      if (version === gpsVersion) gpsMessage.textContent = 'GPS unavailable. Your written address can still be used.';

    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 });

  };

  function coordinates(position) {

    return { latitude: position.coords.latitude, longitude: position.coords.longitude };

  }

  function endLive() {

    const session = live;

    if (!session) return;

    live = null;

    navigator.geolocation.clearWatch(session.watch);

    clearTimeout(session.timer);

    stopButton.hidden = true;

    liveChoice.checked = false;

    liveStatus.textContent = 'Location updates stopped on this device.';

    session.cloud.writePosition(session.id, session.key, null).catch(() => {});

  }

  function startLive(cloud, id, key) {

    if (!navigator.geolocation || !liveChoice.checked) return;

    endLive();

    const session = { id, key, cloud, last: 0 };

    live = session;

    stopButton.hidden = false;

    liveStatus.textContent = 'Waiting for GPS. Keep this page open to share with staff.';

    session.watch = navigator.geolocation.watchPosition(async position => {

      if (live !== session || Date.now() - session.last < 15000) return;

      session.last = Date.now();

      try {

        await cloud.writePosition(id, key, coordinates(position));

        if (live === session) liveStatus.textContent = 'Sharing with staff. Last update: ' +

          new Date().toLocaleTimeString('en-GB', { timeZone: 'Africa/Lagos' }) + ' Lagos time.';

      } catch {

        if (live === session) liveStatus.textContent = 'Update could not be sent. Check your connection.';

      }

    }, error => {

      if (live !== session) return;

      if (error.code === 1) endLive();

      liveStatus.textContent = 'Your booking was received. GPS is unavailable or permission was declined.';

    }, { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 });

    session.timer = setTimeout(endLive, 30 * 60000);

  }

  stopButton.onclick = endLive;

  window.addEventListener('pagehide', endLive);

  if (!navigator.geolocation) {

    liveChoice.disabled = true;

    liveChoice.parentElement.title = 'Use HTTPS and a browser with location support.';

  }

  liveChoice.onchange = () => { if (!liveChoice.checked) endLive(); };

  form.querySelectorAll('[name="location"]').forEach(radio => radio.addEventListener('change', () => {

    if (form.elements.location.value !== 'home') {

      endLive();

      clearPin();

      liveChoice.checked = false;

      document.getElementById('map-panel').hidden = true;

    }

  }));

  function selection() {

    const option = treatment.selectedOptions[0];

    const rate = option.dataset.rate ? Number(option.dataset.rate) : null;

    const home = form.elements.location.value === 'home';

    const fee = home ? 10000 : 0;

    return {

      name: option.dataset.name || '',

      rate, home, fee,

      total: rate === null ? null : rate + fee

    };

  }

  function details() {

    const current = selection();

    return {

      name: form.elements.name.value.trim(),

      phone: form.elements.phone.value.trim(),

      service: current.name,

      location: current.home ? 'home' : 'studio',

      area: current.home ? area.value.trim() : (branch.value ? branch.selectedOptions[0].textContent : ''),

      date: form.elements.date.value,

      time: form.elements.time.value,

      pin: current.home ? pin : null,

      liveKey: current.home && liveChoice.checked && navigator.geolocation ? (token ||= makeReference()) : null,

      notes: form.elements.notes.value.trim(),

      estimate: current.total

    };

  }

  function refresh() {

    const chosen = selection();

    area.required = chosen.home;

    area.disabled = !chosen.home;

    branch.disabled = chosen.home;

    branch.required = !chosen.home;

    document.querySelector('#branch-wrap').hidden = chosen.home;

    document.querySelector('#summary-location').textContent = chosen.home

      ? 'Home service' : (branch.value ? branch.selectedOptions[0].textContent : 'Choose a spa branch.');

    document.querySelector('#area-wrap').hidden = !chosen.home;

    document.querySelector('#summary-name').textContent =

      chosen.name || 'Choose a treatment to see its price.';

    document.querySelector('#summary-base').textContent = chosen.rate === null

      ? (chosen.name ? 'By enquiry' : '—') : money(chosen.rate);

    document.querySelector('#summary-fee').textContent = money(chosen.fee);

    document.querySelector('#summary-total').textContent = chosen.total === null

      ? (chosen.name ? 'To confirm' : '—') : money(chosen.total);

    const compactTotal = document.querySelector('#mobile-estimate');

    compactTotal.textContent = chosen.name

      ? 'Estimated total: ' + (chosen.total === null ? 'To confirm' : money(chosen.total))

      : '';

    form.elements.date.min = localDate();

    for (const field of [form.elements.name, form.elements.phone, area, form.elements.time]) {

      field.setCustomValidity('');

    }

  }

  function validate() {

    refresh();

    const data = details();

    if (!data.name) form.elements.name.setCustomValidity('Enter your name.');

    const digits = data.phone.replace(/\D/g, '');

    if (!/^[+\d\s()-]+$/.test(data.phone) || digits.length < 7 || digits.length > 15) {

      form.elements.phone.setCustomValidity('Enter a phone number including your area or country code.');

    }

    if (data.location === 'home' && !data.area) {

      area.setCustomValidity('Enter the Lagos area for your home visit.');

    }

    if (data.date && data.time && Date.parse(data.date + 'T' + data.time + ':00+01:00') <= Date.now()) {

      populateTimes();

      clock.setCustomValidity('This time has passed. Choose another Lagos start time.');

    }

    return form.reportValidity();

  }

  chat.addEventListener('click', event => {

    if (!validate()) {

      event.preventDefault();

      return;

    }

    const data = details();

    const where = data.location === 'home'

      ? 'Home service in ' + data.area + ' (+₦10,000)' : 'Onsite at ' + data.area;

    const message = [

      'Hello Oasis Spa, I would like to request a session.',

      'Treatment: ' + data.service,

      'Location: ' + where,

      data.location === 'home' ? 'Map: https://www.google.com/maps/search/?api=1&query=' +

        encodeURIComponent(mapQuery()) : '',

      'Preferred time: ' + data.date + ' at ' + data.time + ' (Lagos)',

      'Estimated total: ' + (data.estimate === null ? 'Please confirm the price' : money(data.estimate)),

      'Name: ' + data.name,

      'Phone: ' + data.phone,

      data.notes ? 'Notes: ' + data.notes : '',

      requestKey ? 'Request reference: ' + requestKey : ''

    ].filter(Boolean).join('\n');

    chat.href = 'https://wa.me/2348024176808?text=' + encodeURIComponent(message);

  });

  function makeReference() {

    if (globalThis.crypto?.randomUUID) return crypto.randomUUID();

    const bytes = new Uint8Array(16);

    crypto.getRandomValues(bytes);

    bytes[6] = (bytes[6] & 15) | 64;

    bytes[8] = (bytes[8] & 63) | 128;

    const hex = Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('');

    return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');

  }

  form.addEventListener('input', () => {

    requestKey = '';

    token = null;

    submitted = false;

    send.disabled = sending;

    send.textContent = 'Send booking request';

    output.textContent = '';

    refresh();

  });

  form.addEventListener('submit', async event => {

    event.preventDefault();

    if (sending || submitted || !validate()) return;

    const data = details();

    requestKey ||= makeReference();

    const reference = requestKey;

    sending = true;

    send.disabled = true;

    for (const group of form.querySelectorAll('fieldset')) group.disabled = true;

    send.textContent = 'Sending…';

    output.textContent = '';

    let timer;

    try {

      const write = import('./cloud.js').then(cloud => cloud.submitBooking(data, reference));

      const timeout = new Promise((_, reject) => {

        timer = setTimeout(() => reject(new Error('timeout')), 12000);

      });

      await Promise.race([write, timeout]);

      submitted = true;

      output.textContent = 'Request received. Oasis Spa will contact you to confirm availability.';

    } catch {

      output.textContent = 'We could not verify delivery of this request. Use the WhatsApp option or call 08024176808 to confirm directly.';

    } finally {

      clearTimeout(timer);

      sending = false;

      for (const group of form.querySelectorAll('fieldset')) group.disabled = false;

      send.disabled = submitted;

      send.textContent = submitted ? 'Request received' : 'Send booking request';

    }

    if (!submitted) return;

    const local = ['localhost', '127.0.0.1', ''].includes(location.hostname);

    const destination = local ? 'thank-you.html' : '/thank-you';

    let finished = false;

    function showReceipt() {

      if (finished) return;

      finished = true;

      if (!data.liveKey) {

        location.replace(destination);

        return;

      }

      // Keep the GPS watcher in this document while showing the receipt.

      const receipt = document.querySelector('#receipt').content.cloneNode(true);

      const controls = receipt.querySelector('#sharing-controls');

      controls.append(liveStatus, stopButton);

      stopButton.style.cssText = 'background:white;color:#242719;padding:12px;border-radius:12px';

      liveStatus.style.color = 'white';

      document.querySelector('main').replaceWith(receipt);

      document.title = 'Thank you | Oasis Spa Lagos';

      history.replaceState(null, '', destination);

      document.querySelector('main h1').focus();

      window.scrollTo(0, 0);

    }

    if (data.liveKey) {

      import('./cloud.js').then(cloud => startLive(cloud, reference, data.liveKey))

        .catch(() => { liveStatus.textContent = 'Location sharing could not start. Please call the spa.'; });

    }

    // Continue even when a browser blocks Google Tag Manager.

    setTimeout(showReceipt, 1200);

    window.dataLayer = window.dataLayer || [];

    window.dataLayer.push({

      event: 'booking_success',

      eventCallback: showReceipt,

      eventTimeout: 1000

    });

  });

  form.addEventListener('prices-updated', refresh);

  refresh();

  send.disabled = false;

})();




