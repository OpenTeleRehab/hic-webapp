import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { withLocalize } from 'react-localize-redux';
import { Button, Col, Form, Row, Accordion } from 'react-bootstrap';
import { useDispatch, useSelector } from 'react-redux';
import { formatFileSize, toMB } from 'utils/file';
import settings from 'settings';
import { getCategoryTreeData } from 'store/category/actions';
import { LIBRARY_TYPES } from 'variables/library';
import {
  BsCaretDownFill,
  BsCaretRightFill,
  BsSquare,
  BsDashSquare
} from 'react-icons/bs';
import { FaRegCheckSquare } from 'react-icons/fa';
import CheckboxTree from 'react-checkbox-tree';
import _ from 'lodash';
import { ContextAwareToggle } from 'components/Accordion/ContextAwareToggle';
import { useNavigate, useParams } from 'react-router-dom';
import {
  addMoreEducationMaterial,
  clearContribute,
  updateEducationMaterial
} from '../../../../store/contribute/actions';
import { getEducationMaterial } from '../../../../store/educationMaterial/actions';
import Dialog from '../../../../components/Dialog';
import * as ROUTES from '../../../../variables/routes';
import { replaceRoute } from '../../../../utils/route';
import Select from 'react-select';
import scssColors from '../../../../scss/custom.scss';
import FallbackText from '../../../../components/Form/FallbackText';
import FileInput from '../../../../components/Form/FileInput';
import useIsDirty from 'hook/useIsDirty';
import useUnsavedChanges from 'hook/useUnsavedChanges';

