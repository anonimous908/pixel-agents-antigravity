# Recommended VS Code Setup for Pixel Agents + Antigravity

You can turn VS Code into a clean, dedicated companion window for **Pixel Agents** and **Antigravity CLI**, with the office on the left and the agent terminal on the right — no extra bars, menus, or empty editor watermark in the middle.

![Pixel Agents and Antigravity CLI in a clean VS Code layout](images/vscode-pixel-agents-antigravity.jpg)

## 1. Create a Dedicated VS Code Profile (Recommended)

To keep your regular coding layout untouched, create a separate profile for Pixel Agents:

1. Open the Command Palette (`Ctrl + Shift + P` / `Cmd + Shift + P`).
2. Run **`Profiles: Create Profile...`** and name it **`Pixel Agents`**.
3. Apply the settings below inside this profile.

## 2. Recommended `settings.json`

Open the Command Palette → **`Preferences: Open User Settings (JSON)`** and add:

```json
{
  // --- Pixel Agents Extension ---
  "pixel-agents.autoShowPanel": true,
  "pixel-agents.autoSpawnAgent": false,

  // --- Layout & Terminal ---
  "workbench.panel.defaultLocation": "right",
  "terminal.integrated.defaultLocation": "view",
  "terminal.integrated.tabs.enabled": false,
  "workbench.secondarySideBar.defaultVisibility": "hidden",

  // --- Clean App-Like UI ---
  "window.title": "Pixel Agents",
  "window.menuBarVisibility": "toggle",
  "window.commandCenter": false,
  "workbench.layoutControl.enabled": false,
  "workbench.activityBar.location": "hidden",
  "workbench.statusBar.visible": false,
  "chat.commandCenter.enabled": false,
  "workbench.startupEditor": "none",
  "extensions.ignoreRecommendations": true
}
```

### What each setting does

| Setting | Purpose |
| :--- | :--- |
| `pixel-agents.autoShowPanel` | Automatically opens and focuses the Pixel Agents panel on startup. |
| `pixel-agents.autoSpawnAgent` | Set to `true` if you want to spawn an agent automatically when VS Code starts. |
| `workbench.panel.defaultLocation` | Places the terminal panel on the `"right"` (or `"bottom"` if preferred). |
| `terminal.integrated.defaultLocation` | `"view"` keeps terminals in the panel instead of opening them in the center editor area. |
| `terminal.integrated.tabs.enabled` | Hides the extra terminal tabs sidebar. |
| `workbench.secondarySideBar.defaultVisibility` | Keeps the secondary sidebar closed by default. |
| `window.title` | Displays `"Pixel Agents"` in the window title bar. |
| `window.menuBarVisibility` | Hides the top menu bar (`toggle` lets you press `Alt` to reveal it temporarily). |
| `window.commandCenter` / `chat.commandCenter.enabled` | Hides the top search bar and chat icon in the title bar. |
| `workbench.layoutControl.enabled` | Hides the layout toggle buttons in the top-right corner. |
| `workbench.activityBar.location` | Hides the left icon bar (`"hidden"`). |
| `workbench.statusBar.visible` | Hides the bottom status bar. |
| `workbench.startupEditor` | Prevents the Welcome tab from opening on startup. |
| `extensions.ignoreRecommendations` | Suppresses extension recommendation popups. |

## 3. One-Time Layout Steps (Not Available in `settings.json`)

VS Code persists these two layout states internally across restarts, but they must be triggered once via the UI/Command Palette:

1. **Hide the empty center editor area (and the VS Code logo watermark):**
   - Press `Ctrl + Shift + P` (`Cmd + Shift + P` on macOS).
   - Run **`View: Toggle Editor Area Visibility`** (`workbench.action.toggleEditorVisibility`).
2. **Dock Pixel Agents on the left side:**
   - Drag the **Pixel Agents** view from the panel into the Primary Side Bar on the left (`Ctrl + B` / `Cmd + B` toggles it).

### Optional Keybinding

To toggle the center editor area anytime with a shortcut, open **`Preferences: Open Keyboard Shortcuts (JSON)`** (`keybindings.json`) and add:

```json
[
  {
    "key": "ctrl+alt+e",
    "command": "workbench.action.toggleEditorVisibility"
  }
]
```
