import React, { useEffect, useState } from 'react';
import { Layout, Typography, Button, Tabs, message } from 'antd';
import { LogoutOutlined, DashboardOutlined, TeamOutlined, BankOutlined, PlusOutlined } from '@ant-design/icons';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '../../store/store';
import { logout } from '../../store/slices/authSlice';
import { fetchDashboardStats } from '../../store/slices/dashboardSlice';
import DashboardOverview from './DashboardOverview';
import CandidatesList from './CandidatesList';
import JobsList from '../Jobs/JobsList';
import JobPostingForm from '../Jobs/JobPostingForm';

const { Header, Content } = Layout;
const { Title } = Typography;
const { TabPane } = Tabs;

const RecruiterDashboard: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { user } = useSelector((state: RootState) => state.auth);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    dispatch(fetchDashboardStats());
  }, [dispatch]);

  const handleLogout = () => {
    dispatch(logout());
    message.success('Logged out successfully');
  };

  return (
    <Layout className="full-height">
      <Header className="dashboard-header">
        <div>
          <Title level={3} style={{ margin: 0, color: '#1890ff' }}>
            Interview Assistant - Recruiter
          </Title>
          <span style={{ color: '#666' }}>
            Welcome, {user?.name} from {user?.company}!
          </span>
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
                <DashboardOutlined />
                Dashboard Overview
              </span>
            } 
            key="overview"
          >
            <DashboardOverview />
          </TabPane>
          
          <TabPane 
            tab={
              <span>
                <TeamOutlined />
                Candidates
              </span>
            } 
            key="candidates"
          >
            <CandidatesList />
          </TabPane>

          <TabPane 
            tab={
              <span>
                <BankOutlined />
                My Jobs
              </span>
            } 
            key="jobs"
          >
            <JobsList isRecruiterView={true} />
          </TabPane>

          <TabPane 
            tab={
              <span>
                <PlusOutlined />
                Post Job
              </span>
            } 
            key="post-job"
          >
            <JobPostingForm onSuccess={() => setActiveTab('jobs')} />
          </TabPane>
        </Tabs>
      </Content>
    </Layout>
  );
};

export default RecruiterDashboard;