CREATE TABLE `transaction` (
	`ulid` string(26) PRIMARY KEY,
	`thread_id` string(16) UNIQUE,
	`amount` integer,
	`date` text
);
