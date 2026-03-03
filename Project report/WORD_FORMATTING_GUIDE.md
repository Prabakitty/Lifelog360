# COMPLETE MS WORD FORMATTING GUIDE
## LifeLog 360 MCA Project Documentation

---

## FILES GENERATED

| File | Purpose |
|------|---------|
| `MCA_Project_Documentation_Content.md` | Complete content (Chapters 1-6 + Appendices) |
| `LifeLog360_Project_Report.docx` | Auto-generated Word document |
| `Mermaid_Diagrams.md` | All Mermaid diagram codes |
| `convert_to_word.py` | Python conversion script |

---

## STEP-BY-STEP GUIDE

### STEP 1: Copy Reference Document Template

This is the most important step to maintain exact formatting.

1. **Open** `c:\Users\Praba\Downloads\Reference_Document.docx` in Microsoft Word
2. **Save As** new file: `LifeLog360_Final_Report.docx`
3. **Delete** all content EXCEPT:
   - Title page structure
   - Certificate pages
   - Abstract page structure
   - Table of Contents structure
   - Keep the headers/footers

This preserves all styles, margins, fonts, and page setup from the reference.

---

### STEP 2: Update Title Page

Replace reference content with your project details:

| Field | Your Content |
|-------|--------------|
| Project Title | **LIFELOG 360: A COMPREHENSIVE PERSONAL LIFE MANAGEMENT MOBILE APPLICATION** |
| Student Name | **[YOUR NAME]** |
| Register Number | **[YOUR REG NO]** |
| Guide Name | **[YOUR GUIDE NAME]** |
| Month/Year | **MARCH 2026** |

**Formatting (already in template):**
- Title: Times New Roman, 18pt, Bold, Center
- Name: Times New Roman, 16pt, Bold, Center
- Other text: Times New Roman, 14pt, Center

---

### STEP 3: Update Certificate Pages

1. **Bonafide Certificate**:
   - Replace project title with: "LIFELOG 360: A COMPREHENSIVE PERSONAL LIFE MANAGEMENT MOBILE APPLICATION"
   - Update your name and register number
   - Keep Guide and HOD signature blocks

2. **Viva-Voce Certificate**:
   - Leave blanks for date and signatures

---

### STEP 4: Copy Abstract Content

1. Open `LifeLog360_Project_Report.docx` (generated file)
2. Navigate to where Abstract should be
3. Copy this text and paste into your template:

```
ABSTRACT

LifeLog 360 is a comprehensive personal life management mobile application developed to address the fragmentation and limitations of existing lifestyle tracking solutions. The application consolidates daily logging, habit tracking with gamification elements, sleep monitoring, water intake tracking, mood logging, and financial management within a unified cross-platform experience. Built using React Native with Expo framework for frontend development and Python FastAPI for backend services, the system provides seamless functionality on both Android and iOS platforms from a single codebase.

The application implements an engaging gamification system featuring experience points, leveling mechanics, streak tracking, and streak freeze functionality to motivate consistent habit completion. The enhanced daily logs module supports image attachments with automatic compression, mood emoji selection, categorical tagging, and multiple viewing modes including Timeline, Calendar, and Stories views. A comprehensive theming system ensures consistent dark and light mode experiences across all application components.

SQLite databases provide robust local data persistence, enabling full functionality without internet connectivity. Performance evaluation demonstrates acceptable responsiveness with application startup times under 2.5 seconds and API response times averaging below 100 milliseconds. Image compression achieves over 90% size reduction while maintaining visual quality. Testing confirms successful implementation of all core modules with cross-platform compatibility validated across Android and iOS devices.

The proposed system successfully addresses identified gaps in existing solutions through unified functionality, offline-first architecture, engaging gamification, and flexible viewing options. Future enhancements may include cloud synchronization, machine learning-based insights, and wearable device integration.

Keywords: Personal Life Management, Habit Tracking, Mobile Application, React Native, Gamification, Cross-Platform Development
```

---

### STEP 5: Copy Chapter Content

For each chapter, follow this process:

#### Method A: Copy-Paste with Formatting (Recommended)

1. Open `LifeLog360_Project_Report.docx`
2. Select chapter content (Ctrl+A for all or manually select)
3. Copy (Ctrl+C)
4. In your template document, position cursor at correct location
5. **Paste Special**: `Ctrl+Shift+V` → Select "Keep Text Only"
6. **Apply Styles** using Reference Document styles (see Step 6)

#### Method B: Direct Copy from Markdown

1. Open `MCA_Project_Documentation_Content.md` in VS Code or Notepad
2. Copy text section by section
3. Paste into Word
4. Apply formatting manually (see Step 6)

---

### STEP 6: Apply Styles in MS Word

#### Using Quick Styles Panel

Open **Home** tab → Look for **Styles** section on the right

