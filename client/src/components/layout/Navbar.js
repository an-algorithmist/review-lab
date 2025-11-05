import React, { useState, useEffect } from "react";
import { Link as RouterLink } from "react-router-dom";
import { connect } from "react-redux";
import PropTypes from "prop-types";
import { Menu, X } from "lucide-react";
import { logout } from "../../redux/actions/authActions";

const Navbar = ({ auth: { isAuthenticated, loading, user }, logout }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [hideNavbar, setHideNavbar] = useState(false);

  // Listen for custom events to hide/show navbar when IDE opens
  useEffect(() => {
    const handleIdeOpen = () => setHideNavbar(true);
    const handleIdeClose = () => setHideNavbar(false);

    window.addEventListener('ide-open', handleIdeOpen);
    window.addEventListener('ide-close', handleIdeClose);

    return () => {
      window.removeEventListener('ide-open', handleIdeOpen);
      window.removeEventListener('ide-close', handleIdeClose);
    };
  }, []);

  // If navbar should be hidden, don't render it
  if (hideNavbar) {
    return null;
  }

  const handleLogout = () => {
    setMenuOpen(false);
    setShowLogoutModal(false);
    logout();
  };

  const getBrandLink = () => {
    if (user && user.role === "admin") {
      return "/admin/dashboard";
    } else if (user && user.role === "student") {
      return "/student/dashboard";
    }
    return "/";
  };

  const getBrandText = () => {
    if (user && user.role === "admin") {
      return "Review Lab";
    } else if (user && user.role === "student") {
      return "Review Lab";
    }
    return "Review Lab";
  };

  return (
    <>
      {/* Floating Navbar with Enhanced Glassmorphism */}
      <nav
        className="fixed left-1/2 transform -translate-x-1/2 z-50 transition-all duration-300 rounded-full mt-4"
        style={{
          background: 'rgba(0, 0, 0, 0.4)',
          backdropFilter: 'blur(30px)',
          WebkitBackdropFilter: 'blur(30px)',
          border: '1px solid rgba(255, 255, 255, 0.18)',
          boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.5), inset 0 1px 0 0 rgba(255, 255, 255, 0.15), 0 0 20px rgba(102, 126, 234, 0.1)',
          width: 'calc(100% - 2rem)',
          maxWidth: '1200px'
        }}
      >
        {/* Top edge shine */}
        <div 
          className="absolute top-0 left-0 right-0 h-px rounded-full"
          style={{
            background: 'linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3) 50%, transparent)',
            filter: 'blur(0.5px)'
          }}
        />
        <div className="px-6 md:px-10">
          <div className="flex items-center justify-between py-4">
            {/* Brand */}
            <RouterLink
              to={getBrandLink()}
              className="flex items-center gap-3 group"
            >
              <img 
                src="/logo.svg" 
                alt="Review Lab Logo" 
                className="h-14 w-14 transition-transform duration-300 group-hover:scale-110"
              />
              <span className="text-2xl font-semibold bg-gradient-to-r from-[#741AB0] via-[#FF66D9] to-[#F7E9F1] bg-clip-text text-transparent">
                {getBrandText()}
              </span>
            </RouterLink>

            {/* Desktop Nav Links */}
            <div className="hidden md:flex items-center gap-6">
              {!isAuthenticated && (
                <>
                  <a
                    href="#features"
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="text-[#f5f5f7] text-sm transition-opacity duration-300 hover:opacity-70 cursor-pointer"
                  >
                    Features
                  </a>
                  <a
                    href="#workflow"
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById('workflow')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="text-[#f5f5f7] text-sm transition-opacity duration-300 hover:opacity-70 cursor-pointer"
                  >
                    How It Works
                  </a>
                </>
              )}
              {!loading && (isAuthenticated ? (
                <>
                  <RouterLink
                    to={user && user.role === "admin" ? "/admin/dashboard" : "/student/dashboard"}
                    className="text-[#f5f5f7] text-sm transition-opacity duration-300 hover:opacity-70"
                  >
                    Dashboard
                  </RouterLink>
                  <button
                    onClick={() => setShowLogoutModal(true)}
                    className="px-5 py-2.5 rounded-full text-sm font-semibold transition-all hover:opacity-90 active:scale-95"
                    style={{
                      background: 'rgba(239, 68, 68, 0.2)',
                      border: '1px solid rgba(239, 68, 68, 0.5)',
                      color: '#fca5a5',
                      minWidth: '90px'
                    }}
                  >
                    Logout
                  </button>
                </>
              ) : (
                <div className="relative group">
                  <RouterLink
                    to="/login/"
                    className="relative inline-block p-px font-semibold leading-6 text-white shadow-2xl cursor-pointer rounded-full shadow-zinc-900 transition-transform duration-300 ease-in-out hover:scale-105 active:scale-95"
                    style={{
                      background: '#1a1a1a'
                    }}
                  >
                    <span
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-[#0A0A40] via-[#741AB0] to-[#FF66D9] p-[2px] opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                    ></span>

                    <span className="relative z-10 block px-6 py-2.5 rounded-full bg-black">
                      <div className="relative z-10 flex items-center space-x-2">
                        <span className="transition-all duration-500 group-hover:translate-x-1 text-sm">
                          Login
                        </span>
                        <svg
                          className="w-4 h-4 transition-transform duration-500 group-hover:translate-x-1"
                          aria-hidden="true"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            clipRule="evenodd"
                            d="M8.22 5.22a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.75.75 0 0 1-1.06-1.06L11.94 10 8.22 6.28a.75.75 0 0 1 0-1.06Z"
                            fillRule="evenodd"
                          ></path>
                        </svg>
                      </div>
                    </span>
                  </RouterLink>
                </div>
              ))}
            </div>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="md:hidden flex items-center justify-center w-10 h-10 text-[#f5f5f7]"
              aria-label="Toggle menu"
            >
              {menuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {menuOpen && (
          <div className="md:hidden border-t" style={{
            background: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(30px)',
            WebkitBackdropFilter: 'blur(30px)',
            borderTop: '1px solid rgba(255, 255, 255, 0.15)'
          }}>
            <div className="px-6 py-4 space-y-4">
              {!isAuthenticated && (
                <>
                  <a
                    href="#features"
                    onClick={(e) => {
                      e.preventDefault();
                      setMenuOpen(false);
                      document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="block text-[#f5f5f7] text-sm py-2 transition-opacity duration-300 hover:opacity-70 cursor-pointer"
                  >
                    Features
                  </a>
                  <a
                    href="#workflow"
                    onClick={(e) => {
                      e.preventDefault();
                      setMenuOpen(false);
                      document.getElementById('workflow')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="block text-[#f5f5f7] text-sm py-2 transition-opacity duration-300 hover:opacity-70 cursor-pointer"
                  >
                    How It Works
                  </a>
                </>
              )}
              {!loading && (isAuthenticated ? (
                <>
                  <RouterLink
                    to={user && user.role === "admin" ? "/admin/dashboard" : "/student/dashboard"}
                    onClick={() => setMenuOpen(false)}
                    className="block text-[#f5f5f7] text-base py-3 px-4 rounded-xl transition-all hover:bg-white/10 active:scale-95"
                  >
                    Dashboard
                  </RouterLink>
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      setShowLogoutModal(true);
                    }}
                    className="block w-full text-center text-base py-4 px-6 rounded-full font-semibold transition-all mt-3 active:scale-95"
                    style={{
                      background: 'rgba(239, 68, 68, 0.2)',
                      border: '1px solid rgba(239, 68, 68, 0.5)',
                      color: '#fca5a5',
                      minHeight: '48px'
                    }}
                  >
                    Logout
                  </button>
                </>
              ) : (
                <div className="relative group">
                  <RouterLink
                    to="/login/"
                    onClick={() => setMenuOpen(false)}
                    className="relative inline-block w-full p-px font-semibold leading-6 text-white shadow-2xl cursor-pointer rounded-full shadow-zinc-900 transition-transform duration-300 ease-in-out hover:scale-105 active:scale-95 mt-3"
                    style={{
                      background: '#1a1a1a'
                    }}
                  >
                    <span
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-[#0A0A40] via-[#741AB0] to-[#FF66D9] p-[2px] opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                    ></span>

                    <span className="relative z-10 block px-6 py-4 rounded-full bg-black">
                      <div className="relative z-10 flex items-center justify-center space-x-2">
                        <span className="transition-all duration-500 group-hover:translate-x-1 text-base">
                          Login
                        </span>
                        <svg
                          className="w-5 h-5 transition-transform duration-500 group-hover:translate-x-1"
                          aria-hidden="true"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            clipRule="evenodd"
                            d="M8.22 5.22a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.75.75 0 0 1-1.06-1.06L11.94 10 8.22 6.28a.75.75 0 0 1 0-1.06Z"
                            fillRule="evenodd"
                          ></path>
                        </svg>
                      </div>
                    </span>
                  </RouterLink>
                </div>
              ))}
            </div>
          </div>
        )}
      </nav>

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div 
          className="fixed inset-0 flex items-center justify-center z-[60]"
          style={{ background: 'rgba(0, 0, 0, 0.8)' }}
          onClick={() => setShowLogoutModal(false)}
        >
          <div 
            className="rounded-3xl p-8 max-w-md w-full mx-4"
            style={{
              background: 'rgba(0, 0, 0, 0.9)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-2xl font-bold mb-4" style={{ 
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}>
              Confirm Logout
            </h3>
            <p className="mb-6" style={{ color: '#a1a1a6' }}>
              Are you sure you want to logout from your account?
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => setShowLogoutModal(false)}
                className="flex-1 px-6 py-3.5 rounded-full text-base font-semibold transition-all hover:opacity-90 active:scale-95"
                style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  color: '#f5f5f7',
                  minHeight: '48px'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleLogout}
                className="flex-1 px-6 py-3.5 rounded-full text-base font-semibold transition-all hover:opacity-90 active:scale-95"
                style={{
                  background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                  color: '#fff',
                  minHeight: '48px'
                }}
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

Navbar.propTypes = {
  logout: PropTypes.func.isRequired,
  auth: PropTypes.object.isRequired,
};

const mapStateToProps = (state) => ({
  auth: state.auth,
});

export default connect(mapStateToProps, { logout })(Navbar);
