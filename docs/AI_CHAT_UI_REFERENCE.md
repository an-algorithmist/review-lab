# AI Chat Panel - UI Reference Guide

## Component Hierarchy

```
AIChatPanel
├── Model Warning Modal (conditional)
│   ├── Warning Icon
│   ├── Title & Description
│   └── Action Buttons (Cancel, Create New Chat)
│
└── Main Panel Container (resizable)
    ├── Resize Handle (left edge)
    │   └── Grip Icon (on hover)
    │
    ├── Header Bar
    │   ├── Icon + "AI Assistant" Title
    │   └── Actions (New Chat, Close)
    │
    ├── Model Selector Bar
    │   ├── Settings Icon
    │   ├── "Model:" Label
    │   └── Dropdown (GPT models)
    │
    ├── Chat Tabs Bar
    │   └── Chat Tab(s)
    │       ├── Chat Title
    │       └── Delete Button (if > 1 chat)
    │
    ├── Toolbar Bar
    │   ├── Add Context Button
    │   └── Clear Chat Button
    │
    ├── Messages Area (scrollable)
    │   ├── Empty State (if no messages)
    │   │   ├── Gradient Icon
    │   │   ├── Title
    │   │   └── Description
    │   │
    │   └── Message List
    │       ├── File Context Card(s)
    │       │   ├── File Icon
    │       │   ├── File Name & Path
    │       │   └── Remove Button (on hover)
    │       │
    │       ├── User Message
    │       │   ├── Message Bubble (gradient)
    │       │   └── Edit Button
    │       │
    │       └── AI Message
    │           ├── Message Bubble (glass)
    │           └── Content (with code blocks)
    │
    └── Input Area
        ├── Streaming Indicator (conditional)
        │   ├── Loader Icon
        │   ├── "AI is responding..."
        │   └── Stop Button
        │
        └── Input Row
            ├── Textarea (multi-line)
            └── Send Button (gradient)
```

## Color Palette

### Primary Colors
```css
/* Gradient Colors */
--gradient-start: #0A0A40;  /* Deep Navy */
--gradient-mid: #741AB0;     /* Royal Purple */
--gradient-end: #FF66D9;     /* Hot Pink */

/* Text Colors */
--text-primary: #f5f5f7;     /* Almost White */
--text-secondary: #a1a1a6;   /* Light Gray */

/* Background Colors */
--bg-primary: rgba(0, 0, 0, 0.95);           /* Almost Black */
--bg-glass: rgba(255, 255, 255, 0.05);       /* Glass Effect */
--bg-glass-hover: rgba(255, 255, 255, 0.08); /* Glass Hover */

/* Border Colors */
--border-subtle: rgba(255, 255, 255, 0.1);   /* Subtle Border */
--border-accent: rgba(116, 26, 176, 0.4);    /* Purple Border */

/* Status Colors */
--success: #22c55e;          /* Green */
--error: #ef4444;            /* Red */
--warning: #f59e0b;          /* Orange */
```

## Gradient Definitions

### Primary Gradient (Buttons, Header)
```css
background: linear-gradient(135deg, #0A0A40 0%, #741AB0 50%, #FF66D9 100%);
```

### Active Tab Gradient
```css
background: linear-gradient(
  135deg, 
  rgba(10, 10, 64, 0.5) 0%, 
  rgba(116, 26, 176, 0.3) 50%, 
  rgba(255, 102, 217, 0.2) 100%
);
```

### Resize Handle Gradient
```css
background: linear-gradient(to bottom, #0A0A40, #741AB0, #FF66D9);
```

## Component Styles

### Header Bar
```css
height: 48px (h-12)
background: linear-gradient(135deg, #0A0A40 0%, #741AB0 50%, #FF66D9 100%)
border-bottom: 1px solid rgba(255, 255, 255, 0.1)
padding: 0 16px
```

### Model Selector
```css
background: rgba(255, 255, 255, 0.03)
border-bottom: 1px solid rgba(255, 255, 255, 0.1)
padding: 8px 12px

select {
  background: rgba(255, 255, 255, 0.05)
  border: 1px solid rgba(255, 255, 255, 0.1)
  border-radius: 4px
  padding: 4px 8px
  font-size: 12px
}
```

### Chat Tab (Active)
```css
background: linear-gradient(135deg, rgba(10, 10, 64, 0.5) 0%, rgba(116, 26, 176, 0.3) 50%, rgba(255, 102, 217, 0.2) 100%)
border: 1px solid rgba(116, 26, 176, 0.5)
border-radius: 8px
padding: 6px 12px
color: #f5f5f7
```

### Chat Tab (Inactive)
```css
background: rgba(255, 255, 255, 0.05)
border: 1px solid rgba(255, 255, 255, 0.1)
border-radius: 8px
padding: 6px 12px
color: #a1a1a6
transition: background 300ms

&:hover {
  background: rgba(255, 255, 255, 0.08)
}
```

### Add Context Button
```css
background: linear-gradient(135deg, #0A0A40 0%, #741AB0 50%, #FF66D9 100%)
box-shadow: 0 2px 8px rgba(116, 26, 176, 0.3)
border-radius: 8px
padding: 4px 8px
font-size: 12px
transition: transform 300ms

&:hover {
  transform: scale(1.05)
}

&:disabled {
  opacity: 0.5
  cursor: not-allowed
}
```

### File Context Card
```css
background: rgba(116, 26, 176, 0.15)
backdrop-filter: blur(10px)
border: 1px solid rgba(116, 26, 176, 0.4)
border-radius: 8px
padding: 8px 12px
max-width: 85%

.file-icon {
  color: #FF66D9
  width: 16px
  height: 16px
}

.remove-button {
  opacity: 0
  transition: opacity 300ms
}

&:hover .remove-button {
  opacity: 1
}
```

