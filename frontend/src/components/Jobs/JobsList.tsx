import React, { useState, useEffect } from 'react';
import { 
  Card, 
  Button, 
  Typography, 
  Tag, 
  Row, 
  Col, 
  Input, 
  Select, 
  Pagination,
  message,
  Modal,
  Upload,
  Form
} from 'antd';
import { 
  SearchOutlined, 
  DollarOutlined, 
  EnvironmentOutlined,
  ClockCircleOutlined,
  UploadOutlined 
} from '@ant-design/icons';
import { useSelector } from 'react-redux';
import { RootState } from '../../store/store';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;
const { TextArea } = Input;

interface Job {
  _id: string;
  title: string;
  company: string;
  description: string;
  requirements: string[];
  skills: string[];
  location: string;
  jobType: string;
  experienceLevel: string;
  salaryRange: {
    min: number;
    max: number;
    currency: string;
  };
  recruiter: {
    _id: string;
    name: string;
    company: string;
  };
  createdAt: string;
  applicants: any[];
}

interface JobsListProps {
  isRecruiterView?: boolean;
}

const JobsList: React.FC<JobsListProps> = ({ isRecruiterView = false }) => {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [jobTypeFilter, setJobTypeFilter] = useState('');
  const [experienceFilter, setExperienceFilter] = useState('');
  const [applicationModal, setApplicationModal] = useState<{
    visible: boolean;
    jobId: string;
    jobTitle: string;
  }>({ visible: false, jobId: '', jobTitle: '' });

  const { user } = useSelector((state: RootState) => state.auth);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchJobs();
  }, [currentPage, searchQuery, locationFilter, jobTypeFilter, experienceFilter, isRecruiterView]);

  const fetchJobs = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: '10',
        ...(searchQuery && { search: searchQuery }),
        ...(locationFilter && { location: locationFilter }),
        ...(jobTypeFilter && { jobType: jobTypeFilter }),
        ...(experienceFilter && { experienceLevel: experienceFilter })
      });

      const endpoint = isRecruiterView 
        ? '/api/jobs/recruiter/my-jobs'
        : `/api/jobs?${params}`;

      const response = await fetch(`http://localhost:5000${endpoint}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (isRecruiterView) {
          setJobs(data);
        } else {
          setJobs(data.jobs);
          setTotalPages(data.totalPages);
        }
      }
    } catch (error) {
      console.error('Error fetching jobs:', error);
      message.error('Failed to fetch jobs');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyToJob = async (values: any) => {
    try {
      const formData = new FormData();
      if (values.resume && values.resume.file) {
        formData.append('resume', values.resume.file);
      }
      if (values.coverLetter) {
        formData.append('coverLetter', values.coverLetter);
      }

      const response = await fetch(`http://localhost:5000/api/jobs/${applicationModal.jobId}/apply`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: formData
      });

      if (response.ok) {
        message.success('Application submitted successfully!');
        setApplicationModal({ visible: false, jobId: '', jobTitle: '' });
        form.resetFields();
        fetchJobs(); // Refresh the jobs list
      } else {
        const errorData = await response.json();
        message.error(errorData.message || 'Failed to submit application');
      }
    } catch (error) {
      console.error('Error applying to job:', error);
      message.error('Failed to submit application');
    }
  };

  const formatSalary = (salaryRange: any) => {
    if (!salaryRange.min && !salaryRange.max) return 'Salary not specified';
    const min = salaryRange.min ? `$${salaryRange.min.toLocaleString()}` : '';
    const max = salaryRange.max ? `$${salaryRange.max.toLocaleString()}` : '';
    return `${min}${min && max ? ' - ' : ''}${max}`;
  };

  const getJobTypeColor = (type: string) => {
    const colors: { [key: string]: string } = {
      'full-time': 'green',
      'part-time': 'blue',
      'contract': 'orange',
      'internship': 'purple'
    };
    return colors[type] || 'default';
  };

  const getExperienceColor = (level: string) => {
    const colors: { [key: string]: string } = {
      'entry': 'green',
      'mid': 'blue',
      'senior': 'orange',
      'executive': 'red'
    };
    return colors[level] || 'default';
  };

  return (
    <div style={{ padding: '24px' }}>
      <div style={{ marginBottom: '24px' }}>
        <Title level={2}>
          {isRecruiterView ? 'My Job Postings' : 'Available Jobs'}
        </Title>
        
        {!isRecruiterView && (
          <Row gutter={[16, 16]} style={{ marginBottom: '24px' }}>
            <Col xs={24} sm={12} md={6}>
              <Input
                placeholder="Search jobs..."
                prefix={<SearchOutlined />}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                allowClear
              />
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Input
                placeholder="Location"
                prefix={<EnvironmentOutlined />}
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                allowClear
              />
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Select
                placeholder="Job Type"
                value={jobTypeFilter}
                onChange={(value) => setJobTypeFilter(value)}
                allowClear
                style={{ width: '100%' }}
              >
                <Option value="full-time">Full Time</Option>
                <Option value="part-time">Part Time</Option>
                <Option value="contract">Contract</Option>
                <Option value="internship">Internship</Option>
              </Select>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Select
                placeholder="Experience Level"
                value={experienceFilter}
                onChange={(value) => setExperienceFilter(value)}
                allowClear
                style={{ width: '100%' }}
              >
                <Option value="entry">Entry Level</Option>
                <Option value="mid">Mid Level</Option>
                <Option value="senior">Senior Level</Option>
                <Option value="executive">Executive</Option>
              </Select>
            </Col>
          </Row>
        )}
      </div>

      <Row gutter={[16, 16]}>
        {jobs.map((job) => (
          <Col xs={24} lg={12} key={job._id}>
            <Card
              hoverable
              actions={
                user?.role === 'candidate' && !isRecruiterView
                  ? [
                      <Button
                        type="primary"
                        onClick={() => setApplicationModal({
                          visible: true,
                          jobId: job._id,
                          jobTitle: job.title
                        })}
                      >
                        Apply Now
                      </Button>
                    ]
                  : isRecruiterView
                  ? [
                      <Text>{job.applicants?.length || 0} Applicants</Text>
                    ]
                  : undefined
              }
            >
              <div style={{ marginBottom: '12px' }}>
                <Title level={4} style={{ margin: 0 }}>
                  {job.title}
                </Title>
                <Text type="secondary">{job.company}</Text>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <Row gutter={[8, 8]}>
                  <Col>
                    <Tag icon={<EnvironmentOutlined />} color="blue">
                      {job.location}
                    </Tag>
                  </Col>
                  <Col>
                    <Tag color={getJobTypeColor(job.jobType)}>
                      {job.jobType?.toUpperCase()}
                    </Tag>
                  </Col>
                  <Col>
                    <Tag color={getExperienceColor(job.experienceLevel)}>
                      {job.experienceLevel?.toUpperCase()}
                    </Tag>
                  </Col>
                  {job.salaryRange && (job.salaryRange.min || job.salaryRange.max) && (
                    <Col>
                      <Tag icon={<DollarOutlined />} color="green">
                        {formatSalary(job.salaryRange)}
                      </Tag>
                    </Col>
                  )}
                </Row>
              </div>

              <Paragraph ellipsis={{ rows: 3 }}>
                {job.description}
              </Paragraph>

              {job.skills && job.skills.length > 0 && (
                <div style={{ marginTop: '12px' }}>
                  <Text strong>Skills: </Text>
                  {job.skills.slice(0, 5).map((skill, index) => (
                    <Tag key={index}>
                      {skill}
                    </Tag>
                  ))}
                  {job.skills.length > 5 && (
                    <Tag>+{job.skills.length - 5} more</Tag>
                  )}
                </div>
              )}

              <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text type="secondary">
                  <ClockCircleOutlined /> {new Date(job.createdAt).toLocaleDateString()}
                </Text>
                {!isRecruiterView && (
                  <Text type="secondary">
                    by {job.recruiter?.name}
                  </Text>
                )}
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      {!isRecruiterView && totalPages > 1 && (
        <div style={{ textAlign: 'center', marginTop: '24px' }}>
          <Pagination
            current={currentPage}
            total={totalPages * 10}
            pageSize={10}
            onChange={(page) => setCurrentPage(page)}
            showSizeChanger={false}
          />
        </div>
      )}

      {/* Application Modal */}
      <Modal
        title={`Apply to ${applicationModal.jobTitle}`}
        open={applicationModal.visible}
        onCancel={() => {
          setApplicationModal({ visible: false, jobId: '', jobTitle: '' });
          form.resetFields();
        }}
        footer={null}
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleApplyToJob}
        >
          <Form.Item
            name="resume"
            label="Resume"
            rules={[{ required: true, message: 'Please upload your resume' }]}
          >
            <Upload
              beforeUpload={() => false}
              maxCount={1}
              accept=".pdf,.doc,.docx"
            >
              <Button icon={<UploadOutlined />}>
                Select Resume File
              </Button>
            </Upload>
          </Form.Item>

          <Form.Item
            name="coverLetter"
            label="Cover Letter (Optional)"
          >
            <TextArea
              rows={6}
              placeholder="Write a brief cover letter explaining why you're interested in this position..."
            />
          </Form.Item>

          <Form.Item>
            <div style={{ textAlign: 'right' }}>
              <Button
                onClick={() => {
                  setApplicationModal({ visible: false, jobId: '', jobTitle: '' });
                  form.resetFields();
                }}
                style={{ marginRight: '12px' }}
              >
                Cancel
              </Button>
              <Button type="primary" htmlType="submit">
                Submit Application
              </Button>
            </div>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default JobsList;