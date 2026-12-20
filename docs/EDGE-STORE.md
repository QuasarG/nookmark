# Nookmark 2.4.3 for Microsoft Edge

[Partner Center](https://partner.microsoft.com/zh-cn/dashboard/microsoftedge/8ab54114-6b31-496e-bfcd-def13fce4788/packages/dashboard) · [Edge Add-ons listing](https://microsoftedge.microsoft.com/addons/detail/eecfegompjhljnoehmmoleiglhkhmdho) · [Privacy policy text](EDGE-PRIVACY.md)

Package `dist/nookmark-2.4.3.zip` · 9,512,106 bytes · SHA-256 `c47c1546727dbd4598da395f3243f2cc87724c293c79c88a2981dd2f9de79c5c`

## English (United States) listing

Nookmark brings your Microsoft Edge favorites to the new tab page. Browse folders, search titles and websites, pin the links you use most and choose a layout that fits your window.

• Drag or resize folder cards, preview the layout map and undo layout changes.
• Right-click to edit, move or delete a favorite. Deletion requires confirmation and offers a short undo window.
• Find duplicate links, recent additions and your most opened favorites. Monthly review suggests rarely opened links using local click records. It never deletes them automatically.
• Use Orbit to open shortcuts or save a group of links as a scene. Web searches and confirmed sharing actions send your input to the chosen destination.
• Customize the clock, colors, wallpaper and display density. The interface supports English and Simplified Chinese.

Optional AI organizer
Connect your own compatible model service if you want folder suggestions. Preview a plan and choose what to move, or opt into automatic filing of new favorites. Changes affect your Edge favorites and eligible moves can be undone from History for 30 days.

Privacy
Nookmark has no account requirement, publisher analytics or bookmark server. Local features work without configuring AI. If you enable AI, bookmark titles, hostnames, tags and folder names are sent directly to the endpoint you authorize. The API key is stored locally and used to authenticate requests. Provider charges may apply. Turn off automatic filing or disconnect at any time. Edge sync may apply to favorites and selected preferences.

## Single purpose

Nookmark replaces the Microsoft Edge new tab page with a searchable view of Edge favorites so users can find, open and organize saved links, including optional folder suggestions.

## Permissions

### bookmarks

Reads titles, URLs and folders to show and search Edge favorites. Users can edit, move and delete individual favorites, review duplicates and undo recent changes. Optional AI filing can create folders and move links. After users configure and authorize a provider, the organizer sends titles, hostnames, tags and folder names to that endpoint when users request a plan or enable automatic filing.

### storage

Saves preferences, wallpaper, card layouts, saved link groups, click counts, review decisions and undo records. AI connection settings and the user-provided API key stay in extension-local storage and are used for requests to the selected endpoint. Edge sync storage holds selected preferences such as pinned URLs and folder order.

### favicon

Displays icons next to favorites using the browser’s built-in favicon cache. Missing icons fall back to text.

### alarms

Schedules deferred processing and limited retries for newly saved favorites only when the user enables automatic AI filing. The delay allows edits or moves to cancel the pending request. No background browsing history is requested.

### Optional host access

Optional host access is requested for the specific model service the user enters and authorizes. The endpoint is not known at installation. Only HTTPS is supported remotely. Optional HTTP access is limited to localhost and 127.0.0.1 for a local model service. No content scripts are injected and model responses are parsed as data, not executed.

## Remote code

No remotely hosted JavaScript or WebAssembly. The optional organizer requests JSON data from the configured model provider.

## Review notes

Nookmark 2.4.3 updates the Edge new tab page. No login is required. Open a new tab to view and search favorites, test layout changes or right-click a test bookmark to edit or move it. Monthly review uses local clicks and is available under Settings. AI organizer is optional, off by default and requires a compatible endpoint supplied by the user. Connection testing sends a fixed message. Plan generation requires a user action. Automatic filing is a separate opt-in and uses alarms. The extension requests access only to the configured host. All executable code is packaged locally. No publisher credentials are required for the core functionality.
