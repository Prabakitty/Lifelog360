# LifeLog 360 - Complete Word Document Formatting Guide

## Overview

This guide explains how to generate, format, and finalize your MCA project documentation.

---

## Step 1: Generate the Word Document

### Run the Python Script

1. Open **Command Prompt** or **PowerShell**
2. Navigate to the Final_Documentation folder:
   ```powershell
   cd "c:\Users\Praba\Desktop\LIfelog 360\old\main\Project report\Final_Documentation"
   ```

3. Run the Python script:
   ```powershell
   python convert_to_word.py
   ```

4. The script will create: `LifeLog360_Complete_Project_Report.docx`

---

## Step 2: Replace Placeholder Text

Open the Word document and find/replace these placeholders:

| Placeholder | Replace With |
|-------------|--------------|
| `[YOUR NAME]` | Your full name |
| `[REGISTER NUMBER]` | Your registration number |
| `[GUIDE NAME]` | Your project guide's name |

**Method:**
1. Press `Ctrl + H` (Find and Replace)
2. Enter placeholder in "Find what"
3. Enter your value in "Replace with"
4. Click "Replace All"

---

## Step 3: Generate Diagrams from Mermaid

### 3.1 Open Mermaid Live Editor
- Go to: **https://mermaid.live**

### 3.2 Generate Each Diagram

1. Open `Mermaid_Diagrams.md` file
2. Copy the Mermaid code for first diagram (between ```mermaid and ```)
3. Paste into left panel of Mermaid Live Editor
4. The diagram will render on the right
5. Click **Actions** dropdown → **Download PNG**
6. Save with descriptive name (e.g., `Fig_3.1_System_Architecture.png`)
7. Repeat for all 10 diagrams

### Diagram List:
| Figure | Diagram Name | File Name |
|--------|--------------|-----------|
| Fig 3.1 | System Architecture | Fig_3.1_System_Architecture.png |
| Fig 3.2 | Use Case | Fig_3.2_Use_Case.png |
| Fig 3.3 | DFD Level 0 | Fig_3.3_DFD_Level_0.png |
| Fig 3.4 | DFD Level 1 | Fig_3.4_DFD_Level_1.png |
| Fig 4.1 | ER Diagram | Fig_4.1_ER_Diagram.png |
| Fig 4.2 | Component Architecture | Fig_4.2_Component_Architecture.png |
| Fig 4.3 | Redux Flow | Fig_4.3_Redux_Flow.png |
| Fig 4.4 | Theme System Flow | Fig_4.4_Theme_Flow.png |
| Fig 4.5 | Habit Tracking Sequence | Fig_4.5_Habit_Sequence.png |
| Fig 4.6 | Daily Log Sequence | Fig_4.6_DailyLog_Sequence.png |

---

## Step 4: Insert Diagrams in Word

### 4.1 Find Placeholder
1. Press `Ctrl + F` to open Find
2. Search for `[INSERT FIG`
3. Click to go to first occurrence

### 4.2 Insert Image
1. Place cursor at the placeholder text
2. Select and delete the placeholder text `[INSERT FIG X.X - TITLE HERE]`
3. Go to **Insert** tab → **Pictures** → **This Device**
4. Select the corresponding PNG file
5. Image will be inserted

### 4.3 Resize and Center Image
1. Click on the inserted image
2. Go to **Picture Format** tab
3. Set Width to **5-6 inches** (in Size section)
4. Right-click image → **Wrap Text** → **In Line with Text**
5. Select the image and paragraph
6. Go to **Home** tab → Click **Center** alignment

### 4.4 Add Figure Caption
1. Right-click the image
2. Select **Insert Caption**
3. Label: Figure (or Fig)
4. Type the caption text (e.g., "System Architecture Diagram")
5. Click OK
6. The caption will be numbered automatically

Repeat for all 10 diagrams.

---

## Step 5: Generate Table of Contents

1. Go to the Table of Contents page (after acknowledgement)
2. Delete the placeholder text about TOC
3. Click where TOC should appear
4. Go to **References** tab → **Table of Contents** dropdown
5. Choose **Automatic Table 1** or **Automatic Table 2**
6. Word will generate TOC from headings

### If TOC doesn't generate properly:
- Apply proper heading styles (Heading 1, 2, 3) to chapter titles and sections
- Then regenerate TOC

