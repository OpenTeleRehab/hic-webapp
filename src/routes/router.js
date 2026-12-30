import React, { useState } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';

import RouteSwitch from 'routes';
import { useBackGuard } from 'hook/useUnsavedChanges';

const Root = () => {
  useBackGuard();

  return <RouteSwitch />;
};

// A data router, as only that can block the back button. The routes themselves are still defined in RouteSwitch.
const AppRouter = () => {
  // Created on mount and not on import, as Keycloak first has to clean up the URL after a login
  const [router] = useState(() => createBrowserRouter([{ path: '*', element: <Root /> }]));

  return <RouterProvider router={router} />;
};

export default AppRouter;
