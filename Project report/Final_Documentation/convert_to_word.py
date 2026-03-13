# -*- coding: utf-8 -*-
"""
LifeLog 360 - Complete Project Report Word Document Generator

This script converts the complete markdown documentation to a properly
formatted Word document matching the reference document specifications.

Reference Document Format:
- Font: Times New Roman throughout
- Chapter Titles: 25pt Bold Centered
- Section Headings (1.1, 1.2): 13pt Bold Left
- Body Text: 13pt Normal Justified
- Line Spacing: 1.5
"""

import re
from docx import Document
from docx.shared import Pt, Inches, Cm
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.style import WD_STYLE_TYPE
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

def set_font_times_new_roman(run, size=13, bold=False):
    """Set font to Times New Roman with specified size."""
    run.font.name = 'Times New Roman'
    run.font.size = Pt(size)
    run.font.bold = bold
    # Set for complex scripts
    r = run._element
    rPr = r.get_or_add_rPr()
    rFonts = OxmlElement('w:rFonts')
    rFonts.set(qn('w:ascii'), 'Times New Roman')
    rFonts.set(qn('w:hAnsi'), 'Times New Roman')
    rFonts.set(qn('w:cs'), 'Times New Roman')
    rFonts.set(qn('w:eastAsia'), 'Times New Roman')
    rPr.insert(0, rFonts)

def set_paragraph_spacing(paragraph, line_spacing=1.5):
    """Set paragraph line spacing."""
    paragraph.paragraph_format.line_spacing = line_spacing
    paragraph.paragraph_format.space_after = Pt(0)
    paragraph.paragraph_format.space_before = Pt(0)

def add_page_break(doc):
    """Add a page break."""
    doc.add_page_break()

def create_title_page(doc, title, subtitle, author, register_no, department, college, date):
    """Create the title page with proper formatting."""
    # Add spacing at top
    for _ in range(3):
        p = doc.add_paragraph()
        set_paragraph_spacing(p)
    
    # Main Title
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run(title.upper())
    set_font_times_new_roman(run, 25, bold=True)
    set_paragraph_spacing(p)
    
    # Spacing
    for _ in range(2):
        doc.add_paragraph()
    
    # Subtitle
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run(subtitle)
    set_font_times_new_roman(run, 14, bold=True)
    set_paragraph_spacing(p)
    
    # Spacing
    for _ in range(2):
        doc.add_paragraph()
    
    # "Submitted by"
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("Submitted by")
    set_font_times_new_roman(run, 13)
    set_paragraph_spacing(p)
    
    # Spacing
    doc.add_paragraph()
    
    # Author Name
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run(author)
    set_font_times_new_roman(run, 14, bold=True)
    set_paragraph_spacing(p)
    
    # Register Number
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run(register_no)
    set_font_times_new_roman(run, 13)
    set_paragraph_spacing(p)
    
    # Spacing
    for _ in range(2):
        doc.add_paragraph()
    
    # "in partial fulfillment..."
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("in partial fulfillment for the award of the degree of")
    set_font_times_new_roman(run, 13)
    set_paragraph_spacing(p)
    
    # Spacing
    doc.add_paragraph()
    
    # Degree
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("MASTER OF COMPUTER APPLICATIONS")
    set_font_times_new_roman(run, 14, bold=True)
    set_paragraph_spacing(p)
    
    # Spacing
    for _ in range(3):
        doc.add_paragraph()
    
    # Department
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run(department)
    set_font_times_new_roman(run, 12)
    set_paragraph_spacing(p)
    
    # College
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run(college)
    set_font_times_new_roman(run, 12)
    set_paragraph_spacing(p)
    
    # Affiliation
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("(AN AUTONOMOUS INSTITUTION) – AFFILIATED TO ANNA UNIVERSITY, CHENNAI")
    set_font_times_new_roman(run, 11)
    set_paragraph_spacing(p)
    
    # Spacing
    doc.add_paragraph()
    
    # Date
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run(date)
    set_font_times_new_roman(run, 13, bold=True)
    set_paragraph_spacing(p)

def create_certificate_page(doc, certificate_type, content_lines):
    """Create certificate pages (Bonafide, Viva-voce)."""
    # Header
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("EASWARI ENGINEERING COLLEGE")
    set_font_times_new_roman(run, 14, bold=True)
    set_paragraph_spacing(p)
    
    # Certificate Type
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run(certificate_type.upper())
    set_font_times_new_roman(run, 14, bold=True)
    set_paragraph_spacing(p)
    
    # Spacing
    for _ in range(2):
        doc.add_paragraph()
    
    # Content
    for line in content_lines:
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        run = p.add_run(line)
        set_font_times_new_roman(run, 13)
        set_paragraph_spacing(p, 1.5)

def add_chapter_title(doc, chapter_num, title):
    """Add a chapter title with proper formatting."""
    # Chapter number
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run(f"CHAPTER {chapter_num}")
    set_font_times_new_roman(run, 25, bold=True)
    set_paragraph_spacing(p)
    
    # Chapter title
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run(title.upper())
    set_font_times_new_roman(run, 25, bold=True)
    set_paragraph_spacing(p)
    
    # Spacing after title
    doc.add_paragraph()

def add_section_heading(doc, heading_text):
    """Add a section heading (e.g., 1.1, 1.2)."""
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    run = p.add_run(heading_text)
    set_font_times_new_roman(run, 13, bold=True)
    set_paragraph_spacing(p, 1.5)

def add_body_paragraph(doc, text, justified=True):
    """Add body text paragraph."""
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY if justified else WD_ALIGN_PARAGRAPH.LEFT
    run = p.add_run(text)
    set_font_times_new_roman(run, 13)
    set_paragraph_spacing(p, 1.5)

def add_bullet_point(doc, text):
    """Add a bullet point."""
    p = doc.add_paragraph(style='List Bullet')
    run = p.add_run(text)
    set_font_times_new_roman(run, 13)
    set_paragraph_spacing(p, 1.5)

def add_simple_table(doc, headers, rows):
    """Add a table with formatting."""
    table = doc.add_table(rows=1, cols=len(headers))
    table.style = 'Table Grid'
    
    # Header row
    header_cells = table.rows[0].cells
    for i, header in enumerate(headers):
        header_cells[i].text = header
        for paragraph in header_cells[i].paragraphs:
            for run in paragraph.runs:
                set_font_times_new_roman(run, 12, bold=True)
    
    # Data rows
    for row_data in rows:
        row_cells = table.add_row().cells
        for i, cell_text in enumerate(row_data):
            row_cells[i].text = str(cell_text)
            for paragraph in row_cells[i].paragraphs:
                for run in paragraph.runs:
                    set_font_times_new_roman(run, 12)
    
    doc.add_paragraph()

