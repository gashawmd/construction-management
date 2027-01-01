-- BR-42: the initial shortage window is 14 days.
UPDATE "settings" SET "value" = '14' WHERE "key" = 'shortage.windowDays' AND "value" = '7';