const CreateEducationMaterial = ({ translate, hash, editItem, setEditItem, showReviewModal, isSubmitted, onDirtyChange }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { id } = useParams();
  const { maxFileSize } = settings.educationMaterial;
  const { languages, activeLanguage } = useSelector(state => state.language);
  const { educationMaterial } = useSelector(state => state.educationMaterial);
  const contribute = useSelector(state => state.contribute);
  const { educationMaterials } = contribute;
  const { categoryTreeData } = useSelector((state) => state.category);
  const [getEducationMaterials, setGetEducationMaterials] = useState([]);
  const [language, setLanguage] = useState('');
  const [formFields, setFormFields] = useState({
    id: '',
    title: '',
    file: undefined,
    categories: '',
    lang: '',
    edit_translation: false
  });
  const [materialFile, setMaterialFile] = useState(undefined);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [expanded, setExpanded] = useState([]);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [titleError, setTitleError] = useState(false);
  const [fileError, setFileError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const [categoryError, setCategoryError] = useState(false);
  const [errorClass, setErrorClass] = useState('');
  const { isDirty, resetDirty } = useIsDirty({
    formFields,
    categories: _.union(...Object.values(selectedCategories)).sort()
  });

  useEffect(() => {
    const lang = languages.find((language) => language.code === activeLanguage);
    if (lang && language === '') {
      setLanguage(lang.id);
    }
  }, [language, languages, activeLanguage]);

  useEffect(() => {
    if (id && language) {
      dispatch(getEducationMaterial(id, language));
    }
  }, [id, language, dispatch]);

  useEffect(() => {
    if (id && educationMaterial.id) {
      resetDirty();
      setFormFields({
        id: educationMaterial.id,
        title: educationMaterial.title,
        file_id: educationMaterial.file.id,
        lang: language,
        edit_translation: true,
        fallback: educationMaterial.fallback
      });

      if (categoryTreeData.length) {
        const rootCategoryStructure = {};
        categoryTreeData.forEach(category => {
          const ids = [];
          JSON.stringify(category, (key, value) => {
            if (key === 'value') ids.push(value);
            return value;
          });
          rootCategoryStructure[category.value] = _.intersectionWith(educationMaterial.categories, ids);
        });
        setSelectedCategories(rootCategoryStructure);
      }

      setMaterialFile(educationMaterial.file);
    }
  }, [id, educationMaterial, categoryTreeData, language, resetDirty]);

  useEffect(() => {
    if (editItem && editItem.type === 'education' && hash.includes('#education')) {
      resetDirty();
      setFormFields({
        id: editItem.id,
        title: editItem.title,
        file: editItem.file,
        lang: '',
        edit_translation: false
      });
      if (categoryTreeData.length) {
        const rootCategoryStructure = {};
        categoryTreeData.forEach(category => {
          const ids = [];
          JSON.stringify(category, (key, value) => {
            if (key === 'value') ids.push(value);
            return value;
          });
          rootCategoryStructure[category.value] = _.intersectionWith(editItem.categories.split(',').map(x => +x), ids);
        });
        setSelectedCategories(rootCategoryStructure);
      }
    }
  }, [editItem, categoryTreeData, hash, resetDirty]);

  useEffect(() => {
    dispatch(getCategoryTreeData({ type: LIBRARY_TYPES.MATERIAL, lang: language }));
  }, [dispatch, language]);

  useEffect(() => {
    setGetEducationMaterials(educationMaterials);
  }, [educationMaterials]);

  const handleChange = e => {
    const { name, value } = e.target;
    setFormFields({ ...formFields, [name]: value });
  };

  const renderUploadFileName = () => {
    const file = formFields.file;
    if (file) {
      return `${file.fileName} (${formatFileSize(file.fileSize)})`;
    }
    return translate('education_material.upload_file.placeholder');
  };

  const handleFileChange = (e) => {
    const { name, files } = e.target;
    const fileName = files[0].name;
    const fileSize = files[0].size;
    const fileType = files[0].type;
    const reader = new FileReader();
    reader.readAsDataURL(files[0]);
    reader.onloadend = () => {
      const file = { url: reader.result, fileName, fileSize, fileType };
      setFormFields({ ...formFields, [name]: file });
    };
  };

  const handleSetSelectedCategories = (parent, checked) => {
    setSelectedCategories({ ...selectedCategories, [parent]: checked.map(item => parseInt(item)) });
  };

  const handleSubmit = () => {
    if (getEducationMaterials.length === 0 || formFields.title !== '' || formFields.file !== undefined) {
      if (handleValidation()) {
        submitHandler();
        showReviewModal(true);
      }
    } else {
      showReviewModal(true);
    }
  };

  const handleAddMore = () => {
    handleValidation() && submitHandler();
  };

  const submitHandler = () => {
    setIsLoading(true);

    let serializedSelectedCats = [];

    Object.keys(selectedCategories).forEach(function (key) {
      serializedSelectedCats = _.union(serializedSelectedCats, selectedCategories[key]);
    });

    const payload = {
      ...formFields,
      id: editItem || id ? formFields.id : getEducationMaterials.length,
      title: formFields.title,
      categories: serializedSelectedCats.join()
    };

    if (editItem) {
      dispatch(updateEducationMaterial(payload)).then(() => {
        setEditItem(undefined);
        setIsLoading(false);
        handleResetForm();
      });
    } else if (id) {
      dispatch(clearContribute());
      dispatch(addMoreEducationMaterial(payload)).then(() => {
        setIsLoading(false);
      });
    } else {
      dispatch(addMoreEducationMaterial(payload)).then(() => {
        setIsLoading(false);
        handleResetForm();
      });
    }
  };

  const handleResetForm = () => {
    resetDirty();
    setMaterialFile('');
    setSelectedCategories([]);
    setFormFields({
      id: '',
      title: '',
      file: undefined,
      categories: '',
      lang: '',
      edit_translation: false
    });
  };

  const handleValidation = () => {
    let canSave = true;

    if (formFields.title === '') {
      canSave = false;
      setTitleError(true);
    } else {
      setTitleError(false);
    }

    if (!materialFile && (formFields.file === undefined || toMB(formFields.file.size) > maxFileSize)) {
      canSave = false;
      setFileError(true);
    } else {
      setFileError(false);
    }

    let serializedSelectedCats = [];
    Object.keys(selectedCategories).forEach(function (key) {
      serializedSelectedCats = _.union(serializedSelectedCats, selectedCategories[key]);
    });
    if (serializedSelectedCats.length === 0) {
      canSave = false;
      setErrorClass('error-feedback');
      setCategoryError(true);
    } else {
      setErrorClass('');
      setCategoryError(false);
    }

    return canSave;
  };

  const handleConfirmCancelModal = () => {
    dispatch(clearContribute());
    navigate(replaceRoute(ROUTES.LIBRARY, activeLanguage));
  };

  // Items added before are lost too when leaving
  const hasAddedItems = !id && [contribute.exercises, contribute.educationMaterials, contribute.questionnaires].some((items) => items.length > 0);
  const hasChanges = !isSubmitted && (isDirty || hasAddedItems);

  // Lets the page guard its content types, which only lose the current form and not the items added before
  useEffect(() => {
    onDirtyChange(!isSubmitted && isDirty);

    return () => onDirtyChange(false);
  }, [isSubmitted, isDirty, onDirtyChange]);

  // With an empty form, submitting opens the review of the items added before
  const canSubmit = isDirty || (!id && getEducationMaterials.length > 0);

  const handleCancelTranslation = useUnsavedChanges(hasChanges, () => {
    navigate(replaceRoute(ROUTES.LIBRARY_EDUCATION_MATERIAL_DETAIL.replace(':slug', educationMaterial.slug), activeLanguage));
  });

  const handleCancel = () => {
    if (id) {
      handleCancelTranslation();
    } else if (hasChanges) {
      setShowCancelModal(true);
    } else {
      handleConfirmCancelModal();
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
    <>
      <Form className="pt-5">
        <Row>
          <Col sm={12} xl={11}>
            <h5 className="text-primary">{translate('common.information')}</h5>

            {id &&
              <Form.Group className="mb-3" controlId="formLanguage">
                <Form.Label>{translate('common.language')}</Form.Label>
                <Select
                  isDisabled={!id}
                  classNamePrefix="filter"
                  value={languages.filter(option => option.id === language)}
                  getOptionLabel={option => option.name}
                  options={languages.slice(1)}
                  onChange={(e) => setLanguage(e.id)}
                  styles={customSelectStyles}
                />
              </Form.Group>
            }

            <Form.Group className="mb-3" controlId="formTitle">
              <Form.Label>{translate('education_material.title')}</Form.Label>
              <span className="text-dark ms-1">*</span>
              {formFields.fallback && <FallbackText translate={translate} text={formFields.fallback.title} />}
              <Form.Control
                name="title"
                onChange={handleChange}
                value={formFields.title}
                placeholder={translate('education_material.title.placeholder')}
                maxLength={settings.textMaxLength}
                isInvalid={titleError}
              />
              <Form.Control.Feedback type="invalid">
                {translate('education_material.title.required')}
              </Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="mb-3" controlId="formFile">
              <Form.Label>{translate('education_material.upload_file')}</Form.Label>
              <span className="text-dark ms-1">*</span>
              <FileInput
                label={renderUploadFileName()}
                name='file'
                onChange={handleFileChange}
                isInvalid={fileError}
                accept="audio/*, video/*, image/*, .pdf"
              >
                <Form.Control.Feedback type="invalid">
                  {formFields.file === undefined
                    ? translate('education_material.upload_file.required')
                    : translate('education_material.upload_file.max_size', { size: maxFileSize })
                  }
                </Form.Control.Feedback>
              </FileInput>

              {materialFile && (
                <Form.Text className="text-muted">
                  {translate(materialFile.fileGroupType)}:
                  <a href={`${process.env.REACT_APP_API_BASE_URL}/file/${materialFile.id}`} target="_blank" rel="noreferrer" className="ps-2">
                    {materialFile.fileName}
                  </a>
                </Form.Text>
              )}
            </Form.Group>

            {!id &&
              <Accordion className="material-category-wrapper" defaultActiveKey="1">
                {
                  categoryTreeData.map((category, index) => (
                    <Accordion.Item key={index} eventKey={String(index + 1)}>
                      <Accordion.Header>
                        <span className="me-auto">{category.label}</span>
                        <span>{selectedCategories[category.value] ? selectedCategories[category.value].length : 0} {translate('category.selected')} <ContextAwareToggle eventKey={String(index + 1)} /></span>
                      </Accordion.Header>
                      <Accordion.Body>
                        <CheckboxTree
                          nodes={category.children || []}
                          checked={selectedCategories[category.value] ? selectedCategories[category.value] : []}
                          expanded={expanded}
                          onCheck={(checked) => handleSetSelectedCategories(category.value, checked)}
                          onExpand={expanded => setExpanded(expanded)}
                          icons={{
                            check: <FaRegCheckSquare size={40} color="black" />,
                            uncheck: <BsSquare size={40} color="black" />,
                            halfCheck: <BsDashSquare size={40} color="black" />,
                            expandClose: <BsCaretRightFill size={40} color="black" />,
                            expandOpen: <BsCaretDownFill size={40} color="black" />
                          }}
                          showNodeIcon={false}
                        />
                      </Accordion.Body>
                    </Accordion.Item>
                  ))
                }
                <span className={errorClass}>
                  {categoryError && translate('resources.category.required')}
                </span>
              </Accordion>
            }
          </Col>
        </Row>

        <div className="sticky-bottom d-flex justify-content-end">
          <Button onClick={handleSubmit} disabled={!canSubmit}>
            {translate('common.submit')}
          </Button>
          {!id &&
            <Button
              className="ms-2"
              variant="outline-primary"
              onClick={handleAddMore}
              disabled={(!isDirty && !editItem) || isLoading}
            >
              {translate('common.add_more')}
            </Button>
          }
          <Button
            className="ms-2"
            variant="outline-primary"
            onClick={handleCancel}
            disabled={isLoading}
          >
            {translate('common.cancel')}
          </Button>
        </div>
      </Form>

      <Dialog
        show={showCancelModal}
        title={translate('common.cancel_confirmation_title')}
        cancelLabel={translate('common.no')}
        onCancel={() => setShowCancelModal(false)}
        confirmLabel={translate('common.yes')}
        onConfirm={handleConfirmCancelModal}
      >
        <p>{translate('common.cancel_confirmation_message')}</p>
      </Dialog>
    </>
  );
};

CreateEducationMaterial.propTypes = {
  translate: PropTypes.func,
  hash: PropTypes.string,
  editItem: PropTypes.object,
  setEditItem: PropTypes.func,
  showReviewModal: PropTypes.func,
  isSubmitted: PropTypes.bool,
  onDirtyChange: PropTypes.func
};

export default withLocalize(CreateEducationMaterial);
