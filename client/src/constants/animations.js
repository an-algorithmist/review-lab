/**
 * GSAP animation presets and configurations
 * Import these for consistent animations across the app
 */

// Default GSAP configuration
export const gsapDefaults = {
  ease: 'power2.out',
  duration: 0.6,
}

// Timing functions
export const easings = {
  apple: 'cubic-bezier(0.4, 0, 0.2, 1)',
  appleIn: 'cubic-bezier(0.4, 0, 1, 1)',
  appleOut: 'cubic-bezier(0, 0, 0.2, 1)',
  smooth: 'power2.out',
  bounce: 'back.out(1.7)',
  elastic: 'elastic.out(1, 0.5)',
}

// Duration presets
export const durations = {
  fast: 0.15,
  base: 0.25,
  slow: 0.35,
  slower: 0.5,
  slowest: 0.8,
}

// Common animation presets
export const animations = {
  // Fade animations
  fadeIn: {
    opacity: 0,
    duration: durations.base,
    ease: easings.smooth,
  },
  
  fadeInUp: {
    y: 30,
    opacity: 0,
    duration: durations.slow,
    ease: easings.smooth,
  },
  
  fadeInDown: {
    y: -30,
    opacity: 0,
    duration: durations.slow,
    ease: easings.smooth,
  },
  
  // Scale animations
  scaleIn: {
    scale: 0.9,
    opacity: 0,
    duration: durations.base,
    ease: easings.smooth,
  },
  
  scaleUp: {
    scale: 0.8,
    opacity: 0,
    duration: durations.slow,
    ease: easings.bounce,
  },
  
  // Slide animations
  slideInLeft: {
    x: -50,
    opacity: 0,
    duration: durations.slow,
    ease: easings.smooth,
  },
  
  slideInRight: {
    x: 50,
    opacity: 0,
    duration: durations.slow,
    ease: easings.smooth,
  },
  
  // Stagger configuration
  stagger: {
    cards: {
      amount: 0.1,
      from: 'start',
    },
    list: {
      amount: 0.05,
      from: 'start',
    },
    grid: {
      amount: 0.15,
      from: 'center',
    },
  },
}

// ScrollTrigger configurations
export const scrollTriggers = {
  default: {
    start: 'top 80%',
    toggleActions: 'play none none reverse',
  },
  
  once: {
    start: 'top 80%',
    toggleActions: 'play none none none',
  },
  
  scrub: {
    start: 'top bottom',
    end: 'bottom top',
    scrub: 1,
  },
}

// Page transition presets
export const pageTransitions = {
  fadeSlide: {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -20 },
    transition: { duration: durations.slow },
  },
  
  scale: {
    initial: { opacity: 0, scale: 0.95 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 1.05 },
    transition: { duration: durations.base },
  },
}

/**
 * Apply reduced motion preferences
 * Disables animations for users who prefer reduced motion
 */
export const shouldReduceMotion = () => {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Get animation config with reduced motion support
 * @param {object} animationConfig - GSAP animation configuration
 * @returns {object} Modified config or static state
 */
export const withReducedMotion = (animationConfig) => {
  if (shouldReduceMotion()) {
    return {
      duration: 0.01,
      ease: 'none',
    }
  }
  return animationConfig
}
