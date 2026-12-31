# Nookmark privacy policy for Microsoft Edge

Effective December 20, 2026 · Updated December 31, 2026 · Applies to versions 2.4.3 and 2.4.4

Nookmark lets you find, open and organize Microsoft Edge bookmarks from the new tab page. It works without a Nookmark account. The publisher does not run a bookmark server, receive your bookmarks or API keys, sell user data, or use tracking pixels or advertising analytics.

## Data on your device

- Nookmark reads bookmark titles, URLs, folder paths, dates and locally cached site icons to display and search your collection. Editing, moving and deleting bookmarks changes your Edge bookmarks. You can inspect them in Edge Favorites. Edge may sync these changes, pinned URLs and preferences such as language and folder order according to your browser settings.
- Local extension storage holds layout and wallpaper choices, saved scenes, bookmark click counts, recent activity, monthly review decisions, pending suggestions and undo records. Click statistics cover links opened through Nookmark. The extension does not request your browser history or monitor other tabs. Orbit ranks individual bookmarks using up to 160 opens from the last seven days. Top 5 also uses a seven-day window. Monthly review uses cumulative counts and recent click times. Move history, which includes URLs and titles, is available for 30 days. Expired entries are pruned during subsequent processing.
- Pasted or dropped content is processed locally for tool suggestions. Image tools run on your device. Nookmark does not monitor the clipboard in the background.

## When information leaves your device

Opening a link visits its destination. Submitting a web search sends the query to the selected search engine. If you confirm a sharing action in Orbit, the chosen site may receive the text or link as part of the URL, which may also appear in browser history. Check the destination and avoid sending confidential information.

**AI organization is optional and off by default.** You choose the model endpoint and authorize access to that host. The endpoint, model name and API key are stored in local extension storage, outside Edge sync. Nookmark does not separately encrypt this storage or use an operating-system credential vault. A connection test sends a fixed message without bookmarks. Requests use the key, if supplied, to authenticate directly to your endpoint.

When you request a plan or explicitly enable automatic filing for new bookmarks, the endpoint receives the model name, bookmark titles, hostnames, title tags and folder names, which can include hidden folders. These fields can reveal personal information or interests. The organizer does not send URL paths, query strings, fragments, browsing history or page bodies as separate fields. Remote endpoints require HTTPS. A local service on localhost or 127.0.0.1 may use HTTP. Recommendations are processed locally and automatic filing can create folders and move bookmarks. Your chosen providers handle requests under their own privacy and retention policies.

## Your controls

You can use the bookmark manager without AI. In **AI organizer → Connection**, turn off automatic filing and save, or choose **Disconnect** to clear the saved endpoint and key. You can also revoke host access in Edge extension settings. Disconnecting cannot recall previously sent information. Contact the relevant provider for access or deletion of data it received.

Manage bookmarks in Edge Favorites, remove saved scenes in Orbit, and disable monthly reminders in Settings. Disabling reminders does not stop local click counting. Removing the extension clears its local storage. Edge Favorites, synced data and files you saved separately may remain.

For privacy questions, contact the publisher through the [Nookmark listing on Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/eecfegompjhljnoehmmoleiglhkhmdho). Please do not include passwords, keys or private bookmarks.
