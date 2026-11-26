import { connect } from './cloud.js';
import { treatments, priceLabel, pricesFrom } from './catalog.js';

function displayPrices(snapshot) {
  const rates = pricesFrom(snapshot);
  const booking = document.getElementById('booking-form');
  for (const treatment of treatments) {
    const rate = rates.get(treatment.id);
    const label = priceLabel(treatment, rate);
    for (const node of document.querySelectorAll('[data-price="' + treatment.id + '"]')) {
      node.textContent = label;
    }
    const option = booking?.elements.treatment.querySelector('option[value="' + treatment.id + '"]');
    if (option) {
      option.dataset.rate = rate === null ? '' : String(rate);
      option.textContent = treatment.name + ' · ' + label;
    }
  }
  booking?.dispatchEvent(new Event('prices-updated'));
}

function quoteCard(review) {
  const quote = document.createElement('blockquote');
  quote.textContent = '“' + review.quote + '”';
  const credit = document.createElement('cite');
  credit.textContent = [review.guest, review.area].filter(Boolean).join(' · ');
  quote.append(credit);
  return quote;
}

async function watchUpdates() {
  const { store, db } = await connect();
  if (document.querySelector('[data-price], #booking-form')) {
    store.onSnapshot(store.collection(db, 'prices'), displayPrices, () => {
      // The packaged menu remains available for enquiries when the live menu is offline.
    });
  }
  const list = document.getElementById('customer-reviews');
  const feature = document.getElementById('featured-review');
  if (!list && !feature) return;
  const original = feature?.firstElementChild;
  const published = store.query(store.collection(db, 'reviews'), store.where('published', '==', true));
  store.onSnapshot(published, snapshot => {
    const ordered = snapshot.docs.map(doc => doc.data()).sort((a, b) =>
      (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0)
    );
    if (list) {
      list.replaceChildren(...ordered.map(quoteCard));
      list.hidden = ordered.length === 0;
    }
    if (feature) feature.replaceChildren(ordered.length ? quoteCard(ordered[0]) : original);
  }, () => {
    // The supplied guest testimonials remain visible when the review feed is unavailable.
  });
}

watchUpdates().catch(() => {
  // Public pages can also be browsed without a connection to the staff database.
});
