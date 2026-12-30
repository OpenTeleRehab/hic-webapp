import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { Translate } from 'react-localize-redux';
import Dialog from 'components/Dialog';

const AlertDialogContext = createContext(null);

export const AlertDialogProvider = ({ children }) => {
  const [show, setShow] = useState(false);
  // Kept while the dialog fades out
  const [alert, setAlert] = useState({});

  const showAlert = useCallback(({ title, message, onConfirm, onCancel }) => {
    setAlert({ title, message, onConfirm, onCancel });
    setShow(true);
  }, []);

  const handleConfirm = () => {
    setShow(false);
    alert.onConfirm();
  };

  const handleCancel = () => {
    setShow(false);
    if (alert.onCancel) {
      alert.onCancel();
    }
  };

  const context = useMemo(() => ({ showAlert }), [showAlert]);

  return (
    <AlertDialogContext.Provider value={context}>
      {children}

      <Dialog
        show={show}
        title={alert.title}
        cancelLabel={<Translate id="common.no" />}
        onCancel={handleCancel}
        confirmLabel={<Translate id="common.yes" />}
        onConfirm={handleConfirm}
      >
        <p>{alert.message}</p>
      </Dialog>
    </AlertDialogContext.Provider>
  );
};

AlertDialogProvider.propTypes = {
  children: PropTypes.node
};

export const useAlertDialog = () => {
  const context = useContext(AlertDialogContext);

  if (!context) {
    throw new Error('useAlertDialog must be used within an AlertDialogProvider');
  }

  return context;
};
