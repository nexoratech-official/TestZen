TestZen - AI-Powered Online Examination & Proctoring
Smarter Tests. Secure Exams. Better Results.

FIRST TIME / AFTER THIS UPDATE (needs internet once):
  npm install
START:
  npm start            (admin password: set ADMIN_PASS=yourpass, default admin123)

Admin   : http://localhost:3000/admin.html
Faculty : http://<PC-IP>:3000/faculty   (admin creates faculty logins in the Faculty tab)
Students: use the https link shown next to each exam (phone cameras need https).
          First time the browser warns about the certificate: Advanced > Proceed.
Windows : run allow-firewall.bat once as Administrator (opens ports 3000 and 3443).
Moving from the old folder: copy data.json and the photos folder into this folder.

CREATING TESTS (Admin or Faculty dashboard > Create new test)
  Quiz test        -> quiz dashboard: upload/add MCQ questions
  Coding test      -> coding dashboard: upload/add coding questions (sample: /sample-coding.json)
  Quiz + Coding    -> both dashboards in one test
  "Show each student N of M": e.g. upload 10, show 5 - random, different for every student.
  Question order (and MCQ options) are shuffled for every student.
LIVE VIEW: Exams table > Live view = student cameras, 10 per page (snapshots every ~2-3 s).

NEW: Create page has the "Create exam & get link" button at the top; the link appears at the top of the exam list.
     Quiz + Coding tests: students get Section 1 (Quiz) and Section 2 (Coding) in a left panel (hides after choosing; tap the Sections button to switch).
     Delete: close an exam, then Delete (faculty: own exams, admin: any). Admin sees "Created by" and can filter by faculty.

ONE LINK FOR ALL STUDENTS: the dashboard shows it at the top. Students open it, see the TestZen logo,
paste the exam CODE (or exam link) and then fill their details. Every exam has its own 6-letter code.
LAUNCHERS: see the Launchers folder (README inside) and START-TestZen-Admin.bat.

EXAM SETTINGS (Details tab when creating an exam)
  Student details : choose which fields students fill (name, roll, section, admission, email, phone, class, department + your own fields).
                    "unique" fields block a second attempt.
  Camera          : ON compulsory (photo at start) / optional / OFF.
  Warnings        : auto-submit after N warnings, or unlimited. Every warning shows a popup to the student.
  Camera alerts   : mobile phone = popup warning (counts); another person in view = red snapshot only.

QUESTIONS: in both the Quiz and the Coding tab choose  [Upload questions]  or  [Create questions here].
           You can mix both - created and uploaded questions appear in the same list.

NEW - LIVE MONITORING, RESTART PERMISSION, LIVE MESSAGES, SAVE-LIVE-VIEW
  Who monitors (admin only): Exams table > Monitors. Tick the faculty, set "students at a time" for each (e.g. 10 or 20),
    and give each one permissions: send messages/warnings, allow restart, save live view. Can be changed any time, also while the exam runs.
    Students are shared out automatically as they start; a place frees up when a student submits. Admin always sees everyone.
    Faculty see only their own students (and the exam appears under "Assigned to you for live monitoring").
    If no monitor is set, the exam's creator can watch all students (can message and save, but cannot allow restart).
  Live messages: Live view > Message. The text pops up on that student's screen. You can also count it as an official warning.
  Restart permission: if a student's browser closed or they submitted by mistake, Live view > Allow restart (needs the permission).
    Answers are auto-saved on the server every few seconds. The student opens the exam link again (same browser: Continue; other device: fill the
    same details) and continues with their saved answers, then submits. Keep the exam OPEN. If a student never returns, the saved answers
    are submitted automatically 90 s after the time ends.
  Saving live view: live pictures are NOT saved by default. Faculty: Save now, or Save for N min (about 1 picture / 10 s, student sees SAVING).
    Student: the camera button on their small preview saves one picture. Saved pictures appear in Results > camera evidence.

NEW - COLLEGE NETWORK vs PUBLIC, AND VERCEL
  Admin dashboard > "Who can open the exams?": College network only (default) or Public (any network). You can switch any time.
  College network only: only this PC and devices on the same Wi-Fi/LAN can open TestZen; anyone else sees a "college network only" page.
  Public: run START-public-tunnel.bat (needs free cloudflared), paste its https address into "Public link", choose Public, Save.
  Admin login is always allowed only from the college network / this PC (set ADMIN_REMOTE=1 to change). Faculty follow the mode.
  Vercel: deploy the folder vercel-gateway (see its README.txt). It is only the front door - TestZen itself keeps running on the college PC.

