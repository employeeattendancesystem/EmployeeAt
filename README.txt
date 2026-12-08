Employee Time and Attendance Calculator

Web/PWA source files include index.html, style.css, app.js, supabase-config.js, manifest.json, service-worker.js, and app icons.
Python source: employee_time_attendance_calculator.py (standalone command-line version).

Supabase account setup
1. Create a Supabase project.
2. In Project Settings > API, copy the Project URL and anon/public key into supabase-config.js. Never use the service_role key in a browser app.
3. In Authentication > URL Configuration, add the deployed HTTPS app URL to Site URL and Redirect URLs. For local development, add the local app URL as well.
4. In Authentication > Providers > Email, enable email signups and email confirmations. Configure SMTP in Supabase for production delivery. Supabase's default email service is intended for testing and may restrict recipients.
5. Deploy these files to an HTTPS host. Open the app online once to install/update the PWA cache.

The app supports email/password sign-up, email confirmation, sign-in, password reset, and sign-out. Authentication is handled by Supabase. Attendance records remain in browser local storage, separated by signed-in user on each device; they are not synchronized to Supabase and do not follow the account to another device.

Calculation: subtract unpaid break time from the shift. If end time is earlier than start time, treat the end as the next day. Hours up to the chosen regular-hours limit are regular; any remaining hours are overtime. The default limit is 8 hours and can be changed in the app.
