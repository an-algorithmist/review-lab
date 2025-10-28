import { combineReducers } from 'redux';
import authReducer from './authReducer';
import projectReducer from './projectReducer';
import terminalReducer from './terminalReducer';
import alertReducer from './alertReducer';
import adminReducer from './adminReducer';
import chatReducer from './chatReducer';

export default combineReducers({
  admin: adminReducer,
  auth: authReducer,
  project: projectReducer,
  terminal: terminalReducer,
  alert: alertReducer,
  chat: chatReducer
});