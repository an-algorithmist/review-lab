import React, { useEffect, useRef } from 'react'
import { Link, Redirect } from 'react-router-dom'
import { connect } from 'react-redux'
import PropTypes from 'prop-types'
import { motion } from 'framer-motion'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Code2, Terminal, FolderOpen } from 'lucide-react'
import { cn } from '../../lib/utils'
import { animations, durations } from '../../constants/animations'

gsap.registerPlugin(ScrollTrigger)

/**
 * Landing Page - Modern Apple-inspired design
 * Features: Gradient hero, GSAP animations, glassmorphism cards
 */
const Landing = ({ isAuthenticated }) => {
  const heroRef = useRef(null)
  const featuresRef = useRef(null)

  useEffect(() => {
    // Hero text animation
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
      
      tl.from('.hero-title', {
        y: 60,
        opacity: 0,
        duration: 1,
        delay: 0.2,
      })
      .from('.hero-subtitle', {
        y: 40,
        opacity: 0,
        duration: 0.8,
      }, '-=0.6')
      .from('.hero-buttons', {
        y: 30,
        opacity: 0,
        duration: 0.8,
      }, '-=0.5')

      // Feature cards scroll animation
      gsap.from('.feature-card', {
        scrollTrigger: {
          trigger: '.features-section',
          start: 'top 80%',
          toggleActions: 'play none none reverse',
        },
        y: 60,
        opacity: 0,
        stagger: 0.2,
        duration: 0.8,
        ease: 'power2.out',
      })
    }, heroRef)

    return () => ctx.revert()
  }, [])

  if (isAuthenticated) {
    return <Redirect to="/dashboard" />
  }

  const features = [
    {
      icon: FolderOpen,
      title: 'Project Submission',
      description: 'Students can easily submit their projects including source code, LaTeX documentation, and project details.',
      gradient: 'from-blue-500 to-purple-600',
    },
    {
      icon: Terminal,
      title: 'Interactive Terminal',
      description: 'Administrators can run and test student projects through an interactive web terminal with full command-line access.',
      gradient: 'from-purple-500 to-pink-600',
    },
    {
      icon: Code2,
      title: 'Project Management',
      description: 'Track project status, provide feedback, and download project files for offline review.',
      gradient: 'from-pink-500 to-orange-600',
    },
  ]

  return (
    <div ref={heroRef} className="min-h-screen">
      {/* Hero Section with Gradient Mesh Background */}
      <section className="relative min-h-[600px] flex items-center justify-center overflow-hidden bg-gradient-to-br from-apple-blue via-purple-600 to-purple-800">
        {/* Animated mesh gradient overlay */}
        <div className="absolute inset-0 opacity-30">
          <div className="absolute top-0 left-0 w-96 h-96 bg-blue-400 rounded-full mix-blend-multiply filter blur-3xl animate-pulse" />
          <div className="absolute top-0 right-0 w-96 h-96 bg-purple-400 rounded-full mix-blend-multiply filter blur-3xl animate-pulse delay-700" />
          <div className="absolute bottom-0 left-1/2 w-96 h-96 bg-pink-400 rounded-full mix-blend-multiply filter blur-3xl animate-pulse delay-1000" />
        </div>

        {/* Hero Content */}
        <div className="relative z-10 container mx-auto px-4 py-20 text-center">
          <motion.h1 
            className="hero-title text-5xl md:text-7xl font-bold text-white mb-6 leading-tight"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            Student Project
            <br />
            Management System
          </motion.h1>
          
          <p className="hero-subtitle text-xl md:text-2xl text-white/90 mb-12 max-w-3xl mx-auto font-light">
            A platform for students to submit projects and for administrators to review them with an interactive terminal
          </p>

          <div className="hero-buttons flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link
              to="/student/login"
              className={cn(
                "px-8 py-4 rounded-2xl font-semibold text-lg transition-all duration-300",
                "bg-white text-apple-blue hover:bg-white/90",
                "shadow-lg hover:shadow-xl hover:scale-105",
                "focus:outline-none focus:ring-4 focus:ring-white/50"
              )}
            >
              Student Login
            </Link>
            
            <Link
              to="/admin/login"
              className={cn(
                "px-8 py-4 rounded-2xl font-semibold text-lg transition-all duration-300",
                "bg-white/10 text-white border-2 border-white/30 backdrop-blur-sm",
                "hover:bg-white/20 hover:border-white/50",
                "shadow-lg hover:shadow-xl hover:scale-105",
                "focus:outline-none focus:ring-4 focus:ring-white/50"
              )}
            >
              Admin Login
            </Link>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 animate-bounce">
          <div className="w-6 h-10 rounded-full border-2 border-white/30 flex items-start justify-center p-2">
            <div className="w-1.5 h-3 bg-white/50 rounded-full" />
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section ref={featuresRef} className="features-section py-20 bg-apple-gray-50">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {features.map((feature, index) => {
              const Icon = feature.icon
              return (
                <motion.div
                  key={feature.title}
                  className="feature-card group"
                  whileHover={{ y: -8 }}
                  transition={{ duration: durations.base }}
                >
                  <div className={cn(
                    "relative h-full p-8 rounded-3xl",
                    "bg-white shadow-smooth hover:shadow-smooth-lg",
                    "transition-all duration-500",
                    "border border-apple-gray-200",
                    "overflow-hidden"
                  )}>
                    {/* Gradient border on hover */}
                    <div className={cn(
                      "absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500",
                      "bg-gradient-to-br", feature.gradient,
                      "rounded-3xl blur-xl"
                    )} style={{ zIndex: -1 }} />

                    {/* Icon with gradient */}
                    <div className={cn(
                      "w-16 h-16 mb-6 rounded-2xl flex items-center justify-center",
                      "bg-gradient-to-br", feature.gradient,
                      "shadow-lg transform group-hover:scale-110 transition-transform duration-300"
                    )}>
                      <Icon className="w-8 h-8 text-white" />
                    </div>

                    <h3 className="text-2xl font-semibold mb-4 text-apple-gray-900">
                      {feature.title}
                    </h3>
                    
                    <p className="text-apple-gray-600 leading-relaxed">
                      {feature.description}
                    </p>

                    {/* Decorative gradient line */}
                    <div className={cn(
                      "absolute bottom-0 left-0 right-0 h-1",
                      "bg-gradient-to-r", feature.gradient,
                      "transform scale-x-0 group-hover:scale-x-100",
                      "transition-transform duration-500 origin-left"
                    )} />
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Call to Action Section */}
      <section className="py-20 bg-gradient-to-br from-apple-gray-900 to-apple-gray-800 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-4xl md:text-5xl font-bold mb-6">
            Ready to get started?
          </h2>
          <p className="text-xl text-apple-gray-300 mb-8 max-w-2xl mx-auto">
            Join thousands of students and educators using our platform to streamline project submissions and reviews.
          </p>
          <Link
            to="/login"
            className={cn(
              "inline-block px-10 py-4 rounded-2xl font-semibold text-lg",
              "bg-white text-apple-gray-900",
              "hover:bg-apple-gray-100 hover:scale-105",
              "transition-all duration-300 shadow-xl",
              "focus:outline-none focus:ring-4 focus:ring-white/50"
            )}
          >
            Get Started Now
          </Link>
        </div>
      </section>
    </div>
  )
}

Landing.propTypes = {
  isAuthenticated: PropTypes.bool,
}

const mapStateToProps = state => ({
  isAuthenticated: state.auth.isAuthenticated,
})

export default connect(mapStateToProps)(Landing)
