import React, { useEffect, useState } from 'react';
import { 
  Card, 
  Table, 
  Button, 
  Input, 
  Select, 
  Space, 
  Tag, 
  Modal, 
  Typography, 
  Drawer,
  Descriptions,
  List,
  message 
} from 'antd';
import { 
  SearchOutlined, 
  EyeOutlined, 
  EditOutlined, 
  DeleteOutlined,
  ReloadOutlined 
} from '@ant-design/icons';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '../../store/store';
import { 
  fetchInterviews, 
  fetchInterviewDetails, 
  deleteInterview,
  updateInterviewScore,
  setFilters,
  clearSelectedInterview 
} from '../../store/slices/dashboardSlice';
import { Interview } from '../../store/slices/interviewSlice';

const { Search } = Input;
const { Option } = Select;
const { Title, Text } = Typography;
const { TextArea } = Input;

const CandidatesList: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { 
    interviews, 
    pagination, 
    filters, 
    selectedInterview, 
    isLoading 
  } = useSelector((state: RootState) => state.dashboard);

  const [detailsVisible, setDetailsVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editForm, setEditForm] = useState({ totalScore: 0, finalSummary: '' });

  useEffect(() => {
    loadInterviews();
  }, [filters]);

  const loadInterviews = () => {
    dispatch(fetchInterviews({
      page: pagination.currentPage,
      limit: 10,
      ...filters
    }));
  };

  const handleSearch = (value: string) => {
    dispatch(setFilters({ search: value }));
  };

  const handleStatusFilter = (value: string) => {
    dispatch(setFilters({ status: value }));
  };

  const handleSortChange = (value: string) => {
    const [sortBy, sortOrder] = value.split('-');
    dispatch(setFilters({ sortBy, sortOrder }));
  };

  const handleViewDetails = async (record: Interview) => {
    try {
      await dispatch(fetchInterviewDetails(record._id)).unwrap();
      setDetailsVisible(true);
    } catch (error) {
      message.error('Failed to load interview details');
    }
  };

  const handleEditScore = (record: Interview) => {
    setEditForm({
      totalScore: record.totalScore,
      finalSummary: record.finalSummary
    });
    setEditModalVisible(true);
    dispatch(fetchInterviewDetails(record._id));
  };

  const handleUpdateScore = async () => {
    if (!selectedInterview) return;

    try {
      await dispatch(updateInterviewScore({
        interviewId: selectedInterview._id,
        ...editForm
      })).unwrap();
      
      setEditModalVisible(false);
      message.success('Score updated successfully');
      loadInterviews();
    } catch (error) {
      message.error('Failed to update score');
    }
  };

  const handleDelete = async (record: Interview) => {
    Modal.confirm({
      title: 'Delete Interview',
      content: `Are you sure you want to delete the interview for ${record.name}?`,
      okText: 'Yes, Delete',
      okType: 'danger',
      cancelText: 'Cancel',
      onOk: async () => {
        try {
          await dispatch(deleteInterview(record._id)).unwrap();
          message.success('Interview deleted successfully');
          loadInterviews();
        } catch (error) {
          message.error('Failed to delete interview');
        }
      }
    });
  };

  const handleTableChange = (page: number) => {
    dispatch(fetchInterviews({
      page,
      limit: 10,
      ...filters
    }));
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'green';
      case 'in-progress': return 'blue';
      case 'paused': return 'orange';
      case 'pending': return 'default';
      default: return 'default';
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'green';
      case 'medium': return 'orange';
      case 'hard': return 'red';
      default: return 'blue';
    }
  };

  const columns = [
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      render: (text: string, record: Interview) => (
        <div>
          <Text strong>{text}</Text>
          <br />
          <Text type="secondary" style={{ fontSize: 12 }}>
            {record.email}
          </Text>
        </div>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={getStatusColor(status)}>
          {status.charAt(0).toUpperCase() + status.slice(1)}
        </Tag>
      ),
    },
    {
      title: 'Score',
      dataIndex: 'totalScore',
      key: 'totalScore',
      render: (score: number, record: Interview) => (
        record.status === 'completed' ? (
          <Tag color={score >= 70 ? 'green' : score >= 50 ? 'orange' : 'red'}>
            {score}%
          </Tag>
        ) : (
          <Text type="secondary">-</Text>
        )
      ),
      sorter: true,
    },
    {
      title: 'Questions Answered',
      key: 'progress',
      render: (_: any, record: Interview) => {
        const answered = record.questions.filter(q => q.answered).length;
        const total = record.questions.length;
        return `${answered}/${total}`;
      },
    },
    {
      title: 'Date',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => new Date(date).toLocaleDateString(),
      sorter: true,
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: any, record: Interview) => (
        <Space>
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => handleViewDetails(record)}
            size="small"
          >
            View
          </Button>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEditScore(record)}
            size="small"
          >
            Edit
          </Button>
          <Button
            type="link"
            danger
            icon={<DeleteOutlined />}
            onClick={() => handleDelete(record)}
            size="small"
          >
            Delete
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={2} style={{ margin: 0 }}>Candidates</Title>
        <Button 
          icon={<ReloadOutlined />} 
          onClick={loadInterviews}
          loading={isLoading}
        >
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <Card style={{ marginBottom: 16 }}>
        <Space wrap>
          <Search
            placeholder="Search by name or email"
            onSearch={handleSearch}
            style={{ width: 250 }}
            allowClear
          />
          <Select
            value={filters.status}
            onChange={handleStatusFilter}
            style={{ width: 150 }}
          >
            <Option value="all">All Status</Option>
            <Option value="pending">Pending</Option>
            <Option value="in-progress">In Progress</Option>
            <Option value="paused">Paused</Option>
            <Option value="completed">Completed</Option>
          </Select>
          <Select
            value={`${filters.sortBy}-${filters.sortOrder}`}
            onChange={handleSortChange}
            style={{ width: 180 }}
          >
            <Option value="createdAt-desc">Newest First</Option>
            <Option value="createdAt-asc">Oldest First</Option>
            <Option value="totalScore-desc">Highest Score</Option>
            <Option value="totalScore-asc">Lowest Score</Option>
          </Select>
        </Space>
      </Card>

      {/* Table */}
      <Card>
        <Table
          columns={columns}
          dataSource={interviews}
          rowKey="_id"
          loading={isLoading}
          pagination={{
            current: pagination.currentPage,
            total: pagination.totalInterviews,
            pageSize: 10,
            showSizeChanger: false,
            showQuickJumper: true,
            showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} candidates`,
            onChange: handleTableChange,
          }}
          scroll={{ x: 800 }}
        />
      </Card>

      {/* Details Drawer */}
      <Drawer
        title="Interview Details"
        placement="right"
        width={720}
        open={detailsVisible}
        onClose={() => {
          setDetailsVisible(false);
          dispatch(clearSelectedInterview());
        }}
      >
        {selectedInterview && (
          <div>
            <Descriptions title="Candidate Information" column={1} style={{ marginBottom: 24 }}>
              <Descriptions.Item label="Name">{selectedInterview.name}</Descriptions.Item>
              <Descriptions.Item label="Email">{selectedInterview.email}</Descriptions.Item>
              <Descriptions.Item label="Phone">{selectedInterview.phone}</Descriptions.Item>
              <Descriptions.Item label="Status">
                <Tag color={getStatusColor(selectedInterview.status)}>
                  {selectedInterview.status.charAt(0).toUpperCase() + selectedInterview.status.slice(1)}
                </Tag>
              </Descriptions.Item>
              {selectedInterview.status === 'completed' && (
                <Descriptions.Item label="Final Score">
                  <Tag color={selectedInterview.totalScore >= 70 ? 'green' : selectedInterview.totalScore >= 50 ? 'orange' : 'red'}>
                    {selectedInterview.totalScore}%
                  </Tag>
                </Descriptions.Item>
              )}
            </Descriptions>

            {selectedInterview.finalSummary && (
              <Card size="small" title="AI Summary" style={{ marginBottom: 24 }}>
                <Text>{selectedInterview.finalSummary}</Text>
              </Card>
            )}

            <Title level={4}>Questions & Answers</Title>
            <List
              dataSource={selectedInterview.questions}
              renderItem={(question, index) => (
                <List.Item style={{ padding: '16px 0' }}>
                  <Card size="small" style={{ width: '100%' }}>
                    <div style={{ marginBottom: 8 }}>
                      <Text strong>Q{index + 1}: </Text>
                      <Tag color={getDifficultyColor(question.difficulty)} style={{ marginLeft: 8 }}>
                        {question.difficulty.toUpperCase()}
                      </Tag>
                      {question.answered && (
                        <Tag color="blue" style={{ marginLeft: 8 }}>
                          Score: {question.aiScore}/10
                        </Tag>
                      )}
                    </div>
                    <Text style={{ display: 'block', marginBottom: 12 }}>
                      {question.question}
                    </Text>
                    {question.answered ? (
                      <>
                        <Text strong style={{ display: 'block', marginBottom: 4 }}>Answer:</Text>
                        <Text style={{ display: 'block', marginBottom: 8 }}>
                          {question.answer}
                        </Text>
                        {question.aiComment && (
                          <>
                            <Text strong style={{ display: 'block', marginBottom: 4 }}>AI Feedback:</Text>
                            <Text type="secondary" style={{ fontStyle: 'italic' }}>
                              {question.aiComment}
                            </Text>
                          </>
                        )}
                      </>
                    ) : (
                      <Text type="secondary">Not answered yet</Text>
                    )}
                  </Card>
                </List.Item>
              )}
            />
          </div>
        )}
      </Drawer>

      {/* Edit Score Modal */}
      <Modal
        title="Edit Interview Score"
        open={editModalVisible}
        onOk={handleUpdateScore}
        onCancel={() => setEditModalVisible(false)}
        width={500}
      >
        {selectedInterview && (
          <div>
            <div style={{ marginBottom: 16 }}>
              <Text strong>Candidate: </Text>
              <Text>{selectedInterview.name}</Text>
            </div>
            
            <div style={{ marginBottom: 16 }}>
              <Text strong>Total Score (0-100):</Text>
              <Input
                type="number"
                min={0}
                max={100}
                value={editForm.totalScore}
                onChange={(e) => setEditForm(prev => ({ ...prev, totalScore: parseInt(e.target.value) || 0 }))}
                style={{ marginTop: 8 }}
              />
            </div>
            
            <div>
              <Text strong>Final Summary:</Text>
              <TextArea
                rows={4}
                value={editForm.finalSummary}
                onChange={(e) => setEditForm(prev => ({ ...prev, finalSummary: e.target.value }))}
                placeholder="Enter final summary..."
                style={{ marginTop: 8 }}
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default CandidatesList;