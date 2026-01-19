import axios from 'axios';
import { getToken, removeToken } from '../utils/auth';
import { message } from 'antd';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 10000
});

// 请求拦截器
api.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 响应拦截器
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      removeToken();
      window.location.href = '/login';
      message.error('登录已过期，请重新登录');
    } else if (error.response?.data?.message) {
      message.error(error.response.data.message);
    } else {
      message.error('网络错误，请稍后重试');
    }
    return Promise.reject(error);
  }
);

// 认证
export const login = (data) => api.post('/auth/login', data);
export const getCurrentUser = () => api.get('/auth/me');

// 活动
export const getActivities = (params) => api.get('/activities', { params });
export const getActivity = (id) => api.get(`/activities/${id}`);
export const createActivity = (data) => api.post('/activities', data);
export const updateActivity = (id, data) => api.put(`/activities/${id}`, data);
export const deleteActivity = (id) => api.delete(`/activities/${id}`);

// 奖品
export const getPrizes = (activityId) => api.get(`/prizes/${activityId}`);
export const createPrize = (activityId, data) => api.post(`/prizes/${activityId}`, data);
export const updatePrize = (id, data) => api.put(`/prizes/${id}`, data);
export const deletePrize = (id) => api.delete(`/prizes/${id}`);

// 参与者
export const getParticipants = (activityId, params) => api.get(`/participants/${activityId}`, { params });
export const importParticipants = (activityId, data) => api.post(`/participants/${activityId}/import`, data);
export const addParticipant = (activityId, data) => api.post(`/participants/${activityId}`, data);
export const deleteParticipant = (id) => api.delete(`/participants/${id}`);
export const getParticipantWinning = (activityId, participantId) => api.get(`/participants/${activityId}/${participantId}/winning`);

// 用户
export const getUsers = (params) => api.get('/users', { params });
export const createUser = (data) => api.post('/users', data);
export const updateUser = (id, data) => api.put(`/users/${id}`, data);
export const deleteUser = (id) => api.delete(`/users/${id}`);

// 记录
export const getRecords = (params) => api.get('/records', { params });
export const exportRecords = (params) => api.get('/records/export', { params });

// 上传
export const uploadPrizeImage = (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return api.post('/upload/prize', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
};

export const uploadBackgroundImage = (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return api.post('/upload/background', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
};

export default api;
