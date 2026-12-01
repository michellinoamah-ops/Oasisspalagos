const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, 'dist');
if (!fs.existsSync(path.join(root, 'index.html'))) {
  console.error('Extract this update beside firebase.json in the Oasis project, then run it again.');
  process.exit(1);
}
for (const file of fs.readdirSync(root).filter(name => name.endsWith('.html'))) {
  const location = path.join(root, file);
  const html = fs.readFileSync(location, 'utf8');
  const oldTag = '<link rel="icon" href="assets/lotus.png">';
  const newTag = '<link rel="icon" type="image/png" sizes="64x64" href="/assets/oasis-tab.png">';
  if (html.includes(oldTag)) {
    fs.writeFileSync(location, html.replace(oldTag, newTag));
    console.log('Updated ' + file);
  } else if (!html.includes(newTag)) {
    console.warn('Check the favicon tag in ' + file);
    process.exitCode = 1;
  }
}
