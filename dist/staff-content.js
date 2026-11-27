import { treatments, pricesFrom } from './catalog.js';

import { deleteControl } from './cloud.js';

const priceForm = document.getElementById('price-editor');

const reviewForm = document.getElementById('review-editor');

const priceButton = priceForm.querySelector('button');

const reviewButton = reviewForm.querySelector('button[type="submit"]');

const list = document.getElementById('review-list');

const selector = priceForm.elements.service;

let session;

let rates;

let reviewRef;

let creating;

let dirtyPrice = false;

for (const treatment of treatments) {

  selector.add(new Option(treatment.name, treatment.id));

}

function reflectPrice() {

  const value = rates?.get(selector.value);

  priceForm.elements.rate.value = value ?? '';

  dirtyPrice = false;

}

selector.addEventListener('change', reflectPrice);

priceForm.elements.rate.addEventListener('input', () => { dirtyPrice = true; });

priceForm.addEventListener('submit', async event => {

  event.preventDefault();

  const current = session;

  if (!current || !rates) return;

  const { db, store, report } = current;

  const id = selector.value;

  const amount = priceForm.elements.rate.value;

  const rate = amount === '' ? null : Number(amount);

  priceButton.disabled = true;

  try {

    await store.setDoc(store.doc(db, 'prices', id), { rate, updatedAt: store.serverTimestamp() });

    if (session === current) {

      if (selector.value === id && priceForm.elements.rate.value === amount) dirtyPrice = false;

      report('Price saved for ' + treatments.find(treatment => treatment.id === id).name + '.');

    }

  } catch {

    if (session === current) report('Could not save this price. Check your connection and staff permissions.');

  } finally {

    if (session === current) priceButton.disabled = false;

  }

});

function editReview(doc) {

  if (!session) return;

  reviewForm.reset();

  reviewRef = doc?.ref || session.store.doc(session.store.collection(session.db, 'reviews'));

  creating = !doc;

  const data = doc?.data() || {};

  for (const key of ['guest', 'area', 'quote']) reviewForm.elements[key].value = data[key] || '';

  reviewForm.elements.visibility.value = data.published ? 'published' : 'draft';

  document.getElementById('review-heading').textContent = doc ? 'Edit customer review' : 'Add customer review';

  reviewForm.hidden = false;

  reviewForm.elements.guest.focus();

}

document.getElementById('new-review').addEventListener('click', () => editReview());

document.getElementById('close-review').addEventListener('click', () => { reviewForm.hidden = true; });

reviewForm.addEventListener('submit', async event => {

  event.preventDefault();

  const current = session;

  if (!current || !reviewRef) return;

  const { store, report } = current;

  const fields = reviewForm.elements;

  const data = {

    guest: fields.guest.value.trim(),

    area: fields.area.value.trim(),

    quote: fields.quote.value.trim(),

    published: fields.visibility.value === 'published',

    updatedAt: store.serverTimestamp()

  };

  if (!data.guest || !data.quote) {

    report('Enter the customer’s display name and review text.');

    return;

  }

  const ref = reviewRef;

  reviewButton.disabled = true;

  try {

    if (creating) {

      await store.setDoc(ref, { ...data, createdAt: store.serverTimestamp() });

    } else {

      await store.updateDoc(ref, data);

    }

    if (session === current) {

      if (reviewRef === ref) reviewForm.hidden = true;

      report(data.published ? 'Customer review published.' : 'Customer review saved as a draft.');

    }

  } catch {

    if (session === current) report('The review could not be saved. Your text is still in the editor.');

  } finally {

    if (session === current) reviewButton.disabled = false;

  }

});

export function watchStaffContent(context, report) {

  const { db, store } = context;

  session = { db, store, report };

  priceButton.disabled = true;

  reviewButton.disabled = false;

  let overrides = new Set();

  const resetPrice = deleteControl('Delete saved price', 'Remove this saved price and restore the original menu rate?', async () => {

    const id = selector.value;

    dirtyPrice = false;

    await store.deleteDoc(store.doc(db, 'prices', id));

  }, report);

  resetPrice.hidden = true;

  priceForm.append(resetPrice);

  function showReset() { resetPrice.hidden = !overrides.has(selector.value); }

  selector.addEventListener('change', showReset);

  const stopPrices = store.onSnapshot(store.collection(db, 'prices'), snapshot => {

    overrides = new Set(snapshot.docs.map(doc => doc.id));

    showReset();

    rates = pricesFrom(snapshot);

    if (!dirtyPrice) reflectPrice();

    priceButton.disabled = false;

  }, () => {

    priceButton.disabled = true;

    report('Could not load current prices. Check the published database rules and your connection.');

  });

  const query = store.query(store.collection(db, 'reviews'), store.orderBy('createdAt', 'desc'));

  const stopReviews = store.onSnapshot(query, snapshot => {

    list.replaceChildren();

    if (snapshot.empty) list.textContent = 'No customer reviews added in the staff desk yet.';

    for (const doc of snapshot.docs) {

      const data = doc.data();

      const card = document.createElement('article');

      card.className = 'staff-record';

      const heading = document.createElement('h3');

      heading.textContent = data.guest + ' · ' + (data.published ? 'Published' : 'Draft');

      const quote = document.createElement('p');

      quote.textContent = data.quote;

      const edit = document.createElement('button');

      edit.textContent = 'Edit review';

      edit.addEventListener('click', () => editReview(doc));

      const remove = deleteControl('Delete review', 'Permanently delete the review from ' + data.guest + '?', async () => {

        await store.deleteDoc(doc.ref);

        if (reviewRef?.id === doc.id) reviewForm.hidden = true;

      }, report);

      card.append(heading, quote, edit, remove);

      list.append(card);

    }

  }, () => { list.textContent = 'Could not load customer reviews. Check your connection and staff permissions.'; });

  return () => {

    resetPrice.remove();

    selector.removeEventListener('change', showReset);

    stopPrices();

    stopReviews();

    session = undefined;

    rates = undefined;

    reviewRef = undefined;

    dirtyPrice = false;

    reviewForm.reset();

    priceForm.reset();

    reviewForm.hidden = true;

    list.replaceChildren();

    priceButton.disabled = true;

  };

}




