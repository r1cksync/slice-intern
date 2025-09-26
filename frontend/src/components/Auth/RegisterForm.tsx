import React from 'react';
import { Form, Input, Button, Select, Alert, message } from 'antd';
import { UserOutlined, LockOutlined, PhoneOutlined, TeamOutlined, BankOutlined } from '@ant-design/icons';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '../../store/store';
import { registerUser, clearError } from '../../store/slices/authSlice';

const { Option } = Select;

interface RegisterFormProps {
  onSuccess: () => void;
}

const RegisterForm: React.FC<RegisterFormProps> = ({ onSuccess }) => {
  const dispatch = useDispatch<AppDispatch>();
  const { isLoading, error } = useSelector((state: RootState) => state.auth);
  const [form] = Form.useForm();
  const watchRole = Form.useWatch('role', form);

  const onFinish = async (values: any) => {
    try {
      await dispatch(registerUser(values)).unwrap();
      message.success('Registration successful! You are now logged in.');
      form.resetFields();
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
      name="register"
      onFinish={onFinish}
      layout="vertical"
      size="large"
      scrollToFirstError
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
        label="Register as"
        rules={[{ required: true, message: 'Please select your role!' }]}
      >
        <Select placeholder="Select your role">
          <Option value="candidate">Candidate</Option>
          <Option value="recruiter">Recruiter</Option>
        </Select>
      </Form.Item>

      <Form.Item
        name="name"
        label="Full Name"
        rules={[
          { required: true, message: 'Please input your full name!' },
          { min: 2, message: 'Name must be at least 2 characters long!' }
        ]}
      >
        <Input 
          prefix={<UserOutlined />} 
          placeholder="Enter your full name" 
        />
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
        rules={[
          { required: true, message: 'Please input your password!' },
          { min: 6, message: 'Password must be at least 6 characters long!' }
        ]}
      >
        <Input.Password 
          prefix={<LockOutlined />} 
          placeholder="Enter your password" 
        />
      </Form.Item>

      <Form.Item
        name="phone"
        label="Phone Number"
        rules={[
          { pattern: /^[\+]?[1-9][\d]{0,15}$/, message: 'Please enter a valid phone number!' }
        ]}
      >
        <Input 
          prefix={<PhoneOutlined />} 
          placeholder="Enter your phone number (optional)" 
        />
      </Form.Item>

      {watchRole === 'recruiter' && (
        <>
          <Form.Item
            name="company"
            label="Company"
            rules={[
              { required: true, message: 'Please input your company name!' }
            ]}
          >
            <Input 
              prefix={<BankOutlined />} 
              placeholder="Enter your company name" 
            />
          </Form.Item>

          <Form.Item
            name="designation"
            label="Designation"
            rules={[
              { required: true, message: 'Please input your designation!' }
            ]}
          >
            <Input 
              prefix={<TeamOutlined />} 
              placeholder="Enter your designation" 
            />
          </Form.Item>
        </>
      )}

      <Form.Item>
        <Button
          type="primary"
          htmlType="submit"
          loading={isLoading}
          block
          icon={<TeamOutlined />}
        >
          {isLoading ? 'Creating Account...' : 'Create Account'}
        </Button>
      </Form.Item>
    </Form>
  );
};

export default RegisterForm;