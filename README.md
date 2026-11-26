# Oasis Spa Lagos

## Open in VS Code

1. In Windows Explorer choose Extract All and extract this ZIP into a new empty folder. The project files sit directly in that folder.
2. In VS Code choose File → Open Folder and select the folder that directly contains firebase.json, firestore.rules, .gitignore and dist.
3. Install the Live Server extension if needed. Right-click dist/index.html and choose Open with Live Server.

The pages are regular HTML, CSS and JavaScript with readable line breaks. There is no installation or build command. To use Python instead of Live Server, run the following command from the project folder, then visit http://localhost:8000.

    python -m http.server 8000 --directory dist

## Website files

The dist folder contains the editable website. index.html is the home page. treatments.html lists services and prices. book.html and booking.js handle quotes, appointment requests and WhatsApp. experience.html includes all three original session videos and client feedback. visit.html contains contact details and guest questions. journal.html lists editorial guides and published staff posts. admin.html opens the staff desk for booking requests, treatment prices, customer reviews and journal posts.

Shared layout styles are in site.css. Navigation and footer markup are included in every page so visitors can navigate immediately. booking.css and admin.css style their respective pages. Keep the assets folder beside the HTML files.

## Publish the database rules on Windows

Complete the account and database steps in FIREBASE-SETUP.md. If this Firebase project already has rules for another app, merge those rules into firestore.rules first. Once signed in to the Firebase CLI, double-click deploy-rules.cmd in the extracted folder. It uses its own folder and deploys the database rules to theoasisplacelagos. Check the terminal for the deployment result.

## Connect the staff desk

Read FIREBASE-SETUP.md before taking live bookings. It covers sign-in, staff permissions, database rules and verification. The setup must be completed in the supplied Firebase project by its owner. Guests can also request an appointment on WhatsApp. Appointments require staff confirmation.

## Deploy elsewhere

For a static host, publish the contents of dist. On Vercel choose Other, leave the build command empty, and set the output directory to dist. Use the project root as the repository root. The Firebase rules and setup guide stay at the repository root.

## Media

The session films, customer messages, brand mark and treatment flyer were supplied by Oasis. The editorial hero photograph is AI-generated. The treatment room image comes from the price flyer. A guest can play each film on the Our spa page.
