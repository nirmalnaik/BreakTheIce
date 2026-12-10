-- OPTIONAL presentation fixtures. Run separately AFTER the migration.
-- These are clearly labelled fictional events. No fake auth users are created.
-- Re-running is safe; dates are relative to the first time this seed is applied.
insert into public.events (id, title, description, location, starts_at, category, cover_style, duration_minutes)
values
('b7100000-0000-4000-8000-000000000001', '[Demo] The builders’ social', 'DEMO EVENT — A relaxed evening for people making things. Swap ideas, share a work in progress, and meet your next collaborator. Fictional event for the hackathon presentation.', 'Toronto · The Well', now() + interval '7 days', 'Tech & startups', 'coral', 120),
('b7100000-0000-4000-8000-000000000002', '[Demo] Good people, great design', 'DEMO EVENT — A gathering for designers and curious creatives. Bring a story, a question, or just yourself. Fictional event for the hackathon presentation.', 'Toronto · West Queen West', now() + interval '10 days', 'Design & creative', 'lilac', 90),
('b7100000-0000-4000-8000-000000000003', '[Demo] Coffee & new connections', 'DEMO EVENT — Start your morning with a coffee and a conversation. A low-pressure meetup for professionals from every field. Fictional event for the hackathon presentation.', 'Toronto · Pilot Coffee', now() + interval '14 days', 'Community', 'sage', 90)
on conflict (id) do nothing;
