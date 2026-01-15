import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ConfigProvider, Spin } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import Login from './pages/Login';
import Layout from './components/Layout';
import Activities from './pages/Activities';
import ActivityDetail from './pages/ActivityDetail';
import Users from './pages/Users';
import Records from './pages/Records';
import { getToken } from './utils/auth';

// 受保护的路由组件
function ProtectedRoute({ children, onLogout }) {
  const token = getToken();
  const location = useLocation();

  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return (
    <Layout onLogout={onLogout}>
      {children}
    </Layout>
  );
}

function App() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 检查认证状态
    const token = getToken();
    if (token) {
      // 可以在这里验证 token 是否有效
      // 暂时直接设置为已加载
      setLoading(false);
    } else {
      setLoading(false);
    }
  }, []);

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh' 
      }}>
        <Spin size="large" tip="加载中..." />
      </div>
    );
  }

  return (
    <ConfigProvider locale={zhCN}>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/*"
            element={
              <ProtectedRoute onLogout={() => window.location.href = '/login'}>
                <Routes>
                  <Route path="/" element={<Navigate to="/activities" replace />} />
                  <Route path="/activities" element={<Activities />} />
                  <Route path="/activities/:id" element={<ActivityDetail />} />
                  <Route path="/users" element={<Users />} />
                  <Route path="/records" element={<Records />} />
                </Routes>
              </ProtectedRoute>
            }
          />
        </Routes>
      </Router>
    </ConfigProvider>
  );
}

export default App;
