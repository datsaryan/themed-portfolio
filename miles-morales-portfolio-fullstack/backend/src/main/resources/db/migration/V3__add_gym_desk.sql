-- Adds MISSION 05: Gym Desk. Mirrors the static entry in frontend/src/data/resumeData.ts
-- (once the API responds, the frontend shows the DB's missions, so both must match).

INSERT INTO projects (id, mission_number, title, subtitle, dates, sector, summary, github_url, live_url, accent_color, display_order) VALUES
    ('gym-desk', 'MISSION 05', 'Gym Desk', 'Gym Management & Member Retention Web App', 'Nov 2026', 'SMALL BUSINESS OPERATIONS',
     $$Mobile-friendly web app that replaces a gym owner's paper register: members, plan renewals, dues, WhatsApp reminders, and one-tap daily check-ins.$$,
     'https://github.com/datsaryan/GYM-Desk', NULL, '#ff7a1a', 5);

INSERT INTO project_tech_stack (project_id, list_index, tech) VALUES
    ('gym-desk', 0, 'Node.js'), ('gym-desk', 1, 'Express'), ('gym-desk', 2, 'PostgreSQL'),
    ('gym-desk', 3, 'JavaScript'), ('gym-desk', 4, 'JWT'), ('gym-desk', 5, 'bcrypt'),
    ('gym-desk', 6, 'Docker'), ('gym-desk', 7, 'PWA');

INSERT INTO project_bullets (project_id, list_index, bullet) VALUES
    ('gym-desk', 0, $$Built a multi-tenant gym management app on Node.js, Express, and PostgreSQL with 15+ REST endpoints, JWT login, bcrypt-hashed passwords, rate-limited auth, and per-gym data isolation via gym_id so one deployment can serve several gyms.$$),
    ('gym-desk', 1, $$Implemented membership logic server-side: plan expiry, renewals, pending dues, and payment history computed on calendar dates in the gym's timezone, plus a one-tap daily check-in (one per member per day, undoable) and an overview of active/expiring/expired members, monthly revenue, busiest hours, and members who have gone quiet.$$),
    ('gym-desk', 2, $$Shipped a build-step-free vanilla JavaScript frontend as an installable PWA for phones, with WhatsApp click-to-chat renewal and dues reminders, JSON backup export, and 15 integration tests covering renewals, dues, settings, and isolation between gyms.$$);

INSERT INTO project_metrics (project_id, list_index, metric) VALUES
    ('gym-desk', 0, '15+ REST Endpoints'), ('gym-desk', 1, '15 Integration Tests'),
    ('gym-desk', 2, 'Multi-Tenant (gym_id)'), ('gym-desk', 3, 'Installable PWA');
