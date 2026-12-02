# DPB20042 Management Information System – Course Platform

A web platform for the course **DPB20042 Management Information System** with
**notes, quizzes, attendance and student access**. Built with plain HTML, CSS and
JavaScript – no installation needed.

## Logins (demo)
| Role | Login |
|------|-------|
| Student | Student ID, e.g. `S001` – `S008` |
| Lecturer | Password `lecturer123` (change `LECTURER_PASSWORD` in `app.js`) |

## Lecturer features
- **Dashboard** – total students, sessions, average attendance, notes, quizzes, average quiz score,
  attendance chart per session, list of students at risk (attendance below 80%), recent quiz attempts
- **Attendance** – create class sessions, mark Present / Late / Absent / Excused, add notes per student,
  "Mark all present", export CSV, and a **4-digit check-in code** that students use to mark themselves present
- **Notes** – add, edit and delete course notes, grouped by chapter, with search and chapter filter
- **Quizzes** – build multiple-choice quizzes, publish/unpublish, view each student's attempts and best score
- **Students** – register students, bulk import (`ID, Name` per line), see each student's attendance % and quiz average

## Student features
- **Home** – my attendance %, quizzes taken, quiz average, low-attendance warning, class check-in, pending quizzes, latest notes
- **Notes** – read notes by chapter, search
- **Quizzes** – take published quizzes, get instant score and see correct answers, retake for a better score
- **My Attendance** – full attendance record with status and lecturer notes

## How to run
Double-click `index.html`, or in IBM Bob's terminal run:

```
python -m http.server 8765
```

then open http://localhost:8765

## Notes
- Data is saved in the browser (localStorage). Each browser/computer has its own copy, so this is a
  prototype – a real deployment would need a server and database (e.g. PHP + MySQL or Firebase).
- Sample notes cover Chapters 1–5 of a typical MIS syllabus; edit them to match your official course outline.

## Files
- `index.html` – page shell
- `style.css` – styling
- `app.js` – all logic (login, dashboard, notes, quiz, attendance, students)
