import React, { useState } from 'react';
import {
  Form,
  Input,
  Button,
  Select,
  Row,
  Col,
  Card,
  Typography,
  message,
  InputNumber,
  DatePicker,
  Divider
} from 'antd';
import { PlusOutlined, MinusCircleOutlined } from '@ant-design/icons';
import { useSelector } from 'react-redux';
import { RootState } from '../../store/store';

const { Title } = Typography;
const { Option } = Select;
const { TextArea } = Input;

interface JobFormData {
  title: string;
  company: string;
  description: string;
  requirements: string[];
  skills: string[];
  location: string;
  jobType: string;
  experienceLevel: string;
  salaryRange: {
    min?: number;
    max?: number;
    currency: string;
  };
  applicationDeadline?: Date;
}

interface JobPostingFormProps {
  onSuccess?: () => void;
  editingJob?: any;
}

const JobPostingForm: React.FC<JobPostingFormProps> = ({ onSuccess, editingJob }) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const { user } = useSelector((state: RootState) => state.auth);

  const handleSubmit = async (values: any) => {
    try {
      setLoading(true);
      
      const formData: JobFormData = {
        title: values.title,
        company: values.company || user?.company || 'Not specified',
        description: values.description,
        requirements: values.requirements || [],
        skills: values.skills || [],
        location: values.location,
        jobType: values.jobType,
        experienceLevel: values.experienceLevel,
        salaryRange: {
          min: values.salaryMin,
          max: values.salaryMax,
          currency: values.currency || 'USD'
        },
        applicationDeadline: values.applicationDeadline?.toDate()
      };

      const url = editingJob 
        ? `http://localhost:5000/api/jobs/${editingJob._id}`
        : 'http://localhost:5000/api/jobs';
      
      const method = editingJob ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        message.success(`Job ${editingJob ? 'updated' : 'posted'} successfully!`);
        if (!editingJob) {
          form.resetFields();
        }
        onSuccess?.();
      } else {
        const errorData = await response.json();
        message.error(errorData.message || `Failed to ${editingJob ? 'update' : 'post'} job`);
      }
    } catch (error) {
      console.error('Error submitting job:', error);
      message.error(`Failed to ${editingJob ? 'update' : 'post'} job`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <Title level={3}>{editingJob ? 'Edit Job Posting' : 'Post a New Job'}</Title>
      
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        initialValues={editingJob ? {
          title: editingJob.title,
          company: editingJob.company,
          description: editingJob.description,
          requirements: editingJob.requirements,
          skills: editingJob.skills,
          location: editingJob.location,
          jobType: editingJob.jobType,
          experienceLevel: editingJob.experienceLevel,
          salaryMin: editingJob.salaryRange?.min,
          salaryMax: editingJob.salaryRange?.max,
          currency: editingJob.salaryRange?.currency || 'USD'
        } : {
          currency: 'USD',
          jobType: 'full-time',
          experienceLevel: 'entry'
        }}
      >
        <Row gutter={[16, 0]}>
          <Col xs={24} md={12}>
            <Form.Item
              name="title"
              label="Job Title"
              rules={[
                { required: true, message: 'Please enter job title' },
                { max: 100, message: 'Job title cannot exceed 100 characters' }
              ]}
            >
              <Input placeholder="e.g. Senior Frontend Developer" />
            </Form.Item>
          </Col>
          
          <Col xs={24} md={12}>
            <Form.Item
              name="company"
              label="Company Name"
              rules={[
                { required: true, message: 'Please enter company name' },
                { max: 100, message: 'Company name cannot exceed 100 characters' }
              ]}
            >
              <Input placeholder="e.g. Tech Solutions Inc." />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={[16, 0]}>
          <Col xs={24} md={12}>
            <Form.Item
              name="location"
              label="Location"
              rules={[{ required: true, message: 'Please enter job location' }]}
            >
              <Input placeholder="e.g. New York, NY / Remote" />
            </Form.Item>
          </Col>
          
          <Col xs={24} md={6}>
            <Form.Item
              name="jobType"
              label="Job Type"
              rules={[{ required: true, message: 'Please select job type' }]}
            >
              <Select>
                <Option value="full-time">Full Time</Option>
                <Option value="part-time">Part Time</Option>
                <Option value="contract">Contract</Option>
                <Option value="internship">Internship</Option>
              </Select>
            </Form.Item>
          </Col>
          
          <Col xs={24} md={6}>
            <Form.Item
              name="experienceLevel"
              label="Experience Level"
              rules={[{ required: true, message: 'Please select experience level' }]}
            >
              <Select>
                <Option value="entry">Entry Level</Option>
                <Option value="mid">Mid Level</Option>
                <Option value="senior">Senior Level</Option>
                <Option value="executive">Executive</Option>
              </Select>
            </Form.Item>
          </Col>
        </Row>

        <Form.Item
          name="description"
          label="Job Description"
          rules={[
            { required: true, message: 'Please enter job description' },
            { max: 5000, message: 'Description cannot exceed 5000 characters' }
          ]}
        >
          <TextArea
            rows={6}
            placeholder="Describe the role, responsibilities, and what you're looking for in a candidate..."
          />
        </Form.Item>

        <Divider orientation="left">Requirements</Divider>
        
        <Form.List name="requirements">
          {(fields, { add, remove }) => (
            <>
              {fields.map(({ key, name, ...restField }) => (
                <Row key={key} gutter={[16, 0]} align="middle">
                  <Col flex="auto">
                    <Form.Item
                      {...restField}
                      name={[name]}
                      rules={[{ required: true, message: 'Please enter requirement' }]}
                    >
                      <Input placeholder="e.g. 3+ years of React experience" />
                    </Form.Item>
                  </Col>
                  <Col>
                    <MinusCircleOutlined
                      onClick={() => remove(name)}
                      style={{ color: '#ff4d4f' }}
                    />
                  </Col>
                </Row>
              ))}
              <Form.Item>
                <Button
                  type="dashed"
                  onClick={() => add()}
                  block
                  icon={<PlusOutlined />}
                >
                  Add Requirement
                </Button>
              </Form.Item>
            </>
          )}
        </Form.List>

        <Divider orientation="left">Skills</Divider>
        
        <Form.List name="skills">
          {(fields, { add, remove }) => (
            <>
              {fields.map(({ key, name, ...restField }) => (
                <Row key={key} gutter={[16, 0]} align="middle">
                  <Col flex="auto">
                    <Form.Item
                      {...restField}
                      name={[name]}
                      rules={[{ required: true, message: 'Please enter skill' }]}
                    >
                      <Input placeholder="e.g. JavaScript, React, Node.js" />
                    </Form.Item>
                  </Col>
                  <Col>
                    <MinusCircleOutlined
                      onClick={() => remove(name)}
                      style={{ color: '#ff4d4f' }}
                    />
                  </Col>
                </Row>
              ))}
              <Form.Item>
                <Button
                  type="dashed"
                  onClick={() => add()}
                  block
                  icon={<PlusOutlined />}
                >
                  Add Skill
                </Button>
              </Form.Item>
            </>
          )}
        </Form.List>

        <Divider orientation="left">Salary & Timeline</Divider>
        
        <Row gutter={[16, 0]}>
          <Col xs={24} md={8}>
            <Form.Item
              name="salaryMin"
              label="Minimum Salary"
            >
              <InputNumber
                style={{ width: '100%' }}
                placeholder="50000"
                formatter={value => `$ ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                parser={value => value!.replace(/\$\s?|(,*)/g, '')}
              />
            </Form.Item>
          </Col>
          
          <Col xs={24} md={8}>
            <Form.Item
              name="salaryMax"
              label="Maximum Salary"
            >
              <InputNumber
                style={{ width: '100%' }}
                placeholder="80000"
                formatter={value => `$ ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                parser={value => value!.replace(/\$\s?|(,*)/g, '')}
              />
            </Form.Item>
          </Col>
          
          <Col xs={24} md={8}>
            <Form.Item
              name="currency"
              label="Currency"
            >
              <Select>
                <Option value="USD">USD</Option>
                <Option value="EUR">EUR</Option>
                <Option value="GBP">GBP</Option>
                <Option value="CAD">CAD</Option>
                <Option value="AUD">AUD</Option>
              </Select>
            </Form.Item>
          </Col>
        </Row>

        <Form.Item
          name="applicationDeadline"
          label="Application Deadline (Optional)"
        >
          <DatePicker style={{ width: '100%' }} />
        </Form.Item>

        <Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            loading={loading}
            size="large"
            block
          >
            {editingJob ? 'Update Job Posting' : 'Post Job'}
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );
};

export default JobPostingForm;