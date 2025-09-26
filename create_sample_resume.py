from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
from reportlab.lib.units import inch
import os

def create_sample_resume():
    # Create PDF
    pdf_path = "sample-resume.pdf"
    c = canvas.Canvas(pdf_path, pagesize=letter)
    width, height = letter
    
    # Set starting position
    x_margin = 1 * inch
    y_position = height - 1 * inch
    
    # Title
    c.setFont("Helvetica-Bold", 16)
    c.drawString(x_margin, y_position, "John Doe")
    y_position -= 0.3 * inch
    
    # Contact info
    c.setFont("Helvetica", 10)
    c.drawString(x_margin, y_position, "Email: john.doe@email.com | Phone: +1-555-123-4567")
    y_position -= 0.2 * inch
    c.drawString(x_margin, y_position, "Location: New York, NY | LinkedIn: linkedin.com/in/johndoe")
    y_position -= 0.4 * inch
    
    # Professional Summary
    c.setFont("Helvetica-Bold", 12)
    c.drawString(x_margin, y_position, "PROFESSIONAL SUMMARY")
    y_position -= 0.2 * inch
    c.setFont("Helvetica", 10)
    summary_text = "Experienced Full Stack Developer with 5+ years of expertise in building scalable web applications using modern technologies."
    c.drawString(x_margin, y_position, summary_text)
    y_position -= 0.4 * inch
    
    # Technical Skills
    c.setFont("Helvetica-Bold", 12)
    c.drawString(x_margin, y_position, "TECHNICAL SKILLS")
    y_position -= 0.2 * inch
    c.setFont("Helvetica", 10)
    skills = [
        "• Programming Languages: JavaScript, TypeScript, Python, Java",
        "• Frontend: React, Vue.js, HTML5, CSS3, SASS, Bootstrap", 
        "• Backend: Node.js, Express.js, Django, Spring Boot",
        "• Databases: MongoDB, PostgreSQL, MySQL, Redis",
        "• Cloud & DevOps: AWS, Docker, Kubernetes, CI/CD"
    ]
    for skill in skills:
        c.drawString(x_margin, y_position, skill)
        y_position -= 0.15 * inch
    
    y_position -= 0.2 * inch
    
    # Professional Experience
    c.setFont("Helvetica-Bold", 12)
    c.drawString(x_margin, y_position, "PROFESSIONAL EXPERIENCE")
    y_position -= 0.2 * inch
    
    # Job 1
    c.setFont("Helvetica-Bold", 10)
    c.drawString(x_margin, y_position, "Senior Full Stack Developer | Tech Solutions Inc. | 2021 - Present")
    y_position -= 0.15 * inch
    c.setFont("Helvetica", 10)
    job1_duties = [
        "• Led development of e-commerce platform serving 100K+ users",
        "• Implemented microservices architecture reducing response time by 40%",
        "• Technologies: React, Node.js, MongoDB, AWS"
    ]
    for duty in job1_duties:
        c.drawString(x_margin, y_position, duty)
        y_position -= 0.15 * inch
    
    y_position -= 0.1 * inch
    
    # Job 2
    c.setFont("Helvetica-Bold", 10)
    c.drawString(x_margin, y_position, "Full Stack Developer | Digital Innovations | 2019 - 2021")
    y_position -= 0.15 * inch
    c.setFont("Helvetica", 10)
    job2_duties = [
        "• Developed and maintained 5+ client websites and web applications",
        "• Collaborated with designers to implement responsive UI/UX designs",
        "• Technologies: Vue.js, Express.js, PostgreSQL"
    ]
    for duty in job2_duties:
        c.drawString(x_margin, y_position, duty)
        y_position -= 0.15 * inch
    
    y_position -= 0.2 * inch
    
    # Education
    c.setFont("Helvetica-Bold", 12)
    c.drawString(x_margin, y_position, "EDUCATION")
    y_position -= 0.2 * inch
    c.setFont("Helvetica-Bold", 10)
    c.drawString(x_margin, y_position, "Bachelor of Science in Computer Science")
    y_position -= 0.15 * inch
    c.setFont("Helvetica", 10)
    c.drawString(x_margin, y_position, "University of Technology | 2014 - 2018 | GPA: 3.7/4.0")
    y_position -= 0.3 * inch
    
    # Projects
    c.setFont("Helvetica-Bold", 12)
    c.drawString(x_margin, y_position, "PROJECTS")
    y_position -= 0.2 * inch
    c.setFont("Helvetica-Bold", 10)
    c.drawString(x_margin, y_position, "E-Commerce Dashboard | 2023")
    y_position -= 0.15 * inch
    c.setFont("Helvetica", 10)
    c.drawString(x_margin, y_position, "• Built comprehensive admin dashboard for online store management")
    y_position -= 0.15 * inch
    c.drawString(x_margin, y_position, "• Technologies: React, TypeScript, Node.js, MongoDB")
    
    c.save()
    print(f"Sample resume created: {pdf_path}")

if __name__ == "__main__":
    create_sample_resume()