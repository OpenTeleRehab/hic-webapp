import { initialState } from './states';

export const questionnaire = (state = initialState, action) => {
  switch (action.type) {
    case 'GET_QUESTIONNAIRE_SUCCESS': {
      return Object.assign({}, state, {
        questionnaire: action.data
      });
    }
    case 'GET_QUESTIONNAIRES_SUCCESS': {
      return Object.assign({}, state, {
        questionnaires: action.data,
        filters: action.filters
      });
    }
    case 'GET_EDIT_TRANSLATION_SUCCESS': {
      return Object.assign({}, state, {
        editTranslation: action.data
      });
    }
    case 'CLEAR_FILTER_QUESTIONNAIRES_REQUEST': {
      return Object.assign({}, state, {
        filters: {}
      });
    }
    case 'CLEAR_EDIT_TRANSLATION_REQUEST': {
      return Object.assign({}, state, {
        editTranslation: {}
      });
    }
    case 'SET_FILTER_QUESTIONNAIRES_REQUEST': {
      return Object.assign({}, state, {
        filters: {
          filter: action.data
        }
      });
    }
    case 'GET_QUESTIONNAIRE_BY_SLUG_SUCCESS': {
      return Object.assign({}, state, {
        questionnaireBySlug: action.data
      });
    }
    case 'GET_QUESTIONNAIRE_BY_SLUG_FAIL': {
      return Object.assign({}, state, {
        questionnaireBySlug: {}
      });
    }
    default:
      return state;
  }
};