### User Message Bubble
```css
background: linear-gradient(135deg, #0A0A40 0%, #741AB0 50%, #FF66D9 100%)
backdrop-filter: blur(10px)
border: 1px solid rgba(255, 255, 255, 0.1)
border-radius: 8px
box-shadow: 0 4px 12px rgba(116, 26, 176, 0.3)
padding: 8px 12px
max-width: 85%
color: #f5f5f7
align-self: flex-end
```

### AI Message Bubble
```css
background: rgba(255, 255, 255, 0.05)
backdrop-filter: blur(10px)
border: 1px solid rgba(255, 255, 255, 0.1)
border-radius: 8px
padding: 8px 12px
max-width: 85%
color: #f5f5f7
align-self: flex-start
```

### Code Block (in messages)
```css
background: rgba(0, 0, 0, 0.7)
backdrop-filter: blur(10px)
border: 1px solid rgba(116, 26, 176, 0.3)
border-radius: 8px
padding: 8px
margin: 8px 0
overflow-x: auto

code {
  font-family: monospace
  font-size: 12px
}
```

### Streaming Indicator
```css
background: rgba(116, 26, 176, 0.15)
border: 1px solid rgba(116, 26, 176, 0.3)
border-radius: 8px
padding: 8px 12px
margin-bottom: 8px

.loader-icon {
  color: #FF66D9
  animation: spin 1s linear infinite
}

.stop-button {
  background: rgba(239, 68, 68, 0.2)
  color: #f5f5f7
  border-radius: 8px
  padding: 4px 8px
  
  &:hover {
    background: rgba(239, 68, 68, 0.3)
  }
}
```

### Input Textarea
```css
background: rgba(255, 255, 255, 0.05)
backdrop-filter: blur(10px)
border: 1px solid rgba(255, 255, 255, 0.1)
border-radius: 8px
padding: 8px 12px
color: #f5f5f7
resize: none
rows: 2
transition: all 300ms

&:focus {
  outline: none
  border-color: rgba(116, 26, 176, 0.5)
}

&::placeholder {
  color: #a1a1a6
}
```

### Send Button
```css
background: linear-gradient(135deg, #0A0A40 0%, #741AB0 50%, #FF66D9 100%)
box-shadow: 0 4px 12px rgba(116, 26, 176, 0.3)
border-radius: 8px
padding: 0 12px
color: #f5f5f7
transition: transform 300ms

&:hover:not(:disabled) {
  transform: scale(1.05)
}

&:disabled {
  opacity: 0.5
  cursor: not-allowed
}
```

### Model Warning Modal
```css
/* Overlay */
background: rgba(0, 0, 0, 0.8)
backdrop-filter: blur(10px)
position: fixed
inset: 0
z-index: 50

/* Modal Container */
background: rgba(0, 0, 0, 0.95)
backdrop-filter: blur(20px)
border: 1px solid rgba(255, 255, 255, 0.1)
box-shadow: 0 20px 60px rgba(116, 26, 176, 0.4)
border-radius: 16px
padding: 24px
max-width: 448px

/* Warning Icon */
color: #FF66D9
width: 24px
height: 24px

/* Action Buttons */
.cancel-button {
  background: rgba(255, 255, 255, 0.05)
  border: 1px solid rgba(255, 255, 255, 0.1)
}

.confirm-button {
  background: linear-gradient(135deg, #0A0A40 0%, #741AB0 50%, #FF66D9 100%)
}
```

## Resize Handle

### Default State
```css
width: 4px
cursor: col-resize
background: transparent
position: absolute
left: 0
top: 0
bottom: 0
```

### Hover State
```css
background: linear-gradient(to bottom, #0A0A40, #741AB0, #FF66D9)

.grip-icon {
  opacity: 1
  color: #f5f5f7
}
```

### Active (Resizing) State
```css
background: linear-gradient(to bottom, #0A0A40, #741AB0, #FF66D9)
```

## Animations

### Fade In
```css
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
```

### Slide Up
```css
@keyframes slideUp {
  from { 
    opacity: 0;
    transform: translateY(20px);
  }
  to { 
    opacity: 1;
    transform: translateY(0);
  }
}
```

### Spin (Loader)
```css
@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
```

### Scale Hover
```css
transition: transform 300ms ease-out;

&:hover {
  transform: scale(1.05);
}
```

## Responsive Breakpoints

### Panel Width Constraints
- Minimum: 320px
- Default: 384px
- Maximum: 800px

### Mobile Considerations
- On small screens, panel takes full width
- Touch-friendly button sizes (min 44px)
- Larger tap targets for mobile users

## Accessibility

### ARIA Labels
```html
<button aria-label="Open AI Chat">
<button aria-label="Close Panel">
<button aria-label="Add file context">
<button aria-label="Send message">
<div role="alert" aria-live="polite"> <!-- For streaming indicator -->
```

### Keyboard Navigation
- Tab: Navigate through interactive elements
- Enter: Send message
- Shift+Enter: New line in textarea
- Escape: Close modal

### Focus States
```css
&:focus-visible {
  outline: 2px solid #741AB0;
  outline-offset: 2px;
}
```

## Performance Tips

1. **Virtualization**: For long conversations, implement virtual scrolling
2. **Debouncing**: Resize handler uses React state for natural debouncing
3. **Memoization**: Use React.memo for message components
4. **Code Splitting**: Lazy load the panel if not immediately needed
5. **Throttling**: Typewriter effect uses setTimeout for controlled rendering

## Browser Support

- Chrome/Edge: 90+
- Firefox: 88+
- Safari: 14+
- Opera: 76+

### Required Features
- CSS backdrop-filter
- CSS custom properties
- ES6+ JavaScript
- Fetch API with streams
- AbortController

