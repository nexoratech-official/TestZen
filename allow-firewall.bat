@echo off
REM Run once as Administrator (right-click > Run as administrator). Lets students/faculty on the same network reach TestZen.
netsh advfirewall firewall add rule name="TestZen 3000" dir=in action=allow protocol=TCP localport=3000
netsh advfirewall firewall add rule name="TestZen 3443 HTTPS" dir=in action=allow protocol=TCP localport=3443
echo Done. Students can now open the exam link.
pause
