import React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { User, ShieldCheck } from 'lucide-react';

const Login = () => {
  return (
    <div className="min-h-screen bg-black flex items-center justify-center px-4 py-12 relative overflow-hidden">
      {/* Background gradient orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#667eea] opacity-20 rounded-full blur-3xl animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#764ba2] opacity-20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
      
      <div className="max-w-4xl w-full relative z-10">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-semibold mb-4" style={{ letterSpacing: '-0.02em' }}>
            <span className="bg-gradient-to-r from-[#667eea] to-[#764ba2] bg-clip-text text-transparent">
              Welcome to Review Lab
            </span>
          </h1>
          <p className="text-lg text-[#a1a1a6]">
            Choose your role to continue to the platform
          </p>
        </div>

        {/* User Type Cards - Premium Glassmorphism */}
        <div className="grid md:grid-cols-2 gap-8">
          {/* Student Card */}
          <RouterLink
            to="/student/login"
            className="group relative rounded-3xl p-10 transition-all duration-500 hover:scale-105"
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
            }}
          >
            {/* Gradient glow on hover */}
            <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-[#667eea]/20 to-[#764ba2]/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500 -z-10 blur-xl" />
            
            <div className="flex flex-col items-center text-center space-y-6 relative z-10">
              {/* Icon Container */}
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#667eea] to-[#764ba2] flex items-center justify-center transform group-hover:scale-110 group-hover:rotate-3 transition-all duration-500 shadow-lg">
                <User className="w-10 h-10 text-white" strokeWidth={1.5} />
              </div>

              {/* Text Content */}
              <div>
                <h2 className="text-2xl font-semibold text-[#f5f5f7] mb-2">
                  Student
                </h2>
                <p className="text-[#a1a1a6]">
                  Submit and manage your projects
                </p>
              </div>

              {/* Action Button */}
              <div className="pt-4">
                <span className="inline-flex items-center px-8 py-3 rounded-full bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white font-medium group-hover:shadow-[0_20px_40px_rgba(102,126,234,0.4)] transition-all duration-300">
                  Continue as Student
                  <svg className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </span>
              </div>
            </div>
          </RouterLink>

          {/* Admin Card */}
          <RouterLink
            to="/admin/login"
            className="group relative rounded-3xl p-10 transition-all duration-500 hover:scale-105"
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
            }}
          >
            {/* Gradient glow on hover */}
            <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-[#667eea]/20 to-[#764ba2]/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500 -z-10 blur-xl" />
            
            <div className="flex flex-col items-center text-center space-y-6 relative z-10">
              {/* Icon Container */}
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#667eea] to-[#764ba2] flex items-center justify-center transform group-hover:scale-110 group-hover:rotate-3 transition-all duration-500 shadow-lg">
                <ShieldCheck className="w-10 h-10 text-white" strokeWidth={1.5} />
              </div>

              {/* Text Content */}
              <div>
                <h2 className="text-2xl font-semibold text-[#f5f5f7] mb-2">
                  Reviewer
                </h2>
                <p className="text-[#a1a1a6]">
                  Review and provide feedback on projects
                </p>
              </div>

              {/* Action Button */}
              <div className="pt-4">
                <span className="inline-flex items-center px-8 py-3 rounded-full bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white font-medium group-hover:shadow-[0_20px_40px_rgba(102,126,234,0.4)] transition-all duration-300">
                  Continue as Reviewer
                  <svg className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </span>
              </div>
            </div>
          </RouterLink>
        </div>

        {/* Back to Home Link */}
        <div className="text-center mt-8">
          <RouterLink
            to="/"
            className="text-[#a1a1a6] hover:text-[#f5f5f7] font-medium transition-colors"
          >
            ← Back to Home
          </RouterLink>
        </div>
      </div>
    </div>
  );
};

export default Login;