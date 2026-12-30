import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { withLocalize } from 'react-localize-redux';
import {
  Button,
  Col,
  Form,
  Row,
  Accordion,
  Alert
} from 'react-bootstrap';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import * as ROUTES from '../../../variables/routes';
import {
  createEducationMaterial,
  getEducationMaterial,
  approveEducationMaterial,
  rejectEducationMaterial,
  deleteEducationMaterial,
  clearEditTranslation,
  getEditTranslation,
  rejectEditTranslation,
  approveEditTranslation
} from '../../../store/educationMaterial/actions';
import { formatFileSize, toMB } from '../../../utils/file';
import settings from '../../../settings';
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
import { STATUS } from '../../../variables/resourceStatus';
import Dialog from '../../../components/Dialog';
import FallbackText from '../../../components/Form/FallbackText';
import FileInput from '../../../components/Form/FileInput';
import SelectLanguage from '../_Partials/SelectLanguage';
import useInterval from 'hook/useInterval';
import { EducationMaterial } from 'services/educationMaterial';
import useIsDirty from 'hook/useIsDirty';
import useUnsavedChanges from 'hook/useUnsavedChanges';

const CreateEducationMaterial = ({ translate }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { id } = useParams();
  const { maxFileSize } = settings.educationMaterial;
  const { educationMaterial, editTranslation } = useSelector(state => state.educationMaterial);
  const { categoryTreeData } = useSelector((state) => state.category);
  const { profile } = useSelector((state) => state.auth);
  const filters = useSelector(state => state.educationMaterial.filters);
  const initialLanguageId = id ? (filters.lang || (profile && profile.language_id)) : null;
  const [language, setLanguage] = useState({});
  const [formFields, setFormFields] = useState({
    id: '',
    title: '',
    file: undefined
  });
  const [materialFile, setMaterialFile] = useState(undefined);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [expanded, setExpanded] = useState([]);
  const { isDirty, resetDirty } = useIsDirty({
    formFields,
    categories: _.union(...Object.values(selectedCategories)).sort()
  });
  const handleCancel = useUnsavedChanges(isDirty, () => {
    cancelEditing();
    navigate(ROUTES.SERVICE_SETUP_EDUCATION);
  });

  const [titleError, setTitleError] = useState(false);
  const [fileError, setFileError] = useState(false);
  const [fileMaxSizeError, setFileMaxSizeError] = useState(false);
  const [categoryError, setCategoryError] = useState(false);
  const [errorClass, setErrorClass] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isEditingItem, setIsEditingItem] = useState(false);
  const [isEditingTranslation, setIsEditingTranslation] = useState(false);
  const [editTranslations, setEditTranslations] = useState([]);
  const [editTranslationIndex, setEditTranslationIndex] = useState(1);
  const [showFallbackText, setShowFallbackText] = useState(false);

  useEffect(() => {
    dispatch(getCategoryTreeData({ type: LIBRARY_TYPES.MATERIAL, lang: language.id }));
  }, [language, dispatch]);

  useEffect(() => {
    if (categoryTreeData.length) {
      const rootCategoryStructure = {};
      categoryTreeData.forEach(category => {
        rootCategoryStructure[category.value] = [];
      });
      setSelectedCategories(rootCategoryStructure);
    }
  }, [categoryTreeData]);

  useEffect(() => {
    if (id && language.id) {
      dispatch(getEducationMaterial(id, language.id));
    }
  }, [id, language, dispatch]);

  useEffect(() => {
    if (!_.isEmpty(editTranslations)) {
      dispatch(getEditTranslation(editTranslations[editTranslationIndex - 1].id, language.id));
    } else {
      dispatch(clearEditTranslation());
    }
    // eslint-disable-next-line
  }, [editTranslations, editTranslationIndex]);

  useEffect(() => {
    if (id && educationMaterial.id && educationMaterial.status === STATUS.approved) {
      setIsEditingItem(false);
      setIsEditingTranslation(true);
    }
    if (id && educationMaterial.id && (educationMaterial.status === STATUS.pending || educationMaterial.status === STATUS.rejected)) {
      setIsEditingItem(true);
      setIsEditingTranslation(false);
    }
  }, [id, educationMaterial]);

  useEffect(() => {
    if (isEditingTranslation && educationMaterial) {
      resetDirty();
      if (_.isEmpty(editTranslation)) {
        setFormFields({
          id: educationMaterial.id,
          title: educationMaterial.title,
          fallback: educationMaterial.fallback
        });
        setMaterialFile(educationMaterial.file);
        setShowFallbackText(false);
      } else {
        setFormFields({
          id: editTranslation.id,
          title: editTranslation.title,
          file: editTranslation.file,
          fallback: educationMaterial.fallback
        });
        setMaterialFile(editTranslation.file);
        setShowFallbackText(true);
      }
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
    }
  }, [isEditingTranslation, editTranslation, categoryTreeData, educationMaterial, resetDirty]);

  useEffect(() => {
    if (isEditingItem) {
      resetDirty();
      setFormFields({
        title: educationMaterial.title
      });
      setMaterialFile(educationMaterial.file);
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
    }
  }, [isEditingItem, educationMaterial, categoryTreeData, resetDirty]);

  useInterval(() => {
    if (id && !educationMaterial.blocked_editing) {
      EducationMaterial.continueEditing(id);
    }
  }, 30000);

  const handleChange = e => {
    const { name, value } = e.target;
    setFormFields({ ...formFields, [name]: value });
  };

  const renderUploadFileName = () => {
    const file = formFields.file;
    if (file) {
      return `${file.name} (${formatFileSize(file.size)})`;
    }
    return translate('education_material.upload_file.placeholder');
  };

  const handleFileChange = (e) => {
    const { name, files } = e.target;
    setFormFields({ ...formFields, [name]: files[0] });
  };

  const handleSave = () => {
    let canSave = true;

    if (formFields.title === '') {
      canSave = false;
      setTitleError(true);
    } else {
      setTitleError(false);
    }

    if (!materialFile && (formFields.file === undefined)) {
      canSave = false;
      setFileError(true);
    } else {
      setFileError(false);
      if (formFields.file && toMB(formFields.file.size) > maxFileSize) {
        canSave = false;
        setFileMaxSizeError(true);
      } else {
        setFileMaxSizeError(false);
      }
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

    if (canSave) {
      setIsLoading(true);
      if (id) {
        if (!_.isEmpty(editTranslation)) {
          dispatch(approveEditTranslation(id, { ...formFields, categories: serializedSelectedCats, lang: language.id })).then(result => {
            if (result) {
              setIsLoading(false);
              dispatch(getEducationMaterial(id, language.id));
            }
          });
        } else {
          dispatch(approveEducationMaterial(id, { ...formFields, categories: serializedSelectedCats, lang: language.id }))
            .then(result => {
              if (result) {
                navigate(ROUTES.SERVICE_SETUP_EDUCATION);
              }
              setIsLoading(false);
            });
        }
      } else {
        const contributor = {
          email: profile.email,
          last_name: profile.last_name,
          first_name: profile.first_name,
          included_in_acknowledgment: true
        };
        dispatch(createEducationMaterial({ ...formFields, ...contributor, categories: serializedSelectedCats, lang: language.id }))
          .then(result => {
            if (result) {
              navigate(ROUTES.SERVICE_SETUP_EDUCATION);
            }
            setIsLoading(false);
          });
      }
    }
  };

  const handleReject = () => {
    if (isEditingTranslation && !_.isEmpty(editTranslation)) {
      setIsLoading(true);
      dispatch(rejectEditTranslation(editTranslation.id)).then(result => {
        if (result) {
          dispatch(getEducationMaterial(id, language.id));
        }
        setIsLoading(false);
      });
    } else {
      setIsLoading(true);
      dispatch(rejectEducationMaterial(id)).then(result => {
        if (result) {
          if (result) {
            dispatch(getEducationMaterial(id, language.id));
          }
        }
        setIsLoading(false);
      });
    }
  };

  const handleDeleteDialogConfirm = () => {
    dispatch(deleteEducationMaterial(educationMaterial.id)).then(result => {
      if (result) {
        navigate(ROUTES.ADMIN_RESOURCES_EDUCATION_MATERIAL);
      }
    });
  };

  const handleSetSelectedCategories = (parent, checked) => {
    setSelectedCategories({ ...selectedCategories, [parent]: checked.map(item => parseInt(item)) });
  };

  const handleFormSubmit = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (canSubmit) {
        handleSave();
      }
    }
  };

  const disabledEditing = () => {
    return educationMaterial.blocked_editing;
  };

  const cancelEditing = () => {
    if (id && !educationMaterial.blocked_editing) {
      return EducationMaterial.cancelEditing(id);
    }
  };

  const enableSave = () => {
    return educationMaterial.status === STATUS.approved && _.isEmpty(editTranslations);
  };

  // Approving is possible without editing anything
  const canSubmit = isDirty || (!!id && !enableSave());

  const enableReject = () => {
    if (educationMaterial.status === STATUS.pending || educationMaterial.status === STATUS.approved) {
      return !(language.code !== settings.locale && _.isEmpty(editTranslations));
    }
    return false;
  };

  const enableDelete = () => {
    return educationMaterial.status === STATUS.rejected;
  };

  return (
    <>
      <div className="d-flex justify-content-between flex-wrap flex-md-nowrap align-items-center mb-3">
        <h1 className="text-primary">{id ? translate('education_material.edit') : translate('education_material.create')}</h1>
      </div>

      { disabledEditing() && (
        <Alert variant="warning" className="mb-0">
          {translate('resources.block_editing_message', { editing_by: educationMaterial.editing_by })}
        </Alert>
      )}

      <Form onKeyPress={(e) => handleFormSubmit(e)}>
        <Row className="g-0 bg-white">
          <Col sm={12} xl={11} className="p-4">
            <Form.Group className="mb-3" controlId="formLanguage">
              <Form.Label>{translate('common.language')}</Form.Label>
              <SelectLanguage
                translate={translate}
                resource={educationMaterial}
                language={initialLanguageId ? initialLanguageId.toString() : null}
                setLanguage={setLanguage}
                setEditTranslationIndex={setEditTranslationIndex}
                setEditTranslations={setEditTranslations}
                isDisabled={!isEditingTranslation}
              />
            </Form.Group>

            <Form.Group className="mb-3" controlId="formTitle">
              <Form.Label>{translate('education_material.title')}</Form.Label>
              <span className="text-dark ms-1">*</span>
              {showFallbackText && educationMaterial.fallback &&
                <FallbackText translate={translate} text={educationMaterial.fallback.title} />
              }
              <Form.Control
                name="title"
                onChange={handleChange}
                value={formFields.title}
                placeholder={translate('education_material.title.placeholder')}
                maxLength={settings.textMaxLength}
                isInvalid={titleError}
                disabled={disabledEditing()}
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
                isInvalid={fileError || fileMaxSizeError}
                accept="audio/*, video/*, image/*, .pdf"
                disabled={isEditingTranslation && !_.isEmpty(editTranslations) && disabledEditing()}
              >
                <Form.Control.Feedback type="invalid">
                  {fileError && translate('education_material.upload_file.required')}
                  {fileMaxSizeError && translate('education_material.upload_file.max_size', { size: maxFileSize })}
                </Form.Control.Feedback>
              </FileInput>

              {materialFile && (
                <Form.Text className="text-muted">
                  {translate(materialFile.fileGroupType)}:
                  <a href={`${process.env.REACT_APP_API_BASE_URL}/file/${materialFile.id}`} target="_blank" rel="noreferrer" className="ps-2">
                    {materialFile.fileName}
                  </a>
                  {materialFile.size > 0 && ` (${formatFileSize(materialFile.size)})`}
                </Form.Text>
              )}
            </Form.Group>

            {!isEditingTranslation &&
              <Accordion className="material-category-wrapper" defaultActiveKey={id ? null : '1'}>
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
                          disabled={disabledEditing()}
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
          { !id && (
            <Button onClick={handleSave} disabled={!canSubmit || isLoading || disabledEditing()}>
              {translate('common.save')}
            </Button>
          )}

          { id && (
            <>
              {enableSave()
                ? <Button onClick={handleSave} disabled={!canSubmit || isLoading || disabledEditing()}>{translate('common.save')}</Button>
                : <Button onClick={handleSave} disabled={!canSubmit || isLoading || disabledEditing()}>{translate('common.approve')}</Button>
              }

              {enableDelete() &&
                <Button
                  onClick={() => setShowDeleteDialog(true)}
                  className="ms-2"
                  variant="outline-danger"
                  disabled={isLoading || disabledEditing()}
                >
                  {translate('common.delete')}
                </Button>
              }

              {enableReject() &&
                <Button
                  onClick={handleReject}
                  className="ms-2"
                  variant="outline-primary"
                  disabled={isLoading || disabledEditing()}
                >
                  {translate('common.reject')}
                </Button>
              }
            </>
          )}

          <Button
            className="ms-2"
            variant="outline-dark"
            onClick={handleCancel}
            onKeyPress={(e) => e.key === 'Enter' && e.stopPropagation()}
            disabled={isLoading || disabledEditing()}
          >
            {translate('common.cancel')}
          </Button>
        </div>
      </Form>

      <Dialog
        show={showDeleteDialog}
        title={translate('education_material.delete_confirmation_title')}
        cancelLabel={translate('common.no')}
        onCancel={() => setShowDeleteDialog(false)}
        confirmLabel={translate('common.yes')}
        onConfirm={handleDeleteDialogConfirm}
      >
        <p>{translate('common.delete_confirmation_message')}</p>
      </Dialog>
    </>
  );
};

CreateEducationMaterial.propTypes = {
  translate: PropTypes.func
};

export default withLocalize(CreateEducationMaterial);
