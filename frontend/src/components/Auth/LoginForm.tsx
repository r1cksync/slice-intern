import React from 'react';
import { Form, Input, Button, Select, Alert, message } from 'antd';
import { UserOutlined, LockOutlined, TeamOutlined } from '@ant-design/icons';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '../../store/store';
import { loginUser, clearError } from '../../store/slices/authSlice';

const { Option } = Select;

const LoginForm: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { isLoading, error } = useSelector((state: RootState) => state.auth);
  const [form] = Form.useForm();

  const onFinish = async (values: any) => {
    try {
      await dispatch(loginUser(values)).unwrap();
      message.success('Login successful!');
    } catch (error) {
      // Error is already handled by the redux slice
    }
  };

  const handleClearError = () => {
    dispatch(clearError());
  };

  return (
    <Form
      form={form}
      name="login"
      onFinish={onFinish}
      layout="vertical"
      size="large"
    >
      {error && (
        <Alert
          message={error}
          type="error"
          closable
          onClose={handleClearError}
          style={{ marginBottom: 16 }}
        />
      )}
      
      <Form.Item
        name="role"
        label="Login as"
        rules={[{ required: true, message: 'Please select your role!' }]}
      >
        <Select placeholder="Select your role">
          <Option value="candidate">Candidate</Option>
          <Option value="recruiter">Recruiter</Option>
        </Select>
      </Form.Item>

      <Form.Item
        name="email"
        label="Email"
        rules={[
          { required: true, message: 'Please input your email!' },
          { type: 'email', message: 'Please enter a valid email!' }
        ]}
      >
        <Input 
          prefix={<UserOutlined />} 
          placeholder="Enter your email" 
        />
      </Form.Item>

      <Form.Item
        name="password"
        label="Password"
        rules={[{ required: true, message: 'Please input your password!' }]}
      >
        <Input.Password 
          prefix={<LockOutlined />} 
          placeholder="Enter your password" 
        />
      </Form.Item>

      <Form.Item>
        <Button
          type="primary"
          htmlType="submit"
          loading={isLoading}
          block
          icon={<TeamOutlined />}
        >
          {isLoading ? 'Signing In...' : 'Sign In'}
        </Button>
      </Form.Item>
    </Form>
  );
};

export default LoginForm;