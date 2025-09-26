import React from 'react';
import { Modal, Typography, Tag, Button } from 'antd';
import { PlayCircleOutlined } from '@ant-design/icons';
import { Interview } from '../../store/slices/interviewSlice';

const { Title, Text } = Typography;

interface WelcomeBackModalProps {
  visible: boolean;
  onOk: () => void;
  interview: Interview | null;
}

const WelcomeBackModal: React.FC<WelcomeBackModalProps> = ({ visible, onOk, interview }) => {
  if (!interview) return null;

  const currentQuestionIndex = interview.currentQuestion;
  const totalQuestions = interview.questions.length;
  const completedQuestions = interview.questions.filter(q => q.answered).length;

  return (
    <Modal
      open={visible}
      title={null}
      footer={null}
      closable={false}
      centered
      className="welcome-back-modal"
      width={500}
    >
      <div style={{ textAlign: 'center' }}>
        <Title level={3} style={{ color: '#1890ff', marginBottom: 16 }}>
          👋 Welcome Back!
        </Title>
        
        <Text style={{ fontSize: 16, display: 'block', marginBottom: 24 }}>
          You have a paused interview session. Would you like to continue?
        </Text>

        <div style={{ marginBottom: 24 }}>
          <div style={{ marginBottom: 8 }}>
            <Text strong>Progress: </Text>
            <Tag color="blue">
              {completedQuestions} of {totalQuestions} questions completed
            </Tag>
          </div>
          
          {interview.pausedAt && (
            <Text type="secondary" style={{ display: 'block' }}>
              Paused on: {new Date(interview.pausedAt).toLocaleString()}
            </Text>
          )}
        </div>

        <Button
          type="primary"
          size="large"
          icon={<PlayCircleOutlined />}
          onClick={onOk}
          block
        >
          Continue Interview
        </Button>
      </div>
    </Modal>
  );
};

export default WelcomeBackModal;