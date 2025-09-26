import React, { useState } from 'react';
import { Card, Upload, Button, Form, Input, Alert, Steps, App } from 'antd';
import { InboxOutlined, UserOutlined, MailOutlined, PhoneOutlined } from '@ant-design/icons';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '../../store/store';
import { uploadResume, startInterview, setResumeInfo, updateResumeField } from '../../store/slices/interviewSlice';

const { Dragger } = Upload;
const { Step } = Steps;

const ResumeUpload: React.FC = () => {
  const { message } = App.useApp();
  const dispatch = useDispatch<AppDispatch>();
  const { resumeInfo, isUploading } = useSelector((state: RootState) => state.interview);
  const [currentStep, setCurrentStep] = useState(0);
  const [form] = Form.useForm();

  const handleUpload = async (file: File) => {
    try {
      await dispatch(uploadResume(file)).unwrap();
      setCurrentStep(1);
      message.success('Resume uploaded successfully!');
    } catch (error) {
      message.error('Failed to upload resume');
    }
    return false; // Prevent default upload behavior
  };

  const handleStartInterview = async (values: any) => {
    try {
      const candidateInfo = {
        name: values.name || resumeInfo?.name || '',
        email: values.email || resumeInfo?.email || '',
        phone: values.phone || resumeInfo?.phone || '',
        resumeUrl: resumeInfo?.resumeUrl || undefined
      };

      await dispatch(startInterview(candidateInfo)).unwrap();
      message.success('Interview started successfully!');
    } catch (error) {
      message.error('Failed to start interview');
    }
  };

  const handleFieldChange = (field: string, value: string) => {
    dispatch(updateResumeField({ field, value }));
  };

  const uploadProps = {
    name: 'resume',
    multiple: false,
    accept: '.pdf,.docx',
    beforeUpload: handleUpload,
    showUploadList: false,
  };

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '20px 0' }}>
      <Steps current={currentStep} style={{ marginBottom: 32 }}>
        <Step title="Upload Resume" description="Upload your PDF or DOCX resume" />
        <Step title="Verify Information" description="Check and complete your details" />
        <Step title="Start Interview" description="Begin your technical interview" />
      </Steps>

      {/* Error handling can be added here if needed */}

      {currentStep === 0 && (
        <Card title="Upload Your Resume" style={{ marginBottom: 24 }}>
          <Dragger {...uploadProps} style={{ padding: 20 }}>
            <p className="ant-upload-drag-icon">
              <InboxOutlined style={{ fontSize: 48, color: '#1890ff' }} />
            </p>
            <p className="ant-upload-text">
              Click or drag file to this area to upload
            </p>
            <p className="ant-upload-hint">
              Support for PDF and DOCX files only. Maximum file size: 5MB
            </p>
          </Dragger>
        </Card>
      )}

      {currentStep === 1 && (
        <Card title="Verify Your Information" style={{ marginBottom: 24 }}>
          <Form
            form={form}
            layout="vertical"
            onFinish={handleStartInterview}
            initialValues={{
              name: resumeInfo?.name || '',
              email: resumeInfo?.email || '',
              phone: resumeInfo?.phone || ''
            }}
          >
            <Alert
              message="Please verify and complete your information before starting the interview"
              type="info"
              style={{ marginBottom: 24 }}
            />

            <Form.Item
              name="name"
              label="Full Name"
              rules={[{ required: true, message: 'Please enter your full name!' }]}
            >
              <Input
                prefix={<UserOutlined />}
                placeholder="Enter your full name"
                onChange={(e) => handleFieldChange('name', e.target.value)}
              />
            </Form.Item>

            <Form.Item
              name="email"
              label="Email Address"
              rules={[
                { required: true, message: 'Please enter your email!' },
                { type: 'email', message: 'Please enter a valid email!' }
              ]}
            >
              <Input
                prefix={<MailOutlined />}
                placeholder="Enter your email address"
                onChange={(e) => handleFieldChange('email', e.target.value)}
              />
            </Form.Item>

            <Form.Item
              name="phone"
              label="Phone Number"
              rules={[{ required: true, message: 'Please enter your phone number!' }]}
            >
              <Input
                prefix={<PhoneOutlined />}
                placeholder="Enter your phone number"
                onChange={(e) => handleFieldChange('phone', e.target.value)}
              />
            </Form.Item>

            <Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                loading={isUploading}
                size="large"
                block
                style={{ marginTop: 16 }}
              >
                {isUploading ? 'Starting Interview...' : 'Start Interview'}
              </Button>
            </Form.Item>
          </Form>
        </Card>
      )}

      {resumeInfo?.resumeUrl && (
        <Card title="Uploaded Resume" size="small">
          <p>✅ Resume uploaded successfully</p>
          <Button 
            type="link" 
            onClick={() => setCurrentStep(0)}
            style={{ padding: 0 }}
          >
            Upload a different resume
          </Button>
        </Card>
      )}
    </div>
  );
};

export default ResumeUpload;