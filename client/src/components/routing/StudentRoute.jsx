import React from 'react';
import { Route, Redirect } from 'react-router-dom';
import { connect } from 'react-redux';
import PropTypes from 'prop-types';
import { LoadingState } from '../ui/Primitives';

const StudentRoute = ({
  component: Component,
  auth: { isAuthenticated, loading, user },
  ...rest
}) => (
  <Route
    {...rest}
    render={props =>
      loading ? (
        <LoadingState label="Checking student session..." />
      ) : isAuthenticated && user && user.role === 'student' ? (
        <Component {...props} />
      ) : isAuthenticated && user ? (
        <Redirect to="/admin/dashboard" />
      ) : (
        <Redirect to="/student/login" />
      )
    }
  />
);

StudentRoute.propTypes = {
  component: PropTypes.elementType.isRequired,
  auth: PropTypes.object.isRequired
};

const mapStateToProps = state => ({
  auth: state.auth
});

export default connect(mapStateToProps)(StudentRoute);
