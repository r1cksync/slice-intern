import React from 'react';
import { Row, Col, Card, Statistic, List, Tag, Typography } from 'antd';
import { UserOutlined, CheckCircleOutlined, TrophyOutlined, ClockCircleOutlined } from '@ant-design/icons';
import { useSelector } from 'react-redux';
import { RootState } from '../../store/store';

const { Title, Text } = Typography;

const DashboardOverview: React.FC = () => {
  const { stats, isLoading } = useSelector((state: RootState) => state.dashboard);

  if (!stats) {
    return <div>Loading...</div>;
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'green';
      case 'in-progress': return 'blue';
      case 'paused': return 'orange';
      case 'pending': return 'default';
      default: return 'default';
    }
  };

  return (
    <div>
      <Title level={2} style={{ marginBottom: 24 }}>Dashboard Overview</Title>
      
      {/* Statistics Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 32 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Total Interviews"
              value={stats.total}
              prefix={<UserOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Completed"
              value={stats.completed}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Average Score"
              value={stats.averageScore}
              suffix="%"
              prefix={<TrophyOutlined />}
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
        
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="In Progress"
              value={stats.statusBreakdown.find(s => s._id === 'in-progress')?.count || 0}
              prefix={<ClockCircleOutlined />}
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        {/* Status Breakdown */}
        <Col xs={24} lg={12}>
          <Card title="Interview Status Breakdown" style={{ height: 400 }}>
            <List
              dataSource={stats.statusBreakdown}
              renderItem={(item) => (
                <List.Item>
                  <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                    <div>
                      <Tag color={getStatusColor(item._id)}>
                        {item._id.charAt(0).toUpperCase() + item._id.slice(1)}
                      </Tag>
                    </div>
                    <div>
                      <Text strong>{item.count} interviews</Text>
                      {item.avgScore > 0 && (
                        <Text type="secondary" style={{ marginLeft: 8 }}>
                          (Avg: {Math.round(item.avgScore)}%)
                        </Text>
                      )}
                    </div>
                  </div>
                </List.Item>
              )}
            />
          </Card>
        </Col>

        {/* Recent Interviews */}
        <Col xs={24} lg={12}>
          <Card title="Recent Interviews" style={{ height: 400 }}>
            <List
              dataSource={stats.recentInterviews}
              renderItem={(interview) => (
                <List.Item>
                  <List.Item.Meta
                    title={
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>{interview.name}</span>
                        <Tag color={getStatusColor(interview.status)}>
                          {interview.status}
                        </Tag>
                      </div>
                    }
                    description={
                      <div>
                        <Text type="secondary">{interview.email}</Text>
                        {interview.status === 'completed' && (
                          <div style={{ marginTop: 4 }}>
                            <Text strong>Score: {interview.totalScore}%</Text>
                          </div>
                        )}
                        <div style={{ marginTop: 4 }}>
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {new Date(interview.createdAt).toLocaleDateString()}
                          </Text>
                        </div>
                      </div>
                    }
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default DashboardOverview;