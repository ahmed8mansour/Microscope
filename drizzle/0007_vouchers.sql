CREATE TABLE "vouchers" (
	"code" text PRIMARY KEY NOT NULL,
	"source_order_id" uuid NOT NULL,
	"amount" integer NOT NULL,
	"target_quantity" integer NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"held_order_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vouchers_amount_check" CHECK ("vouchers"."amount" > 0)
);
--> statement-breakpoint
ALTER TABLE "vouchers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "vouchers" ADD CONSTRAINT "vouchers_source_order_id_orders_id_fk" FOREIGN KEY ("source_order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vouchers" ADD CONSTRAINT "vouchers_held_order_id_orders_id_fk" FOREIGN KEY ("held_order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "vouchers_source_order_uidx" ON "vouchers" USING btree ("source_order_id");