import React, { useState } from 'react';
import { Card, Tabs, Typography } from 'antd';
import LoginForm from './LoginForm';
import RegisterForm from './RegisterForm';

const { Title } = Typography;
const { TabPane } = Tabs;

const AuthPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('login');

  return (
    <div className="auth-container">
      <Card className="auth-card">
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <Title level={2} style={{ margin: 0, color: '#1890ff' }}>
            Interview Assistant
          </Title>
          <p style={{ color: '#666', marginTop: 8 }}>
            AI-Powered Interview Platform
          </p>
        </div>
        
        <Tabs 
          activeKey={activeTab} 
          onChange={setActiveTab}
          centered
          className="auth-tabs"
        >
          <TabPane tab="Login" key="login">
            <LoginForm />
          </TabPane>
          <TabPane tab="Register" key="register">
            <RegisterForm onSuccess={() => setActiveTab('login')} />
          </TabPane>
        </Tabs>
      </Card>
    </div>
  );
};

export default AuthPage;