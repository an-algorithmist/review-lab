import React, { useState, useEffect } from "react";
import { Link as RouterLink, useLocation } from "react-router-dom";
import { connect } from "react-redux";
import PropTypes from "prop-types";
import { Home, Menu, X, LogOut, LayoutDashboard } from "lucide-react";
import { logout } from "../../redux/actions/authActions";

const Navbar = ({ auth: { isAuthenticated, loading, user }, logout }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
  };

  const isActivePath = (path) => {
    return location.pathname === path;
  };

  const authLinks = (
    <>
      {/* User Info - Desktop */}
      <div className="hidden md:flex items-center gap-3 mr-4">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold shadow-lg">
          {user && user.username ? user.username.charAt(0).toUpperCase() : "?"}
        </div>
        <span className="text-white font-medium">
          {user && user.username}
        </span>
      </div>

      {/* Desktop Menu Button */}
      <button
        onClick={() => setMenuOpen(!menuOpen)}
        className="hidden md:flex items-center justify-center w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/20 transition-all duration-300"
        aria-label="Menu"
      >
        <Menu className="w-5 h-5 text-white" />
      </button>

      {/* Mobile Hamburger */}
      <button
        onClick={() => setMenuOpen(!menuOpen)}
        className="md:hidden flex items-center justify-center w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/20 transition-all duration-300"
        aria-label="Toggle menu"
      >
        {menuOpen ? (
          <X className="w-5 h-5 text-white" />
        ) : (
          <Menu className="w-5 h-5 text-white" />
        )}
      </button>

      {/* Dropdown Menu */}
      {menuOpen && (
        <div className="absolute top-16 right-4 w-56 bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
          {user && user.role === "admin" ? (
            <RouterLink
              to="/admin/dashboard"
              onClick={() => setMenuOpen(false)}
              className={`flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors ${
                isActivePath("/admin/dashboard") ? "bg-blue-50 text-blue-600" : "text-gray-700"
              }`}
            >
              <LayoutDashboard className="w-5 h-5" />
              <span className="font-medium">Admin Dashboard</span>
            </RouterLink>
          ) : (
            <RouterLink
              to="/student/dashboard"
              onClick={() => setMenuOpen(false)}
              className={`flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors ${
                isActivePath("/student/dashboard") ? "bg-blue-50 text-blue-600" : "text-gray-700"
              }`}
            >
              <LayoutDashboard className="w-5 h-5" />
              <span className="font-medium">Student Dashboard</span>
            </RouterLink>
          )}
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 transition-colors border-t border-gray-100"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      )}
    </>
  );

  const guestLinks = (
    <RouterLink
      to="/login/"
      className="px-6 py-2.5 rounded-xl bg-white text-blue-600 font-semibold hover:bg-blue-50 transform hover:scale-105 transition-all duration-300 shadow-lg hover:shadow-xl"
    >
      Login
    </RouterLink>
  );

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
      return "Admin Dashboard";
    } else if (user && user.role === "student") {
      return "Student Dashboard";
    }
    return "Project Management System";
  };

  return (
    <nav
      className={`sticky top-0 z-40 transition-all duration-300 ${
        scrolled
          ? "bg-gradient-to-r from-blue-600 via-blue-700 to-purple-700 backdrop-blur-xl shadow-lg"
          : "bg-gradient-to-r from-blue-600 via-blue-700 to-purple-700"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand */}
          <RouterLink
            to={getBrandLink()}
            className="flex items-center gap-3 text-white hover:text-blue-100 transition-colors group"
          >
            <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-sm flex items-center justify-center group-hover:bg-white/20 transition-all duration-300">
              <Home className="w-5 h-5" />
            </div>
            <span className="text-xl font-semibold hidden sm:block">
              {getBrandText()}
            </span>
          </RouterLink>

          {/* Auth Links */}
          <div className="flex items-center gap-4 relative">
            {!loading && (isAuthenticated ? authLinks : guestLinks)}
          </div>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      {menuOpen && (
        <div
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-30 md:hidden"
          onClick={() => setMenuOpen(false)}
        />
      )}
    </nav>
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
