import React from 'react';
import { Navigate } from 'react-router-dom';
import { useKeycloak } from '@react-keycloak/web';
import PropTypes from 'prop-types';

import * as ROUTES from 'variables/routes';

const PrivateRoute = ({ children, roles }) => {
  const { keycloak } = useKeycloak();

  if (keycloak.authenticated === false) {
    keycloak.login();
    return null;
  }
  if (roles) {
    const role = roles.find(role => {
      return keycloak.hasRealmRole(role);
    });

    if (!role) {
      return <Navigate to={ROUTES.ADMIN_DASHBOARD} replace />;
    }
  }
  return children;
};

PrivateRoute.propTypes = {
  children: PropTypes.oneOfType([PropTypes.func, PropTypes.node]),
  roles: PropTypes.array
};

export default PrivateRoute;
