import React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { User, ShieldCheck } from 'lucide-react';

const Login = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-purple-50 flex items-center justify-center px-4 py-12">
      <div className="max-w-4xl w-full">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            Select User Type
          </h1>
          <p className="text-lg text-gray-600">
            Choose your role to continue to the platform
          </p>
        </div>

        {/* User Type Cards */}
        <div className="grid md:grid-cols-2 gap-8">
          {/* Student Card */}
          <RouterLink
            to="/student/login"
            className="group relative bg-white rounded-3xl p-8 shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 border-2 border-transparent hover:border-blue-500"
          >
            {/* Gradient Border on Hover */}
            <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-blue-500 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300 -z-10 blur-xl" />
            
            <div className="flex flex-col items-center text-center space-y-6">
              {/* Icon Container */}
              <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center transform group-hover:scale-110 transition-transform duration-300 shadow-lg">
                <User className="w-12 h-12 text-white" strokeWidth={2} />
              </div>

              {/* Text Content */}
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                  Student
                </h2>
                <p className="text-gray-600">
                  Access your projects and assignments
                </p>
              </div>

              {/* Action Button */}
              <div className="pt-4">
                <span className="inline-flex items-center px-6 py-3 rounded-xl bg-blue-600 text-white font-semibold group-hover:bg-blue-700 transition-colors">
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
            className="group relative bg-white rounded-3xl p-8 shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 border-2 border-transparent hover:border-purple-500"
          >
            {/* Gradient Border on Hover */}
            <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-purple-500 to-pink-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300 -z-10 blur-xl" />
            
            <div className="flex flex-col items-center text-center space-y-6">
              {/* Icon Container */}
              <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center transform group-hover:scale-110 transition-transform duration-300 shadow-lg">
                <ShieldCheck className="w-12 h-12 text-white" strokeWidth={2} />
              </div>

              {/* Text Content */}
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                  Admin
                </h2>
                <p className="text-gray-600">
                  Manage projects and monitor system
                </p>
              </div>

              {/* Action Button */}
              <div className="pt-4">
                <span className="inline-flex items-center px-6 py-3 rounded-xl bg-purple-600 text-white font-semibold group-hover:bg-purple-700 transition-colors">
                  Continue as Admin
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
            className="text-gray-600 hover:text-gray-900 font-medium transition-colors"
          >
            ← Back to Home
          </RouterLink>
        </div>
      </div>
    </div>
  );
};

export default Login;