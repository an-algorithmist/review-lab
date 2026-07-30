import React, { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { connect } from 'react-redux';
import PropTypes from 'prop-types';
import { LayoutDashboard, LogOut, Menu, Moon, Sun, X } from 'lucide-react';
import { logout } from '../../redux/actions/authActions';
import { useTheme } from '../../contexts/ThemeContext';
import { Button } from '../ui/Primitives';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const Navbar = ({ auth: { isAuthenticated, loading, user }, logout }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [hideNavbar, setHideNavbar] = useState(false);
  const { theme, toggleTheme } = useTheme();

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

  if (hideNavbar) {
    return null;
  }

  const dashboardPath = user?.role === 'admin' ? '/admin/dashboard' : '/student/dashboard';
  const brandPath = isAuthenticated && user ? dashboardPath : '/';

  const handleLogout = () => {
    setMenuOpen(false);
    setShowLogoutModal(false);
    logout();
  };

  const closeMenu = () => setMenuOpen(false);

  const publicLinks = (
    <>
      <a className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground" href="/#features" onClick={closeMenu}>Features</a>
      <a className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground" href="/#workflow" onClick={closeMenu}>Workflow</a>
    </>
  );

  const authLinks = !loading && isAuthenticated && user ? (
    <>
      <Button as={RouterLink} to={dashboardPath} variant="ghost" size="sm" onClick={closeMenu}>
        <LayoutDashboard data-icon="inline-start" />
        Dashboard
      </Button>
      <Button variant="outline" size="sm" onClick={() => setShowLogoutModal(true)}>
        <LogOut data-icon="inline-start" />
        Logout
      </Button>
    </>
  ) : (
    <Button as={RouterLink} to="/login" size="sm" onClick={closeMenu}>Login</Button>
  );

  return (
    <>
      <header className="app-nav fixed left-0 right-0 top-0 z-50">
        <nav className="mx-auto flex h-[72px] w-full max-w-7xl items-center justify-between px-4 md:px-6" aria-label="Primary navigation">
          <RouterLink to={brandPath} className="flex items-center gap-3" onClick={closeMenu}>
            <img src="/logo.svg" alt="Review Lab" className="size-9" />
            <span className="text-lg font-semibold tracking-normal text-foreground">Review Lab</span>
          </RouterLink>

          <div className="hidden items-center gap-4 md:flex">
            {!isAuthenticated && publicLinks}
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
              {theme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
            </Button>
            {authLinks}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
              {theme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
            </Button>
            <Button variant="ghost" size="icon" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation menu">
              {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            </Button>
          </div>
        </nav>

        {menuOpen && (
          <div className="border-t border-border bg-background px-4 py-4 md:hidden">
            <div className="mx-auto flex max-w-7xl flex-col gap-3">
              {!isAuthenticated && publicLinks}
              <div className="flex flex-col gap-2 pt-1">
                {authLinks}
              </div>
            </div>
          </div>
        )}
      </header>

      <Dialog open={showLogoutModal} onOpenChange={setShowLogoutModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm logout</DialogTitle>
            <DialogDescription>You will be returned to the public Review Lab experience.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
            <Button variant="danger" onClick={handleLogout}>
              <LogOut data-icon="inline-start" />
              Logout
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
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