---

## Step 6: Add Page Numbers

1. Go to **Insert** tab
2. Click **Page Number**
3. Select **Bottom of Page** → **Plain Number 2** (centered)
4. For front matter (abstract, acknowledgement, TOC):
   - Different page numbering (roman numerals) may be required
   - Use Section Breaks to separate front matter from main content

### Simple Approach:
- Start page numbering from Chapter 1
- Use "Start at: 1" option

---

## Step 7: Format Verification

### Check Font Formatting:
| Element | Font | Size | Style | Alignment |
|---------|------|------|-------|-----------|
| Chapter Titles | Times New Roman | 25pt | Bold | Center |
| Section Headings (1.1, 1.2) | Times New Roman | 13pt | Bold | Left |
| Body Text | Times New Roman | 13pt | Normal | Justified |
| Table Content | Times New Roman | 12pt | Normal | Left |
| Captions | Times New Roman | 11pt | Normal | Center |

### Check Line Spacing:
- All body text should be **1.5 line spacing**
- Select all body paragraphs → Right-click → Paragraph → Line spacing: 1.5

### Check Margins:
- Top: 1 inch
- Bottom: 1 inch
- Left: 1.25 inches
- Right: 1 inch

---

## Step 8: Final Review Checklist

- [ ] All placeholder text replaced (YOUR NAME, REGISTER NUMBER, GUIDE NAME)
- [ ] Title page complete
- [ ] Bonafide Certificate complete
- [ ] Viva-voce Certificate complete
- [ ] Abstract page complete
- [ ] Acknowledgement complete
- [ ] Table of Contents generated
- [ ] List of Tables complete
- [ ] List of Figures complete
- [ ] List of Abbreviations complete
- [ ] All 10 diagrams inserted and captioned
- [ ] All chapters present (1-6)
- [ ] References complete
- [ ] Appendices present
- [ ] Page numbers added
- [ ] Consistent formatting throughout
- [ ] Spell check completed

---

## Step 9: Export as PDF

1. Go to **File** → **Export**
2. Click **Create PDF/XPS Document**
3. Click **Create PDF/XPS**
4. Choose save location
5. File name: `LifeLog360_MCA_Project_Report.pdf`
6. Click **Publish**

### Alternative Method:
1. Go to **File** → **Save As**
2. Choose location
3. Change "Save as type" to **PDF**
4. Click Save

---

## Document Structure Summary

Your final document should have this structure:

```
1.  Title Page
2.  Bonafide Certificate
3.  Viva-voce Certificate
4.  Abstract (English)
5.  Abstract (Tamil) - Optional
6.  Acknowledgement
7.  Table of Contents
8.  List of Tables
9.  List of Figures
10. List of Abbreviations
11. Chapter 1: Introduction
12. Chapter 2: Literature Review
13. Chapter 3: Proposed System and Methodology
14. Chapter 4: System Implementation
15. Chapter 5: Results and Discussion
16. Chapter 6: Conclusion and Future Work
17. References
18. Appendix A: Source Code
19. Appendix B: Database Schema
20. Appendix C: API Endpoints
```

---

## Troubleshooting

### Problem: Diagrams too large
**Solution:** Select image → Picture Format → Set width to 5 inches

### Problem: Text not justified
**Solution:** Select text → Home tab → Click Justify button (¶ with lines)

### Problem: Line spacing incorrect
**Solution:** Select text → Paragraph settings → Line spacing: 1.5

### Problem: Table of Contents not updating
**Solution:** Right-click TOC → Update Field → Update entire table

### Problem: Font changed after paste
**Solution:** After pasting, click Paste Options → Keep Text Only, then reformat

---

## Quick Reference Card

| Task | Shortcut/Location |
|------|-------------------|
| Find & Replace | Ctrl + H |
| Insert Picture | Insert → Pictures → This Device |
| Center Text | Ctrl + E |
| Justify Text | Ctrl + J |
| Page Break | Ctrl + Enter |
| Save | Ctrl + S |
| Print Preview | Ctrl + P |
| Spell Check | F7 |

---

## Contact for Help

If you face any issues:
1. Check Word formatting guides online
2. Watch YouTube tutorials for specific tasks
3. Consult with classmates who completed documentation

---

**Good luck with your MCA project documentation!** 🎓
