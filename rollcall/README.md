# Rollcall

[Open Rollcall](https://rollcall-lb.vercel.app/) · [Review the seven Semester 6 subjects](https://rollcall-lb.vercel.app/#sem6)

Save the preset or import a syllabus, then review your weekly timetable and semester dates. Check scanned rows before saving. Schedule changes replace classes from the chosen start date onward. Enter prior totals only for classes outside the calendar.

Lectures count as held after their end time in India, including when reopening the app. Mark each session Present, Absent or Cancelled on the calendar. Unmarked sessions count as held. Records stay in the current browser.

## Run and test

Serve this directory with `python -m http.server 8000` and open http://localhost:8000. Keep index.html, scan.js and app.js together. PDF and image imports load PDF.js and Tesseract.js over the internet.

Run `node test.cjs` from this directory with Node 22 or newer. Tests cover attendance arithmetic, import parsing, scheduling, status changes, existing totals and preset deduplication using a simulated UI. They do not run OCR or a real browser.

The page interprets the embedded copy of attendance.rt with a limited JavaScript interpreter adapted from FrameStep. Update both copies together. Contracts are checked at runtime without native compilation or formal proof.
