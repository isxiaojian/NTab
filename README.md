# NTab

A clean, fast Chrome new tab page replacement with smart search, site management, and usage insights.

## Features

### Smart Search Bar
- **Multi-engine search** — Switch between Google, Bing, and Baidu with one click
- **Search suggestions** — Real-time query suggestions from the selected search engine
- **Local search** — Search across bookmarks and browsing history simultaneously
- **Direct URL navigation** — Type a URL to navigate directly

### Site Grid (Quick Dial)
- **Automatic top sites** — Powered by Chrome's `topSites` API with frequency/recency scoring
- **40-slot grid** — 8-column responsive layout adapting to screen width
- **Drag & drop** — Reorder sites by dragging; drop onto group tabs to categorize
- **Pin to position** — Pin important sites to specific positions so they stay put
- **Inline rename** — Double-click any site name to rename it
- **Custom groups** — Manually assign sites to Work / Study / Tools / Other categories
- **Smart auto-grouping** — Sites are automatically classified by domain into categories
- **Drag to group tab** — Drag any site onto a group tab to reassign its category
- **Lock indicator** — Locked sites show a lock icon while being dragged
- **Context menu** — Right-click or click the kebab (⋯) button for rename, edit URL, group, pin, or remove

### Usage Statistics Panel
- **Today / 7 days / 30 days** — View browsing stats across three time ranges
- **Visit counts** — Total visits and active domain counts
- **Trend comparison** — See how usage compares to the previous period with ↑/↓ indicators
- **Top 10 domains** — Ranked list with favicons and category color indicators
- **Category breakdown** — Visual percentage bars for Work, Study, Entertainment, Tools, and Other

### Theme
- **Light / Dark mode** — Toggle with the button in the top-right corner
- **System preference** — Follows your OS theme setting by default
- **Persistent** — Your choice is saved across sessions

## Installation

1. Open Chrome and navigate to `chrome://extensions`
2. Enable **Developer mode** (toggle in the top-right corner)
3. Click **Load unpacked** and select the project root directory
4. Open a new tab — NTab is now your new tab page

## Project Structure

```
NTab/
├── manifest.json          # Chrome extension manifest (Manifest V3)
├── newtab.html            # New tab page entry point
├── icons/                 # Extension icons (16/48/128px)
├── css/                   # Stylesheets
│   ├── variables.css      # CSS custom properties
│   ├── base.css           # Base layout and typography
│   ├── components.css     # All component styles
│   └── dark.css           # Dark mode overrides
└── js/                    # JavaScript modules
    ├── index.js           # Main controller and init
    ├── search.js          # Search engine definitions
    ├── suggestions.js     # Search suggestions + dropdown manager
    ├── search-ui.js       # Search result DOM rendering
    ├── bookmarks.js       # Bookmark/history loading and search
    ├── frecency.js        # Top sites frequency/recency algorithm
    ├── grid.js            # Site grid layout and rendering
    ├── card.js            # Individual site card component
    ├── dragdrop.js        # Drag-and-drop + pinned site storage
    ├── groups.js          # Site category classification
    ├── card-menu.js       # Card context menu
    ├── form-modal.js      # Add/Edit site modal
    ├── sites-controller.js# Site grid state management
    ├── collector.js       # Usage statistics data collection
    ├── renderer.js        # Usage statistics UI rendering
    ├── clock.js           # Real-time clock
    ├── theme.js           # Light/dark theme management
    ├── storage.js         # chrome.storage wrapper
    ├── dom.js             # DOM utility (createElement)
    ├── favicon.js         # Favicon rendering and domain formatting
    └── permissions.js     # Chrome permissions utilities
```

## Permissions

| Permission | Why |
|-----------|-----|
| `topSites` | Display most visited sites |
| `favicon` | Show site favicons |
| `storage` | Save theme, pinned sites, and groupings |
| `history` (optional) | Browsing statistics and history search |
| `bookmarks` (optional) | Bookmark search in the search bar |

## License

MIT
