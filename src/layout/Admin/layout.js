import React, { useEffect } from 'react';
import PropTypes from 'prop-types';
import { useSelector } from 'react-redux';
import { getTranslate } from 'react-localize-redux';

import Navigation from 'layout/Admin/navigation';
import ToastNotification from 'components/ToastNotification';
import SpinnerOverlay from 'components/SpinnerOverlay';
import Footer from '../footer';
import Sidebar from './sidebar';
import { getLayoutDirection } from '../../utils/layoutDirection';

const Layout = ({ component: Component, title }) => {
  const localize = useSelector((state) => state.localize);
  const translate = getTranslate(localize);
  const { profile } = useSelector((state) => state.auth);
  const { languages } = useSelector((state) => state.language);

  // set page title
  useEffect(() => {
    document.title = `${translate(title)} - ${process.env.REACT_APP_SITE_TITLE}`;
  }, [title, translate]);

  useEffect(() => {
    document.body.dir = getLayoutDirection(profile && profile.language_id, languages);
  }, [profile, languages]);

  return (
    <>
      <header className="header">
        <Navigation translate={translate} />
      </header>
      <main className="d-flex main main-admin-area">
        <Sidebar />
        <div className="main-content">
          <Component translate={translate} />
        </div>
      </main>
      <Footer fixedBottom={true} />

      <ToastNotification />
      <SpinnerOverlay />
    </>
  );
};

Layout.propTypes = {
  component: PropTypes.oneOfType([PropTypes.func, PropTypes.node]),
  title: PropTypes.string
};

export default Layout;
