import axios from 'axios';
import { setAlert } from './alertActions';
import {
  GET_ADMIN_PROJECTS,
  ADMIN_PROJECT_ERROR,
} from '../types';

// Get all projects with stats for admin
export const getAdminProjects = (
  page = 1, 
  limit = 10, 
  status = '', 
  search = ''
) => async dispatch => {
  try {
    let url = `/api/admin/projects?page=${page}&limit=${limit}`;
    
    if (status) {
      url += `&status=${status}`;
    }
    
    if (search) {
      url += `&search=${search}`;
    }
    
    const res = await axios.get(url);

    dispatch({
      type: GET_ADMIN_PROJECTS,
      payload: res.data
    });
  } catch (err) {
    dispatch({
      type: ADMIN_PROJECT_ERROR,
      payload: { msg: err.response.statusText, status: err.response.status }
    });
  }
};

// Review a project
export const reviewProject = (id, formData) => async dispatch => {
  try {
    const config = {
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const response = await axios.put(`/api/admin/projects/${id}/review`, formData, config);

    dispatch(setAlert('Project review submitted', 'success'));
    dispatch(getAdminProjects());
    return response.data;
  } catch (err) {
    const errors = err.response?.data?.errors;

    if (errors) {
      errors.forEach(error => dispatch(setAlert(error.msg, 'error')));
    }

    dispatch({
      type: ADMIN_PROJECT_ERROR,
      payload: { msg: err.response?.statusText || err.message, status: err.response?.status }
    });
    return null;
  }
};
