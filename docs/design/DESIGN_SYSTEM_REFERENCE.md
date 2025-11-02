# APEX Design System Quick Reference

## 🎨 Color System

### Primary Gradients
```jsx
// Blue to Purple to Pink
className="bg-gradient-to-r from-blue-500 via-purple-600 to-pink-600"

// Purple to Pink
className="bg-gradient-to-r from-purple-500 via-purple-600 to-pink-600"

// Pink to Orange
className="bg-gradient-to-r from-pink-500 via-pink-600 to-orange-500"

// Slate Dark (for text)
className="bg-gradient-to-r from-slate-900 via-purple-900 to-slate-900"
```

### Neutral Colors
- **Dark**: `slate-900`, `slate-800`, `slate-700`
- **Medium**: `slate-600`, `slate-500`, `slate-400`
- **Light**: `slate-300`, `slate-200`, `slate-100`
- **Background**: `slate-50`, `white`

## 🔮 Glassmorphism Components

### Standard Glass Card
```jsx
<div className="bg-white/40 backdrop-blur-xl border border-white/60 rounded-3xl shadow-xl">
  {/* Content */}
</div>
```

### Dark Glass Card
```jsx
<div className="bg-white/10 backdrop-blur-2xl border border-white/20 rounded-3xl shadow-2xl">
  {/* Content */}
</div>
```

### Glass Navigation
```jsx
<nav className="bg-white/80 backdrop-blur-2xl border border-white/20 rounded-2xl shadow-2xl">
  {/* Nav content */}
</nav>
```

## ✨ Animation Patterns

### Hover Effects

#### Card Lift
```jsx
className="hover:-translate-y-2 hover:shadow-2xl transition-all duration-500"
```

#### Scale Up
```jsx
className="hover:scale-105 transition-all duration-300"
```

#### Icon Rotate
```jsx
className="group-hover:scale-110 group-hover:rotate-3 transition-all duration-500"
```

#### Gradient Border
```jsx
<div className="group">
  {/* Content */}
  <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-purple-600 scale-x-0 group-hover:scale-x-100 transition-transform duration-700 origin-left" />
</div>
```

### Entrance Animations
```jsx
// Fade in
className="animate-fade-in"

// Slide up (requires CSS)
className="animate-slide-up"

// With delay
style={{ animationDelay: '150ms' }}
```

## 🔘 Button Styles

### Primary CTA
```jsx
<button className="px-10 py-4 rounded-2xl font-semibold text-lg bg-white text-slate-900 hover:shadow-2xl hover:scale-105 transition-all duration-500 focus:outline-none focus:ring-4 focus:ring-white/50">
  Button Text
</button>
```

### Secondary CTA
```jsx
<button className="px-10 py-4 rounded-2xl font-semibold text-lg bg-white/5 text-white border border-white/20 backdrop-blur-md hover:bg-white/10 hover:border-white/30 hover:shadow-xl hover:scale-105 transition-all duration-500 focus:outline-none focus:ring-4 focus:ring-white/30">
  Button Text
</button>
```

### Gradient CTA
```jsx
<button className="px-10 py-4 rounded-2xl font-semibold text-lg bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 text-white hover:shadow-2xl hover:scale-105 transition-all duration-500 focus:outline-none focus:ring-4 focus:ring-purple-500/50">
  Button Text
</button>
```

## 📝 Typography

### Headline Styles

#### Large Gradient Headline
```jsx
<h1 className="text-6xl md:text-8xl font-bold">
  <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
    Gradient Text
  </span>
</h1>
```

#### Section Headline
```jsx
<h2 className="text-5xl md:text-6xl font-bold">
  <span className="bg-gradient-to-r from-slate-900 via-purple-900 to-slate-900 bg-clip-text text-transparent">
    Section Title
  </span>
</h2>
```

#### Feature Title
```jsx
<h3 className="text-2xl font-bold text-slate-900">
  Feature Name
</h3>
```

### Body Text
```jsx
// Lead paragraph
className="text-xl md:text-2xl text-slate-300 font-light leading-relaxed"

// Standard paragraph
className="text-slate-600 leading-relaxed"

// Small text
className="text-sm text-slate-500"
```

## 🎯 Icon Containers