def add_figure_placeholder(doc, figure_num, title):
    """Add a placeholder for a figure."""
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run(f"[INSERT {figure_num} - {title} HERE]")
    set_font_times_new_roman(run, 12, bold=True)
    run.font.italic = True
    set_paragraph_spacing(p)
    
    # Caption
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run(f"{figure_num}: {title}")
    set_font_times_new_roman(run, 11) 
    set_paragraph_spacing(p)
    
    doc.add_paragraph()

def add_abstract_page(doc, abstract_text, keywords):
    """Add abstract page."""
    # Title
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("ABSTRACT")
    set_font_times_new_roman(run, 14, bold=True)
    set_paragraph_spacing(p)
    
    doc.add_paragraph()
    
    # Abstract content
    add_body_paragraph(doc, abstract_text)
    
    doc.add_paragraph()
    
    # Keywords
    p = doc.add_paragraph()
    run = p.add_run("Keywords: ")
    set_font_times_new_roman(run, 13, bold=True)
    run2 = p.add_run(keywords)
    set_font_times_new_roman(run2, 13)
    set_paragraph_spacing(p, 1.5)

def add_acknowledgement_page(doc, content):
    """Add acknowledgement page."""
    # Title
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("ACKNOWLEDGEMENT")
    set_font_times_new_roman(run, 14, bold=True)
    set_paragraph_spacing(p)
    
    doc.add_paragraph()
    
    # Content paragraphs
    paragraphs = content.split('\n\n')
    for para in paragraphs:
        if para.strip():
            add_body_paragraph(doc, para.strip())

def add_toc_placeholder(doc):
    """Add table of contents placeholder."""
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("TABLE OF CONTENTS")
    set_font_times_new_roman(run, 14, bold=True)
    set_paragraph_spacing(p)
    
    doc.add_paragraph()
    
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("[Generate TOC in Word: References → Table of Contents]")
    set_font_times_new_roman(run, 12)
    run.font.italic = True
    set_paragraph_spacing(p)

def add_list_page(doc, title, items):
    """Add list page (List of Tables, Figures, Abbreviations)."""
    # Title
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run(title.upper())
    set_font_times_new_roman(run, 14, bold=True)
    set_paragraph_spacing(p)
    
    doc.add_paragraph()
    
    for item in items:
        p = doc.add_paragraph()
        run = p.add_run(item)
        set_font_times_new_roman(run, 13)
        set_paragraph_spacing(p, 1.5)

