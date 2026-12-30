import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { withLocalize } from 'react-localize-redux';
import {
  Button,
  Col,
  Form,
  OverlayTrigger,
  Row,
  Tooltip,
  Card,
  Accordion,
  Alert
} from 'react-bootstrap';
import { useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  BsUpload,
  BsXCircle,
  BsX,
  BsCaretDownFill,
  BsCaretRightFill,
  BsSquare,
  BsDashSquare,
  BsPlusCircle
} from 'react-icons/bs';
import { FaRegCheckSquare } from 'react-icons/fa';
import CheckboxTree from 'react-checkbox-tree';

import * as ROUTES from 'variables/routes';
import {
  createExercise,
  getExercise,
  approveExercise,
  rejectExercise,
  deleteExercise,
  getEditTranslation,
  clearEditTranslation,
  rejectEditTranslation,
  approveEditTranslation
} from 'store/exercise/actions';
import { getCategoryTreeData } from 'store/category/actions';
import { LIBRARY_TYPES } from 'variables/library';
import _ from 'lodash';
import { ContextAwareToggle } from 'components/Accordion/ContextAwareToggle';
import scssColors from '../../../scss/custom.scss';
import { formatFileSize } from '../../../utils/file';
import { STATUS } from '../../../variables/resourceStatus';
import Dialog from '../../../components/Dialog';
import FallbackText from '../../../components/Form/FallbackText';
import SelectLanguage from '../_Partials/SelectLanguage';
import useInterval from 'hook/useInterval';
import { Exercise } from 'services/exercise';
import settings from '../../../settings';
import useIsDirty from 'hook/useIsDirty';
import useUnsavedChanges from 'hook/useUnsavedChanges';