| Content Type | Style to Apply | How to Apply |
|--------------|----------------|--------------|
| CHAPTER 1, CHAPTER 2, etc. | Heading 1 | Select text → Click "Heading 1" |
| INTRODUCTION, LITERATURE REVIEW, etc. | Heading 1 | Select text → Click "Heading 1" |
| 1.1 INTRODUCTION, 2.1 INTRODUCTION, etc. | Heading 2 | Select text → Click "Heading 2" |
| 1.1.1 Subsection Title | Heading 3 | Select text → Click "Heading 3" |
| Regular paragraphs | Normal | Select text → Click "Normal" |
| Bullet points | List Bullet | Home → Bullets button |
| Numbered points | List Number | Home → Numbering button |

#### Modify Styles to Match Reference

1. **Right-click** on style name (e.g., "Heading 1") in Styles panel
2. Click **Modify**
3. Set these values:

**Heading 1 (Chapter Title):**
- Font: Times New Roman, 25pt, Bold
- Alignment: Center
- Spacing Before: 0pt, After: 6pt

**Heading 2 (Section):**
- Font: Times New Roman, 13pt, Bold
- Alignment: Left
- Spacing Before: 12pt, After: 6pt

**Heading 3 (Subsection):**
- Font: Times New Roman, 13pt, Bold
- Alignment: Left
- Spacing Before: 10pt, After: 6pt

**Normal (Body Text):**
- Font: Times New Roman, 13pt
- Alignment: Justified
- Spacing Before: 6pt, After: 6pt
- Line Spacing: 1.5 lines

---

### STEP 7: Insert Diagrams

#### Generate Diagram Images

1. Visit **https://mermaid.live**
2. Open `Mermaid_Diagrams.md` file
3. Copy each Mermaid code block
4. Paste into Mermaid Live editor (left panel)
5. Wait for diagram to render
6. Click **Actions** (top right) → **Download PNG**
7. Select **200%** or **300%** scale for print quality
8. Save with descriptive name (e.g., `Fig_3_1_System_Architecture.png`)

#### Insert Diagrams in Word

1. Position cursor where diagram should appear
2. **Insert** tab → **Pictures** → **This Device**
3. Select your diagram PNG file
4. Click **Insert**

#### Resize and Position

1. Click on inserted image
2. Use corner handles to resize (hold Shift for proportions)
3. Recommended width: 5.5 - 6 inches
4. **Right-click** image → **Wrap Text** → **In Line with Text**

#### Add Figure Caption

1. **Right-click** on image
2. Select **Insert Caption**
3. Label: Select "Figure"
4. Position: Below selected item
5. Edit caption text:
   ```
   Fig 3.1 – System Architecture Diagram
   ```

**Figure Caption Format:**
- Font: Times New Roman, 10pt
- Alignment: Center
- Below the figure

#### Diagram Placement Guide

| Figure Number | Description | Insert After |
|--------------|-------------|--------------|
| Fig 3.1 | System Architecture | Section 3.3 |
| Fig 3.2 | Use Case Diagram | Section 3.4 |
| Fig 3.3 | DFD Level 0 | Section 3.3 |
| Fig 3.4 | DFD Level 1 | Section 3.3 |
| Fig 4.1 | ER Diagram | Section 4.4 |
| Fig 4.2 | Component Architecture | Section 4.5 |
| Fig 4.3 | Redux State Flow | Section 4.5.5 |
| Fig 4.4 | Theme System Flow | Section 4.5.4 |

---

### STEP 8: Create Table of Contents

1. Position cursor after Abstract page (new page)
2. **References** tab → **Table of Contents** → **Custom Table of Contents**
3. Settings:
   - Show levels: 3
   - Tab leader: ......
   - Show page numbers: ✅
4. Click **OK**

#### Update TOC After Edits

- **Right-click** on TOC → **Update Field** → **Update entire table**

---

### STEP 9: Create List of Tables

1. After Table of Contents, add heading: **LIST OF TABLES**
2. **References** tab → **Insert Table of Figures**
3. Caption label: Select "Table"
4. Click **OK**

---

### STEP 10: Create List of Figures

1. After List of Tables, add heading: **LIST OF FIGURES**
2. **References** tab → **Insert Table of Figures**
3. Caption label: Select "Figure"
4. Click **OK**

---

### STEP 11: Add Page Numbers

1. **Insert** tab → **Page Number** → **Bottom of Page** → **Plain Number 2** (centered)
2. **Different First Page**: If title page should not have number:
   - Double-click on footer
   - Check "Different First Page" in Header & Footer Tools
3. Start numbering from specific page:
   - Position cursor on the page
   - **Insert** → **Page Number** → **Format Page Numbers**
   - Start at: 1

#### Page Numbering Scheme (Standard Academic)

| Section | Numbering |
|---------|-----------|
| Title to Abstract | Roman numerals (i, ii, iii...) or no numbers |
| Chapter 1 onwards | Arabic numerals (1, 2, 3...) starting from 1 |

