import React, { useEffect, useState } from 'react';
import { Button, Form, Row } from 'react-bootstrap';
import { useDispatch, useSelector } from 'react-redux';
import PropTypes from 'prop-types';
import { FaGlobe } from 'react-icons/fa';
import { updateUserProfile } from 'store/auth/actions';
import Select from 'react-select';
import scssColors from 'scss/custom.scss';
import settings from 'settings';
import { useKeycloak } from '@react-keycloak/web';
import { checkFederatedUser } from 'utils/user';
import useIsDirty from 'hook/useIsDirty';
import useUnsavedChanges, { useGoBack } from 'hook/useUnsavedChanges';

const Profile = ({ translate }) => {
  const dispatch = useDispatch();
  const { keycloak } = useKeycloak();
  const goBack = useGoBack();
  const { profile } = useSelector((state) => state.auth);
  const languages = useSelector(state => state.language.languages);

  const [errorLastName, setErrorLastName] = useState(false);
  const [errorFirstName, setErrorFirstName] = useState(false);

  const [formFields, setFormFields] = useState({
    id: '',
    first_name: '',
    last_name: '',
    email: '',
    gender: '',
    country_id: '',
    clinic_id: '',
    language_id: ''
  });
  const { isDirty, resetDirty } = useIsDirty(formFields);
  const handleCancel = useUnsavedChanges(isDirty, goBack);

  const handleChange = e => {
    const { name, value } = e.target;
    setFormFields({ ...formFields, [name]: value });
  };

  const handleSingleSelectChange = (key, value) => {
    setFormFields({ ...formFields, [key]: value });
  };

  const handleSave = () => {
    let canSave = true;

    if (formFields.last_name === '') {
      canSave = false;
      setErrorLastName(true);
    } else {
      setErrorLastName(false);
    }

    if (formFields.first_name === '') {
      canSave = false;
      setErrorFirstName(true);
    } else {
      setErrorFirstName(false);
    }

    if (canSave) {
      const language = languages.find(item => item.id === formFields.language_id);
      const data = { ...formFields, language_code: (language ? language.code : null) };
      dispatch(updateUserProfile(data))
        .then((result) => {
          if (result) {
            goBack();
          }
        });
    }
  };

  useEffect(() => {
    if (profile) {
      resetDirty();
      setFormFields({
        id: profile.id,
        email: profile.email,
        gender: profile.gender || '',
        first_name: profile.first_name,
        last_name: profile.last_name,
        country_id: profile.country_id || '',
        clinic_id: profile.clinic_id || '',
        language_id: profile.language_id || ''
      });
    }
  }, [profile, resetDirty]);

  if (profile === undefined) {
    return React.Fragment;
  }

  const customSelectStyles = {
    option: (provided) => ({
      ...provided,
      color: 'black',
      backgroundColor: 'white',
      '&:hover': {
        backgroundColor: scssColors.lightInfo
      }
    })
  };

  const handleFormSubmit = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (isDirty) {
        handleSave();
      }
    }
  };

  // Keycloak's own "Update password" page (application-initiated action); it returns here afterwards
  const handleResetPassword = () => {
    keycloak.login({ action: 'UPDATE_PASSWORD', redirectUri: window.location.href.split('#')[0] });
  };

  return (
    <>
      <div className="d-flex justify-content-between flex-wrap flex-md-nowrap align-items-center mb-3">
        <h1 className="text-primary">{translate('common.user_profile')}</h1>
      </div>
      <Form onKeyPress={(e) => handleFormSubmit(e)} className="my-4 g-0 bg-white p-4">
        <Row className="gx-2">
          <Form.Group className="mb-3 col-sm-2 md-4" controlId="formLastName">
            <Form.Label>{translate('common.last_name')}</Form.Label>
            <span className="text-dark ms-1">*</span>
            <Form.Control
              name="last_name"
              placeholder={translate('placeholder.last_name')}
              onChange={handleChange}
              isInvalid={errorLastName}
              value={formFields.last_name}

            />
            <Form.Control.Feedback type="invalid">
              {translate('error.last_name')}
            </Form.Control.Feedback>
          </Form.Group>
          <Form.Group className="mb-3 col-sm-2 md-4" controlId="formFirstName">
            <Form.Label>{translate('common.first_name')}</Form.Label>
            <span className="text-dark ms-1">*</span>
            <Form.Control
              name="first_name"
              placeholder={translate('placeholder.first_name')}
              onChange={handleChange}
              isInvalid={errorFirstName}
              value={formFields.first_name}

            />
            <Form.Control.Feedback type="invalid">
              {translate('error.first_name')}
            </Form.Control.Feedback>
          </Form.Group>
        </Row>
        <Row className="gx-2">
          <Form.Group className="mb-3 col-sm-4 md-4" controlId="formEmail">
            <Form.Label>{translate('common.email')}</Form.Label>
            <Form.Control
              name="email"
              type="email"
              value={formFields.email}
              disabled
            />
            <Form.Control.Feedback type="invalid">
              {translate('error.email')}
            </Form.Control.Feedback>
          </Form.Group>
        </Row>
        <Row className="gx-2">
          <Form.Group className="mb-3 col-sm-4 md-4" controlId="formGender">
            <Form.Label>{translate('gender')}</Form.Label>
            <Select
              placeholder={translate('placeholder.gender')}
              classNamePrefix="filter"
              value={settings.genders.options.filter(option => option.value === formFields.gender)}
              getOptionLabel={option => translate(option.text)}
              options={[{ value: '', text: 'placeholder.gender' }, ...settings.genders.options]}
              onChange={(e) => handleSingleSelectChange('gender', e.value)}
            />
          </Form.Group>
        </Row>
        <Row className="gx-2">
          <Form.Group className="mb-3 col-sm-4 md-4" controlId="formLanguage">
            <Form.Label>
              <FaGlobe className="me-1" />
              {translate('common.language')}
            </Form.Label>
            <Select
              placeholder={translate('placeholder.language')}
              classNamePrefix="filter"
              value={languages.filter(option => option.id === formFields.language_id)}
              getOptionLabel={option => option.name}
              options={[{ id: '', name: translate('placeholder.language') }, ...languages]}
              onChange={(e) => handleSingleSelectChange('language_id', e.id)}
              styles={customSelectStyles}
            />
          </Form.Group>
        </Row>
        {!checkFederatedUser(formFields.email) && (
          <div className="reset-password mb-2">
            <Button variant="link" className="ps-1" onClick={handleResetPassword}>
              {translate('common.reset_password')}
            </Button>
          </div>
        )}
        <div>
          <Button
            disabled={!isDirty}
            type="button"
            className="btn btn-primary"
            onClick={handleSave}
          >
            {translate('common.save')}
          </Button>

          <Button
            className="ms-2"
            variant="outline-dark"
            onClick={handleCancel}
            onKeyPress={(e) => e.key === 'Enter' && e.stopPropagation()}
          >
            {translate('common.cancel')}
          </Button>
        </div>
      </Form>
    </>
  );
};

Profile.propTypes = {
  translate: PropTypes.func
};

export default Profile;
