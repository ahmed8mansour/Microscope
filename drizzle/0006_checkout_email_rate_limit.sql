CREATE TABLE "checkout_rate_limits" (
	"ip" text PRIMARY KEY NOT NULL,
	"attempt_count" integer DEFAULT 0 NOT NULL,
	"window_start" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "checkout_rate_limits_count_check" CHECK ("checkout_rate_limits"."attempt_count" >= 0)
);
--> statement-breakpoint
ALTER TABLE "checkout_rate_limits" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "confirmation_sent_at" timestamp with time zone;
--> statement-breakpoint
-- Orders paid before this feature must not receive a late confirmation email.
UPDATE "orders" SET "confirmation_sent_at" = "paid_at" WHERE "paid_at" IS NOT NULL;