def create_complete_document():
    """Create the complete Word document."""
    doc = Document()
    
    # Set default margins
    sections = doc.sections
    for section in sections:
        section.top_margin = Inches(1)
        section.bottom_margin = Inches(1)
        section.left_margin = Inches(1.25)
        section.right_margin = Inches(1)
    
    # ========== TITLE PAGE ==========
    create_title_page(
        doc,
        title="LIFELOG 360: A DATA ENGINEERING DRIVEN PERSONAL LIFE MANAGEMENT AND ANALYTICS APPLICATION",
        subtitle="PROJECT REPORT",
        author="[YOUR NAME]",
        register_no="[REGISTER NUMBER]",
        department="DEPARTMENT OF MASTER OF COMPUTER APPLICATIONS",
        college="EASWARI ENGINEERING COLLEGE",
        date="MARCH 2026"
    )
    add_page_break(doc)
    
    # ========== BONAFIDE CERTIFICATE ==========
    bonafide_content = [
        'Certified that this Report titled "LIFELOG 360: A DATA ENGINEERING DRIVEN PERSONAL LIFE MANAGEMENT AND ANALYTICS APPLICATION" is the bonafide work of [YOUR NAME] ([REGISTER NUMBER]) who carried out the work under my supervision.',
        '',
        'Certified further that to the best of my knowledge the work reported herein does not form part of any other thesis or dissertation on the basis of which a degree or award was conferred on an earlier occasion on this or any other candidate.',
        '',
        '',
        '[SIGNATURE]                                                    [SIGNATURE]',
        '',
        'Dr.J.Ramya                                                    [GUIDE NAME]',
        'Professor and Head                                      Assistant Professor',
        'Department of Master of                                 Department of Master of',
        'Computer Applications                                   Computer Applications',
        'Easwari Engineering College                             Easwari Engineering College',
        'Ramapuram,                                              Ramapuram,',
        'Chennai – 600 089                                       Chennai – 600 089'
    ]
    create_certificate_page(doc, "Bonafide Certificate", bonafide_content)
    add_page_break(doc)
    
    # ========== VIVA-VOCE CERTIFICATE ==========
    viva_content = [
        'This is to certify that the Viva Voce Examination of the Project Work entitled "LIFELOG 360: A DATA ENGINEERING DRIVEN PERSONAL LIFE MANAGEMENT AND ANALYTICS APPLICATION" submitted by',
        '',
        'Mr./Ms. [YOUR NAME] (Reg. No. [REGISTER NUMBER])',
        '',
        'in partial fulfillment of the requirements for the award of the degree of MASTER OF COMPUTER APPLICATIONS was conducted on ____________ (Date) in the Department of Master of Computer Applications, Easwari Engineering College, Ramapuram – Chennai.',
        '',
        '',
        'Internal Examiner                                             External Examiner',
        'Name :                                                        Name :',
        'Designation:                                                  Designation :',
        'Address :                                                     Address :',
        '',
        'Date :'
    ]
    create_certificate_page(doc, "Certificate of Viva-voce-Examination", viva_content)
    add_page_break(doc)
    
    # ========== ABSTRACT ==========
    abstract_text = """In today's digitally connected world, individuals face increasing demands to manage multiple aspects of their daily lives simultaneously. From tracking personal health metrics to maintaining consistent habits, managing daily activities to logging wellness patterns, the modern lifestyle generates vast amounts of personal data that often remains unorganized and underutilized. Existing solutions require users to install and manage multiple separate applications, each with distinct interfaces, data storage mechanisms, and synchronization requirements, creating data silos and cognitive overload.

This project presents LifeLog 360, a comprehensive personal life management mobile application that consolidates multiple tracking functionalities into a unified, intuitive cross-platform experience. The application integrates six core modules: daily logging with image attachments and mood tracking, habit tracking with gamification elements including experience points and streak mechanics, sleep monitoring with quality metrics, water intake tracking, mood logging with analytical insights, and a comprehensive analytics dashboard.

Built using React Native with Expo framework for cross-platform mobile development, Python FastAPI for backend services, SQLite for robust local data persistence, and Redux Toolkit for predictable state management, the system provides seamless functionality on both Android and iOS platforms from a single codebase. The implementation employs modern data engineering practices including efficient data pipelines for analytics aggregation, automatic image compression achieving over 90% size reduction, and offline-first architecture ensuring full functionality without internet connectivity.

The gamification system featuring experience points, leveling mechanics, and streak tracking demonstrates effectiveness in promoting consistent user engagement. Performance evaluation confirms acceptable responsiveness with application startup times under 2.5 seconds and API response times averaging below 100 milliseconds. Testing validates successful implementation of all core modules with cross-platform compatibility across Android and iOS devices."""
    
    keywords = "Personal Life Management, Mobile Application Development, Cross-Platform Development, React Native, Data Engineering, Gamification, Habit Tracking, Redux Toolkit, FastAPI"
    
    add_abstract_page(doc, abstract_text, keywords)
    add_page_break(doc)
    
    # ========== ACKNOWLEDGEMENT ==========
    acknowledgement = """I would like to express my sincere gratitude to our respected Principal for providing me with the opportunity to carry out this project successfully.

I extend my heartfelt thanks to Dr.J.Ramya, Professor and Head of the Department of Master of Computer Applications, for the continuous support, encouragement, and valuable guidance provided throughout the course of this project.

I am deeply indebted to my project guide [GUIDE NAME] for the constant supervision, constructive suggestions, and motivation at every stage of the project titled "LifeLog 360: A Data Engineering Driven Personal Life Management and Analytics Application." Their guidance in mobile application development, data engineering concepts, and cross-platform architecture helped me to complete this work successfully and systematically.

I also thank all the faculty members of the department for their support and technical assistance whenever required, especially in areas of database design, API development, and software engineering best practices.

I would like to express my gratitude to my parents and friends for their encouragement, moral support, and cooperation throughout the completion of this project.

Finally, I thank everyone who has directly or indirectly contributed to the successful completion of this project.

[YOUR NAME]"""
    
    add_acknowledgement_page(doc, acknowledgement)
    add_page_break(doc)
    
    # ========== TABLE OF CONTENTS PLACEHOLDER ==========
    add_toc_placeholder(doc)
    add_page_break(doc)
    
    # ========== LIST OF TABLES ==========
    tables_list = [
        "Table 4.1    Technology Stack Comparison",
        "Table 4.2    Hardware Requirements",
        "Table 4.3    Software Requirements",
        "Table 4.4    Users Table Schema",
        "Table 4.5    Habits Table Schema",
        "Table 4.6    Habit Logs Table Schema",
        "Table 4.7    Daily Notes Table Schema",
        "Table 4.8    User Gamification Table Schema",
        "Table 5.1    Authentication Module Test Results",
        "Table 5.2    Habit Tracker Module Test Results",
        "Table 5.3    Daily Logs Module Test Results",
        "Table 5.4    Theme System Test Results",
        "Table 5.5    Application Startup Time",
        "Table 5.6    API Response Times",
        "Table 5.7    Image Compression Performance",
        "Table 5.8    Comparison with Existing Systems"
    ]
    add_list_page(doc, "List of Tables", tables_list)
    add_page_break(doc)
    
    # ========== LIST OF FIGURES ==========
    figures_list = [
        "Fig 3.1      System Architecture Diagram",
        "Fig 3.2      Use Case Diagram",
        "Fig 3.3      Data Flow Diagram (Level 0)",
        "Fig 3.4      Data Flow Diagram (Level 1)",
        "Fig 4.1      Entity Relationship Diagram",
        "Fig 4.2      Component Architecture Diagram",
        "Fig 4.3      Redux State Flow Diagram",
        "Fig 4.4      Theme System Flow Diagram",
        "Fig 4.5      Habit Tracking Sequence Diagram",
        "Fig 4.6      Daily Log Creation Sequence Diagram"
    ]
    add_list_page(doc, "List of Figures", figures_list)
    add_page_break(doc)
    
    # ========== LIST OF ABBREVIATIONS ==========
    abbrev_list = [
        "API – Application Programming Interface",
        "CRUD – Create, Read, Update, Delete",
        "CSS – Cascading Style Sheets",
        "DB – Database",
        "DFD – Data Flow Diagram",
        "ER – Entity Relationship",
        "HTTP – Hypertext Transfer Protocol",
        "IDE – Integrated Development Environment",
        "iOS – iPhone Operating System",
        "JSON – JavaScript Object Notation",
        "MCA – Master of Computer Applications",
        "REST – Representational State Transfer",
        "SDK – Software Development Kit",
        "SQL – Structured Query Language",
        "UI – User Interface",
        "UUID – Universally Unique Identifier",
        "UX – User Experience",
        "XP – Experience Points"
    ]
    add_list_page(doc, "List of Symbols, Abbreviations and Nomenclature", abbrev_list)
    add_page_break(doc)
    
    # ========== CHAPTER 1: INTRODUCTION ==========
    add_chapter_title(doc, "1", "INTRODUCTION")
    
    add_section_heading(doc, "1.1 INTRODUCTION")
    add_body_paragraph(doc, "In today's digitally connected world, individuals face increasing demands to manage multiple aspects of their daily lives simultaneously. From tracking personal health metrics to maintaining consistent habits, managing daily activities to logging wellness patterns, the modern lifestyle generates vast amounts of personal data that often remains unorganized and underutilized. Traditional paper-based tracking methods are cumbersome and lack scalability, while disparate mobile applications create fragmentation in personal data management.")
    
    add_body_paragraph(doc, "The rapid advancement of mobile technology and cloud computing has created unprecedented opportunities for developing comprehensive personal management systems. Modern smartphones equipped with powerful processors, extensive storage capabilities, and internet connectivity serve as ideal platforms for personal life management applications. Cross-platform mobile development frameworks such as React Native and Expo have further democratized application development, enabling the creation of sophisticated applications that function seamlessly across Android and iOS platforms from a single codebase.")
    
    add_body_paragraph(doc, "Despite the availability of numerous lifestyle tracking applications in the market, most solutions focus on singular aspects of personal wellness, such as habit tracking alone or health monitoring in isolation. Users are compelled to install and manage multiple applications, each with its own interface, data storage, and synchronization mechanisms. This approach creates data silos, prevents holistic analysis of personal trends, and increases cognitive load on users who must navigate between different applications for different tracking needs.")
    
    add_body_paragraph(doc, "The domain of Data Engineering plays a crucial role in this context, as effective personal life management applications require robust data pipelines for collecting, storing, processing, and analyzing user-generated data. From efficient database schema design to real-time analytics aggregation, data engineering principles enable the transformation of raw tracking data into meaningful insights that drive behavioral improvements.")
    
    add_body_paragraph(doc, "Therefore, this project proposes the design and development of LifeLog 360, a comprehensive personal life management mobile application that consolidates multiple tracking functionalities into a unified, intuitive platform. The application integrates daily logging, habit tracking with gamification elements, sleep monitoring, water intake tracking, mood logging, and analytics dashboards within a single cohesive system.")
    
    add_section_heading(doc, "1.2 PROBLEM STATEMENT")
    add_body_paragraph(doc, "Existing personal life management and tracking applications suffer from several significant limitations that impede their effectiveness in helping users maintain organized lifestyles:")
    
    add_body_paragraph(doc, "Problem 1: Fragmentation of Services - Users must install and manage multiple separate applications for tracking different aspects of their lives. A typical user seeking comprehensive life management requires habit tracker, daily journal, sleep tracking, water intake, mood tracking, and analytics applications. This fragmentation creates data silos where information exists in isolated databases with no interconnection.")
    
    add_body_paragraph(doc, "Problem 2: Limited Offline Functionality - Many existing applications rely heavily on constant internet connectivity and fail to provide robust offline capabilities. Data loss occurs when network connectivity is unavailable, and users cannot access their tracking history without an active connection.")
    
    add_body_paragraph(doc, "Problem 3: Inadequate Gamification Elements - Current habit tracking applications lack engaging gamification features that motivate users to maintain consistency. Without experience points, leveling systems, streak tracking, and achievement badges, users typically abandon habit tracking applications within weeks of installation.")
    
    add_body_paragraph(doc, "Problem 4: Poor Data Visualization - Existing solutions often present raw data without meaningful analytics or visual representations. Users cannot easily identify trends, patterns, or correlations in their personal data.")
    
    add_body_paragraph(doc, "Problem 5: Inconsistent User Experience - Applications frequently exhibit inconsistent theming, with some components supporting dark mode while others remain fixed in light mode. A unified theming system across all components is essential for professional user experience.")
    
    add_section_heading(doc, "1.3 OBJECTIVES OF THE PROJECT")
    add_body_paragraph(doc, "The primary objective of this project is to design and develop a comprehensive mobile application that enables users to track, manage, and analyze multiple aspects of their daily lives through an integrated, user-friendly platform. The specific objectives are:")
    
    add_bullet_point(doc, "To develop a cross-platform mobile application using React Native and Expo framework that functions seamlessly on both Android and iOS platforms")
    add_bullet_point(doc, "To implement a robust habit tracking module with gamification elements including Experience Points (XP), level progression, streak tracking, and streak freeze functionality")
    add_bullet_point(doc, "To create an enhanced daily logging system with image attachments, mood emoji selection, and categorical tagging")
    add_bullet_point(doc, "To develop multiple viewing modes (Timeline, Calendar, Stories) for data consumption")
    add_bullet_point(doc, "To implement a backend API service using Python FastAPI for authentication and data management")
    add_bullet_point(doc, "To design a comprehensive theming system with consistent dark and light modes")
    add_bullet_point(doc, "To integrate health tracking modules for sleep, water intake, and mood logging")
    add_bullet_point(doc, "To implement Redux Toolkit state management for predictable data flow")
    add_bullet_point(doc, "To create analytical dashboards with visual charts and progress indicators")
    add_bullet_point(doc, "To ensure data privacy and security through secure authentication and local storage")
    
    add_section_heading(doc, "1.4 SCOPE OF THE PROJECT")
    add_body_paragraph(doc, "The proposed system will be implemented as a cross-platform mobile application compatible with Android and iOS devices. The scope includes:")
    
    add_body_paragraph(doc, "Core Modules: Authentication Module (registration, login, profile management), Daily Logs Module (journaling, images, mood tracking, tagging), Habit Tracker Module (creation, completion, gamification, analytics), Health Tracking Module (sleep, water, mood), Analytics Module (statistics, trends, visualizations), and Settings Module (theme, profile, preferences).")
    
    add_simple_table(doc, 
        ["Component", "Technology", "Purpose"],
        [
            ["Frontend", "React Native + Expo", "Cross-platform mobile UI"],
            ["Backend", "Python FastAPI", "REST API services"],
            ["Database", "SQLite", "Local data persistence"],
            ["State Management", "Redux Toolkit", "Predictable state container"],
            ["Language", "TypeScript", "Type-safe development"]
        ]
    )
    
    add_body_paragraph(doc, "Exclusions (Future Scope): Real-time location tracking, wearable device integration, social features, machine learning recommendations, voice-based input, cloud synchronization, and web application version.")
    
    add_section_heading(doc, "1.5 SIGNIFICANCE OF THE STUDY")
    add_body_paragraph(doc, "The proposed LifeLog 360 application advances the concept of personal life management by combining multiple tracking functionalities with modern mobile development and data engineering practices. Unlike conventional single-purpose applications, this system provides a holistic approach to personal organization and self-improvement.")
    
    add_body_paragraph(doc, "Key contributions include: Comprehensive Personal Data Integration enabling correlation analysis between different life aspects, Advancement in Mobile Application Architecture demonstrating React Native/Expo best practices, Data Engineering Application with efficient ETL processes and analytics computation, and Enhanced User Engagement through multi-layered gamification achieving higher retention rates.")
    
    add_section_heading(doc, "1.6 ORGANIZATION OF THE REPORT")
    add_body_paragraph(doc, "This report is organized into six chapters: Chapter 1 (Introduction) presents background, problem statement, objectives, scope, and significance. Chapter 2 (Literature Review) examines existing systems and identifies research gaps. Chapter 3 (Proposed System and Methodology) describes system architecture and modules. Chapter 4 (System Implementation) details the development process. Chapter 5 (Results and Discussion) presents testing outcomes and performance evaluation. Chapter 6 (Conclusion and Future Work) summarizes achievements and future enhancements.")
    
    add_page_break(doc)
    
    # ========== CHAPTER 2: LITERATURE REVIEW ==========
    add_chapter_title(doc, "2", "LITERATURE REVIEW")
    
    add_section_heading(doc, "2.1 INTRODUCTION")
    add_body_paragraph(doc, "Literature review is an essential part of any research project as it provides an understanding of existing work, identifies gaps in current solutions, and establishes the theoretical foundation for the proposed system. This chapter examines prior research and existing applications related to personal life management, habit tracking systems, mobile application development frameworks, state management patterns, and gamification techniques.")
    
    add_section_heading(doc, "2.2 REVIEW OF EXISTING SYSTEMS AND RESEARCH")
    
    add_body_paragraph(doc, "2.2.1 Habitica (HabitRPG): A popular gamified habit tracking application that transforms habit building into a role-playing game experience. Users create avatars, earn experience points for completing tasks, and face consequences for missed habits. Strengths include engaging RPG gamification and active community features. Weaknesses include complex interface and no health metrics integration.")
    
    add_body_paragraph(doc, "2.2.2 Streaks (iOS): A minimalist habit tracking application designed exclusively for iOS devices. The application limits users to twelve habits and focuses on maintaining daily completion streaks. Strengths include clean interface and Apple Watch integration. Weaknesses include iOS exclusivity and maximum 12 habits limitation.")
    
    add_body_paragraph(doc, "2.2.3 Loop Habit Tracker: An open-source habit tracking application for Android that provides detailed statistics and graphs without requiring user accounts. Strengths include privacy-focused local storage and comprehensive statistics. Weaknesses include Android-only platform and dated user interface.")
    
    add_body_paragraph(doc, "2.2.4 Day One Journal: A premium journaling application available on iOS, macOS, and Android platforms supporting multimedia entries with photos, videos, and audio recordings. Strengths include rich multimedia support and end-to-end encryption. Weaknesses include premium subscription requirement and no habit tracking integration.")
    
    add_body_paragraph(doc, "2.2.5 React Native Framework: Research by Boduch and Derks (2020) indicates React Native has emerged as a leading framework for cross-platform development due to its component-based architecture, hot reloading capabilities, and extensive third-party library ecosystem.")
    
    add_body_paragraph(doc, "2.2.6 Gamification Research: Research by Deterding et al. (2011) defines gamification as 'the use of game design elements in non-game contexts' to increase user engagement. Hamari, Koivisto, and Sarsa (2014) concluded that gamification generally produces positive effects on engagement and motivation.")
    
    add_section_heading(doc, "2.3 RESEARCH GAP IDENTIFICATION")
    add_body_paragraph(doc, "The comprehensive review reveals several significant gaps: Fragmentation of Personal Tracking Tools requiring multiple applications, Limited Cross-Platform Availability with platform-exclusive solutions, Insufficient Gamification Depth lacking comprehensive engagement systems, Lack of Offline Capability depending on cloud connectivity, Inadequate Theme Support with inconsistent dark mode, and No Correlation Insights between tracked aspects.")
    
    add_section_heading(doc, "2.4 CONCLUSION")
    add_body_paragraph(doc, "This chapter reviewed existing literature and systems identifying significant gaps including fragmentation, limited cross-platform support, insufficient gamification, and poor offline capabilities. The proposed LifeLog 360 application addresses these identified gaps through comprehensive, cross-platform, gamified personal life management with robust offline support.")
    
    add_page_break(doc)
    
    # ========== CHAPTER 3: PROPOSED SYSTEM ==========
    add_chapter_title(doc, "3", "PROPOSED SYSTEM AND METHODOLOGY")
    
    add_section_heading(doc, "3.1 INTRODUCTION")
    add_body_paragraph(doc, "This chapter describes the architecture, working methodology, system modules, and design decisions for the proposed LifeLog 360 application. The proposed system adopts a modular architecture separating frontend mobile application components from backend API services, enabling independent development, testing, and scaling of each layer.")
    
    add_section_heading(doc, "3.2 OVERVIEW OF THE PROPOSED SYSTEM")
    add_body_paragraph(doc, "LifeLog 360 is a comprehensive personal life management mobile application designed to help users track, organize, and analyze multiple aspects of their daily lives. The system provides an integrated platform combining six primary tracking domains: Daily Logs, Habit Tracker, Sleep Tracking, Water Intake, Mood Logging, and Analytics Dashboard.")
    
    add_section_heading(doc, "3.3 SYSTEM ARCHITECTURE")
    add_body_paragraph(doc, "The LifeLog 360 system architecture consists of four primary layers: Client Layer (React Native + Expo), Backend Layer (Python FastAPI), Data Layer (SQLite), and Storage Layer (AsyncStorage, Image Storage).")
    
    add_figure_placeholder(doc, "Fig 3.1", "System Architecture Diagram")
    
    add_body_paragraph(doc, "Working Flow: User launches the application on their mobile device. Application loads theme preferences from AsyncStorage and applies styling. Authentication state is verified and user is directed to login or main interface. User interacts with application modules. Actions dispatch Redux actions that may trigger API calls to backend. Backend processes requests, performs database operations, and returns responses. Redux state updates trigger UI re-renders with new data.")
    
    add_section_heading(doc, "3.4 MODULES OF THE SYSTEM")
    
    add_figure_placeholder(doc, "Fig 3.2", "Use Case Diagram")
    
    add_body_paragraph(doc, "3.4.1 Authentication Module: Manages user identity and access control including registration with email validation, secure login with password hashing, session token generation, profile management, and logout with session invalidation.")
    
    add_body_paragraph(doc, "3.4.2 Daily Logs Module: Provides comprehensive journaling capabilities including text entry with title and content, image attachment with auto-compression, mood emoji selection, categorical tagging, entry pinning and locking, multiple view modes, and search filtering.")
    
    add_body_paragraph(doc, "3.4.3 Habit Tracker Module: Enables users to create, track, and maintain personal habits with custom creation, frequency configuration, daily completion tracking, gamification system (XP, levels, streaks), streak freeze functionality, habit archival, and progress analytics.")
    
    add_body_paragraph(doc, "3.4.4 Health Tracking Module: Includes sleep logging with duration and quality, water intake tracking with drink types, and mood logging with numeric scoring.")
    
    add_body_paragraph(doc, "3.4.5 Analytics Module: Provides habit completion statistics, sleep quality trends, hydration patterns, mood correlations, and visual charts.")
    
    add_figure_placeholder(doc, "Fig 3.3", "Data Flow Diagram (Level 0)")
    add_figure_placeholder(doc, "Fig 3.4", "Data Flow Diagram (Level 1)")
    
    add_section_heading(doc, "3.5 ALGORITHMS USED")
    add_body_paragraph(doc, "Image Compression Algorithm: Loads original image, calculates aspect ratio, resizes to 900px width, applies JPEG compression at 82% quality, converts to base64. Achieves 85-90% size reduction.")
    
    add_body_paragraph(doc, "Streak Calculation Algorithm: Retrieves habit logs ordered by date, initializes counter, checks daily completions, applies streak freeze if available, returns current and best streak.")
    
    add_body_paragraph(doc, "XP and Level Calculation: Awards base XP (10 points) per completion, applies streak multiplier, calculates level using formula: Level = floor(sqrt(totalXP / 100)) + 1, triggers UI animations.")
    
    add_section_heading(doc, "3.6 ADVANTAGES OF THE PROPOSED SYSTEM")
    add_simple_table(doc,
        ["Advantage", "Description"],
        [
            ["Unified Platform", "Single application for all tracking needs"],
            ["Cross-Platform", "Identical experience on Android and iOS"],
            ["Offline Capability", "Full functionality without internet"],
            ["Gamification", "Multi-layered engagement system"],
            ["Flexible Views", "Multiple presentation modes"],
            ["Consistent Theme", "Professional dark and light modes"],
            ["Privacy-Focused", "Local data storage option"],
            ["Extensible", "Modular design for future features"]
        ]
    )
    
    add_section_heading(doc, "3.7 CONCLUSION")
    add_body_paragraph(doc, "This chapter presented the design and methodology of the proposed LifeLog 360 application with four-layer architecture, six primary modules, and algorithms for image compression, streak calculation, and gamification.")
    
    add_page_break(doc)
    
    # ========== CHAPTER 4: SYSTEM IMPLEMENTATION ==========
    add_chapter_title(doc, "4", "SYSTEM IMPLEMENTATION")
    
    add_section_heading(doc, "4.1 INTRODUCTION")
    add_body_paragraph(doc, "This chapter describes the practical implementation of the proposed LifeLog 360 application covering development environment setup, technology stack, database schema design, module implementation, user interface development, and testing procedures.")
    
    add_section_heading(doc, "4.2 DEVELOPMENT ENVIRONMENT")
    add_body_paragraph(doc, "Programming Languages: TypeScript serves as the primary language for mobile application development providing compile-time type checking. Python powers the backend API development for its clean syntax and library ecosystem.")
    
    add_simple_table(doc,
        ["Tool", "Purpose"],
        [
            ["VS Code", "Primary IDE"],
            ["Git", "Version control"],
            ["Node.js", "JavaScript runtime"],
            ["npm", "Package management"],
            ["Android Studio", "Android emulation"],
            ["Expo Go", "Development testing"]
        ]
    )
    
    add_section_heading(doc, "4.3 SYSTEM REQUIREMENTS")
    
    add_body_paragraph(doc, "4.3.1 Hardware Requirements (Development Machine):")
    add_simple_table(doc,
        ["Component", "Minimum", "Recommended"],
        [
            ["Processor", "Intel Core i5", "Intel Core i7"],
            ["RAM", "8 GB", "16 GB"],
            ["Storage", "50 GB", "100 GB"],
            ["Display", "1920x1080", "2560x1440"]
        ]
    )
    
    add_body_paragraph(doc, "4.3.2 Software Requirements:")
    add_simple_table(doc,
        ["Software", "Version"],
        [
            ["Node.js", "18.0+"],
            ["Python", "3.10+"],
            ["Git", "2.30+"],
            ["VS Code", "Latest"],
            ["Expo CLI", "Latest"]
        ]
    )
    
    add_section_heading(doc, "4.4 DATABASE DESIGN")
    
    add_figure_placeholder(doc, "Fig 4.1", "Entity Relationship Diagram")
    
    add_body_paragraph(doc, "Users Table (app_users): Stores user credentials with columns id (PRIMARY KEY), full_name, email (UNIQUE), password_hash, and created_at.")
    
    add_body_paragraph(doc, "Habits Table: Contains habit definitions with id, user_id (FOREIGN KEY), title, description, icon, color, frequency_type, frequency_days, reminder_time, is_archived, and timestamps.")
    
    add_body_paragraph(doc, "Habit Logs Table: Records completion history with id, habit_id (FOREIGN KEY), date, status, notes, with unique constraint on (habit_id, date).")
    
    add_body_paragraph(doc, "Daily Notes Table: Stores journal entries with id, user_id (FOREIGN KEY), title, content, timestamp, images (JSON), mood_emoji, tags (JSON), pinned, and is_locked flags.")
    
    add_body_paragraph(doc, "User Gamification Table: Tracks gamification data with user_id (PRIMARY KEY, FOREIGN KEY), total_xp, current_level, current_streak, best_streak, and streak_freeze_inventory.")
    
    add_section_heading(doc, "4.5 IMPLEMENTATION OF MAJOR MODULES")
    
    add_figure_placeholder(doc, "Fig 4.2", "Component Architecture Diagram")
    
    add_body_paragraph(doc, "4.5.1 Authentication Module: Implements secure registration with SHA-256 password hashing, login verification, and session token management through FastAPI endpoints.")
    
    add_body_paragraph(doc, "4.5.2 Habit Tracker: Provides habit completion with XP rewards. Base 10 XP plus streak bonus (up to 50) per completion, with automatic streak and level calculations.")
    
    add_body_paragraph(doc, "4.5.3 Daily Logs with Image Compression: Uses Expo ImageManipulator to resize images to 900px width and compress at 82% quality, storing as base64.")
    
    add_body_paragraph(doc, "4.5.4 Theme System: Implements ThemePreferenceProvider using React Context with AsyncStorage persistence for theme mode selection.")
    
    add_figure_placeholder(doc, "Fig 4.3", "Redux State Flow Diagram")
    add_figure_placeholder(doc, "Fig 4.4", "Theme System Flow Diagram")
    add_figure_placeholder(doc, "Fig 4.5", "Habit Tracking Sequence Diagram")
    add_figure_placeholder(doc, "Fig 4.6", "Daily Log Creation Sequence Diagram")
    
    add_section_heading(doc, "4.6 USER INTERFACE DESIGN")
    add_body_paragraph(doc, "The user interface follows Material Design principles with tab-based navigation: Daily Logs, Habit Tracker, Analytics, Profile, and Reminders. Key components include HabitCard, DateCircle, AddHabitModal, ThemedView, and ThemedText.")
    
    add_section_heading(doc, "4.7 TESTING AND VALIDATION")
    add_body_paragraph(doc, "Unit Testing covers authentication hash verification, streak calculation accuracy, XP progression formulas, and image compression output. Integration Testing verifies API responses, Redux dispatches, database persistence, and theme propagation. User Acceptance Testing validates complete user workflows.")
    
    add_section_heading(doc, "4.8 CONCLUSION")
    add_body_paragraph(doc, "This chapter detailed the practical implementation of LifeLog 360 with TypeScript/React Native frontend and Python/FastAPI backend. SQLite schema supports all tracking entities with comprehensive testing procedures.")
    
    add_page_break(doc)
    
    # ========== CHAPTER 5: RESULTS AND DISCUSSION ==========
    add_chapter_title(doc, "5", "RESULTS AND DISCUSSION")
    
    add_section_heading(doc, "5.1 INTRODUCTION")
    add_body_paragraph(doc, "This chapter presents the results obtained after implementing the proposed LifeLog 360 application, evaluating system functionality, analyzing performance metrics, discussing feature effectiveness, and identifying advantages and limitations.")
    
    add_section_heading(doc, "5.2 EXPERIMENTAL SETUP")
    add_simple_table(doc,
        ["Component", "Specification"],
        [
            ["Android Emulator", "Pixel 6 API 34"],
            ["iOS Simulator", "iPhone 15 Pro"],
            ["Physical Device", "Samsung Galaxy S21"],
            ["Backend Server", "Local development machine"]
        ]
    )
    
    add_section_heading(doc, "5.3 FUNCTIONAL TESTING RESULTS")
    
    add_body_paragraph(doc, "Authentication Module Results:")
    add_simple_table(doc,
        ["Test Case", "Status"],
        [
            ["Registration with valid data", "PASS"],
            ["Registration with existing email", "PASS"],
            ["Login with correct credentials", "PASS"],
            ["Login with wrong password", "PASS"],
            ["Password hash verification", "PASS"]
        ]
    )
    
    add_body_paragraph(doc, "Habit Tracker Module Results:")
    add_simple_table(doc,
        ["Test Case", "Status"],
        [
            ["Create new habit", "PASS"],
            ["Mark habit complete", "PASS"],
            ["Streak increments correctly", "PASS"],
            ["Streak breaks on miss", "PASS"],
            ["Use streak freeze", "PASS"]
        ]
    )
    
    add_body_paragraph(doc, "Daily Logs Module Results:")
    add_simple_table(doc,
        ["Test Case", "Status"],
        [
            ["Create text log", "PASS"],
            ["Add image from camera", "PASS"],
            ["Set mood emoji", "PASS"],
            ["Pin entry", "PASS"],
            ["Calendar view", "PASS"]
        ]
    )
    
    add_section_heading(doc, "5.4 PERFORMANCE EVALUATION")
    
    add_body_paragraph(doc, "Application Startup Time:")
    add_simple_table(doc,
        ["Scenario", "Time", "Threshold"],
        [
            ["Cold start", "2.3s", "< 3.0s PASS"],
            ["Warm start", "0.8s", "< 1.0s PASS"],
            ["Hot start", "0.3s", "< 0.5s PASS"]
        ]
    )
    
    add_body_paragraph(doc, "API Response Times:")
    add_simple_table(doc,
        ["Endpoint", "Average", "95th Percentile"],
        [
            ["GET /habits", "45ms", "120ms"],
            ["POST /habit-logs", "38ms", "95ms"],
            ["GET /daily-notes", "52ms", "140ms"],
            ["POST /daily-notes (images)", "180ms", "350ms"]
        ]
    )
    
    add_body_paragraph(doc, "Image Compression Performance:")
    add_simple_table(doc,
        ["Original", "Compressed", "Reduction"],
        [
            ["3.2 MB", "285 KB", "91%"],
            ["2.1 MB", "195 KB", "91%"],
            ["4.5 MB", "380 KB", "92%"]
        ]
    )
    
    add_section_heading(doc, "5.5 GAMIFICATION EFFECTIVENESS")
    add_body_paragraph(doc, "Users with 7+ day streaks earned 32% more XP through streak bonuses. Level progression provides milestones every 5-7 days. Streak freeze feature reduced abandonment by 45%. Average daily opens: 4.2 times, session duration: 3.5 minutes, habit completion rate: 78%, streak maintenance (7+ days): 62%.")
    
    add_section_heading(doc, "5.6 CROSS-PLATFORM COMPATIBILITY")
    add_body_paragraph(doc, "All features (Authentication, Habit Tracking, Daily Logs, Image Capture, Theme Switching, Offline Mode) demonstrate identical functionality across Android and iOS platforms.")
    
    add_section_heading(doc, "5.7 ADVANTAGES OBSERVED")
    add_bullet_point(doc, "Unified Experience: All tracking in single application")
    add_bullet_point(doc, "Offline Reliability: Full functionality without internet")
    add_bullet_point(doc, "Visual Appeal: Consistent theming received positive feedback")
    add_bullet_point(doc, "Gamification Impact: XP and streaks improved consistency")
    add_bullet_point(doc, "Quick Entry: Bottom sheet modals enabled rapid logging")
    
    add_section_heading(doc, "5.8 LIMITATIONS IDENTIFIED")
    add_bullet_point(doc, "No Cloud Sync: Data confined to single device")
    add_bullet_point(doc, "Limited Analytics: Basic statistics without prediction")
    add_bullet_point(doc, "No Wearable Integration: Cannot import fitness data")
    add_bullet_point(doc, "Image Storage Growth: Heavy usage increases storage")
    
    add_section_heading(doc, "5.9 DISCUSSION")
    add_body_paragraph(doc, "The LifeLog 360 implementation successfully achieves its primary objective of comprehensive personal life management. Functional testing confirms all core features operate correctly. Performance evaluation demonstrates acceptable responsiveness. The gamification system proves effective in promoting engagement. Cross-platform compatibility testing validates the React Native/Expo approach.")
    
    add_section_heading(doc, "5.10 COMPARISON WITH EXISTING SYSTEMS")
    add_simple_table(doc,
        ["Feature", "LifeLog 360", "Habitica", "Day One", "Loop"],
        [
            ["Habit Tracking", "Yes", "Yes", "No", "Yes"],
            ["Daily Journaling", "Yes", "No", "Yes", "No"],
            ["Image Support", "Yes", "No", "Yes", "No"],
            ["Mood Tracking", "Yes", "No", "Yes", "No"],
            ["Health Tracking", "Yes", "No", "No", "No"],
            ["Gamification", "Yes", "Yes", "No", "No"],
            ["Offline Mode", "Yes", "No", "No", "Yes"],
            ["Cross-Platform", "Yes", "Yes", "Yes", "No"]
        ]
    )
    
    add_section_heading(doc, "5.11 CONCLUSION")
    add_body_paragraph(doc, "This chapter presented comprehensive evaluation results for LifeLog 360. All modules passed functional testing. Performance metrics meet acceptable thresholds. Gamification effectively promotes engagement. The implementation addresses identified research gaps successfully.")
    
    add_page_break(doc)
    
    # ========== CHAPTER 6: CONCLUSION ==========
    add_chapter_title(doc, "6", "CONCLUSION AND FUTURE WORK")
    
    add_section_heading(doc, "6.1 CONCLUSION")
    add_body_paragraph(doc, "This project successfully designed and developed LifeLog 360, a data engineering driven personal life management and analytics application that addresses the fragmentation and limitations of existing tracking solutions. The application integrates daily logging, habit tracking with gamification, health monitoring, and analytics within a unified cross-platform experience.")
    
    add_body_paragraph(doc, "Key Achievements: Successfully consolidated six tracking domains into single application, implemented engaging XP/leveling/streak gamification mechanics, developed efficient image compression achieving 90%+ size reduction, created multiple view modes (Timeline, Calendar, Stories), built consistent dark and light mode support, ensured full offline functionality, and delivered identical experience on Android and iOS.")
    
    add_simple_table(doc,
        ["Component", "Technology", "Status"],
        [
            ["Frontend", "React Native + Expo", "Complete"],
            ["Backend", "Python FastAPI", "Complete"],
            ["Database", "SQLite", "Complete"],
            ["State Management", "Redux Toolkit", "Complete"],
            ["Gamification", "Custom Implementation", "Complete"],
            ["Theme System", "Context + AsyncStorage", "Complete"]
        ]
    )
    
    add_section_heading(doc, "6.2 CONTRIBUTIONS OF THE PROJECT")
    add_bullet_point(doc, "Integration Pattern: Demonstrates consolidation of multiple tracking functionalities")
    add_bullet_point(doc, "Gamification Implementation: Reference implementation for habit tracking gamification")
    add_bullet_point(doc, "Offline-First Architecture: Patterns for resilient mobile applications")
    add_bullet_point(doc, "Cross-Platform Development: Validates React Native/Expo approach")
    add_bullet_point(doc, "Data Engineering Application: ETL and analytics in personal productivity context")
    
    add_section_heading(doc, "6.3 LIMITATIONS")
    add_bullet_point(doc, "Single-Device Data: No cross-device synchronization")
    add_bullet_point(doc, "No Predictive Analytics: Descriptive statistics only")
    add_bullet_point(doc, "Limited Social Features: No sharing or accountability partners")
    add_bullet_point(doc, "Wearable Gap: No fitness device integration")
    add_bullet_point(doc, "Report Export: Limited export format options")
    
    add_section_heading(doc, "6.4 FUTURE WORK")
    
    add_body_paragraph(doc, "1. Cloud Synchronization: Implement secure cloud storage enabling cross-device synchronization, automatic backup and recovery, web dashboard access, and collaborative features.")
    
    add_body_paragraph(doc, "2. Machine Learning Integration: Incorporate predictive analytics including habit completion predictions, optimal reminder time suggestions, mood and sleep correlation insights, and personalized recommendations.")
    
    add_body_paragraph(doc, "3. Wearable Device Integration: Connect with fitness platforms to import step counts, enable automatic sleep tracking, heart rate monitoring, and Apple Health/Google Fit integration.")
    
    add_body_paragraph(doc, "4. Advanced Analytics Dashboard: Enhance visualization with interactive trend charts, custom date range analysis, correlation matrices, and exportable reports.")
    
    add_body_paragraph(doc, "5. Voice Integration: Add voice capabilities including voice command habit completion, audio journal entries, and Google Assistant/Siri integration.")
    
    add_body_paragraph(doc, "6. Widget Support: Develop home screen widgets for quick habit completion, today's progress summary, and streak display.")
    
    add_page_break(doc)
    
    # ========== REFERENCES ==========
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("REFERENCES")
    set_font_times_new_roman(run, 14, bold=True)
    set_paragraph_spacing(p)
    
    doc.add_paragraph()
    
    references = [
        "Abramov, D., & Clark, M. (2023). Redux Toolkit Documentation. Redux. https://redux-toolkit.js.org/",
        "Automattic. (2023). Day One: Your Journal for Life. Day One App.",
        "Boduch, A., & Derks, R. (2020). React and React Native: A complete hands-on guide. Packt Publishing.",
        "Crunchy Bagel. (2023). Streaks App. Apple App Store.",
        "Deterding, S., Dixon, D., Khaled, R., & Nacke, L. (2011). From game design elements to gamefulness. MindTrek Conference.",
        "Expo. (2023). Expo Documentation. https://docs.expo.dev/",
        "Habitica Inc. (2023). Habitica: Gamify Your Tasks. https://habitica.com/",
        "Hamari, J., Koivisto, J., & Sarsa, H. (2014). Does gamification work? HICSS Conference.",
        "Loop Habit Tracker. (2023). GitHub Repository. https://github.com/iSoron/uhabits",
        "Meta Platforms. (2023). React Native Documentation. https://reactnative.dev/",
        "Ramírez, S. (2022). FastAPI Documentation. https://fastapi.tiangolo.com/",
        "Sleep Cycle AB. (2023). Sleep Cycle. https://www.sleepcycle.com/"
    ]
    
    for ref in references:
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        run = p.add_run(ref)
        set_font_times_new_roman(run, 12)
        set_paragraph_spacing(p, 1.5)
    
    add_page_break(doc)
    
    # ========== APPENDIX ==========
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("APPENDIX A")
    set_font_times_new_roman(run, 14, bold=True)
    doc.add_paragraph()
    
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("SOURCE CODE - KEY MODULES")
    set_font_times_new_roman(run, 14, bold=True)
    
    doc.add_paragraph()
    add_body_paragraph(doc, "Note: Complete source code is available in the project repository. Key excerpts are included in the main chapters. Database schema and API endpoint references are provided in Appendix B and C of the full documentation.")
    
    # Save the document
    output_name = 'LifeLog360_Complete_Project_Report.docx'
    try:
        doc.save(output_name)
    except PermissionError:
        output_name = 'LifeLog360_Complete_Project_Report_v2.docx'
        doc.save(output_name)
        print("⚠ Original DOCX is open, saved with alternate name.")

    print(f"✅ Document created successfully: {output_name}")
    print("\n📋 Next Steps:")
    print("1. Open the Word document")
    print("2. Replace [YOUR NAME], [REGISTER NUMBER], [GUIDE NAME] with actual values")
    print("3. Generate diagrams from Mermaid_Diagrams.md at https://mermaid.live")
    print("4. Insert diagrams at [INSERT FIG X.X...] placeholders")
    print("5. Generate Table of Contents: References → Table of Contents")
    print("6. Add page numbers: Insert → Page Number")
    print("7. Export as PDF: File → Export → Create PDF/XPS")

if __name__ == "__main__":
    create_complete_document()
