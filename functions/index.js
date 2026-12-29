const { createHash } = require('node:crypto');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { onDocumentCreated } = require('firebase-functions/v2/firestore');

initializeApp();
const db = getFirestore();
const devices = db.collection('oasisAlertDevices');
const hash = value => createHash('sha256').update(value).digest('hex');

async function send(device, id, kind) {
  const { token } = device.data();
  try {
    await getMessaging().send({
      token,
      data: { kind, alertId: id },
      webpush: { headers: { TTL: '3600', Urgency: 'high' } }
    });
  } catch (error) {
    if (['messaging/registration-token-not-registered',
         'messaging/invalid-registration-token'].includes(error.code)) {
      await device.ref.delete({ lastUpdateTime: device.updateTime });
      return false;
    }
    throw error;
  }
  return true;
}

exports.oasisDevices = onCall(async request => {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'Sign in first.');
  const staff = await db.collection('admins').doc(uid).get();
  if (staff.data()?.enabled !== true) {
    throw new HttpsError('permission-denied', 'Staff access required.');
  }
  const { action, token, label, id } = request.data || {};
  if (action === 'register') {
    if (typeof token !== 'string' || token.length < 30 || token.length > 4096 ||
        typeof label !== 'string' || !label.trim() || label.length > 50) {
      throw new HttpsError('invalid-argument', 'Check the device name and token.');
    }
    const ref = devices.doc(hash(token));
    await ref.set({ uid, token, label: label.trim(), updated: FieldValue.serverTimestamp() });
    return { id: ref.id };
  }
  if (action === 'remove' || action === 'test') {
    if (!/^[a-f0-9]{64}$/.test(id)) throw new HttpsError('invalid-argument', 'Invalid ID.');
    const ref = devices.doc(id);
    if (action === 'remove') {
      await db.runTransaction(async tx => {
        const entry = await tx.get(ref);
        if (entry.data()?.uid === uid) tx.delete(ref);
      });
      return {};
    }
    const entry = await ref.get();
    if (entry.data()?.uid !== uid) throw new HttpsError('not-found', 'Register this device.');
    return { sent: await send(entry, 'test', 'test') };
  }
  if (action !== 'list') throw new HttpsError('invalid-argument', 'Unknown action.');
  const entries = await devices.where('uid', '==', uid).get();
  const config = await db.doc('oasisSettings/alerts').get();
  return {
    key: config.data()?.publicKey || '',
    devices: entries.docs.map(doc => ({ id: doc.id, label: doc.data().label }))
  };
});

exports.oasisBookingAlert = onDocumentCreated({
  document: 'bookings/{bookingId}', retry: true, maxInstances: 5
}, async event => {
  if (!event.data || Date.now() - Date.parse(event.time) > 3600000) return;
  const id = hash(event.id);
  const admins = await db.collection('admins').where('enabled', '==', true).get();
  const tasks = [];
  for (const admin of admins.docs) {
    const address = admin.data().alertEmail;
    if (typeof address === 'string' && /^[^\s@,;]+@[^\s@,;]+$/.test(address)) {
      tasks.push(db.collection('oasisMail').doc(hash(id + address)).create({
        to: [address],
        message: {
          subject: 'Oasis Spa • New booking request',
          text: 'A new booking request has arrived. Sign in to review it at https://www.theoaisspalagos.com.ng/admin#bookings'
        }
      }).catch(error => { if (error.code !== 6) throw error; }));
    }
    tasks.push(deliverToAdmin(admin.id, id));
  }
  const results = await Promise.allSettled(tasks);
  if (results.some(result => result.status === 'rejected')) {
    throw new Error('Some alerts failed. Retrying pending deliveries.');
  }
});

async function deliverToAdmin(uid, id) {
  const entries = await devices.where('uid', '==', uid).get();
  const deliveries = await Promise.allSettled(entries.docs.map(async entry => {
    const marker = db.collection('oasisAlertReceipts').doc(hash(id + entry.id));
    if ((await marker.get()).exists) return;
    const current = await entry.ref.get();
    if (current.data()?.uid !== uid) return;
    await send(current, id, 'booking');
    await marker.set({ expiresAt: new Date(Date.now() + 86400000) });
  }));
  // Finish recording successful sends before the trigger can request a retry.
  const failure = deliveries.find(result => result.status === 'rejected');
  if (failure) throw failure.reason;
}
