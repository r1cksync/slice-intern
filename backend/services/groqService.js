const Groq = require('groq-sdk');
const fs = require('fs');
const pdf = require('pdf-parse');
const mammoth = require('mammoth');

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

// Extract text from different file types
const extractTextFromFile = async (filePath, mimeType) => {
  try {
    let text = '';
    
    if (mimeType === 'application/pdf') {
      const dataBuffer = fs.readFileSync(filePath);
      const data = await pdf(dataBuffer);
      text = data.text;
    } else if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      const result = await mammoth.extractRawText({ path: filePath });
      text = result.value;
    } else if (mimeType === 'application/msword') {
      // For .doc files, we'll use a simpler approach
      const dataBuffer = fs.readFileSync(filePath);
      text = dataBuffer.toString('utf8');
    }
    
    return text;
  } catch (error) {
    console.error('Error extracting text from file:', error);
    throw new Error('Failed to extract text from resume');
  }
};

// Parse resume using Groq AI
const parseResumeWithAI = async (resumeText) => {
  try {
    const prompt = `
Please analyze the following resume text and extract structured information in JSON format. 
Extract the following fields:
- personalInfo: { name, email, phone, location, linkedIn, github }
- summary: brief professional summary
- skills: array of technical skills
- experience: array of { company, position, duration, description, technologies }
- education: array of { institution, degree, field, year, gpa }
- projects: array of { name, description, technologies, url }
- certifications: array of { name, issuer, year }
- languages: array of languages spoken

Resume text:
${resumeText}

Return only valid JSON without any markdown formatting or explanations:`;

    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: "user",
          content: prompt
        }
      ],
      model: "llama-3.1-8b-instant",
      temperature: 0.1,
      max_tokens: 2048
    });

    const response = completion.choices[0]?.message?.content;
    
    if (!response) {
      throw new Error('No response from Groq AI');
    }

    // Try to parse the JSON response
    try {
      const parsedData = JSON.parse(response);
      return parsedData;
    } catch (parseError) {
      // If JSON parsing fails, try to extract JSON from the response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      throw new Error('Invalid JSON response from AI');
    }
  } catch (error) {
    console.error('Error parsing resume with AI:', error);
    throw new Error('Failed to parse resume with AI');
  }
};

// Generate interview questions based on resume
const generateInterviewQuestions = async (resumeData, jobDescription = '') => {
  try {
    const prompt = `
Based on the following resume data and job description, generate 5 relevant interview questions.
Focus on technical skills, experience, and role-specific competencies.

Resume Data:
${JSON.stringify(resumeData, null, 2)}

Job Description:
${jobDescription}

Generate questions that are:
1. Technical and role-specific
2. Based on the candidate's experience level
3. Relevant to mentioned skills and projects
4. Progressive in difficulty

Return only a JSON array of strings (questions) without any markdown formatting:`;

    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: "user",
          content: prompt
        }
      ],
      model: "llama-3.1-8b-instant",
      temperature: 0.3,
      max_tokens: 1024
    });

    const response = completion.choices[0]?.message?.content;
    
    if (!response) {
      throw new Error('No response from Groq AI');
    }

    try {
      const questions = JSON.parse(response);
      return Array.isArray(questions) ? questions : [];
    } catch (parseError) {
      // Fallback to default questions if parsing fails
      return [
        "Tell me about your background and experience.",
        "What interests you about this position?",
        "Describe a challenging project you've worked on.",
        "How do you handle working under pressure?",
        "Where do you see yourself in 5 years?"
      ];
    }
  } catch (error) {
    console.error('Error generating interview questions:', error);
    // Return default questions on error
    return [
      "Tell me about your background and experience.",
      "What interests you about this position?",
      "Describe a challenging project you've worked on.",
      "How do you handle working under pressure?",
      "Where do you see yourself in 5 years?"
    ];
  }
};

// Evaluate interview answer
const evaluateAnswer = async (question, answer, resumeContext = '') => {
  try {
    const prompt = `
Evaluate the following interview answer on a scale of 1-10 and provide constructive feedback.

Question: ${question}
Answer: ${answer}
Candidate Context: ${resumeContext}

Provide evaluation in JSON format:
{
  "score": number (1-10),
  "feedback": "constructive feedback",
  "strengths": ["strength1", "strength2"],
  "improvements": ["improvement1", "improvement2"]
}

Return only valid JSON:`;

    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: "user",
          content: prompt
        }
      ],
      model: "llama-3.1-8b-instant",
      temperature: 0.2,
      max_tokens: 512
    });

    const response = completion.choices[0]?.message?.content;
    
    if (!response) {
      return {
        score: 5,
        feedback: "Answer received and recorded.",
        strengths: [],
        improvements: []
      };
    }

    try {
      return JSON.parse(response);
    } catch (parseError) {
      return {
        score: 5,
        feedback: "Answer received and recorded.",
        strengths: [],
        improvements: []
      };
    }
  } catch (error) {
    console.error('Error evaluating answer:', error);
    return {
      score: 5,
      feedback: "Answer received and recorded.",
      strengths: [],
      improvements: []
    };
  }
};

module.exports = {
  extractTextFromFile,
  parseResumeWithAI,
  generateInterviewQuestions,
  evaluateAnswer
};