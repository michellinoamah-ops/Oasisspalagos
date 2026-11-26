// The public Firebase web configuration identifies the project.
// Staff authorization is enforced by firestore.rules.
const config = {
  apiKey: "AIzaSyBEvsULP2ClGdic7pQmH6YnsaWsW8MqJWU",
  authDomain: "theoasisplacelagos.firebaseapp.com",
  projectId: "theoasisplacelagos",
  storageBucket: "theoasisplacelagos.firebasestorage.app",
  messagingSenderId: "378383878024",
  appId: "1:378383878024:web:fd9b98c278951750771c3d"
};

const sdk = "https://www.gstatic.com/firebasejs/11.10.0";
let connection;

export function connect() {
  if (!connection) {
    connection = Promise.all([
      import(sdk + "/firebase-app.js"),
      import(sdk + "/firebase-firestore.js")
    ]).then(([application, store]) => {
      const app = application.initializeApp(config);
      return { app, store, db: store.getFirestore(app) };
    }).catch(error => {
      connection = undefined;
      throw error;
    });
  }
  return connection;
}

export async function staffConnection() {
  const [context, accounts] = await Promise.all([
    connect(),
    import(sdk + "/firebase-auth.js")
  ]);
  return { ...context, accounts, auth: accounts.getAuth(context.app) };
}

export async function submitBooking(details, requestId = crypto.randomUUID()) {
  if (!/^[a-z0-9-]{20,64}$/i.test(requestId)) {
    throw new Error("Invalid booking reference.");
  }
  const { store, db } = await connect();
  const record = {
    name: details.name.trim(),
    phone: details.phone.trim(),
    service: details.service,
    location: details.location,
    area: (details.area || "").trim(),
    date: details.date,
    time: details.time,
    notes: (details.notes || "").trim(),
    estimate: details.estimate ?? null,
    status: "New",
    createdAt: store.serverTimestamp()
  };
  await store.setDoc(store.doc(db, "bookings", requestId), record);
  return requestId;
}
