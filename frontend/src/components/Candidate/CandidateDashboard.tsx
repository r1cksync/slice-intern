import React, { useState } from 'react';
import { Layout, Typography, Button, message, Tabs } from 'antd';
import { LogoutOutlined, UserOutlined, MessageOutlined, BankOutlined, UploadOutlined } from '@ant-design/icons';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '../../store/store';
import { logout } from '../../store/slices/authSlice';
import { setWelcomeBack } from '../../store/slices/interviewSlice';
import ResumeUpload from './ResumeUpload';
import InterviewChat from './InterviewChat';
import WelcomeBackModal from './WelcomeBackModal';
import JobsList from '../Jobs/JobsList';

const { Header, Content } = Layout;
const { Title } = Typography;
const { TabPane } = Tabs;

const CandidateDashboard: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { user } = useSelector((state: RootState) => state.auth);
  const { currentInterview, showWelcomeBack } = useSelector((state: RootState) => state.interview);
  const [activeTab, setActiveTab] = useState('jobs');

  const handleLogout = () => {
    dispatch(logout());
    message.success('Logged out successfully');
  };

  const handleWelcomeBack = () => {
    dispatch(setWelcomeBack(false));
  };

  return (
    <Layout className="full-height">
      <Header className="dashboard-header">
        <div>
          <Title level={3} style={{ margin: 0, color: '#1890ff' }}>
            Interview Assistant - Candidate
          </Title>
          <span style={{ color: '#666' }}>Welcome, {user?.name}!</span>
        </div>
        <Button 
          type="text" 
          icon={<LogoutOutlined />} 
          onClick={handleLogout}
          style={{ color: '#ff4d4f' }}
        >
          Logout
        </Button>
      </Header>
      
      <Content className="dashboard-content">
        <Tabs 
          activeKey={activeTab} 
          onChange={setActiveTab}
          size="large"
          style={{ height: '100%' }}
        >
          <TabPane 
            tab={
              <span>
                <BankOutlined />
                Browse Jobs
              </span>
            } 
            key="jobs"
          >
            <JobsList />
          </TabPane>

          <TabPane 
            tab={
              <span>
                <UploadOutlined />
                Resume Upload
              </span>
            } 
            key="resume"
          >
            <ResumeUpload />
          </TabPane>

          {currentInterview && (
            <TabPane 
              tab={
                <span>
                  <MessageOutlined />
                  Interview
                </span>
              } 
              key="interview"
            >
              <InterviewChat />
            </TabPane>
          )}
        </Tabs>
      </Content>

      <WelcomeBackModal 
        visible={showWelcomeBack}
        onOk={handleWelcomeBack}
        interview={currentInterview}
      />
    </Layout>
  );
};

export default CandidateDashboard;