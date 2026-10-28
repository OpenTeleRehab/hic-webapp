import React, { useContext, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { getTranslate } from 'react-localize-redux';
import PropTypes from 'prop-types';
import { Accordion, AccordionContext, Button, Form } from 'react-bootstrap';
import { BsChevronDown, BsChevronRight } from 'react-icons/bs';
import { useNavigate, useParams } from 'react-router-dom';
import {
  getQuestionnaireBySlug
} from '../../../../store/questionnaire/actions';
import { replaceRoute } from '../../../../utils/route';
import * as ROUTES from '../../../../variables/routes';

const QuestionnaireDetail = () => {
  const localize = useSelector((state) => state.localize);
  const translate = getTranslate(localize);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { slug } = useParams();
  const { questionnaireBySlug } = useSelector(state => state.questionnaire);
  const { languages, activeLanguage } = useSelector((state) => state.language);
  const [questions, setQuestions] = useState([]);
  const [totalQuestion, setTotalQuestion] = useState(0);

  useEffect(() => {
    const lang = languages.find((language) => language.code === activeLanguage);
    if (slug && lang) {
      dispatch(getQuestionnaireBySlug({ slug: slug }, lang.id));
    }
  }, [slug, languages, activeLanguage, dispatch]);

  useEffect(() => {
    if (questionnaireBySlug && questionnaireBySlug.questions) {
      setQuestions(questionnaireBySlug.questions);
      setTotalQuestion(questionnaireBySlug.questions.length);
    }
  }, [questionnaireBySlug]);

  // set page title
  useEffect(() => {
    if (questionnaireBySlug) {
      document.title = `${questionnaireBySlug.title} - ${process.env.REACT_APP_SITE_TITLE}`;
    }
  }, [questionnaireBySlug]);

  return (
    <>
      <h1 className="text-primary fw-bold mb-3">{questionnaireBySlug && questionnaireBySlug.title}</h1>
      <div className="d-flex flex-column mb-2">
        <span className="fw-bold">{translate('questionnaire.description')}</span>
        <span>{questionnaireBySlug && questionnaireBySlug.description}</span>
      </div>
      <div className="d-flex flex-column mb-3">
        <span className="fw-bold">{translate('questionnaire.number_of_question')}</span>
        <span>{totalQuestion}</span>
      </div>
      {questions.map((question, index) => (
        <Accordion key={index}>
          <Accordion.Item eventKey={String(index + 1)} className="mb-3 question-card">
            <Accordion.Header>
              <h6 className="mb-0 me-auto">{translate('questionnaire.question_number', { number: index + 1 })}</h6>
              <ContextAwareToggle eventKey={String(index + 1)} />
            </Accordion.Header>
            <Accordion.Body>
              { question.file &&
                <img src={`${process.env.REACT_APP_API_BASE_URL}/file/${question.file.id}`} alt="..." className="img-thumbnail"/>
              }
              <div className="mb-2 mt-2">
                {question.title}
              </div>
              <div>
                {
                  question.type === 'checkbox' && (
                    question.answers.map((answer, index) => (
                      <div key={index}>
                        <Form.Check
                          inline label={answer.description}
                          type='checkbox'
                          disabled
                        />
                      </div>
                    ))
                  )
                }
                {
                  question.type === 'multiple' && (
                    question.answers.map((answer, index) => (
                      <div key={index}>
                        <Form.Check
                          inline label={answer.description}
                          type='radio'
                          disabled
                        />
                      </div>
                    ))
                  )
                }
                {
                  question.type === 'open-text' && (
                    <div className="ms-1">
                      <Form.Group className="mb-3" controlId='formValue'>
                        <Form.Control
                          disabled
                          type="text"
                        />
                      </Form.Group>
                    </div>
                  )
                }
                {
                  question.type === 'open-number' && (
                    <div className="ms-1">
                      <Form.Group className="mb-3" controlId='formValue'>
                        <Form.Control
                          disabled
                          type="number"
                        />
                      </Form.Group>
                    </div>
                  )
                }
              </div>
            </Accordion.Body>
          </Accordion.Item>
        </Accordion>
      ))
      }
      {questionnaireBySlug && questionnaireBySlug.auto_translated === true && (
        <div className="d-flex justify-content-end mb-3">
          <img src="/images/google-translation.png" alt={translate('common.text_attribution')} />
        </div>
      )}
      {activeLanguage !== 'en' &&
        <Button
          className="w-100"
          size="sm"
          onClick={() => navigate(replaceRoute(ROUTES.QUESTIONNAIRE_EDIT_TRANSLATION.replace(':id', questionnaireBySlug.id), activeLanguage))}
        >
          {translate('exercise.edit_translation')}
        </Button>
      }
    </>
  );
};

export default QuestionnaireDetail;

const ContextAwareToggle = ({ eventKey }) => {
  const { activeEventKey } = useContext(AccordionContext);

  if (activeEventKey === eventKey) {
    return <BsChevronDown className="ms-auto" />;
  }

  return <BsChevronRight className="ms-auto" />;
};

ContextAwareToggle.propTypes = {
  eventKey: PropTypes.string
};
