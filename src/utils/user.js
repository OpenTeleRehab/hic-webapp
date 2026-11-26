export const checkFederatedUser = (email) => {
  if (!email) return false;
  const federatedDomains = process.env.REACT_APP_FEDERATED_DOMAINS || '';
  return federatedDomains.split(',').map(domain => domain.trim().toLowerCase()).filter(Boolean)
    .some(domain => email.toLowerCase().endsWith(domain));
};
