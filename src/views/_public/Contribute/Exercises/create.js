import React, { useEffect, useState } from 'react';
import _ from 'lodash';
import {
  Accordion,
  Button,
  Card,
  Col,
  Form,
  Row
} from 'react-bootstrap';
import {
  BsCaretDownFill,
  BsCaretRightFill,
  BsDashSquare,
  BsPlusCircle,
  BsSquare,
  BsUpload,
  BsX,
  BsXCircle
} from 'react-icons/bs';
import { FaRegCheckSquare } from 'react-icons/fa';
import scssColors from '../../../../scss/custom.scss';
import { useNavigate, useParams } from 'react-router-dom';
import PropTypes from 'prop-types';
import * as ROUTES from 'variables/routes';
import {
  addMoreExercise,
  clearContribute,
  updateExercise
} from '../../../../store/contribute/actions';
import { getExercise } from '../../../../store/exercise/actions';
import { useDispatch, useSelector } from 'react-redux';
import CheckboxTree from 'react-checkbox-tree';
import Select from 'react-select';
import Dialog from '../../../../components/Dialog';
import { getCategoryTreeData } from '../../../../store/category/actions';
import { ContextAwareToggle } from '../../../../components/Accordion/ContextAwareToggle';
import { LIBRARY_TYPES } from '../../../../variables/library';
import { formatFileSize } from '../../../../utils/file';
import { replaceRoute } from '../../../../utils/route';
import FallbackText from '../../../../components/Form/FallbackText';
import useIsDirty from 'hook/useIsDirty';
import useUnsavedChanges from 'hook/useUnsavedChanges';

