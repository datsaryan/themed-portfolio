-- Adds the Gym Desk project (mirrors frontend/src/data/resumeData.ts).

INSERT INTO projects (id, mission_number, title, subtitle, dates, sector, summary, github_url, live_url, accent_color, display_order) VALUES
    ('gym-desk', 'MISSION 05', 'Gym Desk', 'Membership, Renewals & Check-In Desk', '2026', 'SMALL BUSINESS OPERATIONS',
     $$Multi-tenant web app that replaces a local gym's paper register with member tracking, renewals, dues, WhatsApp reminders and daily check-in.$$,
     'https://github.com/datsaryan/GYM-Desk', NULL, '#22c55e', 5);

INSERT INTO project_tech_stack (project_id, list_index, tech) VALUES
    ('gym-desk', 0, 'Node.js'), ('gym-desk', 1, 'Express'), ('gym-desk', 2, 'PostgreSQL'),
    ('gym-desk', 3, 'JWT'), ('gym-desk', 4, 'JavaScript'), ('gym-desk', 5, 'PWA'), ('gym-desk', 6, 'Docker');

INSERT INTO project_bullets (project_id, list_index, bullet) VALUES
    ('gym-desk', 0, $$Built a gym management app on Node.js, Express and PostgreSQL to replace a paper register for a local gym, covering members, plan renewals, pending dues and full per-member payment history, with each gym's data isolated by gym_id so one deployment can serve several gyms.$$),
    ('gym-desk', 1, $$Added a Today dashboard of renewals and dues with one-tap WhatsApp click-to-chat reminders, a once-per-day member check-in that can be undone, and an overview of active/expiring/expired members, monthly collections, busiest hours and members who have gone quiet.$$),
    ('gym-desk', 2, $$Shipped an installable, phone-friendly PWA with a plain JavaScript frontend, JWT login with bcrypt password hashing, Helmet and rate limiting, JSON backup export, and API integration tests covering renewals, dues and isolation between gyms.$$);

INSERT INTO project_metrics (project_id, list_index, metric) VALUES
    ('gym-desk', 0, 'Multi-Tenant by gym_id'), ('gym-desk', 1, 'Installable PWA'),
    ('gym-desk', 2, 'WhatsApp Reminders'), ('gym-desk', 3, 'JWT + bcrypt Auth');
