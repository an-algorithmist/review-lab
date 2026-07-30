import React, { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter as Router, Route, Switch } from 'react-router-dom';
import { Provider } from 'react-redux';
import { Toaster } from '@/components/ui/sonner';

import store from './redux/store';
import { loadUser } from './redux/actions/authActions';
import setAuthToken from './utils/setAuthToken';
import { ThemeProvider } from './contexts/ThemeContext';

import AdminRoute from './components/routing/AdminRoute';
import StudentRoute from './components/routing/StudentRoute';
import Navbar from './components/layout/Navbar';
import Alert from './components/layout/Alert';
import { LoadingState } from './components/ui/Primitives';

const Landing = lazy(() => import('./components/layout/Landing'));
const Login = lazy(() => import('./components/auth/Login'));
const StudentLogin = lazy(() => import('./components/auth/StudentLogin'));
const AdminLogin = lazy(() => import('./components/auth/AdminLogin'));
const StudentDashboard = lazy(() => import('./components/student/StudentDashboard'));
const AddProject = lazy(() => import('./components/student/AddProject'));
const EditProject = lazy(() => import('./components/student/EditProject'));
const StudentProjectDetail = lazy(() => import('./components/student/StudentProjectDetail'));
const AdminDashboard = lazy(() => import('./components/admin/AdminDashboard'));
const AdminProjectList = lazy(() => import('./components/admin/AdminProjectList'));
const AdminProjectDetail = lazy(() => import('./components/admin/AdminProjectDetail'));

if (localStorage.token) {
  setAuthToken(localStorage.token);
}

const App = () => {
  useEffect(() => {
    store.dispatch(loadUser());
  }, []);

  return (
    <Provider store={store}>
      <ThemeProvider>
        <Router>
          <Navbar />
          <Alert />
          <Toaster position="top-center" richColors closeButton />
          <div className="main-content">
            <Suspense fallback={<LoadingState label="Loading workspace..." />}>
              <Switch>
                <Route exact path="/" component={Landing} />
                <Route exact path="/login" component={Login} />
                <Route exact path="/student/login" component={StudentLogin} />
                <Route exact path="/admin/login" component={AdminLogin} />

                <StudentRoute exact path="/student/dashboard" component={StudentDashboard} />
                <StudentRoute exact path="/student/projects/add" component={AddProject} />
                <StudentRoute exact path="/student/projects/:id/edit" component={EditProject} />
                <StudentRoute exact path="/student/projects/:id" component={StudentProjectDetail} />

                <AdminRoute exact path="/admin/dashboard" component={AdminDashboard} />
                <AdminRoute exact path="/admin/projects" component={AdminProjectList} />
                <AdminRoute exact path="/admin/projects/:id" component={AdminProjectDetail} />
              </Switch>
            </Suspense>
          </div>
        </Router>
      </ThemeProvider>
    </Provider>
  );
};

export default App;
