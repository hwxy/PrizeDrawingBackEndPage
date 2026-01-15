import React, { useState, useEffect } from 'react';
import { Form, Input, Button, Card, message } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { login } from '../services/api';
import { setToken, setUser, getToken } from '../utils/auth';
import './Login.css';

function Login() {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // 如果已经登录，直接跳转
    const token = getToken();
    if (token) {
      const from = location.state?.from?.pathname || '/activities';
      navigate(from, { replace: true });
    }
  }, [navigate, location]);

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const res = await login(values);
      const { token, user } = res.data.data;
      
      // 保存认证信息
      setToken(token);
      setUser(user);
      
      message.success('登录成功');
      
      // 跳转到之前的页面或默认页面
      const from = location.state?.from?.pathname || '/activities';
      navigate(from, { replace: true });
    } catch (error) {
      console.error('登录失败:', error);
      // 错误信息已经在 api.js 的拦截器中处理
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <Card className="login-card" title="抽奖系统后台管理">
        <Form
          name="login"
          onFinish={onFinish}
          autoComplete="off"
          size="large"
        >
          <Form.Item
            name="username"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input prefix={<UserOutlined />} placeholder="用户名" />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password prefix={<LockOutlined />} placeholder="密码" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading} block>
              登录
            </Button>
          </Form.Item>
        </Form>

        <div className="login-tips">
          <p>默认账号：</p>
          <p>管理员: admin / admin123</p>
          <p>普通用户: user / user123</p>
        </div>
      </Card>
    </div>
  );
}

export default Login;
