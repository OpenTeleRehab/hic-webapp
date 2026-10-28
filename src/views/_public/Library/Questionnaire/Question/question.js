import React from 'react';
import PropTypes from 'prop-types';
import { withLocalize } from 'react-localize-redux';
import {
  Button,
  Card,
  Col,
  Form,
  Row
} from 'react-bootstrap';
import { BsPlus, BsUpload, BsX, BsArrowsMove } from 'react-icons/bs';
import { useSelector } from 'react-redux';
import { FaCopy, FaTrashAlt } from 'react-icons/fa';
import settings from '../../../../settings';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import _ from 'lodash';

const reorderQuestion = (questions, startIndex, endIndex) => {
  const result = Array.from(questions);
  const [removed] = result.splice(startIndex, 1);
  result.splice(endIndex, 0, removed);
  return result;
};

const Question = ({ translate, questions, setQuestions, language, questionTitleError, answerFieldError, modifiable }) => {
  const { languages } = useSelector(state => state.language);

  const handleFileChange = (e, index) => {
    const { name, files } = e.target;
    const values = [...questions];
    values[index][name] = files[0];
    setQuestions(values);
  };

  const readImage = (file) => {
    if (file) {
      if (file.id) {
        return `${process.env.REACT_APP_API_BASE_URL}/file/${file.id}`;
      }

      return window.URL.createObjectURL(file);
    }

    return '';
  };

  const handleFileRemove = (index) => {
    const values = [...questions];
    values[index].file = null;
    setQuestions(values);
  };

  const handleAddAnswer = (index) => {
    const newAnswer = questions[index].answers;
    newAnswer.push({ description: '' });
    const questionData = [...questions];
    questionData[index] = { ...questionData[index], answers: newAnswer };
    setQuestions(questionData);
  };

  const handleAnswerChange = (questionIndex, answerIndex, e) => {
    const answers = questions[questionIndex].answers;
    answers[answerIndex].description = e.target.value;
    const questionData = [...questions];
    questionData[questionIndex] = { ...questionData[questionIndex], answer: answers };
    setQuestions(questionData);
  };

  const handleAnswerRemove = (questionIndex, answerIndex) => {
    const answers = questions[questionIndex].answers;
    if (answerIndex !== -1) {
      answers.splice(answerIndex, 1);
    }
    const questionData = [...questions];
    questionData[questionIndex] = { ...questionData[questionIndex], answer: answers };
    setQuestions(questionData);
  };

  const handleQuestionTitleChange = (index, e) => {
    const values = [...questions];
    values[index][e.target.name] = e.target.value;
    setQuestions(values);
  };

  const handleSelectChange = (index, e) => {
    const values = [...questions];
    values[index].type = e.target.value;
    values[index] = { ...values[index], answers: values[index].type === 'checkbox' || values[index].type === 'multiple' ? [{ description: '' }, { description: '' }] : [] };
    setQuestions(values);
  };

  const handleRemoveQuestion = (index) => {
    questions.splice(index, 1);
    setQuestions([...questions]);
  };

  const enableButtons = () => {
    const languageObj = languages.find(item => item.id === parseInt(language, 10));
    return languageObj && languageObj.code === languageObj.fallback && modifiable;
  };

  const handleCloneQuestion = (index) => {
    const { title, type } = questions[index];
    const answers = _.cloneDeep(questions[index].answers);
    setQuestions([...questions, { title, type, answers }]);
    setTimeout(() => {
      window.scrollTo({ left: 0, top: document.body.scrollHeight, behavior: 'smooth' });
    }, 300);
  };

  const onDragEnd = (e) => {
    // dropped outside the list
    if (!e.destination) {
      return;
    }

    const updatedQuestions = reorderQuestion(
      questions,
      e.source.index,
      e.destination.index
    );

    setQuestions(updatedQuestions);
  };

  return (
    <>
      <DragDropContext onDragEnd={(e) => onDragEnd(e)}>
        <Droppable droppableId="droppable">
          {(provided, snapshot) => (
            <div
              {...provided.droppableProps}
              ref={provided.innerRef}
            >
              {questions.map((question, index) => (
                <Draggable key={index} draggableId={`question${index}`} index={index} isDragDisabled={!enableButtons()}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.draggableProps}
                    >
                      <Card className="question-card mb-3">
                        <Card.Header className="card-header">
                          <Card.Title className="d-flex justify-content-between">
                            <h5>{translate('questionnaire.question_number', { number: index + 1 })}</h5>
                            {enableButtons() &&
                              <>
                                <div
                                  {...provided.dragHandleProps}
                                >
                                  <Button
                                    aria-label={translate('question.move')}
                                    variant="link"
                                    size="sm"
                                    className="text-dark p-0 me-5 mb-3 drag-button justify-center"
                                  >
                                    <BsArrowsMove size={20}/>
                                  </Button>
                                </div>
                                <div>
                                  <Button
                                    variant="link"
                                    size="sm"
                                    className="text-primary p-0 me-1"
                                    onClick={() => handleCloneQuestion(index)}
                                  >
                                    <FaCopy size={20} />
                                  </Button>
                                  <Button
                                    variant="link"
                                    size="sm"
                                    className="text-danger p-0"
                                    onClick={() => handleRemoveQuestion(index)}
                                    disabled={questions.length === 1}
                                  >
                                    <FaTrashAlt size={20} />
                                  </Button>
                                </div>
                              </>
                            }
                          </Card.Title>
                          <Row>
                            <Col sm={8} xl={7}>
                              <Form.Group className="mb-3" controlId={`formTitle${index}`}>
                                <Form.Control
                                  name="title"
                                  onChange={e => handleQuestionTitleChange(index, e)}
                                  value={question.title}
                                  placeholder={translate('questionnaire.title.placeholder')}
                                  isInvalid={questionTitleError[index]}
                                  maxLength={settings.textMaxLength}
                                />
                                <Form.Control.Feedback type="invalid">
                                  {translate('question.title.required')}
                                </Form.Control.Feedback>
                              </Form.Group>
                              { question.file &&
                                <div className="mb-2 w-50 d-flex justify-content-between">
                                  <img src={readImage(question.file)} alt="..." className="img-thumbnail"/>
                                  {enableButtons() &&
                                    <div className="ms-3">
                                      <Button
                                        variant="outline-danger"
                                        className="remove-btn"
                                        onClick={() => handleFileRemove(index)}
                                      >
                                        <BsX size={15} />
                                      </Button>
                                    </div>
                                  }
                                </div>
                              }
                              {enableButtons() &&
                                <div className="btn btn-sm text-primary position-relative overflow-hidden" >
                                  <BsUpload size={15}/> {translate('common.upload_image')}
                                  <input type="file" name="file" className="position-absolute upload-btn" onChange={e => handleFileChange(e, index)} accept="image/*"/>
                                </div>
                              }
                            </Col>
                            <Col sm={5} xl={4}>
                              <Form.Group className="mb-3" controlId={`formType${index}`}>
                                <Form.Select name ="type" value={question.type} onChange={e => handleSelectChange(index, e)} disabled={!enableButtons()}>
                                  <option value='checkbox'>{translate('question.type.checkbox')}</option>
                                  <option value='multiple'>{translate('question.type.multiple_choice')}</option>
                                  <option value='open-text'>{translate('question.type.open_ended_free_text')}</option>
                                  <option value='open-number'>{translate('question.type.open_ended_numbers_only')}</option>
                                </Form.Select>
                              </Form.Group>
                            </Col>
                          </Row>
                        </Card.Header>
                        <Card.Body>
                          <div className="mb-3">
                            {
                              question.type === 'checkbox' && (
                                question.answers.map((answer, answerIndex) => (
                                  <div key={answerIndex} className="mb-3">
                                    <Row className="align-items-center">
                                      <Col sm={8} xl={7}>
                                        <Form.Check type="checkbox" className="d-flex align-items-center">
                                          <Form.Check type="checkbox" disabled />
                                          <Form.Check.Label className="w-100">
                                            <Form.Group controlId={`formValue${answerIndex}`}>
                                              <Form.Control
                                                name="value"
                                                value={answer.description}
                                                placeholder={translate('question.answer.description.placeholder')}
                                                onChange={(e) => handleAnswerChange(index, answerIndex, e)}
                                                isInvalid={answerFieldError[index] ? answerFieldError[index][answerIndex] : false}
                                              />
                                            </Form.Group>
                                          </Form.Check.Label>
                                        </Form.Check>
                                      </Col>
                                      {enableButtons() &&
                                        <Col sm={4} xl={5} className="d-flex align-items-center">
                                          <Button
                                            variant="outline-danger"
                                            className="remove-btn"
                                            onClick={() => handleAnswerRemove(index, answerIndex)}
                                            disabled={question.answers.length <= 2}
                                          >
                                            <BsX size={15} />
                                          </Button>
                                        </Col>
                                      }
                                    </Row>
                                    {answerFieldError[index] && answerFieldError[index][answerIndex] &&
                                      <Form.Control.Feedback type="invalid" className="d-block ps-4">
                                        {translate('question.answer.description.required')}
                                      </Form.Control.Feedback>
                                    }
                                  </div>
                                ))
                              )
                            }
                            {
                              question.type === 'multiple' && (
                                question.answers.map((answer, answerIndex) => (
                                  <div key={answerIndex} className="mb-3">
                                    <Row className="align-items-center">
                                      <Col sm={8} xl={7}>
                                        <Form.Check type="radio" className="d-flex align-items-center">
                                          <Form.Check type="radio" disabled />
                                          <Form.Check.Label className="w-100">
                                            <Form.Group controlId={`formValue${answerIndex}`}>
                                              <Form.Control
                                                name="value"
                                                value={answer.description}
                                                placeholder={translate('question.answer.description.placeholder')}
                                                onChange={(e) => handleAnswerChange(index, answerIndex, e)}
                                                isInvalid={answerFieldError[index] ? answerFieldError[index][answerIndex] : false}
                                              />
                                            </Form.Group>
                                          </Form.Check.Label>
                                        </Form.Check>
                                      </Col>
                                      {enableButtons() &&
                                        <Col sm={4} xl={5} className="d-flex align-items-center">
                                          <Button
                                            variant="outline-danger"
                                            className="remove-btn"
                                            onClick={() => handleAnswerRemove(index, answerIndex)}
                                            disabled={question.answers.length <= 2}
                                          >
                                            <BsX size={15} />
                                          </Button>
                                        </Col>
                                      }
                                    </Row>
                                    {answerFieldError[index] && answerFieldError[index][answerIndex] &&
                                      <Form.Control.Feedback type="invalid" className="d-block ps-4">
                                        {translate('question.answer.description.required')}
                                      </Form.Control.Feedback>
                                    }
                                  </div>
                                ))
                              )
                            }
                            {
                              question.type === 'open-text' && (
                                <Form.Group className="mb-3" controlId='formValue'>
                                  <Form.Control
                                    disabled
                                    name="value"
                                  />
                                </Form.Group>
                              )
                            }
                            {
                              question.type === 'open-number' && (
                                <Form.Group className="mb-3" controlId='formValue'>
                                  <Form.Control
                                    disabled
                                    type="number"
                                    name="value"
                                  />
                                </Form.Group>
                              )
                            }
                            {
                              (enableButtons() && (question.type === 'checkbox' || question.type === 'multiple')) &&
                              <Form.Group className="mb-3 ms-3">
                                <Button
                                  variant="link"
                                  onClick={() => handleAddAnswer(index)}
                                  className="p-0"
                                >
                                  <BsPlus size={15} /> {translate('question.add.more.answer')}
                                </Button>
                              </Form.Group>
                            }
                          </div>
                        </Card.Body>
                      </Card>
                    </div>
                  )}
                </Draggable>
              ))}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </DragDropContext>
    </>
  );
};

Question.propTypes = {
  translate: PropTypes.func,
  questions: PropTypes.array,
  setQuestions: PropTypes.func,
  language: PropTypes.string,
  questionTitleError: PropTypes.array,
  answerFieldError: PropTypes.array,
  modifiable: PropTypes.bool
};

export default withLocalize(Question);
