# Connect the Oasis staff desk

The public site, treatment list, videos and packaged journal articles run as a static website. The staff desk, online request inbox and newly published articles use the supplied Firebase project, `theoasisplacelagos`. Booking requests are enquiries awaiting team confirmation. The website does not process payments or block appointment slots.

## One-time setup by the project owner

1. Open the Firebase console and select **theoasisplacelagos**. In **Authentication → Sign-in method**, enable **Email/Password**. In **Users**, add the staff email address and a strong password. Copy the user's UID.
2. Create the default Cloud Firestore database if one does not already exist. In **Firestore Database → Data**, create a collection named **admins**. Set the document ID to the copied UID. Add a boolean field named **enabled** with the value **true**. To revoke desk access, set **enabled** to **false** or delete the document.
3. Publish the rules in **firestore.rules** from **Firestore Database → Rules**. For a project with existing rules for other applications, merge the collection matches and helper functions into the existing ruleset before publishing. Firestore grants access when any matching allow rule succeeds. Remove broad overlapping allowances for these collections.
4. Under **Authentication → Settings → Authorized domains**, add your deployed hostname and, for local testing, `localhost` or `127.0.0.1` as appropriate.
5. Serve the site over HTTP using VS Code Live Server, or deploy the static files. Open **admin.html** and sign in using the staff account. The public configuration in **cloud.js** does not contain an administrator password.

## Check the live connection

Submit a booking request using test details. Open **Staff desk → Booking requests**, locate the request, and change its status. Only staff can read requests. If someone chats directly on WhatsApp, that conversation remains in WhatsApp.

In **Journal posts**, choose **New article**, save a draft, then edit it and select **Published**. Refresh the journal page in another browser to see the article. Switch it back to **Draft** to remove it from the public feed. Writing uses plain text with blank lines between paragraphs.

For CLI deployment from the source folder with Firebase Tools installed:

```sh
firebase login
firebase deploy --only firestore:rules --project theoasisplacelagos
```

Use the console workflow above when an existing ruleset must be merged. The packaged firebase.json can optionally deploy the dist folder to Firebase Hosting after you decide to switch hosting.

## Treatment prices and customer reviews

Publish the updated firestore.rules, including the prices and reviews collection rules, before using these panels. Existing staff UIDs continue to work. No price or review documents need to be created manually.

In Staff desk → Treatment prices, select a service, enter the one-hour rate in naira, and save. A blank rate restores enquiry pricing. The menu, homepage, booking estimate, WhatsApp draft and packaged guides pick up live price changes. Existing booking requests retain the estimate recorded at submission. The Lagos home-service charge stays at ₦10,000 per visit.

In Staff desk → Customer reviews, enter the agreed public name and the customer's words. Save as Draft to keep the review private or choose Published to display it. Edit a published review and switch it back to Draft to withdraw it. The newest published entry by creation date is featured on the homepage. The original testimonials remain on the Our spa page.
