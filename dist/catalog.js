export const treatments = [
  {"id": "swedish", "name": "Swedish Massage", "rate": 45000},
  {"id": "deep-tissue", "name": "Deep Tissue Massage", "rate": 55000},
  {"id": "hot-stone", "name": "Hot Stone Massage", "rate": 60000},
  {"id": "combination", "name": "Combination Massage", "rate": 60000},
  {"id": "erotic", "name": "Erotic Massage", "rate": 70000},
  {"id": "nuru", "name": "Nuru Massage", "rate": 80000},
  {"id": "combination-nuru", "name": "Combination Nuru", "rate": 100000},
  {"id": "couple", "name": "Couple Massage", "rate": 110000},
  {"id": "kings", "name": "Kings Massage", "rate": null},
  {"id": "aromatherapy", "name": "Jet-Set Aromatherapy", "rate": null},
  {"id": "specialty-kings", "name": "Erotic / Nuru Kings Massage", "rate": null},
  {"id": "specialty-couples", "name": "Erotic / Nuru Couples Massage", "rate": null},
];

export function priceLabel(treatment, rate) {
  if (rate !== null) return '₦' + rate.toLocaleString('en-NG');
  return treatment.id === 'kings' ? '×2 · confirm base price' : 'Ask for price';
}

export function pricesFrom(snapshot) {
  const rates = new Map(treatments.map(item => [item.id, item.rate]));
  snapshot.forEach(doc => {
    const rate = doc.data().rate;
    if (rates.has(doc.id) && (rate === null || (Number.isSafeInteger(rate) && rate >= 0))) {
      rates.set(doc.id, rate);
    }
  });
  return rates;
}
