# Review Lab - Dark Theme Quick Reference

## 🎨 Color Palette

```css
/* Primary Colors */
--background: #000000;           /* Pure black background */
--text-primary: #f5f5f7;         /* Off-white text */
--text-secondary: #a1a1a6;       /* Gray secondary text */

/* Brand Gradient */
--gradient-start: #667eea;       /* Purple start */
--gradient-end: #764ba2;         /* Purple end */

/* Accents */
--glow: rgba(102, 126, 234, 0.1); /* Subtle purple glow */
--border: rgba(255, 255, 255, 0.1); /* Subtle borders */
--card-bg: rgba(255, 255, 255, 0.03); /* Card background */
--card-hover: rgba(255, 255, 255, 0.05); /* Card hover */
```

## 📐 Typography Scale

```css
/* Headings */
h1: 5xl-8xl (48px-96px) - Hero headline
h2: 4xl-6xl (36px-64px) - Section titles
h3: 2xl (24px) - Card titles

/* Body */
Large: text-xl-3xl (20px-30px) - Hero description
Medium: text-base (16px) - Card descriptions  
Small: text-sm (14px) - Navigation links

/* Letter Spacing */
Headings: -0.02em (tight, modern)
Body: normal
```

## 🎯 Component Styles

### Hero Section
```jsx
background: radial-gradient(circle at 50% 50%, 
  rgba(102, 126, 234, 0.1) 0%, 
  rgba(0, 0, 0, 0) 50%
)
padding: py-32 (128px vertical)
text-align: center
```

### Feature Cards
```jsx
background: rgba(255, 255, 255, 0.03)
border: 1px solid rgba(255, 255, 255, 0.1)
border-radius: 24px (rounded-3xl)
padding: 48px (p-12)
hover: -translate-y-2, border-color: rgba(102, 126, 234, 0.3)
transition: 300ms ease
```

### CTA Buttons
```jsx
/* Primary */
background: linear-gradient(135deg, #667eea 0%, #764ba2 100%)
border-radius: 9999px (rounded-full)
padding: 16px 40px (px-10 py-4)
hover: scale-105, shadow-[0_20px_40px_rgba(102,126,234,0.4)]

/* Secondary */
background: transparent
border: 2px solid #667eea
color: #667eea
hover: background: rgba(102, 126, 234, 0.1)
```

### Navbar
```jsx
position: fixed top-0
background: rgba(0, 0, 0, 0.8)
backdrop-filter: blur(20px)
padding: 20px 0 (py-5)
max-width: 1200px (max-w-6xl)
```

## 🔤 Font Stack

```css
font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 
  Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
```

## 📱 Responsive Breakpoints

```css
/* Mobile First */
sm: 640px   - Small devices
md: 768px   - Tablets
lg: 1024px  - Laptops
xl: 1280px  - Desktops
2xl: 1536px - Large screens
```

## ✨ Animation Guidelines

```css
/* Transitions */
duration: 300ms (default)
easing: ease (default)

/* Hover Effects */
scale: 1.05 (buttons, cards)
translate-y: -8px (cards)
opacity: 0.7 (links)

/* Shadows */
hover-shadow: 0 20px 40px rgba(102, 126, 234, 0.4)
```

## 🎪 Icon Usage

Feature cards use emoji icons at 48px size:
- 📝 Smart Submissions
- 🐳 Containerized Terminal
- ⚡ Integrated IDE
- 💬 Real-Time Chat
- 🤖 AI Assistant
- 🔐 Dual Access

## 📦 Grid Layouts

### Features Section
```jsx
grid-cols-1 md:grid-cols-2 lg:grid-cols-3
gap-10 (40px)
```

### Workflow Section
```jsx
grid-cols-1 md:grid-cols-2 lg:grid-cols-4
gap-12 lg:gap-16 (48px-64px)
```

## 🎬 Quick Start Commands

```bash
# Development
cd /home/ani/Projects/APEX/client
npm start
# Visit: http://localhost:3000

# Production Build
npm run build

# Run Tests
npm test
```

## 🔍 Key Files

```
/client/src/
  ├── components/layout/
  │   ├── Landing.js       # Main landing page
  │   └── Navbar.js        # Fixed top navbar
  ├── index.css           # Global styles
  └── App.js              # Main app component
```

## 💡 Design Principles

1. **Minimalism**: Less is more - clean, focused design
2. **Contrast**: High contrast for readability (#f5f5f7 on #000000)
3. **Consistency**: Purple gradient throughout
4. **Spacing**: Generous whitespace (py-32, p-12)
5. **Hierarchy**: Clear visual hierarchy with typography
6. **Feedback**: Smooth transitions on all interactions
7. **Accessibility**: Maintain WCAG AA contrast ratios

## 🚀 Performance Tips

- Bundle size: 271.83 kB (gzipped)
- CSS size: 9.42 kB (gzipped)
- Optimized for production build
- Lazy loading for images (when added)
- Minimal dependencies

---

**Color Scheme Source**: sample.html  
**Design Inspiration**: Apple product pages  
**Last Updated**: October 30, 2025
