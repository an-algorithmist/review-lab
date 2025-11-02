import React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { User, ShieldCheck } from 'lucide-react';

const Login = () => {
  return (
    <div className="min-h-screen bg-black flex items-center justify-center px-4 py-12 relative overflow-hidden">
      {/* Background gradient orbs */}
      {/*<div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#741AB0] opacity-20 rounded-full blur-3xl animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#FF66D9] opacity-20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />*/}
      
      <div className="max-w-4xl w-full relative z-10">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-semibold mb-4" style={{ letterSpacing: '-0.02em' }}>
            <span className="bg-gradient-to-r from-[#741AB0] via-[#FF66D9] to-[#F7E9F1] bg-clip-text text-transparent">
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
            <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-[#741AB0]/20 to-[#FF66D9]/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500 -z-10 blur-xl" />
            
            <div className="flex flex-col items-center text-center space-y-6 relative z-10">
              {/* Icon Container with layered gradient effect */}
              <div className="relative w-20 h-20 rounded-2xl overflow-hidden transform group-hover:scale-110 group-hover:rotate-3 transition-all duration-500">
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
                {/* Icon */}
                <div className="relative w-full h-full flex items-center justify-center z-10">
                  <User className="w-10 h-10 text-white drop-shadow-[0_0_12px_rgba(255,102,217,0.4)]" strokeWidth={1.5} />
                </div>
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
                <span className="inline-flex items-center px-8 py-3 rounded-full bg-gradient-to-b from-[#0A0A40] via-[#741AB0] to-[#FF66D9] text-white font-medium group-hover:shadow-[0_20px_40px_rgba(116,26,176,0.4)] transition-all duration-300">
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
            <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-[#741AB0]/20 to-[#FF66D9]/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500 -z-10 blur-xl" />
            
            <div className="flex flex-col items-center text-center space-y-6 relative z-10">
              {/* Icon Container with layered gradient effect */}
              <div className="relative w-20 h-20 rounded-2xl overflow-hidden transform group-hover:scale-110 group-hover:rotate-3 transition-all duration-500">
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
                {/* Icon */}
                <div className="relative w-full h-full flex items-center justify-center z-10">
                  <ShieldCheck className="w-10 h-10 text-white drop-shadow-[0_0_12px_rgba(255,102,217,0.4)]" strokeWidth={1.5} />
                </div>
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
                <span className="inline-flex items-center px-8 py-3 rounded-full bg-gradient-to-b from-[#0A0A40] via-[#741AB0] to-[#FF66D9] text-white font-medium group-hover:shadow-[0_20px_40px_rgba(116,26,176,0.4)] transition-all duration-300">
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
            className="inline-flex items-center justify-center px-6 py-3 rounded-full font-medium transition-all duration-300 hover:scale-105 active:scale-95"
            style={{
              background: 'rgba(255, 255, 255, 0.08)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              color: '#f5f5f7'
            }}
          >
            <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Home
          </RouterLink>
        </div>
      </div>
    </div>
  );
};

export default Login;