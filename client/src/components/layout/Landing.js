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
  Lock,
  ArrowRight
} from 'lucide-react';
import Aurora from '../effects/Aurora';
import BlurText from '../effects/BlurText';
import LogoLoop from '../effects/LogoLoop';

// Import logos
import ReactLogo from '../../assets/images/React.svg';
import NodeLogo from '../../assets/images/Node.js.svg';
import ExpressLogo from '../../assets/images/Express.svg';
import MongoDBLogo from '../../assets/images/MongoDB.svg';
import SocketLogo from '../../assets/images/Socket.io.svg';
import ReduxLogo from '../../assets/images/Redux.svg';
import TailwindLogo from '../../assets/images/Tailwind CSS.svg';
import MaterialUILogo from '../../assets/images/Material UI.svg';
import GitLogo from '../../assets/images/Git.svg';
import ChatGPTLogo from '../../assets/images/chatgpt.svg';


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
      threshold: 0.15,
      rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('animate-slide-up');
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'translateY(0)';
        }
      });
    }, observerOptions);

    // Observe all feature cards
    const cards = document.querySelectorAll('.feature-card');
    cards.forEach(card => {
      card.style.opacity = '0';
      observer.observe(card);
    });

    // Observe workflow cards
    const workflowCards = document.querySelectorAll('.workflow-card');
    workflowCards.forEach(card => {
      observer.observe(card);
    });

    // Observe CTA section elements
    const ctaHeading = document.querySelector('.cta-heading');
    const ctaButtons = document.querySelector('.cta-buttons');
    if (ctaHeading) observer.observe(ctaHeading);
    if (ctaButtons) observer.observe(ctaButtons);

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
      gradient: 'from-[#741AB0] via-[#FF66D9] to-[#F7E9F1]'
    },
    {
      icon: Terminal,
      title: 'Containerized Terminal',
      description: 'Execute commands safely in Docker containers, providing a secure sandbox environment for code testing.',
      gradient: 'from-[#741AB0] via-[#FF66D9] to-[#F7E9F1]'
    },
    {
      icon: Code2,
      title: 'Integrated IDE',
      description: 'Edit code directly in the browser with a full-featured IDE complete with syntax highlighting and intelligent suggestions.',
      gradient: 'from-[#741AB0] via-[#FF66D9] to-[#F7E9F1]'
    },
    {
      icon: MessageSquare,
      title: 'Real-Time Chat',
      description: 'Instant communication between students and reviewers with Socket.io powered messaging for seamless collaboration.',
      gradient: 'from-[#741AB0] via-[#FF66D9] to-[#F7E9F1]'
    },
    {
      icon: Bot,
      title: 'AI Assistant',
      description: 'OpenAI integration helps both students and reviewers with code suggestions, debugging, and best practices.',
      gradient: 'from-[#741AB0] via-[#FF66D9] to-[#F7E9F1]'
    },
    {
      icon: Lock,
      title: 'Dual Access',
      description: 'Separate login portals for students and reviewers, each with tailored workflows and permissions.',
      gradient: 'from-[#741AB0] via-[#FF66D9] to-[#F7E9F1]'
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
              delay={150}
              animateBy="words"
              direction="top"
              className="text-[#f5f5f7] block mb-2 justify-center"
            />
            <BlurText
              text="Reimagined."
              delay={180}
              animateBy="words"
              direction="top"
              className="justify-center"
              gradient={true}
            />
          </h1>
          
          <p className="text-lg sm:text-xl md:text-2xl lg:text-3xl text-[#a1a1a6] mb-10 max-w-4xl mx-auto leading-relaxed font-inter">
            A powerful platform where students submit projects and reviewers provide real-time feedback through an integrated IDE, live chat, and AI assistance.
          </p>

          {/* CTA Button */}
          <div className="flex justify-center items-center">
            <Link
              to="/student/login"
              className="group px-10 py-4 rounded-full bg-gradient-to-b from-[#0A0A40] via-[#741AB0] to-[#FF66D9] text-white text-base md:text-lg font-medium transition-all duration-300 hover:scale-105 hover:shadow-[0_20px_40px_rgba(116,26,176,0.4)] inline-flex items-center gap-2 font-inter"
            >
              Get Started
              <ArrowRight className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </section>

      {/* Core Features Section - Premium Glassmorphism */}
      <section id="features" ref={featuresRef} className="py-32 px-6 md:px-10 bg-black relative overflow-hidden">
        {/* Background gradient orbs */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-[#741AB0] opacity-10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-[#FF66D9] opacity-10 rounded-full blur-3xl" />
        
        <div className="container mx-auto max-w-6xl relative z-10">
          {/* Section header */}
          <div className="text-center mb-20">
            <h2 className="text-4xl sm:text-5xl md:text-6xl font-semibold mb-4" style={{ letterSpacing: '-0.02em' }}>
              <span className="bg-gradient-to-r from-[#741AB0] via-[#FF66D9] to-[#F7E9F1] bg-clip-text text-transparent">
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
                    animationDelay: `${index * 200}ms`
                  }}
                >
                  {/* Glassmorphism card with premium styling */}
                  <div 
                    className="relative h-full p-8 rounded-3xl overflow-hidden transition-all duration-700 ease-out hover:scale-[1.02]"
                    style={{
                      background: 'rgba(255, 255, 255, 0.03)',
                      backdropFilter: 'blur(20px)',
                      WebkitBackdropFilter: 'blur(20px)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
                    }}
                  >
                    {/* Gradient glow on hover */}
                    <div className="absolute inset-0 bg-gradient-to-br from-[#741AB0]/10 to-[#FF66D9]/10 opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
                    
                    {/* Icon container with layered gradient effect */}
                    <div className="relative w-16 h-16 mb-6 rounded-2xl overflow-hidden transform group-hover:scale-110 group-hover:rotate-3 transition-all duration-700 ease-out">
                      {/* Outer gradient border */}
                      <div className="absolute inset-0 rounded-2xl p-[2px] bg-gradient-to-b from-[#741AB0] via-[#0A0A40] to-[#FF66D9]">
                        <div className="absolute inset-0 bg-[#0A0A40] rounded-2xl opacity-90"></div>
                      </div>
                      {/* Inner gradient layers */}
                      <div className="absolute inset-[2px] bg-[#0A0A40] rounded-2xl opacity-95"></div>
                      <div className="absolute inset-[2px] bg-gradient-to-r from-[#0A0A40] via-[#1a0a50] to-[#0A0A40] rounded-2xl opacity-90"></div>
                      <div className="absolute inset-[2px] bg-gradient-to-b from-[#741AB0]/40 via-[#1a0a50] to-[#FF66D9]/30 rounded-2xl opacity-80"></div>
                      <div className="absolute inset-[2px] bg-gradient-to-br from-[#FF66D9]/10 via-[#1a0a50] to-[#741AB0]/50 rounded-2xl"></div>
                      {/* Inner shadow glow */}
                      <div className="absolute inset-[2px] shadow-[inset_0_0_15px_rgba(255,102,217,0.15)] rounded-2xl"></div>
                      {/* Hover effect */}
                      <div className="absolute inset-[2px] opacity-0 transition-opacity duration-300 bg-gradient-to-r from-[#741AB0]/20 via-[#FF66D9]/10 to-[#741AB0]/20 group-hover:opacity-100 rounded-2xl"></div>
                      {/* Icon */}
                      <div className="relative w-full h-full flex items-center justify-center z-10">
                        <Icon className="w-8 h-8 text-white drop-shadow-[0_0_12px_rgba(255,102,217,0.4)]" strokeWidth={1.5} />
                      </div>
                    </div>

                    <h3 className="relative text-xl font-semibold mb-3 text-[#f5f5f7] group-hover:text-transparent group-hover:bg-gradient-to-b group-hover:from-[#741AB0] group-hover:via-[#FF66D9] group-hover:to-[#F7E9F1] group-hover:bg-clip-text transition-all duration-700">
                      {feature.title}
                    </h3>
                    
                    <p className="relative text-[#a1a1a6] leading-relaxed text-sm">
                      {feature.description}
                    </p>

                    {/* Bottom gradient line */}
                    <div className={`absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r ${feature.gradient} transform scale-x-0 group-hover:scale-x-100 transition-transform duration-700 origin-left`} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Built With Section */}
      <section id="built-with" className="py-32 px-6 md:px-10 bg-black relative overflow-hidden">
        <div className="container mx-auto max-w-6xl relative z-10">
          {/* Section header */}
          <div className="text-center mb-16">
            <h2 className="text-4xl sm:text-5xl md:text-6xl font-semibold mb-4 font-inter" style={{ letterSpacing: '-0.02em' }}>
              <span className="bg-gradient-to-r from-[#741AB0] via-[#FF66D9] to-[#F7E9F1] bg-clip-text text-transparent">
                Built With
              </span>
            </h2>
            <p className="text-[#a1a1a6] text-lg mt-6 max-w-2xl mx-auto font-inter">
              Powered by industry-leading technologies
            </p>
          </div>

          {/* Logo Loop */}
          <LogoLoop
            logos={[
              {
                node: (
                  <div className="flex flex-col items-center gap-3 px-6 py-4 rounded-2xl bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.1)]">
                    <img src={ReactLogo} alt="React" className="h-12 w-auto" />
                    <span className="text-sm font-medium text-[#a1a1a6] font-inter">React</span>
                  </div>
                ),
                alt: 'React'
              },
              {
                node: (
                  <div className="flex flex-col items-center gap-3 px-6 py-4 rounded-2xl bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.1)]">
                    <img src={NodeLogo} alt="Node.js" className="h-12 w-auto" />
                    <span className="text-sm font-medium text-[#a1a1a6] font-inter">Node.js</span>
                  </div>
                ),
                alt: 'Node.js'
              },
              {
                node: (
                  <div className="flex flex-col items-center gap-3 px-6 py-4 rounded-2xl bg-[rgba(255,255,255,0.08)] border border-[rgba(255,255,255,0.1)]">
                    <img src={ExpressLogo} alt="Express" className="h-12 w-auto brightness-0 invert" />
                    <span className="text-sm font-medium text-[#a1a1a6] font-inter">Express</span>
                  </div>
                ),
                alt: 'Express'
              },
              {
                node: (
                  <div className="flex flex-col items-center gap-3 px-6 py-4 rounded-2xl bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.1)]">
                    <img src={MongoDBLogo} alt="MongoDB" className="h-12 w-auto" />
                    <span className="text-sm font-medium text-[#a1a1a6] font-inter">MongoDB</span>
                  </div>
                ),
                alt: 'MongoDB'
              },
              {
                node: (
                  <div className="flex flex-col items-center gap-3 px-6 py-4 rounded-2xl bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.1)]">
                    <img src={SocketLogo} alt="Socket.io" className="h-12 invert w-auto" />
                    <span className="text-sm font-medium text-[#a1a1a6] font-inter">Socket.io</span>
                  </div>
                ),
                alt: 'Socket.io'
              },
              {
                node: (
                  <div className="flex flex-col items-center gap-3 px-6 py-4 rounded-2xl bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.1)]">
                    <img src={ReduxLogo} alt="Redux" className="h-12 w-auto" />
                    <span className="text-sm font-medium text-[#a1a1a6] font-inter">Redux</span>
                  </div>
                ),
                alt: 'Redux'
              },
              {
                node: (
                  <div className="flex flex-col items-center gap-3 px-6 py-4 rounded-2xl bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.1)]">
                    <img src={TailwindLogo} alt="Tailwind CSS" className="h-12 w-auto" />
                    <span className="text-sm font-medium text-[#a1a1a6] font-inter">Tailwind CSS</span>
                  </div>
                ),
                alt: 'Tailwind CSS'
              },
              {
                node: (
                  <div className="flex flex-col items-center gap-3 px-6 py-4 rounded-2xl bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.1)]">
                    <img src={MaterialUILogo} alt="Material UI" className="h-12 w-auto" />
                    <span className="text-sm font-medium text-[#a1a1a6] font-inter">Material UI</span>
                  </div>
                ),
                alt: 'Material UI'
              },
              {
                node: (
                  <div className="flex flex-col items-center gap-3 px-6 py-4 rounded-2xl bg-[rgba(255,255,255,0.08)] border border-[rgba(255,255,255,0.1)]">
                    <img src={GitLogo} alt="Git" className="h-12 w-auto brightness-0 invert                                                                                                                                                                                                                                                                       " />
                    <span className="text-sm font-medium text-[#a1a1a6] font-inter">Git</span>
                  </div>
                ),
                alt: 'Git'
              },
              {
                node: (
                  <div className="flex flex-col items-center gap-3 px-6 py-4 rounded-2xl bg-[rgba(255,255,255,0.08)] border border-[rgba(255,255,255,0.1)]">
                    <img src={ChatGPTLogo} alt="OpenAI" className="h-12 w-auto brightness-0 invert" />
                    <span className="text-sm font-medium text-[#a1a1a6] font-inter">OpenAI</span>
                  </div>
                ),
                alt: 'OpenAI'
              }
            ]}
            speed={50}
            logoHeight={80}
            gap={24}
            pauseOnHover={true}
            fadeOut={true}
            fadeOutColor="rgba(0, 0, 0, 1)"
            scaleOnHover={true}
            ariaLabel="Technologies used in this project"
          />
        </div>
      </section>

      {/* How It Works Section */}
      <section id="workflow" className="py-32 px-6 md:px-10 bg-gradient-to-b from-[rgba(116,26,176,0.05)] to-black">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-20">
            <h2 className="text-4xl sm:text-5xl md:text-6xl font-semibold mb-4 text-[#f5f5f7]" style={{ letterSpacing: '-0.02em' }}>
              How It Works
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 lg:gap-16">
            {workflow.map((item, index) => (
              <div 
                key={item.step} 
                className="workflow-card text-center opacity-0 transform translate-y-8 transition-all duration-700 ease-out"
                style={{ 
                  transitionDelay: `${index * 200}ms`
                }}
              >
                {/* Step number circle with layered gradient effect */}
                <div className="relative w-20 h-20 rounded-full overflow-hidden mx-auto mb-6">
                  {/* Outer gradient border */}
                  <div className="absolute inset-0 rounded-full p-[2px] bg-gradient-to-b from-[#741AB0] via-[#0A0A40] to-[#FF66D9]">
                    <div className="absolute inset-0 bg-[#0A0A40] rounded-full opacity-90"></div>
                  </div>
                  {/* Inner gradient layers */}
                  <div className="absolute inset-[2px] bg-[#0A0A40] rounded-full opacity-95"></div>
                  <div className="absolute inset-[2px] bg-gradient-to-r from-[#0A0A40] via-[#1a0a50] to-[#0A0A40] rounded-full opacity-90"></div>
                  <div className="absolute inset-[2px] bg-gradient-to-b from-[#741AB0]/40 via-[#1a0a50] to-[#FF66D9]/30 rounded-full opacity-80"></div>
                  <div className="absolute inset-[2px] bg-gradient-to-br from-[#FF66D9]/10 via-[#1a0a50] to-[#741AB0]/50 rounded-full"></div>
                  {/* Inner shadow glow */}
                  <div className="absolute inset-[2px] shadow-[inset_0_0_15px_rgba(255,102,217,0.15)] rounded-full"></div>
                  {/* Number */}
                  <div className="relative w-full h-full flex items-center justify-center z-10">
                    <span className="text-3xl font-semibold text-white drop-shadow-[0_0_12px_rgba(255,102,217,0.4)]">
                      {index + 1}
                    </span>
                  </div>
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
          <h2 className="cta-heading text-4xl sm:text-5xl md:text-6xl font-semibold mb-4 text-[#f5f5f7] opacity-0 transform translate-y-8 transition-all duration-700 ease-out" style={{ letterSpacing: '-0.02em' }}>
            Ready to transform your code review process?
          </h2>
          
          <div className="cta-buttons flex flex-col sm:flex-row gap-5 justify-center mt-10 opacity-0 transform translate-y-8 transition-all duration-700 ease-out" style={{ transitionDelay: '200ms' }}>
            <Link
              to="/student/login"
              className="px-10 py-4 rounded-full bg-gradient-to-b from-[#0A0A40] via-[#741AB0] to-[#FF66D9] text-white text-base md:text-lg font-medium transition-all duration-300 hover:scale-105 hover:shadow-[0_20px_40px_rgba(116,26,176,0.4)] inline-block"
            >
              Sign Up as Student
            </Link>
            
            <Link
              to="/admin/login"
              className="px-10 py-4 rounded-full bg-gradient-to-b from-[#0A0A40] via-[#741AB0] to-[#FF66D9] text-white text-base md:text-lg font-medium transition-all duration-300 hover:scale-105 hover:shadow-[0_20px_40px_rgba(116,26,176,0.4)] inline-block"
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