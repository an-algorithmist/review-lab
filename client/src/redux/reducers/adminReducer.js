import {
  GET_ADMIN_PROJECTS,
  ADMIN_PROJECT_ERROR,
} from '../types';

const initialState = {
  projects: [],
  stats: null,
  pagination: null,
  loading: true,
  error: null,
};

function adminReducer(state = initialState, action) {
  const { type, payload } = action;

  switch (type) {
    case GET_ADMIN_PROJECTS:
      return {
        ...state,
        projects: payload.data,
        stats: payload.stats,
        pagination: payload.pagination,
        loading: false
      };
    case ADMIN_PROJECT_ERROR:
      return {
        ...state,
        error: payload,
        loading: false
      };
    default:
      return state;
  }
}
export default adminReducer;
