import React, { useEffect } from 'react';
import { Link, Redirect } from 'react-router-dom';
import { connect } from 'react-redux';
import PropTypes from 'prop-types';
import { FolderOpen, Terminal, Code2 } from 'lucide-react';

/**
 * Landing Page - Modern Apple-inspired design
 * Features: Gradient hero, smooth animations, glassmorphism cards
 */
const Landing = ({ isAuthenticated }) => {
  useEffect(() => {
    // Add entrance animation class
    const hero = document.querySelector('.hero-section');
    if (hero) {
      hero.classList.add('animate-fade-in');
    }
  }, []);

  if (isAuthenticated) {
    return <Redirect to="/dashboard" />;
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
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section with Gradient Background */}
      <section className="hero-section relative min-h-[600px] flex items-center justify-center overflow-hidden bg-gradient-to-br from-blue-600 via-purple-600 to-purple-800">
        {/* Animated mesh gradient overlay */}
        <div className="absolute inset-0 opacity-30">
          <div className="absolute top-0 left-0 w-96 h-96 bg-blue-400 rounded-full mix-blend-multiply filter blur-3xl animate-pulse" />
          <div className="absolute top-0 right-0 w-96 h-96 bg-purple-400 rounded-full mix-blend-multiply filter blur-3xl animate-pulse" style={{ animationDelay: '700ms' }} />
          <div className="absolute bottom-0 left-1/2 w-96 h-96 bg-pink-400 rounded-full mix-blend-multiply filter blur-3xl animate-pulse" style={{ animationDelay: '1000ms' }} />
        </div>

        {/* Hero Content */}
        <div className="relative z-10 container mx-auto px-4 py-20 text-center">
          <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
            Student Project
            <br />
            Management System
          </h1>
          
          <p className="text-xl md:text-2xl text-white/90 mb-12 max-w-3xl mx-auto font-light">
            A platform for students to submit projects and for administrators to review them with an interactive terminal
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link
              to="/student/login"
              className="px-8 py-4 rounded-2xl font-semibold text-lg transition-all duration-300 bg-white text-blue-600 hover:bg-white/90 shadow-lg hover:shadow-xl hover:scale-105 focus:outline-none focus:ring-4 focus:ring-white/50"
            >
              Student Login
            </Link>
            
            <Link
              to="/admin/login"
              className="px-8 py-4 rounded-2xl font-semibold text-lg transition-all duration-300 bg-white/10 text-white border-2 border-white/30 backdrop-blur-sm hover:bg-white/20 hover:border-white/50 shadow-lg hover:shadow-xl hover:scale-105 focus:outline-none focus:ring-4 focus:ring-white/50"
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
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="group transform transition-all duration-300 hover:-translate-y-2"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="relative h-full p-8 rounded-3xl bg-white shadow-lg hover:shadow-2xl transition-all duration-500 border border-gray-200 overflow-hidden">
                    {/* Gradient border on hover */}
                    <div 
                      className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-br ${feature.gradient} rounded-3xl blur-xl`}
                      style={{ zIndex: -1 }} 
                    />

                    {/* Icon with gradient */}
                    <div className={`w-16 h-16 mb-6 rounded-2xl flex items-center justify-center bg-gradient-to-br ${feature.gradient} shadow-lg transform group-hover:scale-110 transition-transform duration-300`}>
                      <Icon className="w-8 h-8 text-white" />
                    </div>

                    <h3 className="text-2xl font-semibold mb-4 text-gray-900">
                      {feature.title}
                    </h3>
                    
                    <p className="text-gray-600 leading-relaxed">
                      {feature.description}
                    </p>

                    {/* Decorative gradient line */}
                    <div className={`absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r ${feature.gradient} transform scale-x-0 group-hover:scale-x-100 transition-transform duration-500 origin-left`} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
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