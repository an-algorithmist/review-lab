import React, { useState } from 'react';
import { Redirect } from 'react-router-dom';
import { connect } from 'react-redux';
import PropTypes from 'prop-types';
import { Formik, Form, Field } from 'formik';
import * as Yup from 'yup';
import { Mail, Lock, AlertCircle, ArrowLeft, ShieldCheck } from 'lucide-react';
import { Link as RouterLink } from 'react-router-dom';
import { loginAdmin } from '../../redux/actions/authActions';

// Validation schema
const LoginSchema = Yup.object().shape({
  email: Yup.string()
    .email('Enter a valid email')
    .required('Email is required'),
  password: Yup.string().required('Password is required'),
});

const AdminLogin = ({ loginAdmin, isAuthenticated, user }) => {
  const [showPassword, setShowPassword] = useState(false);

  // Redirect if logged in
  if (isAuthenticated && user) {
    return user.role === 'admin' ? (
      <Redirect to="/admin/dashboard" />
    ) : (
      <Redirect to="/student/dashboard" />
    );
  }

  return (
    <div className="min-h-screen bg-black flex items-center justify-center px-4 py-12 relative overflow-hidden">
      {/* Background gradient orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#741AB0] opacity-20 rounded-full blur-3xl animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#FF66D9] opacity-20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
      
      <div className="max-w-md w-full relative z-10">
        {/* Back Button */}
        <div className="mb-8">
          <RouterLink
            to="/login"
            className="inline-flex items-center px-5 py-2.5 rounded-full font-medium transition-all duration-300 hover:scale-105 active:scale-95"
            style={{
              background: 'rgba(255, 255, 255, 0.08)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              color: '#f5f5f7'
            }}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to user selection
          </RouterLink>
        </div>

        {/* Login Card - Premium Glassmorphism */}
        <div 
          className="rounded-3xl p-8 md:p-10"
          style={{
            background: 'rgba(255, 255, 255, 0.05)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
          }}
        >
          {/* Header */}
          <div className="text-center mb-8">
            <div className="relative w-16 h-16 rounded-2xl overflow-hidden mx-auto mb-4">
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
                <ShieldCheck className="w-8 h-8 text-white drop-shadow-[0_0_12px_rgba(255,102,217,0.4)]" strokeWidth={1.5} />
              </div>
            </div>
            <h1 className="text-3xl font-semibold text-[#f5f5f7] mb-2" style={{ letterSpacing: '-0.02em' }}>
              Reviewer Portal
            </h1>
            <p className="text-[#a1a1a6]">
              Review and collaborate on student projects with Review Lab
            </p>
          </div>

          {/* Form */}
          <Formik
            initialValues={{ email: '', password: '' }}
            validationSchema={LoginSchema}
            onSubmit={(values, { setSubmitting }) => {
              loginAdmin(values.email, values.password);
              setSubmitting(false);
            }}
          >
            {({ isSubmitting, errors, touched, values }) => (
              <Form className="space-y-6">
                {/* Email Field */}
                <div className="space-y-2">
                  <label htmlFor="email" className="block text-sm font-semibold text-[#f5f5f7]">
                    Email Address
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <Mail className="w-5 h-5 text-[#a1a1a6]" />
                    </div>
                    <Field
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="off"
                      autoFocus
                      className="w-full pl-12 pr-4 py-3 rounded-xl border transition-all duration-300 focus:outline-none text-[#f5f5f7] placeholder-[#a1a1a6]"
                      style={{
                        backgroundColor: touched.email && errors.email 
                          ? 'rgba(255, 0, 0, 0.05)' 
                          : values.email 
                          ? 'rgba(26, 10, 80, 0.6)' 
                          : 'rgba(255, 255, 255, 0.05)',
                        borderColor: touched.email && errors.email
                          ? '#ef4444'
                          : values.email
                          ? '#741AB0'
                          : 'rgba(255, 255, 255, 0.1)',
                        backdropFilter: 'blur(10px)',
                        WebkitBackdropFilter: 'blur(10px)',
                        boxShadow: 'none',
                        WebkitBoxShadow: 'none'
                      }}
                      placeholder="Enter your email"
                    />
                  </div>
                  {touched.email && errors.email && (
                    <div className="flex items-center gap-2 text-red-400 text-sm mt-1 animate-in slide-in-from-top-1">
                      <AlertCircle className="w-4 h-4" />
                      <span>{errors.email}</span>
                    </div>
                  )}
                </div>

                {/* Password Field */}
                <div className="space-y-2">
                  <label htmlFor="password" className="block text-sm font-semibold text-[#f5f5f7]">
                    Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <Lock className="w-5 h-5 text-[#a1a1a6]" />
                    </div>
                    <Field
                      id="password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="off"
                      className="w-full pl-12 pr-12 py-3 rounded-xl border transition-all duration-300 focus:outline-none text-[#f5f5f7] placeholder-[#a1a1a6]"
                      style={{
                        backgroundColor: touched.password && errors.password 
                          ? 'rgba(255, 0, 0, 0.05)' 
                          : values.password 
                          ? 'rgba(26, 10, 80, 0.6)' 
                          : 'rgba(255, 255, 255, 0.05)',
                        borderColor: touched.password && errors.password
                          ? '#ef4444'
                          : values.password
                          ? '#741AB0'
                          : 'rgba(255, 255, 255, 0.1)',
                        backdropFilter: 'blur(10px)',
                        WebkitBackdropFilter: 'blur(10px)',
                        boxShadow: 'none',
                        WebkitBoxShadow: 'none'
                      }}
                      placeholder="Enter your password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-4 flex items-center text-[#a1a1a6] hover:text-[#f5f5f7] transition-colors"
                    >
                      {showPassword ? (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                        </svg>
                      ) : (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      )}
                    </button>
                  </div>
                  {touched.password && errors.password && (
                    <div className="flex items-center gap-2 text-red-400 text-sm mt-1 animate-in slide-in-from-top-1">
                      <AlertCircle className="w-4 h-4" />
                      <span>{errors.password}</span>
                    </div>
                  )}
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 rounded-full bg-gradient-to-b from-[#0A0A40] via-[#741AB0] to-[#FF66D9] text-white font-medium shadow-lg hover:shadow-[0_20px_40px_rgba(116,26,176,0.4)] transform hover:scale-105 active:scale-95 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                >
                  {isSubmitting ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Loging in...
                    </span>
                  ) : (
                    'Log In'
                  )}
                </button>
              </Form>
            )}
          </Formik>
        </div>
      </div>
    </div>
  );
};

AdminLogin.propTypes = {
  loginAdmin: PropTypes.func.isRequired,
  isAuthenticated: PropTypes.bool,
  user: PropTypes.object
};

const mapStateToProps = (state) => ({
  isAuthenticated: state.auth.isAuthenticated,
  user: state.auth.user
});

export default connect(mapStateToProps, { loginAdmin })(AdminLogin);