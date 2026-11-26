import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { useSelector } from 'react-redux';
import { getTranslate } from 'react-localize-redux';
import Select from 'react-select';
import scssColors from '../../../../scss/custom.scss';
import { MFA_ENFORCEMENT } from 'variables/mfaEnforcement';

const MfaEnforcementFilterCell = ({ filter, onFilter }) => {
  const localize = useSelector((state) => state.localize);
  const translate = getTranslate(localize);
  const [enforcement, setEnforcement] = useState('');

  const customSelectStyles = {
    option: (provided) => ({
      ...provided,
      color: 'black',
      backgroundColor: 'white',
      '&:hover': {
        backgroundColor: scssColors.infoLight
      }
    }),
    menuPortal: base => ({ ...base, zIndex: 1000 })
  };
  const enforcementData = [
    {
      value: '',
      name: translate('common.all')
    },
    {
      value: MFA_ENFORCEMENT.DISABLE,
      name: translate('common.disable')
    },
    {
      value: MFA_ENFORCEMENT.RECOMMEND,
      name: translate('common.recommend')
    },
    {
      value: MFA_ENFORCEMENT.ENFORCE,
      name: translate('common.enforce')
    }
  ];

  const handleFilter = (value) => {
    setEnforcement(value);
    onFilter(value === '' ? null : { value });
  };

  return (
    <th>
      <Select
        classNamePrefix="filter"
        value={enforcementData.filter(item => item.value === enforcement)}
        getOptionLabel={option => option.name}
        options={enforcementData}
        onChange={(e) => handleFilter(e.value)}
        menuPortalTarget={document.body}
        styles={customSelectStyles}
      />
    </th>
  );
};

MfaEnforcementFilterCell.propTypes = {
  filter: PropTypes.shape({
    value: PropTypes.string.isRequired
  }),
  onFilter: PropTypes.func.isRequired
};

export default MfaEnforcementFilterCell;
