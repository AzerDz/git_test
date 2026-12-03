# AI Agent Guidelines

## Quick Start

```bash
cd /home/ou/projects/git_test
python3 -m http.server 8000
# Open http://localhost:8000 in browser
```

## Project Structure

```
project/
├── index.html       # Home page - utility hub with tool cards
├── calculator.html  # Scientific calculator app
├── quicklinks.html  # Quick Links - curated links by category
├── rps.html         # Rock Paper Scissors - first to 5
├── etch.html        # Etch-a-Sketch - twin-knob drawing toy
├── js/
│   ├── script.js    # Calculator logic, history, keyboard support
│   ├── rps.js       # RPS match logic, countdown, keyboard support
│   └── etch.js      # Etch-a-Sketch canvas, knobs, persistence
├── README.md        # Project info
└── AGENTS.md        # This file
```

## CSS Architecture

**Tailwind CSS** (via CDN) handles: utilities (`flex`, `grid`, `text-white`, spacing, gradients, etc.)

**Custom CSS** (inline `<style>` tags) handles:
- `@keyframes` animations (`fadeIn`, `floatOrb`, `shake`, `slideInPanel`, etc.)
- Complex selectors (`.history-item:nth-child()` with animation delays)
- Glassmorphism (`backdrop-filter: blur()`)
- Hover states with gradient overlays (`::before` pseudo-elements)
- Page transition via inline `document.body.style.opacity='0'` + `body { transition: opacity }`

This is intentional. Tailwind alone cannot do animations, keyframes, or complex pseudo-elements.

## Pages

### Home Page (index.html)
- Dark glassmorphism hub with floating orb animations
- Grid of tool cards with hover effects (scale, glow, translateY)
- Each tool links to its respective page
- Placeholder cards for "Coming soon" features
- Page transition animation on navigation

### Calculator Page (calculator.html)
- Full scientific calculator with history panel
- Back button with slide-in animation
- See Calculator Features below

### Quick Links Page (quicklinks.html)
- Animated hero section with floating node art
- 6 expandable category cards (Social, Productivity, Development, News, Learning, Design)
- 3 curated links per category (click to expand/collapse)
- Back button with slide-in animation

### Rock Paper Scissors Page (rps.html)
- First-to-5 match against the computer, with draws tracked separately
- Animated countdown before the CPU reveal
- Match score persisted in localStorage
- See Rock Paper Scissors Features below

### Etch-a-Sketch Page (etch.html)
- Twin rotary knobs draw a continuous line on a dot-grid canvas
- Arrow keys mirror the knobs; Shift moves five cells
- "Shake to erase" clears the screen with an animation
- Drawing and pen position persisted in localStorage
- See Etch-a-Sketch Features below

## Design System

### Colors
| Element | Colors |
|---------|--------|
| **Background** | `#0a0a0f` |
| **Card Background** | `rgba(255, 255, 255, 0.05)` to `rgba(26, 26, 46, 1)` |
| **Border** | `rgba(255, 255, 255, 0.1)` |
| **Primary Gradient** | `#667eea` → `#764ba2` |
| **Cyan Accent** | `#4facfe` → `#00f2fe` |
| **Error/Clear** | `#f093fb` → `#f5576c` |

### Typography
- **Font:** Outfit (Google Fonts), weights 300-700
- **Headings:** 2-3rem, font-bold
- **Body:** 1rem, font-medium/normal

### Animations
| Name | Purpose | Duration |
|------|---------|----------|
| `floatOrb` | Background orb movement | 8-15s, infinite |
| `fadeIn` | Page load / elements appearing | 0.3s, backwards |
| `slideInFromLeft` | Back button slide | 0.4s, forwards |
| `shake` | Error feedback / lost round | 0.5s |
| `slideInPanel` | History panel slide | 0.3s |
| `popIn` | RPS icon reveal | 0.3s |
| `countdownPulse` | RPS countdown text | 0.4s |
| `etchShake` | Etch-a-Sketch screen shake on erase | 0.5s |
| `penPulse` | Etch-a-Sketch pen-tip glow | 2s, infinite |

## Calculator Features

### Basic Operations
- `+`, `-`, `×`, `÷`, `%`, `^`

### Scientific Functions
- `sin`, `cos`, `tan`, `log`, `ln`, `√`, `!`
- Constants: `π`, `e`
- `ANS` button - uses last answer from history

### History Panel
- Stores last 50 calculations in localStorage
- Click any item to reload it
- Delete individual items or clear all
- Slides in from right (350px width)

### Keyboard Shortcuts
| Key | Action |
|-----|--------|
| `0-9` | Numbers |
| `+`, `-`, `*`, `/` | Operators |
| `Enter` | Calculate |
| `Escape` | Clear all |
| `Backspace` | Delete last char |
| `.` | Decimal |
| `(`, `)` | Parentheses |

## Rock Paper Scissors Features

### Match Rules
- First to 5 round wins takes the match
- Draws are tracked but do not advance either side
- Match score persists across reloads via localStorage
- Reset starts a fresh 0-0-0 match at any time

### Gameplay
- Animated "Rock… Paper… Scissors…" countdown before the CPU reveal
- CPU icon flickers during the countdown, then pops in on the final beat
- Five-segment progress pips per side track the march to 5
- A lost round triggers the shared `shake` animation
- Match end swaps the reset button into a primary "Play again" action

### Keyboard Shortcuts
| Key | Action |
|-----|--------|
| `R` / `1` | Rock |
| `P` / `2` | Paper |
| `S` / `3` | Scissors |
| `Enter` | Play again after a match |
| `Escape` | Reset the match |

## Etch-a-Sketch Features

### Drawing
- Twin rotary knobs: horizontal (↔) and vertical (↕); every 15° of rotation moves the pen one cell
- Pointer drags rotate the knob grip with the turn
- Arrow keys mirror the knobs; `Shift` + arrow moves five cells
- The line is stored as grid points and redrawn on resize, so it stays sharp at any size
- Pen position is clamped to the 80×60 grid

### Shake & Persistence
- "Shake to erase" (or `E` / `Escape`) plays `etchShake`, clears the line, and recenters the pen
- Sketch and cursor position restore from localStorage on reload
- Corrupt or out-of-range saved data falls back to a blank screen

### Keyboard Shortcuts
| Key | Action |
|-----|--------|
| `←` / `→` | Move pen left/right |
| `↑` / `↓` | Move pen up/down |
| `Shift` + arrow | Move five cells |
| `E` / `Escape` | Shake to erase |

## Common Issues

1. **Regex syntax error**: `/` inside regex must be escaped as `\/`
2. **Calculator not responding**: Hard refresh `Ctrl+Shift+R`
3. **Storage errors**: Check browser localStorage permissions
4. **RPS buttons disabled briefly**: Expected during the countdown; the round reveals after ~1.2s
5. **Etch-a-Sketch screen does not draw freehand**: Movement is knob/arrow driven by design; drag a knob in a circle or use the arrow keys

## Local Storage
- `calculatorHistory`: Array of `{expression, result, timestamp}`
- `rpsMatch`: Object of `{player, computer, draws}` for the current match
- `etchSketch`: Object of `{v, points, x, y}` for the current drawing and pen position