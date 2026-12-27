CREATE TABLE `withdrawals` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`account_id` text NOT NULL,
	`amount` real NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`reviewed_by` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_withdrawals_account_created` ON `withdrawals` (`account_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_withdrawals_status_updated` ON `withdrawals` (`status`,`updated_at`);--> statement-breakpoint
PRAGMA optimize;
