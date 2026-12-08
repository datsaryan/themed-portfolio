-- Adds the Calorie Tracker feature and live link to MISSION 05: Gym Desk.
-- Mirrors the static entry in frontend/src/data/resumeData.ts.
-- (V3 is already applied, so it must not be edited; changes go in a new migration.)

UPDATE projects
SET live_url = 'https://gym-desk-uvnc.onrender.com',
    summary = $$Mobile-friendly web app that replaces a gym owner's paper register: members, plan renewals, dues, WhatsApp reminders, and one-tap daily check-ins, plus an AI Calorie Tracker where members photograph a meal for a calorie and macro estimate.$$
WHERE id = 'gym-desk';

INSERT INTO project_tech_stack (project_id, list_index, tech) VALUES
    ('gym-desk', 8, 'Gemini AI');

INSERT INTO project_bullets (project_id, list_index, bullet) VALUES
    ('gym-desk', 3, $$Added an AI Calorie Tracker: members open a personal link, photograph a meal, and get an estimate of calories, protein, carbs, and fat per food from Google Gemini's vision API. They can remove items or adjust portions before saving, and trainers review each meal and comment, with per-member daily scan limits, automatic cleanup of old photos, and gym-scoped access.$$);
