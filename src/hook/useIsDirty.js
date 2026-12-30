import { useCallback, useLayoutEffect, useState } from 'react';
import _ from 'lodash';

const toText = (value) => _.isNil(value) ? '' : String(value);

// Compares by what the user sees: 5 and '5' are the same, and so are an unset and an unchecked checkbox
const isSame = (a, b) => {
  if (a === b) return true;

  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, index) => isSame(item, b[index]));
  }

  if (_.isPlainObject(a) && _.isPlainObject(b)) {
    return _.union(Object.keys(a), Object.keys(b)).every((key) => isSame(a[key], b[key]));
  }

  if (_.isObject(a) || _.isObject(b)) return false;

  if (typeof a === 'boolean' || typeof b === 'boolean') return !!a === !!b;

  return toText(a) === toText(b);
};

/**
 * Dirty check for forms that keep their values in plain state instead of react-hook-form.
 * Call `resetDirty` together with the state setters that load data into the form.
 */
const useIsDirty = (values) => {
  // Cloned, as some forms change nested values in place
  const [initialValues, setInitialValues] = useState(() => _.cloneDeep(values));
  const [version, setVersion] = useState(0);

  const resetDirty = useCallback(() => setVersion((prev) => prev + 1), []);

  // Runs once the loaded values are in the state
  useLayoutEffect(() => {
    if (version) {
      setInitialValues(_.cloneDeep(values));
    }
    // eslint-disable-next-line
  }, [version]);

  return { isDirty: !isSame(values, initialValues), resetDirty };
};

export default useIsDirty;
