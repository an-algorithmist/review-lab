import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

// Register GSAP plugins
if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger)
}

/**
 * Custom hook for GSAP animations
 * Provides a safe way to use GSAP with React
 * Automatically cleans up animations on unmount
 * 
 * @param {object} options - Configuration options
 * @param {boolean} options.scope - Whether to use gsap.context for scoping
 * @returns {object} - { animate, timeline, ctx }
 * 
 * @example
 * const { animate } = useGSAP()
 * 
 * useEffect(() => {
 *   animate('.element', { opacity: 1, duration: 1 })
 * }, [])
 */
export const useGSAP = (options = {}) => {
  const { scope = true } = options
  const contextRef = useRef(null)
  const scopeRef = useRef(null)

  useEffect(() => {
    if (scope) {
      contextRef.current = gsap.context(() => {}, scopeRef.current)
    }

    return () => {
      if (contextRef.current) {
        contextRef.current.revert()
      }
    }
  }, [scope])

  /**
   * Animate elements with GSAP
   * @param {string|Element} target - Selector or element to animate
   * @param {object} vars - GSAP animation variables
   * @returns {gsap.core.Tween}
   */
  const animate = (target, vars) => {
    if (contextRef.current) {
      return contextRef.current.add(() => gsap.to(target, vars))
    }
    return gsap.to(target, vars)
  }

  /**
   * Create a GSAP timeline
   * @param {object} vars - Timeline configuration
   * @returns {gsap.core.Timeline}
   */
  const timeline = (vars = {}) => {
    if (contextRef.current) {
      return contextRef.current.add(() => gsap.timeline(vars))
    }
    return gsap.timeline(vars)
  }

  /**
   * Animate from a starting state
   * @param {string|Element} target - Selector or element to animate
   * @param {object} vars - GSAP animation variables
   * @returns {gsap.core.Tween}
   */
  const animateFrom = (target, vars) => {
    if (contextRef.current) {
      return contextRef.current.add(() => gsap.from(target, vars))
    }
    return gsap.from(target, vars)
  }

  /**
   * Set immediate properties without animation
   * @param {string|Element} target - Selector or element
   * @param {object} vars - Properties to set
   */
  const set = (target, vars) => {
    if (contextRef.current) {
      return contextRef.current.add(() => gsap.set(target, vars))
    }
    return gsap.set(target, vars)
  }

  return {
    scopeRef,
    animate,
    animateFrom,
    timeline,
    set,
    ctx: contextRef.current,
  }
}

/**
 * Hook for scroll-triggered animations
 * @param {Function} animationFn - Function containing GSAP animations
 * @param {Array} deps - Dependency array
 * 
 * @example
 * useScrollAnimation(() => {
 *   gsap.from('.card', {
 *     scrollTrigger: {
 *       trigger: '.cards-container',
 *       start: 'top 80%'
 *     },
 *     y: 50,
 *     opacity: 0,
 *     stagger: 0.2
 *   })
 * }, [])
 */
export const useScrollAnimation = (animationFn, deps = []) => {
  useEffect(() => {
    const ctx = gsap.context(() => {
      animationFn()
    })

    return () => {
      ctx.revert()
      ScrollTrigger.getAll().forEach(trigger => trigger.kill())
    }
  }, deps)
}

/**
 * Hook for hover animations using GSAP quickTo
 * Provides smooth, performance-optimized hover effects
 * 
 * @param {React.RefObject} ref - Element ref to attach hover effect
 * @param {object} options - Animation options
 * 
 * @example
 * const buttonRef = useRef(null)
 * useHoverAnimation(buttonRef, { scale: 1.05, duration: 0.3 })
 */
export const useHoverAnimation = (ref, options = {}) => {
  const { scale = 1.05, duration = 0.3 } = options

  useEffect(() => {
    const element = ref.current
    if (!element) return

    const handleMouseEnter = () => {
      gsap.to(element, { scale, duration, ease: 'power2.out' })
    }

    const handleMouseLeave = () => {
      gsap.to(element, { scale: 1, duration, ease: 'power2.out' })
    }

    element.addEventListener('mouseenter', handleMouseEnter)
    element.addEventListener('mouseleave', handleMouseLeave)

    return () => {
      element.removeEventListener('mouseenter', handleMouseEnter)
      element.removeEventListener('mouseleave', handleMouseLeave)
    }
  }, [ref, scale, duration])
}
