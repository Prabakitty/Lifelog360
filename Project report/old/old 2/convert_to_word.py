"""
LifeLog 360 - Markdown to Word Converter
==========================================
This script converts the MCA_Project_Documentation_Content.md file to 
a properly formatted Word document matching the reference document style.

Run: python convert_to_word.py
"""

from docx import Document
from docx.shared import Pt, Inches, Cm
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.enum.style import WD_STYLE_TYPE
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
import re
import os

# =============================================================================
# CONFIGURATION - Matches Reference Document Formatting
# =============================================================================
FONT_NAME = "Times New Roman"
CHAPTER_TITLE_SIZE = 25  # CHAPTER 1, CHAPTER 2, etc.
CHAPTER_SUBTITLE_SIZE = 25  # INTRODUCTION, LITERATURE REVIEW, etc.
SECTION_HEADING_SIZE = 13  # 1.1, 1.2, etc.
SUBSECTION_HEADING_SIZE = 13  # 1.1.1, 1.2.1, etc.
BODY_TEXT_SIZE = 13
TABLE_TEXT_SIZE = 11
CODE_SIZE = 10

# =============================================================================
# HELPER FUNCTIONS
# =============================================================================
def set_font(run, name=FONT_NAME, size=BODY_TEXT_SIZE, bold=False):
    """Set font properties for a run."""
    run.font.name = name
    run.font.size = Pt(size)
    run.font.bold = bold
    # Fix for Asian fonts
    run._element.rPr.rFonts.set(qn('w:eastAsia'), name)

def add_paragraph_formatting(paragraph, alignment=WD_ALIGN_PARAGRAPH.JUSTIFY, 
                              space_before=6, space_after=6, line_spacing=1.5):
    """Add consistent paragraph formatting."""
    paragraph.alignment = alignment
    pf = paragraph.paragraph_format
    pf.space_before = Pt(space_before)
    pf.space_after = Pt(space_after)
    pf.line_spacing = line_spacing

def create_chapter_heading(doc, text):
    """Create a centered chapter heading (CHAPTER 1, etc.)"""
    para = doc.add_paragraph()
    para.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = para.add_run(text)
    set_font(run, size=CHAPTER_TITLE_SIZE, bold=True)
    para.paragraph_format.space_before = Pt(0)
    para.paragraph_format.space_after = Pt(6)
    return para

def create_chapter_subtitle(doc, text):
    """Create a centered chapter subtitle (INTRODUCTION, etc.)"""
    para = doc.add_paragraph()
    para.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = para.add_run(text)
    set_font(run, size=CHAPTER_SUBTITLE_SIZE, bold=True)
    para.paragraph_format.space_before = Pt(0)
    para.paragraph_format.space_after = Pt(12)
    return para

def create_section_heading(doc, text):
    """Create a section heading (1.1 INTRODUCTION, etc.)"""
    para = doc.add_paragraph()
    para.alignment = WD_ALIGN_PARAGRAPH.LEFT
    run = para.add_run(text)
    set_font(run, size=SECTION_HEADING_SIZE, bold=True)
    para.paragraph_format.space_before = Pt(12)
    para.paragraph_format.space_after = Pt(6)
    return para

def create_subsection_heading(doc, text):
    """Create a subsection heading (1.1.1 Topic, etc.)"""
    para = doc.add_paragraph()
    para.alignment = WD_ALIGN_PARAGRAPH.LEFT
    run = para.add_run(text)
    set_font(run, size=SUBSECTION_HEADING_SIZE, bold=True)
    para.paragraph_format.space_before = Pt(10)
    para.paragraph_format.space_after = Pt(6)
    return para

def create_body_paragraph(doc, text):
    """Create a justified body paragraph."""
    para = doc.add_paragraph()
    add_paragraph_formatting(para)
    run = para.add_run(text)
    set_font(run)
    return para

def create_bullet_point(doc, text):
    """Create a bullet point."""
    para = doc.add_paragraph(style='List Bullet')
    run = para.add_run(text)
    set_font(run)
    para.paragraph_format.space_before = Pt(3)
    para.paragraph_format.space_after = Pt(3)
    return para

