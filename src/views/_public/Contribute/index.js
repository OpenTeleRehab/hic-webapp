import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { LIBRARY_TYPES } from '../../../variables/library';
import CreateExercise from './Exercises/create';
import { Form } from 'react-bootstrap';
import { getTranslate } from 'react-localize-redux';
import CreateEducationMaterial from './EducationMaterial/create';
import CreateQuestionnaire from './Questionnaire/create';
import ReviewSubmissionModal from './ReviewSubmission';
import Dialog from '../../../components/Dialog';
import * as ROUTES from '../../../variables/routes';
import { replaceRoute } from '../../../utils/route';
import settings from '../../../settings';
import useUnsavedChanges from '../../../hook/useUnsavedChanges';

const Contribute = () => {
  const { hash, pathname } = useLocation();
  const { id } = useParams();
  const localize = useSelector((state) => state.localize);
  const { activeLanguage } = useSelector((state) => state.language);
  const translate = getTranslate(localize);
  const [view, setView] = useState(undefined);
  const [editItem, setEditItem] = useState(undefined);
  const [isShowReviewModal, setIsShowReviewModal] = useState(false);
  const [isShowConfirmSubmissionModal, setIsShowConfirmSubmissionModal] = useState(false);
  const [isShowConfirmTranslationSubmissionModal, setIsShowConfirmTranslationSubmissionModal] = useState(false);
  const [resourceType, setResourceType] = useState('');
  const [isDirty, setIsDirty] = useState(false);
  const navigate = useNavigate();
  const handleTypeChange = useUnsavedChanges(isDirty, (type) => {
    navigate(`${replaceRoute(ROUTES.CONTRIBUTE, activeLanguage)}#${type}`);
  });

  useEffect(() => {
    if (hash.includes('#' + LIBRARY_TYPES.MATERIAL) || pathname.includes(LIBRARY_TYPES.MATERIAL)) {
      setView(LIBRARY_TYPES.MATERIAL);
    } else if (hash.includes('#' + LIBRARY_TYPES.QUESTIONNAIRE) || pathname.includes(LIBRARY_TYPES.QUESTIONNAIRE)) {
      setView(LIBRARY_TYPES.QUESTIONNAIRE);
    } else {
      setView(LIBRARY_TYPES.EXERCISE);
    }
  }, [hash, pathname]);

  const handleChange = (e) => {
    handleTypeChange(e.target.value);
  };

  const handleCancelConfirmSubmission = () => {
    setIsShowConfirmSubmissionModal(false);
    setIsShowConfirmTranslationSubmissionModal(false);
    if (resourceType === LIBRARY_TYPES.EXERCISE) {
      navigate(replaceRoute(ROUTES.LIBRARY, activeLanguage));
    } else if (resourceType === LIBRARY_TYPES.MATERIAL) {
      navigate(replaceRoute(ROUTES.LIBRARY_EDUCATION, activeLanguage));
    } else {
      navigate(replaceRoute(ROUTES.LIBRARY_QUESTIONNAIRE, activeLanguage));
    }
  };

  return (
    <>
      <div className="main-entry__header text-center">
        <h1>{translate('contribute.title')}</h1>
      </div>

      <div className="main-entry__content">
        <p className="lead text-center">{translate('contribute.intro')}</p>
        <p className="lead text-center">{translate('contribute.intro.link', { link: <a href={replaceRoute(ROUTES.CONTRIBUTE, activeLanguage)}>{translate('contribute')}</a> })}</p>

        <Form className="pt-5">
          <h2 className="text-primary mb-5">{translate('contribute.choose_content')}</h2>

          <Form.Group className="mb-3 d-flex justify-content-center">
            {settings.libraryTypes.options.map((type) => (
              <Form.Check
                name="type"
                id={type.text}
                key={type.text}
                className="ms-3 me-3"
                value={type.value}
                checked={view === type.value}
                disabled={editItem || id}
                type="radio"
                label={translate(type.text)}
                onChange={handleChange}
              />
            ))}
          </Form.Group>
        </Form>

        { view === LIBRARY_TYPES.EXERCISE && <CreateExercise translate={translate} hash={hash} editItem={editItem} setEditItem={setEditItem} showReviewModal={setIsShowReviewModal} isSubmitted={isShowConfirmTranslationSubmissionModal} onDirtyChange={setIsDirty} /> }
        { view === LIBRARY_TYPES.MATERIAL && <CreateEducationMaterial translate={translate} hash={hash} editItem={editItem} setEditItem={setEditItem} showReviewModal={setIsShowReviewModal} isSubmitted={isShowConfirmTranslationSubmissionModal} onDirtyChange={setIsDirty} /> }
        { view === LIBRARY_TYPES.QUESTIONNAIRE && <CreateQuestionnaire translate={translate} hash={hash} editItem={editItem} setEditItem={setEditItem} showReviewModal={setIsShowReviewModal} isSubmitted={isShowConfirmTranslationSubmissionModal} onDirtyChange={setIsDirty} /> }
        { isShowReviewModal && <ReviewSubmissionModal translate={translate} editItem={setEditItem} showReviewModal={setIsShowReviewModal} showConfirmSubmissionModal={setIsShowConfirmSubmissionModal} showConfirmTranslationSubmissionModal={setIsShowConfirmTranslationSubmissionModal} resourceType={setResourceType} /> }

        <Dialog
          show={isShowConfirmSubmissionModal || isShowConfirmTranslationSubmissionModal}
          title={translate('contribute.confirm_submission.title')}
          onCancel={handleCancelConfirmSubmission}
          cancelLabel={translate('common.close')}
        >
          {isShowConfirmSubmissionModal && translate('contribute.confirm_submission.text')}
          {isShowConfirmTranslationSubmissionModal && translate('contribute.confirm_translation_submission.text')}
        </Dialog>
      </div>
    </>
  );
};

export default Contribute;
