import React, { useEffect, useState } from 'react';

import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';
import { getTranslate } from 'react-localize-redux';
import settings from '../../../settings';
import { getLayoutDirection } from '../../../utils/layoutDirection';
import {
  createStaticPage,
  getStaticPage,
  updateStaticPage
} from 'store/staticPage/actions';
import { formatFileSize, toMB } from 'utils/file';
import scssColors from 'scss/custom.scss';
import { Button, Col, Form, Row } from 'react-bootstrap';
import Select from 'react-select';
import { BsUpload, BsXCircle } from 'react-icons/bs';
import { Editor } from '@tinymce/tinymce-react';
import { getContributors } from '../../../store/contributor/actions';
import Multiselect from 'multiselect-react-dropdown';
import ContributorCard from './contributorCards';
import _ from 'lodash';
import { File } from '../../../services/file';
import useIsDirty from 'hook/useIsDirty';
import useUnsavedChanges from 'hook/useUnsavedChanges';

const Acknowledgment = ({ type }) => {
  const localize = useSelector((state) => state.localize);
  const translate = getTranslate(localize);
  const dispatch = useDispatch();
  const { maxFileSize } = settings.educationMaterial;

  const [errorContent, setErrorContent] = useState(false);
  const [errorTitle, setErrorTitle] = useState(false);
  const [acknowledgmentFile, setAcknowledgmentFile] = useState(undefined);
  const [fileMaxSizeError, setFileMaxSizeError] = useState(false);
  const { languages } = useSelector(state => state.language);
  const { profile } = useSelector((state) => state.auth);
  const { staticPage } = useSelector(state => state.staticPage);
  const { contributors } = useSelector((state) => state.contributor);
  const [hideContributors, setHideContributors] = useState([]);
  const [selectedContributors, setSelectedContributors] = useState([]);

  const [language, setLanguage] = useState('');
  const [formFields, setFormFields] = useState({
    url: type,
    title: '',
    file: undefined
  });
  const [content, setContent] = useState('');
  const [partnerContent, setPartnerContent] = useState('');
  const { isDirty, resetDirty } = useIsDirty({
    formFields,
    acknowledgmentFile,
    content,
    partnerContent,
    hideContributors: _.map(selectedContributors, 'id').sort()
  });
  const handleLanguageChange = useUnsavedChanges(isDirty, (value) => {
    // The contributors are not part of the translated page, so their selection is reset separately
    dispatch(getContributors());
    setLanguage(value);
  });

  useEffect(() => {
    if (languages.length) {
      if (profile && profile.language_id) {
        setLanguage(profile.language_id);
      } else {
        setLanguage(languages[0].id);
      }
    }
  }, [languages, profile]);

  useEffect(() => {
    dispatch(getStaticPage({
      'url-segment': type,
      lang: language
    }));
  }, [dispatch, language, type]);

  useEffect(() => {
    if (staticPage && staticPage.url === type) {
      resetDirty();
      setFormFields({
        title: staticPage.title || '',
        url: staticPage.url || type,
        content: staticPage.content
      });
      setAcknowledgmentFile(staticPage.file);
      setContent(staticPage.content || '');
      setPartnerContent(staticPage.partner_content || '');
    }
  }, [staticPage, type, resetDirty]);

  useEffect(() => {
    resetDirty();
    setSelectedContributors(_.filter(contributors, (item) => { return item.included_in_acknowledgment === false; }));
  }, [contributors, resetDirty]);

  useEffect(() => {
    const selectedIds = selectedContributors.map((item) => { return item.id; });
    const contributorIds = contributors.map((item) => { return item.id; });

    setHideContributors(_.difference(contributorIds, selectedIds));
  }, [selectedContributors, contributors]);

  useEffect(() => {
    dispatch(getContributors());
  }, [dispatch]);

  const handleChange = e => {
    const { name, value } = e.target;
    setFormFields({ ...formFields, [name]: value });
  };

  const handleFileChange = (e) => {
    const { name, files } = e.target;
    const file = files[0];

    if (file && !file.type.startsWith('image/')) {
      e.target.value = '';
      return;
    }

    setFormFields({ ...formFields, [name]: file });

    if (file) {
      const fileName = file.name;
      const fileSize = file.size;
      const fileType = file.type;
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onloadend = () => {
        setAcknowledgmentFile({ url: reader.result, fileName, fileSize, fileType, file });
      };
    }
  };

  const handleFileRemove = (e) => {
    setAcknowledgmentFile(null);
    setFormFields({ ...formFields, file: undefined });
  };

  const handleEditorChange = (value, editor) => {
    setContent(value);
  };

  const handlePartnerChange = (value, editor) => {
    setPartnerContent(value);
  };

  const handleMultipleSelectChange = (selectedList, selectedItem) => {
    setSelectedContributors(selectedList);
  };

  const handleMultipleRemove = (selectedList, selectedItem) => {
    const selectedIds = selectedList.map((item) => { return item.id; });
    const contributorIds = contributors.map((item) => { return item.id; });

    setSelectedContributors(selectedList);
    setHideContributors(_.difference(contributorIds, selectedIds));
  };

  const enableButtons = () => {
    const languageObj = languages.find(item => item.id === parseInt(language, 10));
    return languageObj && languageObj.code === languageObj.fallback;
  };

  const handleConfirm = () => {
    let canSave = true;

    if (formFields.title === '') {
      canSave = false;
      setErrorTitle(true);
    } else {
      setErrorTitle(false);
    }

    if (content === '') {
      canSave = false;
      setErrorContent(true);
    } else {
      setErrorContent(false);
    }

    if (formFields.file !== undefined && toMB(formFields.file.size) > maxFileSize) {
      canSave = false;
      setFileMaxSizeError(true);
    } else {
      setFileMaxSizeError(false);
    }

    if (canSave) {
      const hideContributorIds = selectedContributors.map((item) => { return item.id; });

      if (staticPage.id) {
        dispatch(updateStaticPage(staticPage.id, { ...formFields, content, partnerContent, hideContributors: JSON.stringify(hideContributorIds), lang: language }))
          .then(result => {
            if (result) {
              dispatch(getStaticPage({
                'url-segment': type,
                lang: language
              }));
            }
          });
      } else {
        dispatch(createStaticPage({ ...formFields, content, partnerContent, hideContributors: JSON.stringify(hideContributorIds), lang: language })).then(result => {
          if (result) {
            dispatch(getStaticPage({
              'url-segment': type,
              lang: language
            }));
          }
        });
      }
    }
  };

  const handleFormSubmit = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (isDirty) {
        handleConfirm();
      }
    }
  };

  const customSelectStyles = {
    option: (provided) => ({
      ...provided,
      color: 'black',
      backgroundColor: 'white',
      '&:hover': {
        backgroundColor: scssColors.infoLight
      }
    })
  };

  return (
    <div className="g-0 bg-white p-md-3">
      <Form onKeyPress={(e) => handleFormSubmit(e)}>
        <Form.Group className="mb-3" as={Row} controlId="formLanguage">
          <Form.Label column sm={3}>{translate('common.show_language.version')}</Form.Label>
          <Col sm={9}>
            <Select
              isDisabled={!staticPage.id}
              classNamePrefix="filter"
              value={languages.filter(option => option.id === language)}
              getOptionLabel={option => `${option.name} ${option.code === option.fallback ? translate('common.default') : ''}`}
              options={languages}
              onChange={(e) => e.id !== language && handleLanguageChange(e.id)}
              styles={customSelectStyles}
            />
          </Col>
        </Form.Group>
        <Form.Group className="mb-3" as={Row} controlId="formFile">
          <Form.Label column sm={3}>{translate('static_page.image')}</Form.Label>
          <Col sm={9}>
            <Form.Control.Feedback type="invalid">
              {formFields.file !== undefined
                ? translate('education_material.upload_file.max_size', { size: maxFileSize }) : ''
              }
            </Form.Control.Feedback>
            <div className="w-50">
              {acknowledgmentFile && (
                <div className="mb-2 position-relative">
                  {enableButtons() && (
                    <Button variant="link" onClick={() => handleFileRemove()} className="position-absolute btn-remove">
                      <BsXCircle size={20} color={scssColors.danger} />
                    </Button>
                  )}
                  <img src={acknowledgmentFile.url || `${process.env.REACT_APP_API_BASE_URL}/file/${acknowledgmentFile.id}`} alt="..." className="w-100 img-thumbnail"/>
                  <div>{acknowledgmentFile.fileName} {acknowledgmentFile.fileSize ? ('(' + formatFileSize(acknowledgmentFile.fileSize) + ')') : ''}</div>
                </div>
              )}
              {enableButtons() && (
                <>
                  <div className="btn btn-sm bg-white btn-outline-primary text-primary position-relative overflow-hidden">
                    <BsUpload size={15}/> {translate('common.upload_image')}
                    <input type="file" name="file" className="position-absolute upload-btn" onChange={handleFileChange} accept="image/*" />
                  </div>
                  {fileMaxSizeError && (
                    <div className="error-feedback">
                      {translate('acknowledgment.upload_file.max_size', { size: maxFileSize })}
                    </div>
                  )}
                </>
              )}
            </div>
          </Col>
        </Form.Group>
        <Form.Group className="mb-3" as={Row} controlId="title">
          <Col sm={3}>
            <Form.Label>{translate('static_page.title')}</Form.Label>
            <span className="text-dark ms-1">*</span>
          </Col>
          <Col sm={9}>
            <Form.Control
              name="title"
              onChange={handleChange}
              type="text"
              placeholder={translate('placeholder.static_page.title')}
              value={formFields.title}
              maxLength={settings.textMaxLength}
              isInvalid={errorTitle}
            />
            <Form.Control.Feedback type="invalid">
              {translate('error.static_page.title')}
            </Form.Control.Feedback>
          </Col>
        </Form.Group>
        <Form.Group className="mb-3" as={Row} controlId="content">
          <Col sm={3}>
            <Form.Label>{translate('home_introduction_text')}</Form.Label>
            <span className="text-dark ms-1">*</span>
          </Col>
          <Col sm={9}>
            <Editor
              key={`editor-${language}`}
              apiKey={settings.tinymce.apiKey}
              name="content"
              isInvalid={errorContent}
              value={content}
              init={{
                directionality: getLayoutDirection(language, languages),
                image_title: true,
                automatic_uploads: true,
                file_picker_types: 'image',
                file_picker_callback: (cb, value, meta) => {
                  var input = document.createElement('input');
                  input.setAttribute('type', 'file');
                  input.setAttribute('accept', 'image/*');
                  input.onchange = function () {
                    var file = this.files[0];
                    var reader = new FileReader();
                    reader.onload = async () => {
                      const base64 = reader.result;
                      const fileUpload = {
                        url: base64,
                        fileName: file.name,
                        fileSize: file.size,
                        fileType: file.type
                      };
                      const data = await File.upload(fileUpload);
                      if (data.success) {
                        const file = data.data;
                        const path = process.env.REACT_APP_API_BASE_URL + '/file/' + file.id;
                        cb(path, { title: file.filename });
                      }
                    };
                    reader.readAsDataURL(file);
                  };
                  input.click();
                },
                height: settings.tinymce.height,
                plugins: settings.tinymce.plugins,
                content_style: settings.tinymce.contentStyle,
                toolbar: settings.tinymce.toolbar,
                relative_urls: settings.tinymce.relativeUrls,
                remove_script_host: settings.tinymce.removeScriptHost
              }}
              onEditorChange={handleEditorChange}
            />
            {errorContent &&
            <div className="invalid-feedback d-block">{translate('error.home_introduction_text')}</div>
            }
          </Col>
        </Form.Group>
        <Form.Group className="mb-3" as={Row} controlId="formFeatureResource">
          <Form.Label column sm="3">{translate('acknowledgment.hide_contributors')}</Form.Label>
          <Col sm="9">
            <Multiselect
              displayValue="name_email"
              selectedValues={selectedContributors}
              onSelect={handleMultipleSelectChange}
              onRemove={handleMultipleRemove}
              options={contributors}
              showCheckbox
              disable={!enableButtons()}
            />
          </Col>
        </Form.Group>
        <Row className="mb-2">
          <Col sm={3}></Col>
          <Col sm={9}>
            <ContributorCard hideContributors={hideContributors} isAdmin={true} />
          </Col>
        </Row>
        <Form.Group className="mb-3" as={Row} controlId="partner_content">
          <Form.Label column sm="3">{translate('static_page_partner_content')}</Form.Label>
          <Col sm="9">
            <Editor
              key={`editor-${language}`}
              apiKey={settings.tinymce.apiKey}
              name="partner_content"
              value={partnerContent}
              init={{
                directionality: getLayoutDirection(language, languages),
                image_title: true,
                automatic_uploads: true,
                file_picker_types: 'image',
                file_picker_callback: (cb, value, meta) => {
                  var input = document.createElement('input');
                  input.setAttribute('type', 'file');
                  input.setAttribute('accept', 'image/*');
                  input.onchange = function () {
                    var file = this.files[0];
                    var reader = new FileReader();
                    reader.onload = async () => {
                      const base64 = reader.result;
                      const fileUpload = {
                        url: base64,
                        fileName: file.name,
                        fileSize: file.size,
                        fileType: file.type
                      };
                      const data = await File.upload(fileUpload);
                      if (data.success) {
                        const file = data.data;
                        const path = process.env.REACT_APP_API_BASE_URL + '/file/' + file.id;
                        cb(path, { title: file.filename });
                      }
                    };
                    reader.readAsDataURL(file);
                  };
                  input.click();
                },
                height: settings.tinymce.height,
                plugins: settings.tinymce.plugins,
                content_style: settings.tinymce.contentStyle,
                toolbar: settings.tinymce.toolbar,
                relative_urls: settings.tinymce.relativeUrls,
                remove_script_host: settings.tinymce.removeScriptHost
              }}
              onEditorChange={handlePartnerChange}
            />
          </Col>
        </Form.Group>
        <div className="sticky-bottom d-flex justify-content-end">
          <Button
            onClick={handleConfirm}
            disabled={!isDirty}
          >
            {translate('common.save')}
          </Button>
        </div>
      </Form>
    </div>
  );
};

Acknowledgment.propTypes = {
  type: PropTypes.string
};

export default Acknowledgment;