def create_numbered_point(doc, text, number):
    """Create a numbered point."""
    para = doc.add_paragraph()
    run = para.add_run(f"{number}. {text}")
    set_font(run)
    para.paragraph_format.space_before = Pt(3)
    para.paragraph_format.space_after = Pt(3)
    para.paragraph_format.left_indent = Inches(0.5)
    return para

def add_page_break(doc):
    """Add a page break."""
    doc.add_page_break()

def create_table(doc, headers, rows):
    """Create a formatted table."""
    table = doc.add_table(rows=1, cols=len(headers))
    table.style = 'Table Grid'
    
    # Header row
    header_cells = table.rows[0].cells
    for i, header in enumerate(headers):
        header_cells[i].text = header
        for para in header_cells[i].paragraphs:
            for run in para.runs:
                set_font(run, size=TABLE_TEXT_SIZE, bold=True)
    
    # Data rows
    for row_data in rows:
        row_cells = table.add_row().cells
        for i, cell_text in enumerate(row_data):
            row_cells[i].text = str(cell_text)
            for para in row_cells[i].paragraphs:
                for run in para.runs:
                    set_font(run, size=TABLE_TEXT_SIZE)
    
    return table

def create_code_block(doc, code_text):
    """Create a code block with monospace font."""
    para = doc.add_paragraph()
    para.paragraph_format.left_indent = Inches(0.5)
    para.paragraph_format.space_before = Pt(6)
    para.paragraph_format.space_after = Pt(6)
    
    run = para.add_run(code_text)
    run.font.name = "Courier New"
    run.font.size = Pt(CODE_SIZE)
    
    return para

# =============================================================================
# MARKDOWN PARSER
# =============================================================================
def parse_markdown_to_word(md_content, doc):
    """Parse markdown content and add to Word document."""
    lines = md_content.split('\n')
    i = 0
    in_code_block = False
    code_content = []
    in_table = False
    table_headers = []
    table_rows = []
    
    while i < len(lines):
        line = lines[i].strip()
        
        # Skip formatting specification section
        if line.startswith('# LIFELOG 360 - MCA PROJECT DOCUMENTATION'):
            # Skip to actual content
            while i < len(lines) and '# CHAPTER 1' not in lines[i]:
                i += 1
            continue
        
        # Code block handling
        if line.startswith('```'):
            if in_code_block:
                # End code block
                create_code_block(doc, '\n'.join(code_content))
                code_content = []
                in_code_block = False
            else:
                # Start code block
                in_code_block = True
            i += 1
            continue
        
        if in_code_block:
            code_content.append(lines[i])
            i += 1
            continue
        
        # Table handling
        if line.startswith('|') and '|' in line[1:]:
            cells = [c.strip() for c in line.split('|')[1:-1]]
            
            if not in_table:
                # This is the header row
                table_headers = cells
                in_table = True
            elif all(c.replace('-', '').replace(':', '') == '' for c in cells):
                # This is the separator row, skip it
                pass
            else:
                # This is a data row
                table_rows.append(cells)
            
            i += 1
            continue
        elif in_table:
            # End of table
            if table_headers and table_rows:
                create_table(doc, table_headers, table_rows)
                doc.add_paragraph()  # Add spacing after table
            table_headers = []
            table_rows = []
            in_table = False
        
        # Skip empty lines
        if not line:
            i += 1
            continue
        
        # Skip horizontal rules
        if line == '---':
            i += 1
            continue
        
        # Chapter title (# CHAPTER X)
        if line.startswith('# CHAPTER'):
            add_page_break(doc)
            create_chapter_heading(doc, line[2:])
            i += 1
            continue
        
        # Chapter subtitle (# INTRODUCTION, # LITERATURE REVIEW, etc.)
        chapter_subtitles = ['INTRODUCTION', 'LITERATURE REVIEW', 'PROPOSED SYSTEM', 
                            'SYSTEM IMPLEMENTATION', 'RESULTS AND DISCUSSION',
                            'CONCLUSION AND FUTURE WORK', 'REFERENCES', 
                            'APPENDIX A', 'APPENDIX B', 'APPENDIX C',
                            'SOURCE CODE', 'DATABASE SCHEMA', 'API ENDPOINTS']
        if line.startswith('# ') and any(sub in line.upper() for sub in chapter_subtitles):
            create_chapter_subtitle(doc, line[2:])
            i += 1
            continue
        
        # Section headings (## X.X HEADING)
        if line.startswith('## ') and re.match(r'##\s+\d+\.\d+', line):
            create_section_heading(doc, line[3:])
            i += 1
            continue
        
        # Generic ## headings
        if line.startswith('## '):
            create_section_heading(doc, line[3:])
            i += 1
            continue
        
        # Subsection headings (### X.X.X HEADING)
        if line.startswith('### '):
            create_subsection_heading(doc, line[4:])
            i += 1
            continue
        
        # Numbered list items
        if re.match(r'^\d+\.\s+', line):
            match = re.match(r'^(\d+)\.\s+(.+)', line)
            if match:
                # Clean markdown formatting
                text = match.group(2)
                text = re.sub(r'\*\*(.+?)\*\*', r'\1', text)  # Remove bold markers
                text = re.sub(r'\*(.+?)\*', r'\1', text)  # Remove italic markers
                create_numbered_point(doc, text, match.group(1))
            i += 1
            continue
        
        # Bullet points
        if line.startswith('- ') or line.startswith('* '):
            text = line[2:]
            text = re.sub(r'\*\*(.+?)\*\*', r'\1', text)  # Remove bold markers
            text = re.sub(r'\*(.+?)\*', r'\1', text)  # Remove italic markers
            create_bullet_point(doc, text)
            i += 1
            continue
        
        # Regular paragraphs
        # Clean markdown formatting
        text = line
        text = re.sub(r'\*\*(.+?)\*\*', r'\1', text)  # Remove bold markers (we'll handle in Word)
        text = re.sub(r'\*(.+?)\*', r'\1', text)  # Remove italic markers
        text = re.sub(r'`(.+?)`', r'\1', text)  # Remove inline code markers
        
        if text:
            create_body_paragraph(doc, text)
        
        i += 1
    
    # Handle any remaining table
    if in_table and table_headers and table_rows:
        create_table(doc, table_headers, table_rows)

