CREATE TABLE `transactions` (
	`id` text(26) PRIMARY KEY NOT NULL UNIQUE,
	`message_id` text(16) NOT NULL UNIQUE,
	`amount` integer NOT NULL,
	`received_at` integer NOT NULL
);
