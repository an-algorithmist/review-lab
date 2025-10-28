import {
  CHAT_LOADING,
  CHAT_LOADED,
  CHAT_ERROR,
  MESSAGE_SENT,
  MESSAGE_RECEIVED,
  MESSAGES_READ,
  UNREAD_COUNT_UPDATED,
  CHAT_CLEARED,
  TYPING_STATUS
} from '../types';

const initialState = {
  chat: null,
  loading: true,
  error: null,
  unreadCount: {
    totalUnread: 0,
    chats: []
  },
  typingUsers: []
};

export default function chatReducer(state = initialState, action) {
  const { type, payload } = action;

  switch (type) {
    case CHAT_LOADING:
      return {
        ...state,
        loading: true,
        error: null
      };

    case CHAT_LOADED:
      return {
        ...state,
        chat: payload,
        loading: false,
        error: null
      };

    case CHAT_ERROR:
      return {
        ...state,
        error: payload,
        loading: false
      };

    case MESSAGE_SENT:
    case MESSAGE_RECEIVED:
      return {
        ...state,
        chat: state.chat
          ? {
              ...state.chat,
              messages: [...state.chat.messages, payload],
              lastMessageAt: payload.createdAt
            }
          : state.chat
      };

    case MESSAGES_READ:
      return {
        ...state,
        chat: state.chat
          ? {
              ...state.chat,
              messages: state.chat.messages.map(msg => ({
                ...msg,
                isRead: true,
                readAt: new Date()
              }))
            }
          : state.chat
      };

    case UNREAD_COUNT_UPDATED:
      return {
        ...state,
        unreadCount: payload
      };

    case TYPING_STATUS:
      return {
        ...state,
        typingUsers: payload.isTyping
          ? [...state.typingUsers.filter(u => u.userId !== payload.userId), payload]
          : state.typingUsers.filter(u => u.userId !== payload.userId)
      };

    case CHAT_CLEARED:
      return initialState;

    default:
      return state;
  }
}
