import React, { useEffect, useRef } from 'react';
import { Link, Redirect } from 'react-router-dom';
import { connect } from 'react-redux';
import PropTypes from 'prop-types';
import { 
  Upload, 
  Terminal, 
  Code2, 
  MessageSquare,
  Bot,
  Lock
} from 'lucide-react';
import Aurora from '../effects/Aurora';
import BlurText from '../effects/BlurText';

/**
 * Landing Page - Premium Apple-inspired design
 * Features: Glassmorphism, gradient text, smooth scroll animations, floating elements
 */
const Landing = ({ isAuthenticated }) => {
  const heroRef = useRef(null);
  const featuresRef = useRef(null);

  useEffect(() => {
    // Intersection Observer for scroll animations
    const observerOptions = {
      threshold: 0.1,
      rootMargin: '0px 0px -100px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('animate-slide-up');
          entry.target.style.opacity = '1';
        }
      });
    }, observerOptions);

    // Observe all feature cards
    const cards = document.querySelectorAll('.feature-card');
    cards.forEach(card => {
      card.style.opacity = '0';
      observer.observe(card);
    });

    return () => observer.disconnect();
  }, []);

  if (isAuthenticated) {
    return <Redirect to="/dashboard" />;
  }

  const features = [
    {
      icon: Upload,
      title: 'Smart Submissions',
      description: 'Students can easily submit projects with descriptions, zip files, and LaTeX documentation all in one place.',
      gradient: 'from-[#667eea] to-[#764ba2]'
    },
    {
      icon: Terminal,
      title: 'Containerized Terminal',
      description: 'Execute commands safely in Docker containers, providing a secure sandbox environment for code testing.',
      gradient: 'from-[#667eea] to-[#764ba2]'
    },
    {
      icon: Code2,
      title: 'Integrated IDE',
      description: 'Edit code directly in the browser with a full-featured IDE complete with syntax highlighting and intelligent suggestions.',
      gradient: 'from-[#667eea] to-[#764ba2]'
    },
    {
      icon: MessageSquare,
      title: 'Real-Time Chat',
      description: 'Instant communication between students and reviewers with Socket.io powered messaging for seamless collaboration.',
      gradient: 'from-[#667eea] to-[#764ba2]'
    },
    {
      icon: Bot,
      title: 'AI Assistant',
      description: 'OpenAI integration helps both students and reviewers with code suggestions, debugging, and best practices.',
      gradient: 'from-[#667eea] to-[#764ba2]'
    },
    {
      icon: Lock,
      title: 'Dual Access',
      description: 'Separate login portals for students and reviewers, each with tailored workflows and permissions.',
      gradient: 'from-[#667eea] to-[#764ba2]'
    }
  ];



  const workflow = [
    {
      step: '01',
      title: 'Submit',
      description: 'Students log in and upload their projects with all necessary files and documentation'
    },
    {
      step: '02',
      title: 'Review',
      description: 'Reviewers access submissions and begin examining code in the integrated IDE'
    },
    {
      step: '03',
      title: 'Collaborate',
      description: 'Real-time chat enables instant feedback and clarification between both parties'
    },
    {
      step: '04',
      title: 'Improve',
      description: 'Students iterate on feedback with AI assistance and containerized testing'
    }
  ];

  return (
    <div className="min-h-screen bg-black landing-page">
      {/* Hero Section - Full viewport with Aurora background */}
      <section 
        ref={heroRef}
        className="relative min-h-screen flex items-center justify-center overflow-hidden pt-20"
      >
        {/* Aurora Background */}
        <div className="absolute inset-0 w-full h-full opacity-60">
          <Aurora 
            colorStops={['#667eea', '#764ba2', '#667eea']}
            amplitude={1.5}
            blend={0.6}
            speed={0.8}
          />
        </div>
        
        {/* Hero Content */}
        <div className="relative z-10 container mx-auto px-6 md:px-10 py-32 text-center max-w-6xl">
          {/* Main headline with gradient text and blur animation */}
          <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-semibold mb-5 leading-tight" style={{ letterSpacing: '-0.02em' }}>
            <BlurText
              text="Code Review."
              delay={50}
              animateBy="words"
              direction="top"
              className="text-[#f5f5f7] block mb-2 justify-center"
            />
            <BlurText
              text="Reimagined."
              delay={60}
              animateBy="words"
              direction="top"
              className="justify-center"
              gradient={true}
            />
          </h1>
          
          <p className="text-lg sm:text-xl md:text-2xl lg:text-3xl text-[#a1a1a6] mb-10 max-w-4xl mx-auto leading-relaxed">
            A powerful platform where students submit projects and reviewers provide real-time feedback through an integrated IDE, live chat, and AI assistance.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-5 justify-center items-center">
            <Link
              to="/student/login"
              className="px-10 py-4 rounded-full bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white text-base md:text-lg font-medium transition-all duration-300 hover:scale-105 hover:shadow-[0_20px_40px_rgba(102,126,234,0.4)] inline-block"
            >
              Get Started
            </Link>
            
            <Link
              to="/admin/login"
              className="px-10 py-4 rounded-full bg-transparent text-[#667eea] text-base md:text-lg font-medium border-2 border-[#667eea] transition-all duration-300 hover:bg-[rgba(102,126,234,0.1)] inline-block"
            >
              Learn More
            </Link>
          </div>
        </div>
      </section>

      {/* Core Features Section - Premium Glassmorphism */}
      <section id="features" ref={featuresRef} className="py-32 px-6 md:px-10 bg-black relative overflow-hidden">
        {/* Background gradient orbs */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-[#667eea] opacity-10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-[#764ba2] opacity-10 rounded-full blur-3xl" />
        
        <div className="container mx-auto max-w-6xl relative z-10">
          {/* Section header */}
          <div className="text-center mb-20">
            <h2 className="text-4xl sm:text-5xl md:text-6xl font-semibold mb-4" style={{ letterSpacing: '-0.02em' }}>
              <span className="bg-gradient-to-r from-[#667eea] to-[#764ba2] bg-clip-text text-transparent">
                Powerful Features
              </span>
            </h2>
            <p className="text-[#a1a1a6] text-lg mt-6 max-w-2xl mx-auto">
              Everything you need for seamless code review and collaboration
            </p>
          </div>

          {/* Feature cards grid - Premium Glassmorphism */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="feature-card group"
                  style={{ 
                    opacity: 0,
                    animationDelay: `${index * 150}ms`
                  }}
                >
                  {/* Glassmorphism card with premium styling */}
                  <div 
                    className="relative h-full p-8 rounded-3xl overflow-hidden transition-all duration-500 hover:scale-105"
                    style={{
                      background: 'rgba(255, 255, 255, 0.03)',
                      backdropFilter: 'blur(20px)',
                      WebkitBackdropFilter: 'blur(20px)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
                    }}
                  >
                    {/* Gradient glow on hover */}
                    <div className="absolute inset-0 bg-gradient-to-br from-[#667eea]/10 to-[#764ba2]/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    
                    {/* Icon container with gradient */}
                    <div className={`relative w-16 h-16 mb-6 rounded-2xl flex items-center justify-center bg-gradient-to-br ${feature.gradient} transform group-hover:scale-110 transition-all duration-500 shadow-lg`}>
                      <Icon className="w-8 h-8 text-white" strokeWidth={1.5} />
                    </div>

                    <h3 className="relative text-xl font-semibold mb-3 text-[#f5f5f7] group-hover:text-transparent group-hover:bg-gradient-to-r group-hover:from-[#667eea] group-hover:to-[#764ba2] group-hover:bg-clip-text transition-all duration-500">
                      {feature.title}
                    </h3>
                    
                    <p className="relative text-[#a1a1a6] leading-relaxed text-sm">
                      {feature.description}
                    </p>

                    {/* Bottom gradient line */}
                    <div className={`absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r ${feature.gradient} transform scale-x-0 group-hover:scale-x-100 transition-transform duration-500 origin-left`} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="workflow" className="py-32 px-6 md:px-10 bg-gradient-to-b from-[rgba(102,126,234,0.05)] to-black">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-20">
            <h2 className="text-4xl sm:text-5xl md:text-6xl font-semibold mb-4 text-[#f5f5f7]" style={{ letterSpacing: '-0.02em' }}>
              How It Works
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 lg:gap-16">
            {workflow.map((item, index) => (
              <div key={item.step} className="text-center">
                {/* Step number circle */}
                <div className="w-20 h-20 rounded-full bg-gradient-to-r from-[#667eea] to-[#764ba2] flex items-center justify-center mx-auto mb-6 text-3xl font-semibold text-white">
                  {index + 1}
                </div>
                <h3 className="text-2xl font-semibold text-[#f5f5f7] mb-4">
                  {item.title}
                </h3>
                <p className="text-[#a1a1a6] leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>



      {/* Final CTA Section */}
      <section className="py-32 px-6 md:px-10 bg-black">
        <div className="container mx-auto max-w-4xl text-center">
          <h2 className="text-4xl sm:text-5xl md:text-6xl font-semibold mb-4 text-[#f5f5f7]" style={{ letterSpacing: '-0.02em' }}>
            Ready to transform your code review process?
          </h2>
          
          <div className="flex flex-col sm:flex-row gap-5 justify-center mt-10">
            <Link
              to="/student/login"
              className="px-10 py-4 rounded-full bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white text-base md:text-lg font-medium transition-all duration-300 hover:scale-105 hover:shadow-[0_20px_40px_rgba(102,126,234,0.4)] inline-block"
            >
              Sign Up as Student
            </Link>
            
            <Link
              to="/admin/login"
              className="px-10 py-4 rounded-full bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white text-base md:text-lg font-medium transition-all duration-300 hover:scale-105 hover:shadow-[0_20px_40px_rgba(102,126,234,0.4)] inline-block"
            >
              Sign Up as Reviewer
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="text-center py-16 px-6 border-t border-[rgba(255,255,255,0.1)] bg-black">
        <p className="text-[#a1a1a6]">&copy; 2025 Review Lab. Elevating code review education.</p>
      </footer>
    </div>
  );
};

Landing.propTypes = {
  isAuthenticated: PropTypes.bool,
};

const mapStateToProps = state => ({
  isAuthenticated: state.auth.isAuthenticated,
});

export default connect(mapStateToProps)(Landing);