def setup_document_styles(doc):
    """Configure document margins and default styles."""
    # Set margins (1 inch = 914400 EMUs)
    for section in doc.sections:
        section.top_margin = Inches(1)
        section.bottom_margin = Inches(1)
        section.left_margin = Inches(1.25)
        section.right_margin = Inches(1)
        
        # Page size (A4)
        section.page_width = Inches(8.27)
        section.page_height = Inches(11.69)

def main():
    """Main conversion function."""
    # Paths
    script_dir = os.path.dirname(os.path.abspath(__file__))
    md_path = os.path.join(script_dir, "MCA_Project_Documentation_Content.md")
    output_path = os.path.join(script_dir, "LifeLog360_Project_Report.docx")
    
    # Check if markdown file exists
    if not os.path.exists(md_path):
        print(f"ERROR: Markdown file not found at {md_path}")
        return
    
    # Read markdown content
    with open(md_path, 'r', encoding='utf-8') as f:
        md_content = f.read()
    
    # Create new Word document
    doc = Document()
    
    # Setup document styles
    setup_document_styles(doc)
    
    # Parse and convert markdown to Word
    print("Converting markdown to Word document...")
    parse_markdown_to_word(md_content, doc)
    
    # Save document
    doc.save(output_path)
    print(f"\n✅ SUCCESS! Document saved to:\n   {output_path}")
    print("\n📝 NEXT STEPS:")
    print("   1. Open the generated .docx file in Microsoft Word")
    print("   2. Add your name and registration number on title page")
    print("   3. Add Table of Contents (References > Table of Contents)")
    print("   4. Insert diagrams in appropriate locations")
    print("   5. Review and adjust any formatting as needed")
    print("   6. Export to PDF (File > Export > Create PDF)")

if __name__ == "__main__":
    main()
