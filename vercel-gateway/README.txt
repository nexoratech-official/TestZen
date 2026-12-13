TestZen gateway for Vercel
1. Edit config.js (CAMPUS_URL and, if you use public mode, PUBLIC_URL).
2. Deploy this folder to Vercel (vercel deploy, or import the folder in vercel.com). Give students the Vercel link, or Vercel-link + /e/<examId>.
3. The students tap one button and are sent to the real TestZen server. Add ?go=campus or ?go=public to skip the buttons.
Note: Vercel cannot run TestZen itself (it needs a long-running server, local files and code grading) - this page is only the front door.
The page also shows "Admin login" and "Faculty login" buttons (they open /admin.html and /faculty on the server you chose).
Admin login from the internet must first be switched on in the TestZen admin dashboard (see DEPLOY.txt).
