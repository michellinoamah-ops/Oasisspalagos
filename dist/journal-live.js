import { connect } from "./cloud.js";

function node(tag, text) {
  const part = document.createElement(tag);
  part.textContent = text;
  return part;
}

function buildArticle(snapshot) {
  const post = snapshot.data();
  const article = document.createElement("article");
  article.className = "journal-entry";
  article.id = "article-" + snapshot.id;
  const date = document.createElement("time");
  date.dateTime = post.date;
  date.textContent = new Date(post.date + "T12:00:00Z").toLocaleDateString("en-GB", {
    month: "long", day: "numeric", year: "numeric"
  });
  const details = document.createElement("details");
  details.append(node("summary", "Read article"));
  post.body.split(/\n\s*\n/).forEach(paragraph => {
    details.append(node("p", paragraph));
  });
  article.append(date, node("h3", post.title), node("p", post.summary), details);
  return article;
}

async function loadLatest() {
  const container = document.getElementById("journal-live");
  if (!container) return;
  try {
    const { db, store } = await connect();
    const published = store.query(store.collection(db, "posts"), store.where("published", "==", true));
    const snapshot = await store.getDocs(published);
    const posts = snapshot.docs.sort((a, b) => b.data().date.localeCompare(a.data().date));
    if (posts.length) {
      container.replaceChildren(node("h2", "Latest from the spa"), ...posts.map(buildArticle));
    }
  } catch {
    // The packaged editorial features remain available if the live feed is offline.
  }
}

loadLatest();
