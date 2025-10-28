import axios from 'axios';
import {
  CHAT_LOADING,
  CHAT_LOADED,
  CHAT_ERROR,
  MESSAGE_SENT,
  MESSAGE_RECEIVED,
  MESSAGES_READ,
  UNREAD_COUNT_UPDATED,
  CHAT_CLEARED
} from '../types';
import { setAlert } from './alertActions';

// Get chat for a project
export const getChat = (projectId) => async (dispatch) => {
  dispatch({ type: CHAT_LOADING });

  try {
    const res = await axios.get(`/api/chat/${projectId}`);

    dispatch({
      type: CHAT_LOADED,
      payload: res.data.data
    });
  } catch (err) {
    const errors = err.response?.data?.errors;
    const message = err.response?.data?.message || 'Failed to load chat';

    if (errors) {
      errors.forEach((error) => dispatch(setAlert(error.msg, 'error')));
    } else {
      dispatch(setAlert(message, 'error'));
    }

    dispatch({
      type: CHAT_ERROR,
      payload: { msg: message, status: err.response?.status }
    });
  }
};

// Send a message
export const sendMessage = (projectId, formData, socketEmit) => async (dispatch) => {
  try {
    const config = {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    };

    const res = await axios.post(`/api/chat/${projectId}/message`, formData, config);

    dispatch({
      type: MESSAGE_SENT,
      payload: res.data.data
    });

    // Emit socket event for real-time updates
    if (socketEmit) {
      socketEmit('send-message', {
        projectId,
        message: res.data.data
      });
    }

    return res.data.data;
  } catch (err) {
    const message = err.response?.data?.message || 'Failed to send message';
    dispatch(setAlert(message, 'error'));
    throw err;
  }
};

// Mark messages as read
export const markMessagesAsRead = (projectId, socketEmit) => async (dispatch) => {
  try {
    await axios.put(`/api/chat/${projectId}/read`);

    dispatch({
      type: MESSAGES_READ
    });

    // Emit socket event
    if (socketEmit) {
      socketEmit('mark-read', { projectId });
    }
  } catch (err) {
    console.error('Error marking messages as read:', err);
  }
};

// Get unread count
export const getUnreadCount = () => async (dispatch) => {
  try {
    const res = await axios.get('/api/chat/unread');

    dispatch({
      type: UNREAD_COUNT_UPDATED,
      payload: res.data.data
    });
  } catch (err) {
    console.error('Error getting unread count:', err);
  }
};

// Receive message via socket
export const receiveMessage = (message) => (dispatch) => {
  dispatch({
    type: MESSAGE_RECEIVED,
    payload: message
  });
};

// Clear chat state
export const clearChat = () => (dispatch) => {
  dispatch({ type: CHAT_CLEARED });
};
