DO $$ BEGIN
 CREATE TYPE "public"."newsletter_status" AS ENUM('ACTIVE', 'UNSUBSCRIBED');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "newsletter_subscribers" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"status" "newsletter_status" DEFAULT 'ACTIVE' NOT NULL,
	"locale" text,
	"session_id" text,
	"ip_hash" text,
	"user_agent" text,
	"subscribed_at" timestamp DEFAULT now() NOT NULL,
	"unsubscribed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "newsletter_subscribers_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "newsletter_subscribers_status_created_idx" ON "newsletter_subscribers" USING btree ("status","created_at");