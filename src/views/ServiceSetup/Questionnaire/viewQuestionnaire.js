import React, { useContext } from 'react';
import Dialog from 'components/Dialog';
import { useSelector } from 'react-redux';
import { getTranslate } from 'react-localize-redux';
import PropTypes from 'prop-types';
import { Accordion, AccordionContext, Form } from 'react-bootstrap';
import { BsChevronDown, BsChevronRight } from 'react-icons/bs';

const ViewQuestionnaire = ({ show, handleClose, questionnaire }) => {
  const localize = useSelector((state) => state.localize);
  const translate = getTranslate(localize);

  return (
    <Dialog
      show={show}
      size="lg"
      scrollable={true}
      title={questionnaire.title}
      onCancel={handleClose}
      cancelLabel={translate('common.close')}
    >
      <div className="d-flex flex-column mb-2">
        <span className="fw-bold">{translate('questionnaire.description')}</span>
        <span>{questionnaire.description}</span>
      </div>
      <div className="d-flex flex-column mb-3">
        <span className="fw-bold">{translate('questionnaire.number_of_question')}</span>
        <span>{questionnaire.questions.length}</span>
      </div>
      {questionnaire.questions.map((question, index) => (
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
    </Dialog>
  );
};

ViewQuestionnaire.propTypes = {
  show: PropTypes.bool,
  handleClose: PropTypes.func,
  questionnaire: PropTypes.array
};

export default ViewQuestionnaire;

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