NEW - SAVE CAMERA IMAGES (replaces the old Recording on/off button)
  Live preview always works during the exam, whether or not images are saved. By default NOTHING is saved.
  Exams > "Save camera images" > Choose (admin or the exam's creator): tick any of
    - photo when the student presses Start
    - photo when the camera detects something (phone, extra person, sudden movement)
    - photo at regular times: every N minutes, from minute X to minute Y of the exam
  The student sees on the start screen what will be saved. Per student, Live view also has Save now / Save for N min.
  Note: the AI camera detection (phone etc.) and its warnings now keep working even when saving is off.

NEW - LIVE CONTROLS (v3)
  Live view tile: Message, Pause exam / Resume exam (student's screen locks and their time stops), Warnings (forgive last / reset), Save now, Save for N min, Allow restart.
  Results page: students who did not open the camera are flagged "Camera not opened"; you can Warn / Message and Pause / Resume them from there.
  Exam card > Settings: change title, duration, warning limit, camera mode, AI warning and add extra time WHILE the exam is live (warning limit, AI warning and extra time reach students already writing).
  Exam card > Assign monitoring: admin AND the faculty who created the exam can choose monitor faculty, students per faculty and permissions
    (messages, change warnings, pause/resume, allow restart, save live view). The creator and admin always keep every permission; monitors never get more.
    Faculty who are assigned as monitors see an "Assigned to you for live monitoring" box at the top of their dashboard.
  Answers / Results: "Answers" first shows the marks and answers on screen; use Download CSV there if you need the file.
  Student screen: the small camera preview can be dragged anywhere (position is remembered).

NEW (v4) - LAUNCHER, LANGUAGES, LOW INTERNET
  START-TestZen-Admin.bat now opens the LAUNCHER DASHBOARD (http://localhost:3000/launcher): Admin / Faculty / Student buttons, links to copy,
  language check, AI-cache status and ready-made launchers to download (the server address is already inside - hand the file to faculty / students).
  Camera: choose Compulsory / Optional / Off when creating an exam. "Compulsory" only needs the camera ON - nothing is saved by default.
  Optional saving (create form or "Save camera images"): photo at start, on camera alert, or every N minutes.
  Coding languages students can choose: Python, Java, C, C++, JavaScript (input/output tests), SQL, MongoDB, HTML and CSS (live preview).
    JavaScript, SQL, MongoDB, HTML, CSS are built in. Python, Java (JDK) and C/C++ (GCC) need to exist on the SERVER PC: run SETUP-compilers.bat once
    (internet needed once), or copy portable versions into the "compilers" folder next to server.js. The launcher / admin dashboard show what is ready;
    languages that are not installed are hidden from students.
  Less internet: pages and data are compressed; only changed answers are sent; the AI camera files are downloaded ONCE by the server PC into
    "vendor-cache" and given to students over the college network (press "Cache AI files now" in the launcher while the PC has internet).
  Disconnects: answers are saved on the student's device at every change and synced automatically. Reloading the page keeps everything; if the page
    cannot reach the server it still opens on trusted https/localhost (service worker). Submitting while offline is queued and sent automatically when the connection returns.
    The exam clock uses the server's time. Warnings are queued too. (Running code needs the server, so "Run" waits until the connection is back.)

NEW (v5) - FACULTY DEPARTMENT AND MCQ SECTIONS
  Faculty tab: a Department is entered when creating a faculty login (suggestions from existing departments) and can be edited later (Edit button).
    Exam cards show "By <faculty> - <department>", and admin can filter exams by faculty and by department.
  MCQ sections (subjects): in the Quiz tab, add sections such as Physics, Chemistry, Maths. Each MCQ is placed in a section (drop-down on the question).
    - Uploads: a file column "section" (or "subject") is read automatically and sections are created from it; otherwise the questions go to the
      section chosen under "New questions & uploads go to".
    - Per section you can set "show each student N random ones" (empty = all).
    - Navigation (your choice per exam): students switch freely between sections, OR must finish one section before the next (they cannot go back).
    - Students see the sections in the side panel; the section name is shown on every question.
    - Results and the answers CSV show marks per section.
    Exams without sections work exactly as before.

NEW (v6) - HOSTING, ADMIN FROM THE INTERNET, LOGIN SAFETY
  Read DEPLOY.txt (Option A: college PC + Vercel front door + tunnel; Option B: real cloud server with the included Dockerfile).
  Admin dashboard > "Who can open the exams?" has a new switch: "Allow Admin login from the internet". It is refused until you set a strong
  admin password: create admin-password.txt (next to server.js) containing the password (just the password, or a line like  ADMIN_PASS="YourPassword" ) and restart. (ADMIN_PASS as an environment variable also works.)
  Too many wrong passwords (8) block that visitor for 10 minutes (admin and faculty logins).
  The Vercel page now has "Admin login" and "Faculty login" buttons next to the student buttons.
  Cloud settings: DATA_DIR keeps data/photos on a persistent disk; ACCESS=public and ADMIN_REMOTE=1 are set by the Dockerfile.
