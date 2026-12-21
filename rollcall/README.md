# Rollcall
Download **index.html** with GitHub’s Download raw file button and open it in a browser. No server or account required. Keep the file in the same location, since browser storage for local files varies by browser.

Enter attended and held counts per course, then log each new class with Present or Absent. For example, 14 out of 20 at a 75% target requires four consecutive attended classes to reach 18 out of 24. Undo reverses the last change until reload.

## Development
The browser interprets the embedded copy of attendance.rt using a limited unsigned arithmetic interpreter adapted from FrameStep. The Rattle functions calculate the smallest recovery streak and largest safe absence count. Contracts run on each call. Native compilation and formal verification have not been performed.

After editing attendance.rt, copy it into the core script block in index.html and run `node test.cjs`. Tests check source synchronization, integer boundaries, minimality and maximality across 49,104 cases, plus a simulated UI and storage flow.
