import Keycloak from 'keycloak-js';
import store from 'store';
import { showErrorNotification, showSuccessNotification } from 'store/notification/actions';

const keycloak = new Keycloak({
  realm: process.env.REACT_APP_KEYCLOAK_REALM,
  url: process.env.REACT_APP_KEYCLOAK_URL,
  clientId: process.env.REACT_APP_KEYCLOAK_CLIENT_ID
});

// Called by keycloak-js when returning from an application-initiated action (Profile > Reset password)
keycloak.onActionUpdate = (status, action) => {
  if (action !== 'UPDATE_PASSWORD') return;
  if (status === 'success') {
    store.dispatch(showSuccessNotification('toast_title.reset_password', 'success_message.password_updated'));
  } else if (status === 'error') {
    store.dispatch(showErrorNotification('toast_title.reset_password', 'error_message.password_update_failed'));
  }
};

export default keycloak;
