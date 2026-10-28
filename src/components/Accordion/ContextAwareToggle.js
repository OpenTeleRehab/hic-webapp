import React, { useContext } from 'react';
import { AccordionContext } from 'react-bootstrap';
import { BsChevronRight, BsChevronDown } from 'react-icons/bs';
import PropTypes from 'prop-types';

export const ContextAwareToggle = ({ eventKey }) => {
  const { activeEventKey } = useContext(AccordionContext);

  if (activeEventKey === eventKey) {
    return <BsChevronDown className="ms-auto" />;
  }

  return <BsChevronRight className="ms-auto" />;
};

ContextAwareToggle.propTypes = {
  eventKey: PropTypes.oneOfType([PropTypes.number, PropTypes.string])
};
