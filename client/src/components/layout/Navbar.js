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
      {/* Floating Navbar with Glassmorphism */}
      <nav
        className="fixed left-1/2 transform -translate-x-1/2 z-50 transition-all duration-300 rounded-full mt-4"
        style={{
          background: 'rgba(0, 0, 0, 0.6)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
          width: 'calc(100% - 2rem)',
          maxWidth: '1200px'
        }}
      >
        <div className="px-6 md:px-10">
          <div className="flex items-center justify-between py-4">
            {/* Brand */}
            <RouterLink
              to={getBrandLink()}
              className="flex items-center gap-3 group"
            >
              <span className="text-2xl font-semibold bg-gradient-to-r from-[#667eea] to-[#764ba2] bg-clip-text text-transparent">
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
                    className="px-4 py-2 rounded-full text-sm font-medium transition-all"
                    style={{
                      background: 'rgba(239, 68, 68, 0.2)',
                      border: '1px solid rgba(239, 68, 68, 0.5)',
                      color: '#fca5a5'
                    }}
                  >
                    Logout
                  </button>
                </>
              ) : (
                <RouterLink
                  to="/login/"
                  className="px-4 py-2 rounded-full text-sm font-medium transition-all"
                  style={{
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: '#f5f5f7'
                  }}
                >
                  Login
                </RouterLink>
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
            background: 'rgba(0, 0, 0, 0.95)',
            backdropFilter: 'blur(20px)',
            borderTop: '1px solid rgba(255, 255, 255, 0.1)'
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
                    className="block text-[#f5f5f7] text-sm py-2 transition-opacity duration-300 hover:opacity-70"
                  >
                    Dashboard
                  </RouterLink>
                  <button
                    onClick={() => setShowLogoutModal(true)}
                    className="block w-full text-center text-sm py-3 px-4 rounded-full font-medium transition-all mt-2"
                    style={{
                      background: 'rgba(239, 68, 68, 0.2)',
                      border: '1px solid rgba(239, 68, 68, 0.5)',
                      color: '#fca5a5'
                    }}
                  >
                    Logout
                  </button>
                </>
              ) : (
                <RouterLink
                  to="/login/"
                  onClick={() => setMenuOpen(false)}
                  className="block text-center text-sm py-3 px-4 rounded-full font-medium transition-all mt-2"
                  style={{
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: '#f5f5f7'
                  }}
                >
                  Login
                </RouterLink>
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
            <div className="flex gap-3">
              <button
                onClick={() => setShowLogoutModal(false)}
                className="flex-1 px-4 py-3 rounded-full text-sm font-medium transition-all"
                style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  color: '#f5f5f7'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleLogout}
                className="flex-1 px-4 py-3 rounded-full text-sm font-medium transition-all"
                style={{
                  background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                  color: '#fff'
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
