import React, { useState } from 'react';
import { Layout as AntLayout, Menu, Avatar, Dropdown } from 'antd';
import {
  TrophyOutlined,
  UserOutlined,
  HistoryOutlined,
  LogoutOutlined
} from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { removeToken, getUser, isAdmin } from '../utils/auth';
import './Layout.css';

const { Header, Sider, Content } = AntLayout;

function Layout({ children, onLogout }) {
  const navigate = useNavigate();
  const location = useLocation();
  const user = getUser();
  const [collapsed, setCollapsed] = useState(false);

  const menuItems = [
    {
      key: '/activities',
      icon: <TrophyOutlined />,
      label: '活动管理'
    },
    ...(isAdmin() ? [{
      key: '/users',
      icon: <UserOutlined />,
      label: '用户管理'
    }] : []),
    {
      key: '/records',
      icon: <HistoryOutlined />,
      label: '抽奖记录'
    }
  ];

  const handleMenuClick = ({ key }) => {
    navigate(key);
  };

  const handleLogout = () => {
    removeToken();
    if (onLogout) {
      onLogout();
    }
    // 使用 window.location 确保完全刷新
    window.location.href = '/login';
  };

  const userMenuItems = [
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: handleLogout
    }
  ];

  return (
    <AntLayout style={{ minHeight: '100vh' }}>
      <Sider collapsible collapsed={collapsed} onCollapse={setCollapsed}>
        <div className="logo">
          <TrophyOutlined style={{ fontSize: 24, color: '#fff' }} />
          {!collapsed && <span>抽奖系统</span>}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={handleMenuClick}
        />
      </Sider>
      <AntLayout>
        <Header className="header">
          <div className="header-right">
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
              <div className="user-info">
                <Avatar icon={<UserOutlined />} />
                <span className="username">{user?.username}</span>
                <span className="role">({user?.role === 'admin' ? '管理员' : '普通用户'})</span>
              </div>
            </Dropdown>
          </div>
        </Header>
        <Content className="content">
          {children}
        </Content>
      </AntLayout>
    </AntLayout>
  );
}

export default Layout;
