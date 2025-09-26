import React, { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Layout, Spin, App as AntApp } from 'antd';
import { RootState, AppDispatch } from './store/store';
import { getCurrentUser, setToken } from './store/slices/authSlice';
import AuthPage from './components/Auth/AuthPage';
import CandidateDashboard from './components/Candidate/CandidateDashboard';
import RecruiterDashboard from './components/Recruiter/RecruiterDashboard';
import './App.css';

const { Content } = Layout;

const App: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { user, isAuthenticated, isLoading } = useSelector((state: RootState) => state.auth);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token && !isAuthenticated) {
      dispatch(setToken(token));
      dispatch(getCurrentUser());
    }
  }, [dispatch, isAuthenticated]);

  if (isLoading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh' 
      }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthPage />;
  }

  return (
    <AntApp>
      <Layout className="full-height">
        <Content>
          <Routes>
            <Route 
              path="/" 
              element={
                user?.role === 'recruiter' 
                  ? <RecruiterDashboard /> 
                  : <CandidateDashboard />
              } 
            />
            <Route 
              path="/recruiter" 
              element={
                user?.role === 'recruiter' 
                  ? <RecruiterDashboard /> 
                  : <Navigate to="/" replace />
              } 
            />
            <Route 
              path="/candidate" 
              element={
                user?.role === 'candidate' 
                  ? <CandidateDashboard /> 
                  : <Navigate to="/" replace />
              } 
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Content>
      </Layout>
    </AntApp>
  );
};

export default App;