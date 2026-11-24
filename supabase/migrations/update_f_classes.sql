-- ==============================================================================
-- WAFY ORBIT: CLASS REORGANIZATION MIGRATION
-- F1: 8th Standard, F2: 9th Standard, F3: 10th Standard
-- Migrates existing students: F2 -> F1 and F3 -> F2
-- ==============================================================================

UPDATE public.students
SET class_name = CASE
    WHEN UPPER(TRIM(class_name)) = 'F2' THEN 'F1'
    WHEN UPPER(TRIM(class_name)) = 'F3' THEN 'F2'
    ELSE class_name
END,
updated_at = timezone('utc'::text, now())
WHERE UPPER(TRIM(class_name)) IN ('F2', 'F3');