---

### STEP 12: Final Checks

#### Formatting Checklist

- [ ] All headings use Heading 1/2/3 styles
- [ ] Body text is justified
- [ ] Font is Times New Roman throughout
- [ ] Line spacing is 1.5
- [ ] Page margins are correct (1" or 1.25")
- [ ] All diagrams have captions
- [ ] Table of Contents is updated
- [ ] Page numbers are correct
- [ ] No orphan headings (heading alone at bottom of page)

#### Spell Check

1. **Review** tab → **Spelling & Grammar**
2. Fix any errors

#### Print Preview

1. **File** → **Print** (or Ctrl+P)
2. Review how pages will look when printed
3. Check for:
   - Cut-off text
   - Image positioning
   - Page breaks

---

### STEP 13: Export to PDF

1. **File** → **Export** → **Create PDF/XPS Document**
2. Click **Create PDF/XPS**
3. Name: `LifeLog360_MCA_Project_Report.pdf`
4. Options:
   - Check "Open file after publishing" to verify

#### Alternative Methods

**Method B: Save As PDF**
1. **File** → **Save As**
2. Select location
3. Change "Save as type" to **PDF**
4. Click **Save**

**Method C: Print to PDF**
1. **File** → **Print**
2. Select "Microsoft Print to PDF" as printer
3. Click **Print**
4. Choose save location

---

## KEYBOARD SHORTCUTS REFERENCE

| Action | Shortcut |
|--------|----------|
| Select All | Ctrl + A |
| Copy | Ctrl + C |
| Paste | Ctrl + V |
| Paste Special (Text Only) | Ctrl + Shift + V |
| Bold | Ctrl + B |
| Italic | Ctrl + I |
| Underline | Ctrl + U |
| Undo | Ctrl + Z |
| Redo | Ctrl + Y |
| Save | Ctrl + S |
| Find | Ctrl + F |
| Replace | Ctrl + H |
| Print | Ctrl + P |
| Page Break | Ctrl + Enter |
| Style: Heading 1 | Ctrl + Alt + 1 |
| Style: Heading 2 | Ctrl + Alt + 2 |
| Style: Heading 3 | Ctrl + Alt + 3 |
| Style: Normal | Ctrl + Shift + N |

---

## TROUBLESHOOTING

### Problem: Formatting Changes When Pasting

**Solution:** Use Paste Special
1. After copying, press `Ctrl + Shift + V`
2. Select "Keep Text Only"
3. Then apply styles

### Problem: Images Appear Blurry

**Solution:** Use higher resolution exports
1. In Mermaid Live, select 200% or 300% scale
2. Or use SVG format and convert to high-resolution PNG

### Problem: Table of Contents Not Updating

**Solution:**
1. Right-click on TOC
2. Select "Update Field"
3. Choose "Update entire table"

### Problem: Page Numbers Wrong

**Solution:**
1. Double-click on footer to edit
2. Delete current page number
3. Insert new page number with correct format

### Problem: Headings Not In TOC

**Solution:** Headings must use Heading styles
1. Select the heading text
2. Apply Heading 1, 2, or 3 style from Styles panel
3. Update TOC

---

## QUICK REFERENCE CARD

### Document Structure

```
Title Page
Certificate Page
Viva-Voce Certificate
Abstract
Abstract (Tamil) - Optional
Acknowledgement
Table of Contents
List of Tables
List of Figures
List of Abbreviations

CHAPTER 1 - INTRODUCTION
CHAPTER 2 - LITERATURE REVIEW
CHAPTER 3 - PROPOSED SYSTEM AND METHODOLOGY
CHAPTER 4 - SYSTEM IMPLEMENTATION
CHAPTER 5 - RESULTS AND DISCUSSION
CHAPTER 6 - CONCLUSION AND FUTURE WORK

REFERENCES
APPENDIX A - Source Code
APPENDIX B - Database Schema
APPENDIX C - API Reference
```

### Formatting Quick Reference

| Element | Font | Size | Bold | Align |
|---------|------|------|------|-------|
| Chapter Number | Times New Roman | 25pt | Yes | Center |
| Chapter Title | Times New Roman | 25pt | Yes | Center |
| Section (1.1) | Times New Roman | 13pt | Yes | Left |
| Subsection (1.1.1) | Times New Roman | 13pt | Yes | Left |
| Body Text | Times New Roman | 13pt | No | Justified |
| Table Text | Times New Roman | 11pt | No | Left |
| Code | Courier New | 10pt | No | Left |
| Caption | Times New Roman | 10pt | No | Center |

---

## CONTACT FOR ISSUES

If you encounter any issues with this guide or the generated documents:
1. Re-run the `convert_to_word.py` script
2. Check that all Markdown content is properly formatted
3. Ensure python-docx library is installed

---

*This guide ensures your final document matches the exact formatting of the reference document.*
