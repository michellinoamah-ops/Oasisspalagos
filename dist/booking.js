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
      form.elements.time.setCustomValidity('Choose a future date and time in Lagos.');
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
  });

  form.addEventListener('prices-updated', refresh);
  refresh();
  send.disabled = false;
})();