### Gradient Icon Box
```jsx
<div className="w-20 h-20 rounded-2xl flex items-center justify-center bg-gradient-to-br from-blue-500 via-purple-600 to-pink-600 shadow-lg transform group-hover:scale-110 group-hover:rotate-3 transition-all duration-500">
  <Icon className="w-10 h-10 text-white" />
</div>
```

### Glass Icon Box
```jsx
<div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center flex-shrink-0">
  <Icon className="w-6 h-6 text-white" />
</div>
```

## 🌈 Background Effects

### Mesh Gradient Background
```jsx
<div className="absolute inset-0 opacity-20">
  <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl animate-pulse" />
  <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
  <div className="absolute bottom-1/4 left-1/2 w-96 h-96 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl animate-pulse" style={{ animationDelay: '2s' }} />
</div>
```

### Gradient Overlay
```jsx
<div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-slate-50 to-transparent" />
```

## 📱 Responsive Patterns

### Container
```jsx
className="container mx-auto px-6 max-w-7xl"
```

### Grid Layouts
```jsx
// 3 columns
className="grid grid-cols-1 md:grid-cols-3 gap-8"

// 4 columns
className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8"

// 2 columns
className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center"
```

### Responsive Text
```jsx
// Headings
className="text-5xl md:text-6xl"
className="text-6xl md:text-8xl"

// Paragraphs
className="text-xl md:text-2xl"
```

## 🎭 Special Effects

### Floating Badge
```jsx
<div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20">
  <Sparkles className="w-4 h-4 text-yellow-300" />
  <span className="text-sm font-medium text-white">Badge Text</span>
</div>
```

### Scroll Indicator
```jsx
<div className="animate-bounce">
  <ChevronDown className="w-8 h-8 text-white/50 mx-auto" />
</div>
```

### Progress/Status Items
```jsx
<div className="flex items-center gap-4">
  <CheckCircle2 className="w-6 h-6 text-green-400 flex-shrink-0" />
  <span className="text-white text-lg">Status message</span>
</div>
```

## 🎬 Timing Functions

### Apple-style Easing
```jsx
// Use these in custom CSS or Tailwind config
cubic-bezier(0.16, 1, 0.3, 1)  // Premium ease-out
cubic-bezier(0.4, 0, 0.2, 1)   // Standard ease
cubic-bezier(0.4, 0, 1, 1)     // Ease-in
cubic-bezier(0, 0, 0.2, 1)     // Ease-out
```

## 💡 Usage Tips

### Do's ✅
- Use generous whitespace (py-32, py-20)
- Apply consistent border-radius (rounded-2xl, rounded-3xl)
- Layer shadows for depth (shadow-lg, shadow-xl, shadow-2xl)
- Animate with purpose (300-700ms duration)
- Use gradients sparingly for emphasis
- Maintain 60fps animations (transform, opacity only)

### Don'ts ❌
- Avoid mixing too many gradient directions
- Don't use small border-radius (<8px)
- Avoid abrupt color transitions
- Don't animate width, height, or top/left
- Avoid cluttered layouts
- Don't use low-quality images

## 🔧 Developer Notes

### Performance
- Use `will-change: transform` for animated elements
- Prefer `transform` and `opacity` for animations
- Use `backdrop-filter` with caution (heavy on GPU)
- Implement Intersection Observer for scroll animations

### Accessibility
- Maintain 4.5:1 contrast ratio for text
- Add focus rings to interactive elements
- Respect `prefers-reduced-motion`
- Use semantic HTML

### Browser Support
- Glassmorphism requires modern browsers
- Fallback to solid colors if needed
- Test in Safari, Chrome, Firefox, Edge
- Mobile Safari needs `-webkit-` prefixes

## 📦 Component Checklist

When creating new components, ensure:
- [ ] Responsive on mobile, tablet, desktop
- [ ] Smooth hover/focus states
- [ ] Appropriate animations
- [ ] Glassmorphism or gradient accent
- [ ] Consistent spacing (8px grid)
- [ ] Proper color contrast
- [ ] Focus indicators
- [ ] Loading states
- [ ] Error states
- [ ] Empty states

---

**Last Updated**: October 2025
**Design System**: APEX v2.0 - Apple-inspired