const CreateExercise = ({ translate }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { id } = useParams();

  const { profile } = useSelector((state) => state.auth);
  const { exercise, editTranslation } = useSelector(state => state.exercise);
  const filters = useSelector(state => state.exercise.filters);
  const { categoryTreeData } = useSelector((state) => state.category);

  const initialLanguageId = id ? (filters.lang || (profile && profile.language_id)) : null;
  const [language, setLanguage] = useState({});
  const [formFields, setFormFields] = useState({
    title: '',
    include_feedback: true,
    show_sets_reps: false,
    sets: '',
    reps: '',
    id: ''
  });
  const [additionalFields, setAdditionalFields] = useState([
    { field: translate('additional_field.aim'), value: '' },
    { field: translate('additional_field.progressions_variations'), value: '' },
    { field: translate('additional_field.precautions'), value: '' }
  ]);

  const [titleError, setTitleError] = useState(false);
  const [setsError, setSetsError] = useState(false);
  const [repsError, setRepsError] = useState(false);
  const [mediaUploads, setMediaUploads] = useState([]);
  const [mediaUploadsError, setMediaUploadsError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [inputFieldError, setInputFieldError] = useState([]);
  const [inputValueError, setInputValueError] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState({});
  const [expanded, setExpanded] = useState([]);
  const { isDirty, resetDirty } = useIsDirty({
    formFields,
    additionalFields,
    mediaUploads,
    categories: _.union(...Object.values(selectedCategories)).sort()
  });
  const handleCancel = useUnsavedChanges(isDirty, () => {
    cancelEditing();
    navigate(ROUTES.ADMIN_RESOURCES);
  });
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [categoryError, setCategoryError] = useState(false);
  const [errorClass, setErrorClass] = useState('');
  const [isEditingItem, setIsEditingItem] = useState(false);
  const [isEditingTranslation, setIsEditingTranslation] = useState(false);
  const [editTranslations, setEditTranslations] = useState([]);
  const [editTranslationIndex, setEditTranslationIndex] = useState(1);
  const [showFallbackText, setShowFallbackText] = useState(false);

  useEffect(() => {
    dispatch(getCategoryTreeData({ type: LIBRARY_TYPES.EXERCISE, lang: language.id }));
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
      dispatch(getExercise(id, language.id));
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
    if (id && exercise.id && exercise.status === STATUS.approved) {
      setIsEditingItem(false);
      setIsEditingTranslation(true);
    }
    if (id && exercise.id && (exercise.status === STATUS.pending || exercise.status === STATUS.rejected)) {
      setIsEditingItem(true);
      setIsEditingTranslation(false);
    }
  }, [id, exercise]);

  useEffect(() => {
    if (isEditingTranslation && exercise) {
      resetDirty();
      if (_.isEmpty(editTranslation)) {
        setFormFields({
          id: exercise.id,
          title: exercise.title,
          fallback: exercise.fallback
        });
        setAdditionalFields(exercise.additional_fields);
        setMediaUploads(exercise.files);
        setShowFallbackText(false);
      } else {
        setFormFields({
          id: editTranslation.id,
          title: editTranslation.title,
          fallback: exercise.fallback
        });
        setAdditionalFields(editTranslation.additional_fields);
        setMediaUploads(_.isEmpty(editTranslation.files) ? exercise.files : editTranslation.files);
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
          rootCategoryStructure[category.value] = _.intersectionWith(exercise.categories, ids);
        });
        setSelectedCategories(rootCategoryStructure);
      }
    }
  }, [isEditingTranslation, editTranslation, categoryTreeData, exercise, resetDirty]);

  useEffect(() => {
    if (isEditingItem) {
      resetDirty();
      const showSetsReps = exercise.sets > 0;
      setFormFields({
        title: exercise.title,
        include_feedback: showSetsReps && exercise.include_feedback,
        show_sets_reps: showSetsReps,
        sets: exercise.sets,
        reps: exercise.reps
      });
      setAdditionalFields(exercise.additional_fields);
      setMediaUploads(exercise.files);
      if (categoryTreeData.length) {
        const rootCategoryStructure = {};
        categoryTreeData.forEach(category => {
          const ids = [];
          JSON.stringify(category, (key, value) => {
            if (key === 'value') ids.push(value);
            return value;
          });
          rootCategoryStructure[category.value] = _.intersectionWith(exercise.categories, ids);
        });
        setSelectedCategories(rootCategoryStructure);
      }
    }
  }, [isEditingItem, categoryTreeData, exercise, resetDirty]);

  useInterval(() => {
    if (id && !exercise.blocked_editing) {
      Exercise.continueEditing(id);
    }
  }, 30000);

  const handleChange = e => {
    const { name, value } = e.target;
    setFormFields({ ...formFields, [name]: value });
  };

  const handleCheck = e => {
    const { name, checked } = e.target;
    setFormFields({ ...formFields, [name]: checked });
  };

  const handleChangeInput = (index, e) => {
    const values = [...additionalFields];
    values[index][e.target.name] = e.target.value;
    setAdditionalFields(values);
  };

  const handleRemoveFields = (index) => {
    const values = [...additionalFields];
    values.splice(index, 1);
    setAdditionalFields(values);
  };

  const handleAddFields = () => {
    setAdditionalFields([...additionalFields, { field: '', value: '' }]);
    setTimeout(() => {
      window.scrollTo({ left: 0, top: document.body.scrollHeight, behavior: 'smooth' });
    }, 300);
  };

  const handleSave = () => {
    let canSave = true;

    if (formFields.title === '') {
      canSave = false;
      setTitleError(true);
    } else {
      setTitleError(false);
    }

    if (mediaUploads.length === 0) {
      canSave = false;
      setMediaUploadsError(true);
    } else {
      setMediaUploadsError(false);
    }

    const errorInputFields = [];
    const errorValueFields = [];
    for (let i = 0; i < additionalFields.length; i++) {
      if (additionalFields[i].field === '') {
        canSave = false;
        errorInputFields.push(true);
      } else {
        errorInputFields.push(false);
      }

      if (additionalFields[i].value === '') {
        canSave = false;
        errorValueFields.push(true);
      } else {
        errorValueFields.push(false);
      }
    }
    setInputFieldError(errorInputFields);
    setInputValueError(errorValueFields);

    if (formFields.show_sets_reps) {
      if (formFields.sets > 0) {
        setSetsError(false);
      } else {
        canSave = false;
        setSetsError(true);
      }

      if (formFields.reps > 0) {
        setRepsError(false);
      } else {
        canSave = false;
        setRepsError(true);
      }
    } else {
      setSetsError(false);
      setRepsError(false);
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
      const payload = {
        ...formFields,
        sets: formFields.show_sets_reps ? formFields.sets : 0,
        reps: formFields.show_sets_reps ? formFields.reps : 0,
        include_feedback: formFields.show_sets_reps && formFields.include_feedback,
        additional_fields: JSON.stringify(additionalFields),
        categories: serializedSelectedCats,
        lang: language.id
      };
      if (id) {
        if (!_.isEmpty(editTranslation)) {
          dispatch(approveEditTranslation(id, payload, mediaUploads)).then(result => {
            if (result) {
              setIsLoading(false);
              dispatch(getExercise(id, language.id));
            }
          });
        } else {
          dispatch(approveExercise(id, payload, mediaUploads)).then(result => {
            if (result) {
              navigate(ROUTES.ADMIN_RESOURCES);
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
        dispatch(createExercise({ ...payload, ...contributor }, mediaUploads))
          .then(result => {
            if (result) {
              navigate(ROUTES.ADMIN_RESOURCES);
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
          dispatch(getExercise(id, language.id));
        }
        setIsLoading(false);
      });
    } else {
      setIsLoading(true);
      dispatch(rejectExercise(id)).then(result => {
        if (result) {
          dispatch(getExercise(id, language.id));
        }
        setIsLoading(false);
      });
    }
  };

  const handleDeleteDialogConfirm = () => {
    dispatch(deleteExercise(exercise.id)).then(result => {
      if (result) {
        navigate(ROUTES.ADMIN_RESOURCES);
      }
    });
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    e.target.value = '';

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const fileName = file.name;
      const fileSize = file.size;
      const fileType = file.type;
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onloadend = () => {
        mediaUploads.push({ url: reader.result, fileName, fileSize, fileType, file });
        setMediaUploads([...mediaUploads]);
      };
    }
  };
  const handleFileRemove = (index) => {
    const mediaFiles = mediaUploads;
    if (index !== -1) {
      mediaFiles.splice(index, 1);
      setMediaUploads([...mediaFiles]);
    }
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
    return exercise.blocked_editing;
  };

  const cancelEditing = () => {
    if (id && !exercise.blocked_editing) {
      return Exercise.cancelEditing(id);
    }
  };

  const enableSave = () => {
    return exercise.status === STATUS.approved && _.isEmpty(editTranslations);
  };

  // Approving is possible without editing anything
  const canSubmit = isDirty || (!!id && !enableSave());

  const enableReject = () => {
    if (exercise.status === STATUS.pending || exercise.status === STATUS.approved) {
      return !(language.code !== settings.locale && _.isEmpty(editTranslations));
    }
    return false;
  };

  const enableDelete = () => {
    return exercise.status === STATUS.rejected;
  };

  return (
    <>
      <div className="d-flex justify-content-between flex-wrap flex-md-nowrap align-items-center mb-3">
        <h1 className="text-primary">{id ? translate('exercise.edit') : translate('exercise.create')}</h1>
      </div>

      { disabledEditing() && (
        <Alert variant="warning" className="mb-0">
          {translate('resources.block_editing_message', { editing_by: exercise.editing_by })}
        </Alert>
      )}

      <Form onKeyPress={(e) => handleFormSubmit(e)}>
        <Row className="g-0 bg-white">
          <Col sm={4} xl={3} className="p-4">
            <h5 className="text-primary">{translate('common.media')}</h5>

            { mediaUploads.map((mediaUpload, index) => (
              <div key={index} className={`mb-2 position-relative ${isEditingTranslation && mediaUpload.id && 'opacity-50 media-container'}`}>
                <Button
                  variant="link"
                  onClick={() => handleFileRemove(index)}
                  className="position-absolute btn-remove"
                  disabled={isEditingTranslation && mediaUpload.id}
                >
                  <BsXCircle size={20} color={scssColors.danger} />
                </Button>

                { mediaUpload.fileType === 'audio/mpeg' &&
                <div className="img-thumbnail w-100 pt-2 border-danger">
                  <audio controls className="w-100">
                    <source src={mediaUpload.url || `${process.env.REACT_APP_API_BASE_URL}/file/${mediaUpload.id}`} type="audio/ogg" className="media-img" />
                  </audio>
                </div>
                }

                { (mediaUpload.fileType !== 'audio/mpeg' && mediaUpload.fileType !== 'video/mp4') &&
                <img src={mediaUpload.url || `${process.env.REACT_APP_API_BASE_URL}/file/${mediaUpload.id}`} alt={mediaUpload.fileName} className="w-100 img-thumbnail border-danger media-img" />
                }

                { mediaUpload.fileType === 'video/mp4' &&
                <video className="w-100 img-thumbnail border-danger" controls>
                  <source src={mediaUpload.url || `${process.env.REACT_APP_API_BASE_URL}/file/${mediaUpload.id}`} type="video/mp4" />
                </video>
                }
                {isEditingTranslation && (
                  <div className="middle">
                    <div className="text">{translate('media.hover')}</div>
                  </div>
                )}
                <div>{mediaUpload.fileName} {mediaUpload.fileSize ? formatFileSize(mediaUpload.fileSize) : ''}</div>
              </div>
            ))}

            {!isEditingTranslation &&
              <>
                <div className="btn btn-sm bg-primary text-white position-relative overflow-hidden">
                  <BsUpload size={15}/> {translate('common.upload_image')}
                  <input type="file" name="file" className="position-absolute upload-btn" onChange={handleFileChange} multiple accept="audio/*, video/*, image/*" disabled={disabledEditing()} />
                </div>
                <div className={mediaUploadsError ? 'd-block invalid-feedback' : 'invalid-feedback'}>
                  {translate('exercise.media_upload.required')}
                </div>
              </>
            }
          </Col>
          <Col sm={7} xl={8} className="p-4">
            <h5 className="text-primary">{translate('common.information')}</h5>
            <Form.Group className="mb-3" controlId="formLanguage">
              <Form.Label>{translate('common.language')}</Form.Label>
              <SelectLanguage
                translate={translate}
                resource={exercise}
                language={initialLanguageId ? initialLanguageId.toString() : null}
                setLanguage={setLanguage}
                setEditTranslationIndex={setEditTranslationIndex}
                setEditTranslations={setEditTranslations}
                isDisabled={!isEditingTranslation}
              />
            </Form.Group>

            <Form.Group className="mb-3" controlId="formTitle">
              <Form.Label>{translate('exercise.title')}</Form.Label>
              <span className="text-dark ms-1">*</span>
              {showFallbackText && formFields.fallback &&
                <FallbackText translate={translate} text={formFields.fallback.title} />
              }
              <Form.Control
                name="title"
                onChange={handleChange}
                value={formFields.title}
                placeholder={translate('exercise.title.placeholder')}
                isInvalid={titleError}
                disabled={disabledEditing()}
              />
              <Form.Control.Feedback type="invalid">
                {translate('exercise.title.required')}
              </Form.Control.Feedback>
            </Form.Group>

            {!isEditingTranslation &&
              <>
                <Form.Group className="mb-3" controlId="formShowSetsReps">
                  <Form.Check
                    name="show_sets_reps"
                    onChange={handleCheck}
                    value={true}
                    checked={formFields.show_sets_reps}
                    label={translate('exercise.show_sets_reps')}
                    disabled={disabledEditing()}
                  />
                </Form.Group>

                {formFields.show_sets_reps && (
                  <Card bg="light" body className="mb-3">
                    <Row className="gx-2">
                      <Form.Group className="mb-3" as={Col} controlId="formSets">
                        <Form.Label>{translate('exercise.sets')}</Form.Label>
                        <span className="text-dark ms-1">*</span>
                        <Form.Control
                          type="number"
                          name="sets"
                          placeholder={translate('exercise.sets.placeholder')}
                          value={formFields.sets}
                          onChange={handleChange}
                          onKeyDown={(e) => {
                            if (e.key === '-' || e.key === 'e') {
                              e.preventDefault();
                            }
                          }}
                          min={1}
                          isInvalid={setsError}
                        />
                        <Form.Control.Feedback type="invalid">
                          {translate('exercise.sets.required')}
                        </Form.Control.Feedback>
                      </Form.Group>

                      <Form.Group className="mb-3" as={Col} controlId="formReps">
                        <Form.Label>{translate('exercise.reps')}</Form.Label>
                        <span className="text-dark ms-1">*</span>
                        <Form.Control
                          type="number"
                          name="reps"
                          placeholder={translate('exercise.reps.placeholder')}
                          value={formFields.reps}
                          onChange={handleChange}
                          onKeyDown={(e) => {
                            if (e.key === '-' || e.key === 'e') {
                              e.preventDefault();
                            }
                          }}
                          min={1}
                          isInvalid={repsError}
                          disabled={disabledEditing()}
                        />
                        <Form.Control.Feedback type="invalid">
                          {translate('exercise.reps.required')}
                        </Form.Control.Feedback>
                      </Form.Group>
                    </Row>
                  </Card>
                )}

                <h5 className="text-primary">{translate('common.categories')}</h5>
                <Form.Group className="mb-3">
                  <Accordion defaultActiveKey={id ? null : '1'}>
                    {categoryTreeData.map((category, index) => (
                      <Accordion.Item key={index} eventKey={String(index + 1)}>
                        <Accordion.Header>
                          <span className="me-auto">{category.label}</span>
                          <span>{selectedCategories[category.value] ? selectedCategories[category.value].length : 0} {translate('common.selected')} <ContextAwareToggle eventKey={String(index + 1)} /></span>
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
                    ))}
                    <span className={errorClass}>
                      {categoryError && translate('resources.category.required')}
                    </span>
                  </Accordion>
                </Form.Group>
              </>
            }

            {additionalFields.length > 0 && (
              <>
                <h5 className="text-primary">{translate('common.additional_fields')}</h5>
                {
                  additionalFields.map((additionalField, index) => (
                    <Card key={index} className="bg-light mb-3 additional-field">
                      <Card.Body>
                        {!isEditingTranslation &&
                        <div className="remove-btn-container">
                          <OverlayTrigger overlay={<Tooltip id="tooltip-disabled">{translate('common.remove')}</Tooltip>}>
                            <Button
                              variant="outline-danger"
                              className="btn-remove"
                              onClick={() => handleRemoveFields(index)}
                              disabled={disabledEditing()}
                            >
                              <BsX size={20} />
                            </Button>
                          </OverlayTrigger>
                        </div>
                        }

                        <Form.Group className="mb-3" controlId={`formLabel${index}`}>
                          <Form.Label>{translate('exercise.additional_field.label')}</Form.Label>
                          <span className="text-dark ms-1">*</span>
                          {showFallbackText && additionalField.fallback &&
                          <FallbackText translate={translate} text={additionalField.fallback.field} />
                          }
                          <Form.Control
                            name="field"
                            placeholder={translate('exercise.additional_field.placeholder.label')}
                            value={additionalField.field}
                            onChange={e => handleChangeInput(index, e)}
                            isInvalid={inputFieldError[index]}
                            disabled={disabledEditing()}
                          />
                          <Form.Control.Feedback type="invalid">
                            {translate('exercise.additional_field.label.required')}
                          </Form.Control.Feedback>
                        </Form.Group>
                        <Form.Group className="mb-3" controlId={`formValue${index}`}>
                          <Form.Label>{translate('exercise.additional_field.value')}</Form.Label>
                          <span className="text-dark ms-1">*</span>
                          {showFallbackText && additionalField.fallback &&
                          <FallbackText translate={translate} text={additionalField.fallback.value} />
                          }
                          <Form.Control
                            name="value"
                            as="textarea"
                            rows={3}
                            placeholder={translate('exercise.additional_field.placeholder.value')}
                            value={additionalField.value}
                            onChange={event => handleChangeInput(index, event)}
                            isInvalid={inputValueError[index]}
                            disabled={disabledEditing()}
                          />
                          <Form.Control.Feedback type="invalid">
                            {translate('exercise.additional_field.value.required')}
                          </Form.Control.Feedback>
                        </Form.Group>
                      </Card.Body>
                    </Card>
                  ))
                }
              </>
            )}
            {!isEditingTranslation &&
              <Form.Group className="mb-3">
                <Button variant="link" onClick={handleAddFields} className="p-0" disabled={disabledEditing()}>
                  <BsPlusCircle size={20} /> {translate('common.add_more_fields')}
                </Button>
              </Form.Group>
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
                  disabled={isLoading}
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
            disabled={isLoading}
          >
            {translate('common.cancel')}
          </Button>
        </div>
      </Form>

      <Dialog
        show={showDeleteDialog}
        title={translate('exercise.delete_confirmation_title')}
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

CreateExercise.propTypes = {
  translate: PropTypes.func
};

export default withLocalize(CreateExercise);
