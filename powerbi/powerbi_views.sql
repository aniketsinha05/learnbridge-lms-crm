-- Power BI views. No names or emails are exposed.
USE learnbridge;

CREATE OR REPLACE VIEW v_leads AS
SELECT lead_id, COALESCE(lead_source, 'Unknown') AS lead_source,
       status, converted, city, occupation
FROM leads;

CREATE OR REPLACE VIEW v_courses AS
SELECT course_id, code_module, code_presentation,
       CONCAT(code_module, ' ', code_presentation) AS course
FROM courses;

CREATE OR REPLACE VIEW v_enrolments AS
SELECT enrolment_id, user_id, course_id, final_result, region, age_band,
       CASE WHEN final_result IN ('Pass', 'Distinction') THEN 1 ELSE 0 END AS completed,
       CASE WHEN final_result = 'Withdrawn' THEN 1 ELSE 0 END AS withdrawn
FROM enrolments;

CREATE OR REPLACE VIEW v_scores AS
SELECT a.course_id, r.assessment_id, r.user_id, r.score
FROM assessment_results r
JOIN assessments a ON a.assessment_id = r.assessment_id;

-- Check figures: compare these with the dashboard cards
SELECT COUNT(*) AS leads, SUM(converted) AS converted,
       ROUND(100 * AVG(converted), 1) AS conversion_pct FROM v_leads;
SELECT COUNT(*) AS enrolments,
       ROUND(100 * AVG(completed), 1) AS completion_pct,
       ROUND(100 * AVG(withdrawn), 1) AS withdrawal_pct FROM v_enrolments;
SELECT ROUND(AVG(score), 2) AS average_score FROM v_scores;