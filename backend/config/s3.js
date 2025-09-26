const AWS = require('aws-sdk');
const multer = require('multer');
const multerS3 = require('multer-s3');
const path = require('path');

// Initialize S3 configuration
let s3 = null;
let upload = null;

const initializeS3 = () => {
  try {
    if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY || !process.env.S3_BUCKET_NAME) {
      throw new Error('AWS credentials are required. Please set AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, and S3_BUCKET_NAME in your .env file');
    }

    // Configure AWS
    AWS.config.update({
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      region: process.env.AWS_REGION || 'us-east-1',
      signatureVersion: 'v4'
    });

    s3 = new AWS.S3();

    // File filter for resumes
    const fileFilter = (req, file, cb) => {
      const allowedTypes = /pdf|doc|docx/;
      const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
      const mimetype = allowedTypes.test(file.mimetype);

      if (mimetype && extname) {
        return cb(null, true);
      } else {
        cb(new Error('Only PDF, DOC, and DOCX files are allowed'));
      }
    };

    // Multer S3 configuration
    upload = multer({
      storage: multerS3({
        s3: s3,
        bucket: process.env.S3_BUCKET_NAME,
        acl: 'private',
        metadata: function (req, file, cb) {
          cb(null, { fieldName: file.fieldname });
        },
        key: function (req, file, cb) {
          // Generate unique filename with timestamp
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
          const filename = `resumes/${req.user.userId}/${uniqueSuffix}${path.extname(file.originalname)}`;
          cb(null, filename);
        }
      }),
      fileFilter: fileFilter,
      limits: {
        fileSize: 10 * 1024 * 1024 // 10MB limit
      }
    });

    console.log('S3 configuration initialized successfully');
    return true;
  } catch (error) {
    console.error('Error initializing S3:', error.message);
    throw error;
  }
};

// Function to generate signed URL for private file access
const getSignedUrl = (key, expiresIn = 3600) => {
  if (!s3) {
    throw new Error('S3 not initialized');
  }
  return s3.getSignedUrl('getObject', {
    Bucket: process.env.S3_BUCKET_NAME,
    Key: key,
    Expires: expiresIn
  });
};

// Function to delete file from S3
const deleteFile = async (key) => {
  if (!s3) {
    throw new Error('S3 not initialized');
  }
  
  try {
    await s3.deleteObject({
      Bucket: process.env.S3_BUCKET_NAME,
      Key: key
    }).promise();
    return true;
  } catch (error) {
    console.error('Error deleting file from S3:', error);
    return false;
  }
};

// Function to check if bucket exists and create if not
const ensureBucketExists = async () => {
  if (!s3) {
    throw new Error('S3 not initialized');
  }
  
  try {
    await s3.headBucket({ Bucket: process.env.S3_BUCKET_NAME }).promise();
    console.log(`S3 Bucket ${process.env.S3_BUCKET_NAME} exists and is accessible`);
  } catch (error) {
    if (error.statusCode === 404) {
      try {
        const region = process.env.AWS_REGION || 'us-east-1';
        const bucketParams = { Bucket: process.env.S3_BUCKET_NAME };
        
        // Don't set LocationConstraint for us-east-1
        if (region !== 'us-east-1') {
          bucketParams.CreateBucketConfiguration = {
            LocationConstraint: region
          };
        }
        
        await s3.createBucket(bucketParams).promise();
        console.log(`S3 Bucket ${process.env.S3_BUCKET_NAME} created successfully`);
      } catch (createError) {
        console.error('Error creating S3 bucket:', createError);
        throw createError;
      }
    } else {
      console.error('Error accessing S3 bucket:', error);
      throw error;
    }
  }
};

// Get upload middleware
const getUpload = () => {
  if (!upload) {
    throw new Error('S3 upload not initialized. Make sure to call initializeS3() first.');
  }
  return upload;
};

module.exports = {
  initializeS3,
  getUpload,
  getSignedUrl,
  deleteFile,
  ensureBucketExists,
  getS3: () => s3
};