CREATE TABLE "email_contacts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"marketing_opt_in_at" timestamp with time zone,
	"unsubscribed_at" timestamp with time zone,
	"checkout_at" timestamp with time zone,
	"quantity" integer DEFAULT 1 NOT NULL,
	"reminder_count" integer DEFAULT 0 NOT NULL,
	"last_reminder_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "email_contacts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "fulfilled_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "shipped_email_sent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "followup_email_sent_at" timestamp with time zone;--> statement-breakpoint
CREATE UNIQUE INDEX "email_contacts_email_uidx" ON "email_contacts" USING btree ("email");