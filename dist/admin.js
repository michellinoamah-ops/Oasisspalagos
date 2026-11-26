import { staffConnection } from "./cloud.js";

import { watchStaffContent } from "./staff-content.js";

const byId = id => document.getElementById(id);
const login = byId("sign-in");
const desk = byId("desk");
const editor = byId("editor");
const statuses = ["New", "Contacted", "Confirmed", "Completed", "Cancelled"];
const unsubscribe = [];
let context;
let selectedId;
let currentSession = 0;

function report(message) {
  byId("staff-message").textContent = message;
}

function element(tag, content, className) {
  const node = document.createElement(tag);
  if (content !== undefined) node.textContent = content;
  if (className) node.className = className;
  return node;
}

function bookingCard(snapshot) {
  const booking = snapshot.data();
  const card = element("article", undefined, "staff-record");
  const place = booking.location === "home" ? "Home service · " + booking.area : "Onsite · " + (booking.area || "Victoria Island");
  const total = booking.estimate == null
    ? "Price on enquiry"
    : "Estimated ₦" + booking.estimate.toLocaleString("en-NG");

  card.append(
    element("h3", booking.name + " · " + booking.service),
    element("p", booking.date + " at " + booking.time + " (Lagos)"),
    element("p", place + " · " + total),
    element("p", "Phone: " + booking.phone)
  );
  if (booking.notes) card.append(element("p", booking.notes));
  const label = element("label", "Request status");
  const select = element("select");
  statuses.forEach(status => select.add(new Option(status, status)));
  select.value = booking.status;
  select.addEventListener("change", async () => {
    select.disabled = true;
    try {
      await context.store.updateDoc(snapshot.ref, { status: select.value });
      report("Booking status saved.");
    } catch {
      select.value = booking.status;
      report("The booking status could not be saved. Check your connection and staff access.");
    } finally {
      select.disabled = false;
    }
  });
  label.append(select);
  card.append(label);
  return card;
}

function openEditor(snapshot) {
  editor.reset();
  selectedId = snapshot?.id;
  const data = snapshot?.data();
  ["title", "summary", "body"].forEach(key => {
    editor.elements[key].value = data?.[key] || "";
  });
  editor.elements.date.value = data?.date || new Date().toLocaleDateString("en-CA", {
    timeZone: "Africa/Lagos"
  });
  editor.elements.visibility.value = data?.published ? "published" : "draft";
  byId("editor-title").textContent = data ? "Edit article" : "New article";
  editor.hidden = false;
  editor.elements.title.focus();
}

function postCard(snapshot) {
  const data = snapshot.data();
  const card = element("article", undefined, "staff-record");
  const edit = element("button", "Edit article");
  edit.addEventListener("click", () => openEditor(snapshot));
  card.append(
    element("h3", data.title),
    element("p", data.date + " · " + (data.published ? "Published" : "Draft")),
    edit
  );
  return card;
}

function watch(collectionName, order, target, buildCard, emptyMessage) {
  const { db, store } = context;
  const list = byId(target);
  list.textContent = "Loading…";
  const query = store.query(store.collection(db, collectionName), store.orderBy(order, "desc"));
  unsubscribe.push(store.onSnapshot(query, snapshot => {
    const cards = snapshot.docs.map(buildCard);
    list.replaceChildren(...(cards.length ? cards : [element("p", emptyMessage)]));
  }, () => {
    list.textContent = "Could not load this list. Check your connection and staff permissions.";
  }));
}

async function checkAccess(user) {
  const session = ++currentSession;
  unsubscribe.splice(0).forEach(stop => stop());
  desk.hidden = true;
  editor.hidden = true;
  editor.reset();
  byId("booking-list").replaceChildren();
  byId("post-list").replaceChildren();
  login.hidden = Boolean(user);
  if (!user) {
    report("");
    return;
  }
  try {
    const { store, db } = context;
    const permission = await store.getDocFromServer(store.doc(db, "admins", user.uid));
    if (session !== currentSession) return;
    if (!permission.exists() || permission.data().enabled !== true) {
      throw new Error("staff-required");
    }
    desk.hidden = false;
    report("Signed in as " + user.email);
    unsubscribe.push(watchStaffContent(context, report));
    watch("bookings", "createdAt", "booking-list", bookingCard, "No booking requests yet.");
    watch("posts", "updatedAt", "post-list", postCard, "No journal posts yet.");
  } catch {
    if (session !== currentSession) return;
    await context.accounts.signOut(context.auth);
    report("Staff access could not be verified. Check your connection and designated staff account.");
  }
}

login.addEventListener("submit", async event => {
  event.preventDefault();
  const button = login.querySelector("button");
  button.disabled = true;
  report("Checking your account…");
  try {
    const { accounts, auth } = context;
    await accounts.setPersistence(auth, accounts.browserSessionPersistence);
    await accounts.signInWithEmailAndPassword(auth, login.email.value.trim(), login.password.value);
    login.reset();
  } catch {
    report("Sign-in failed. Check your email, password and internet connection.");
  } finally {
    button.disabled = false;
  }
});

byId("logout").addEventListener("click", async () => {
  try {
    await context.accounts.signOut(context.auth);
  } catch {
    report("Sign-out failed. Try again.");
  }
});
document.querySelectorAll("[data-panel]").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll("[data-panel]").forEach(other => {
      const active = other === tab;
      byId(other.dataset.panel).hidden = !active;
      other.setAttribute("aria-pressed", String(active));
    });
  });
});
byId("new-post").addEventListener("click", () => openEditor());
byId("close-editor").addEventListener("click", () => { editor.hidden = true; });

editor.addEventListener("submit", async event => {
  event.preventDefault();
  const button = editor.querySelector("button");
  button.disabled = true;
  const { store, db } = context;
  const reference = selectedId
    ? store.doc(db, "posts", selectedId)
    : store.doc(store.collection(db, "posts"));
  selectedId = reference.id;
  const data = {
    title: editor.elements.title.value.trim(),
    summary: editor.elements.summary.value.trim(),
    body: editor.elements.body.value.trim(),
    date: editor.elements.date.value,
    published: editor.elements.visibility.value === "published",
    updatedAt: store.serverTimestamp()
  };
  try {
    await store.setDoc(reference, data);
    editor.hidden = true;
    report(data.published ? "Article published to the journal." : "Draft saved.");
  } catch {
    report("The article could not be saved. Your text is still in the editor.");
  } finally {
    button.disabled = false;
  }
});

try {
  context = await staffConnection();
  context.accounts.onAuthStateChanged(context.auth, checkAccess);
} catch {
  report("Staff sign-in could not connect. Check your internet connection, then reload this page.");
}
