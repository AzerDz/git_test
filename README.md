# QuickTools - Your Daily Utility Hub

Dark-themed utility hub with glassmorphism design and smooth page transitions.

## Tech Stack
- **HTML**: Tailwind CSS via CDN + Custom inline CSS
- **JS**: Vanilla JS, class-based architecture, localStorage
- **Icons**: Font Awesome 6.4.0
- **Fonts**: Outfit (Google Fonts)

## CSS Architecture

### Why Both Tailwind AND Custom CSS?

Tailwind handles: utilities (`flex`, `grid`, `text-white`, spacing, etc.)

Custom CSS (inline `<style>`) handles:
- `@keyframes` animations (fadeIn, floatOrb, shake, popIn, etc.)
- Complex selectors (`.history-item:nth-child()`)
- Glassmorphism (`backdrop-filter: blur()`)
- Hover states with gradients (`::before` pseudo-elements)
- Page transition animations

This is intentional - Tailwind alone cannot do animations, keyframes, or complex pseudo-elements.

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
└── AGENTS.md        # AI Agent Guidelines
```

## Features

### Home Page (index.html)
- Dark glassmorphism hub with floating orb animations
- Grid of tool cards with hover effects (scale, glow, translateY)
- Each tool links to its respective page
- Page transition animation on navigation

### Calculator Page (calculator.html)
- **Basic Operations**: `+`, `-`, `×`, `÷`, `%`, `^`
- **Scientific Functions**: sin, cos, tan, log, ln, √, !
- **Constants**: π, e
- **ANS Button**: Uses last answer from history
- **History Panel**: Stores last 50 calculations in localStorage
- **Keyboard Shortcuts**: Full support (Enter, Escape, Backspace, etc.)
- **Smooth Animations**: Page transitions, hover effects

### Quick Links Page (quicklinks.html)
- 6 expandable categories (Social, Productivity, Development, News, Learning, Design)
- 3 curated links per category, opening in a new tab
- Animated SVG node/connection hero art
- Accordion animation via `max-height` transition + rotating chevron

### Rock Paper Scissors Page (rps.html)
- **First to 5**: round wins decide the match; draws are tracked but advance neither side
- **Animated countdown**: "Rock… Paper… Scissors…" with the CPU icon flickering before the reveal
- **Persistent match**: score saved to localStorage (`rpsMatch`) and restored on reload
- **Progress pips**: five segments per side show the march to victory
- **Keyboard Shortcuts**: R/P/S or 1/2/3 to play, Escape to reset, Enter for a rematch

### Etch-a-Sketch Page (etch.html)
- **Twin knobs**: horizontal and vertical rotary knobs draw a continuous neon line
- **Keyboard**: arrow keys move the pen, Shift moves five cells, E/Escape shakes to erase
- **Shake to erase**: animated clear that recenters the pen
- **Persistent sketch**: drawing and pen position saved to localStorage (`etchSketch`)

### Design System
- **Background**: #0a0a0f
- **Primary Gradient**: #667eea → #764ba2
- **Cyan Accent**: #4facfe → #00f2fe
- **Typography**: Outfit (300-700 weights)

## Run

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`