const CreateExercise = ({ translate, hash, editItem, setEditItem, showReviewModal, isSubmitted, onDirtyChange }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { id } = useParams();
  const { languages, activeLanguage } = useSelector((state) => state.language);
  const { categoryTreeData } = useSelector((state) => state.category);
  const contribute = useSelector(state => state.contribute);
  const { exercises } = contribute;
  const { exercise } = useSelector(state => state.exercise);
  const [getExercises, setGetExercises] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [mediaUploads, setMediaUploads] = useState([]);
  const [language, setLanguage] = useState('');
  const [additionalFields, setAdditionalFields] = useState([
    { field: translate('additional_field.aim'), value: '' },
    { field: translate('additional_field.progressions_variations'), value: '' },
    { field: translate('additional_field.precautions'), value: '' }
  ]);
  const [formFields, setFormFields] = useState({
    id: '',
    title: '',
    show_sets_reps: false,
    sets: '',
    reps: '',
    additional_fields: [],
    media_uploads: [],
    lang: '',
    edit_translation: false
  });

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [titleError, setTitleError] = useState(false);
  const [setsError, setSetsError] = useState(false);
  const [repsError, setRepsError] = useState(false);
  const [mediaUploadsError, setMediaUploadsError] = useState(false);
  const [inputFieldError, setInputFieldError] = useState([]);
  const [inputValueError, setInputValueError] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [expanded, setExpanded] = useState([]);

  const [categoryError, setCategoryError] = useState(false);
  const [errorClass, setErrorClass] = useState('');
  const { isDirty, resetDirty } = useIsDirty({
    formFields,
    additionalFields,
    mediaUploads,
    categories: _.union(...Object.values(selectedCategories)).sort()
  });

  // set page title
  useEffect(() => {
    if (exercise) {
      document.title = `${exercise.title} - ${process.env.REACT_APP_SITE_TITLE}`;
    }
  }, [exercise]);

  useEffect(() => {
    const lang = languages.find((language) => language.code === activeLanguage);
    if (lang && language === '') {
      setLanguage(lang.id);
    }
  }, [language, languages, activeLanguage]);

  useEffect(() => {
    if (id && language) {
      dispatch(getExercise(id, language));
    }
  }, [id, language, dispatch]);

  useEffect(() => {
    if (id && exercise.id) {
      resetDirty();
      const showSetsReps = exercise.sets > 0;
      setFormFields({
        id: exercise.id,
        title: exercise.title,
        show_sets_reps: showSetsReps,
        sets: exercise.sets,
        reps: exercise.reps,
        lang: language,
        edit_translation: true,
        fallback: exercise.fallback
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
  }, [id, exercise, language, categoryTreeData, resetDirty]);

  useEffect(() => {
    if (editItem && editItem.type === 'exercise' && hash.includes('#exercise')) {
      resetDirty();
      const showSetsReps = editItem.sets > 0;
      setFormFields({
        id: editItem.id,
        title: editItem.title,
        show_sets_reps: showSetsReps,
        sets: editItem.sets,
        reps: editItem.reps,
        lang: '',
        edit_translation: false
      });
      setAdditionalFields(JSON.parse(editItem.additional_fields));
      setMediaUploads(editItem.media_uploads);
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
    dispatch(getCategoryTreeData({ type: LIBRARY_TYPES.EXERCISE, lang: language }));
  }, [dispatch, language]);

  useEffect(() => {
    setGetExercises(exercises);
  }, [exercises]);

  const handleCheck = (e) => {
    const { name, checked } = e.target;
    setFormFields({ ...formFields, [name]: checked });
  };

  const handleChangeInput = (index, e) => {
    const values = [...additionalFields];
    values[index][e.target.name] = e.target.value;
    setAdditionalFields(values);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormFields({ ...formFields, [name]: value });
  };

  const handleFileChange = (e) => {
    const files = e.target.files;
    const fileObj = [];
    fileObj.push(files);
    let i;
    for (i = 0; i < fileObj[0].length; i++) {
      const file = fileObj[0][i];
      const fileName = file.name;
      const fileSize = file.size;
      const fileType = file.type;
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onloadend = () => {
        mediaUploads.push({ url: reader.result, fileName, fileSize, fileType });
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

  const handleRemoveFields = (index) => {
    const values = [...additionalFields];
    values.splice(index, 1);
    setAdditionalFields(values);
  };

  const handleSetSelectedCategories = (parent, checked) => {
    setSelectedCategories({ ...selectedCategories, [parent]: checked.map(item => parseInt(item)) });
  };

  const handleAddFields = () => {
    setAdditionalFields([...additionalFields, { field: '', value: '' }]);
    setTimeout(() => {
      window.scrollTo({ left: 0, top: document.body.scrollHeight, behavior: 'smooth' });
    }, 300);
  };

  const handleSubmit = () => {
    if (getExercises.length === 0 || formFields.title !== '' || mediaUploads.length > 0 || formFields.show_sets_reps) {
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
      id: editItem || id ? formFields.id : getExercises.length,
      sets: formFields.show_sets_reps ? formFields.sets : 0,
      reps: formFields.show_sets_reps ? formFields.reps : 0,
      show_sets_reps: formFields.show_sets_reps,
      additional_fields: JSON.stringify(additionalFields),
      categories: serializedSelectedCats.join(),
      media_uploads: mediaUploads
    };

    if (editItem) {
      dispatch(updateExercise(payload)).then(() => {
        setEditItem(undefined);
        setIsLoading(false);
        handleResetForm();
      });
    } else if (id) {
      dispatch(clearContribute());
      dispatch(addMoreExercise(payload)).then(() => {
        setIsLoading(false);
      });
    } else {
      dispatch(addMoreExercise(payload)).then(() => {
        setIsLoading(false);
        handleResetForm();
      });
    }
  };

  const handleResetForm = () => {
    resetDirty();
    setMediaUploads([]);
    setSelectedCategories([]);
    setAdditionalFields([
      { field: translate('additional_field.aim'), value: '' },
      { field: translate('additional_field.progressions_variations'), value: '' },
      { field: translate('additional_field.precautions'), value: '' }
    ]);
    setFormFields({
      id: '',
      title: '',
      show_sets_reps: false,
      sets: '',
      reps: '',
      additional_fields: [],
      media_uploads: [],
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
  const canSubmit = isDirty || (!id && getExercises.length > 0);

  const handleCancelTranslation = useUnsavedChanges(hasChanges, () => {
    navigate(replaceRoute(ROUTES.LIBRARY_EXERCISE_DETAIL.replace(':slug', exercise.slug), activeLanguage));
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
        <Form.Group className="mb-3" as={Row}>
          <Col xl={3} sm={4}>
            <h5 className="text-primary">{translate('common.media')}</h5>

            { mediaUploads.map((mediaUpload, index) => (
              <div key={index} className={`mb-3 position-relative ${id && mediaUpload.id && 'opacity-50'}`}>
                <Button
                  className="position-absolute btn-remove"
                  variant="link"
                  onClick={() => handleFileRemove(index)}
                  disabled={id && mediaUpload.id}
                >
                  <BsXCircle size={20} color={scssColors.danger} /> <span className="visually-hidden">{translate('common.remove')}</span>
                </Button>

                { mediaUpload.fileType === 'audio/mpeg' &&
                <div className="img-thumbnail img w-100 pt-2 border-danger">
                  <audio controls className="w-100">
                    <source src={mediaUpload.url || `${process.env.REACT_APP_API_BASE_URL}/file/${mediaUpload.id}`} type="audio/ogg" />
                  </audio>
                </div>
                }

                { (mediaUpload.fileType !== 'audio/mpeg' && mediaUpload.fileType !== 'video/mp4') &&
                <img src={mediaUpload.url || `${process.env.REACT_APP_API_BASE_URL}/file/${mediaUpload.id}`} alt={mediaUpload.fileName} className="w-100 img-thumbnail border-danger" />
                }

                { mediaUpload.fileType === 'video/mp4' &&
                <video className="w-100 img-thumbnail border-danger" controls>
                  <source src={mediaUpload.url || `${process.env.REACT_APP_API_BASE_URL}/file/${mediaUpload.id}`} type="video/mp4" />
                </video>
                }
                <div>{mediaUpload.fileName} {mediaUpload.fileSize ? formatFileSize(mediaUpload.fileSize) : ''}</div>
              </div>
            ))}

            {!id &&
              <>
                <div className="btn btn-sm bg-primary text-white position-relative overflow-hidden">
                  <BsUpload size={14}/> {translate('common.upload_image')}
                  <Form.Control
                    className="position-absolute upload-btn"
                    onChange={handleFileChange}
                    onClick={(e) => { e.target.value = null; }}
                    type="file"
                    multiple
                    accept="audio/*, video/*, image/*"
                    aria-label={translate('common.upload_image')}
                  />
                </div>
                <div className={mediaUploadsError ? 'd-block invalid-feedback' : 'invalid-feedback'}>
                  {translate('exercise.media_upload.required')}
                </div>
              </>
            }
          </Col>

          <Col xl={9} sm={8}>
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
              <Form.Label>{translate('exercise.title')}</Form.Label>
              <span className="text-dark ms-1">*</span>
              {formFields.fallback && <FallbackText translate={translate} text={formFields.fallback.title} />}
              <Form.Control
                name="title"
                onChange={handleChange}
                value={formFields.title}
                placeholder={translate('exercise.title.placeholder')}
                isInvalid={titleError}
              />
              <Form.Control.Feedback type="invalid">
                {translate('exercise.title.required')}
              </Form.Control.Feedback>
            </Form.Group>

            {!id &&
              <>
                <Form.Group className="mb-3" controlId="formShowSetsReps">
                  <Form.Check
                    name="show_sets_reps"
                    onChange={handleCheck}
                    value={true}
                    checked={formFields.show_sets_reps}
                    label={translate('exercise.show_sets_reps')}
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
                  <Accordion defaultActiveKey="1">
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
            { additionalFields.length > 0 && (
              <>
                <h5 className="text-primary">{translate('common.additional_fields')}</h5>
                {
                  additionalFields.map((additionalField, index) => (
                    <Card key={index} className="bg-light mb-3 additional-field">
                      <Card.Body>
                        {!id &&
                        <div className="remove-btn-container">
                          <Button variant="outline-danger" className="btn-remove" onClick={() => handleRemoveFields(index)}>
                            <BsX size={20} />
                          </Button>
                        </div>
                        }

                        <Form.Group className="mb-3" controlId={`formLabel${index}`}>
                          <Form.Label>{translate('exercise.additional_field.label')}</Form.Label>
                          <span className="text-dark ms-1">*</span>
                          {additionalField.fallback && <FallbackText translate={translate} text={additionalField.fallback.field} />}
                          <Form.Control
                            name="field"
                            placeholder={translate('exercise.additional_field.placeholder.label')}
                            value={additionalField.field}
                            onChange={e => handleChangeInput(index, e)}
                            isInvalid={inputFieldError[index]}
                          />
                          <Form.Control.Feedback type="invalid">
                            {translate('exercise.additional_field.label.required')}
                          </Form.Control.Feedback>
                        </Form.Group>
                        <Form.Group className="mb-3" controlId={`formValue${index}`}>
                          <Form.Label>{translate('exercise.additional_field.value')}</Form.Label>
                          <span className="text-dark ms-1">*</span>
                          {additionalField.fallback && <FallbackText translate={translate} text={additionalField.fallback.value} />}
                          <Form.Control
                            name="value"
                            as="textarea"
                            rows={3}
                            placeholder={translate('exercise.additional_field.placeholder.value')}
                            value={additionalField.value}
                            onChange={event => handleChangeInput(index, event)}
                            isInvalid={inputValueError[index]}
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

            {!id &&
              <Form.Group className="mb-3">
                <Button variant="link" onClick={handleAddFields} className="p-0">
                  <BsPlusCircle size={20} /> {translate('common.add_more_fields')}
                </Button>
              </Form.Group>
            }
          </Col>
        </Form.Group>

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

CreateExercise.propTypes = {
  translate: PropTypes.func,
  hash: PropTypes.string,
  editItem: PropTypes.object,
  setEditItem: PropTypes.func,
  showReviewModal: PropTypes.func,
  isSubmitted: PropTypes.bool,
  onDirtyChange: PropTypes.func
};

export default CreateExercise;
