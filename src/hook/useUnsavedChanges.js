import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useBlocker, useLocation, useNavigate } from 'react-router-dom';
import { getTranslate } from 'react-localize-redux';
import { useAlertDialog } from 'components/AlertDialog';

// The mounted forms with unsaved changes, for links outside of these forms
const dirtyForms = new Set();

// Set while the app itself goes back, after a form is saved or its changes are discarded
let isBackAllowed = false;

const useConfirmLeave = () => {
  const localize = useSelector((state) => state.localize);
  const translate = getTranslate(localize);
  const { showAlert } = useAlertDialog();

  return (onConfirm, onCancel) => showAlert({
    title: translate('common.unsaved_changes'),
    message: translate('common.unsaved_changes_confirmation_message'),
    onConfirm,
    onCancel
  });
};

// Links and buttons ask for confirmation themselves, so only the browser's back and forward buttons are blocked
const shouldBlock = ({ historyAction }) => historyAction === 'POP' && !isBackAllowed && dirtyForms.size > 0;

/**
 * Asks for confirmation before the browser's back or forward button leaves a form with unsaved changes.
 * Used once, at the root of the router.
 */
export const useBackGuard = () => {
  const location = useLocation();
  const blocker = useBlocker(shouldBlock);
  const confirmLeave = useConfirmLeave();

  useEffect(() => {
    isBackAllowed = false;
  }, [location]);

  useEffect(() => {
    if (blocker.state === 'blocked') {
      confirmLeave(() => blocker.proceed(), () => blocker.reset());
    }
    // eslint-disable-next-line
  }, [blocker]);
};

/**
 * Goes back without asking for confirmation, for use after a form is saved or its changes are discarded.
 */
export const useGoBack = () => {
  const navigate = useNavigate();

  return () => {
    isBackAllowed = true;
    navigate(-1);
  };
};

/**
 * For controls outside of the forms: runs the given function, after confirmation if a form has unsaved changes.
 */
export const useLeaveGuard = () => {
  const confirmLeave = useConfirmLeave();

  return (onLeave) => dirtyForms.size ? confirmLeave(onLeave) : onLeave();
};

/**
 * Asks for confirmation before a link leaves a form with unsaved changes.
 * Use the returned function in `onClick` of a router link, with the route the link goes to.
 */
export const useGuardedLink = () => {
  const navigate = useNavigate();
  const { pathname, search, hash } = useLocation();
  const confirmLeave = useConfirmLeave();

  return (e, to) => {
    // Opening the link in a new tab leaves the form as it is
    if (!dirtyForms.size || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;

    e.preventDefault();
    if (to !== pathname + search + hash) {
      confirmLeave(() => navigate(to));
    }
  };
};

/**
 * Asks for confirmation before a form with unsaved changes is left.
 * Use the returned function for the cancel button, and for `onCancel` of a dialog, which covers its close button and Esc.
 * Its arguments are passed on to `onLeave`, e.g. the language to switch to.
 * A form without a cancel button leaves out `onLeave`.
 * Either way the form is guarded against reloading or closing the tab, and against links that use `useGuardedLink`.
 */
const useUnsavedChanges = (isDirty, onLeave) => {
  const confirmLeave = useConfirmLeave();

  useEffect(() => {
    if (!isDirty) return;

    const form = {};
    dirtyForms.add(form);

    return () => dirtyForms.delete(form);
  }, [isDirty]);

  // Reloading or closing the tab: browsers only allow their own message here
  useEffect(() => {
    if (!isDirty) return;

    const handleBeforeUnload = (e) => e.preventDefault();
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  return (...args) => {
    if (!isDirty) {
      onLeave(...args);
      return;
    }

    confirmLeave(() => onLeave(...args));
  };
};

export default useUnsavedChanges;
