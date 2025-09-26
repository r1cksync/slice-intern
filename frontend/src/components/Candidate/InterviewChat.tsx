import React, { useState, useEffect, useRef } from 'react';
import { Card, Button, Input, Progress, Tag, Typography, Space, message } from 'antd';
import { ClockCircleOutlined, SendOutlined, PauseCircleOutlined } from '@ant-design/icons';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '../../store/store';
import { 
  submitAnswer, 
  pauseInterview, 
  startTimer, 
  stopTimer, 
  tickTimer, 
  resetTimer 
} from '../../store/slices/interviewSlice';

const { TextArea } = Input;
const { Title, Text } = Typography;

const InterviewChat: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { currentInterview, timer, isLoading } = useSelector((state: RootState) => state.interview);
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [startTime, setStartTime] = useState<number>(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const currentQuestion = currentInterview?.questions[currentInterview.currentQuestion];
  const isInterviewCompleted = currentInterview?.status === 'completed';
  const totalQuestions = currentInterview?.questions.length || 0;
  const currentQuestionIndex = currentInterview?.currentQuestion || 0;

  // Timer effect
  useEffect(() => {
    if (currentQuestion && currentInterview?.status === 'in-progress' && !isInterviewCompleted) {
      // Start timer for current question
      dispatch(startTimer(currentQuestion.timeLimit));
      setStartTime(Date.now());
      
      intervalRef.current = setInterval(() => {
        dispatch(tickTimer());
      }, 1000);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [currentQuestion, currentInterview?.status, dispatch, isInterviewCompleted]);

  // Auto-submit when timer reaches 0
  useEffect(() => {
    if (timer.timeLeft === 0 && timer.isActive === false && currentQuestion && !isInterviewCompleted) {
      handleSubmitAnswer();
    }
  }, [timer.timeLeft, timer.isActive]);

  const handleSubmitAnswer = async () => {
    if (!currentInterview || !currentQuestion) return;

    const timeSpent = startTime ? Math.floor((Date.now() - startTime) / 1000) : 0;
    
    try {
      await dispatch(submitAnswer({
        interviewId: currentInterview._id,
        answer: currentAnswer,
        timeSpent
      })).unwrap();
      
      setCurrentAnswer('');
      dispatch(resetTimer());
      
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      
      message.success('Answer submitted successfully!');
    } catch (error) {
      message.error('Failed to submit answer');
    }
  };

  const handlePauseInterview = async () => {
    if (!currentInterview) return;
    
    try {
      await dispatch(pauseInterview(currentInterview._id)).unwrap();
      dispatch(stopTimer());
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      message.success('Interview paused');
    } catch (error) {
      message.error('Failed to pause interview');
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'green';
      case 'medium': return 'orange';
      case 'hard': return 'red';
      default: return 'blue';
    }
  };

  if (!currentInterview) {
    return <div>No interview found</div>;
  }

  if (isInterviewCompleted) {
    return (
      <div style={{ maxWidth: 800, margin: '0 auto', padding: '20px 0' }}>
        <Card>
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <Title level={2} style={{ color: '#52c41a' }}>🎉 Interview Completed!</Title>
            <Text style={{ fontSize: 16, display: 'block', marginBottom: 24 }}>
              Thank you for completing the interview. Your responses have been recorded.
            </Text>
            
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
              <div>
                <Text strong>Your Score: </Text>
                <Tag color="blue" style={{ fontSize: 16, padding: '4px 12px' }}>
                  {currentInterview.totalScore}/100
                </Tag>
              </div>
              
              {currentInterview.finalSummary && (
                <Card size="small" title="AI Summary">
                  <Text>{currentInterview.finalSummary}</Text>
                </Card>
              )}
              
              <div>
                <Text type="secondary">
                  The interviewer will review your responses and contact you soon.
                </Text>
              </div>
            </Space>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '20px 0' }}>
      {/* Progress and Timer */}
      <Card style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <Text strong>Question {currentQuestionIndex + 1} of {totalQuestions}</Text>
            <Progress 
              percent={((currentQuestionIndex + 1) / totalQuestions) * 100} 
              showInfo={false}
              style={{ width: 200, marginLeft: 16 }}
            />
          </div>
          
          <div style={{ textAlign: 'right' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ClockCircleOutlined />
              <Text strong style={{ fontSize: 18, color: timer.timeLeft < 30 ? '#ff4d4f' : '#1890ff' }}>
                {formatTime(timer.timeLeft)}
              </Text>
            </div>
            <Button 
              type="text" 
              icon={<PauseCircleOutlined />}
              onClick={handlePauseInterview}
              style={{ marginTop: 4 }}
            >
              Pause
            </Button>
          </div>
        </div>
      </Card>

      {/* Current Question */}
      {currentQuestion && (
        <Card 
          title={
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Current Question</span>
              <Tag color={getDifficultyColor(currentQuestion.difficulty)}>
                {currentQuestion.difficulty.toUpperCase()}
              </Tag>
            </div>
          }
          style={{ marginBottom: 16 }}
        >
          <Text style={{ fontSize: 16, lineHeight: 1.6, display: 'block', marginBottom: 24 }}>
            {currentQuestion.question}
          </Text>
          
          <TextArea
            value={currentAnswer}
            onChange={(e) => setCurrentAnswer(e.target.value)}
            placeholder="Type your answer here..."
            rows={8}
            style={{ marginBottom: 16 }}
          />
          
          <div style={{ textAlign: 'right' }}>
            <Button
              type="primary"
              icon={<SendOutlined />}
              onClick={handleSubmitAnswer}
              loading={isLoading}
              disabled={!currentAnswer.trim()}
              size="large"
            >
              Submit Answer
            </Button>
          </div>
        </Card>
      )}

      {/* Previous Questions (if any) */}
      {currentInterview.questions.slice(0, currentQuestionIndex).map((question, index) => (
        <Card 
          key={index}
          size="small"
          title={
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Question {index + 1} (Completed)</span>
              <div>
                <Tag color={getDifficultyColor(question.difficulty)} style={{ marginRight: 8 }}>
                  {question.difficulty.toUpperCase()}
                </Tag>
                <Tag color="blue">Score: {question.aiScore}/10</Tag>
              </div>
            </div>
          }
          style={{ marginBottom: 16, opacity: 0.8 }}
        >
          <Text style={{ display: 'block', marginBottom: 8 }}>
            <strong>Q:</strong> {question.question}
          </Text>
          <Text style={{ display: 'block', marginBottom: 8 }}>
            <strong>A:</strong> {question.answer}
          </Text>
          {question.aiComment && (
            <Text type="secondary" style={{ display: 'block', fontStyle: 'italic' }}>
              <strong>AI Feedback:</strong> {question.aiComment}
            </Text>
          )}
        </Card>
      ))}
    </div>
  );
};

export default InterviewChat;