-- Add categories table for required category management
CREATE TABLE IF NOT EXISTS "categories" (
  "id" serial PRIMARY KEY NOT NULL,
  "name" varchar(100) NOT NULL UNIQUE,
  "description" text,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

-- Add audit_logs table for tracking admin actions
CREATE TABLE IF NOT EXISTS "audit_logs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "action" varchar(100) NOT NULL,
  "actor_id" uuid NOT NULL,
  "target_type" varchar(50) NOT NULL,
  "target_id" varchar(100) NOT NULL,
  "data" jsonb,
  "ip_address" varchar(45),
  "user_agent" text,
  "created_at" timestamp DEFAULT now() NOT NULL
);

-- Add ai_logs table for AI request/response tracking
CREATE TABLE IF NOT EXISTS "ai_logs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "complaint_id" uuid,
  "request_type" varchar(50) NOT NULL,
  "request_payload" jsonb NOT NULL,
  "response_payload" jsonb,
  "status" varchar(20) DEFAULT 'success' NOT NULL,
  "error_message" text,
  "processing_time_ms" integer,
  "created_at" timestamp DEFAULT now() NOT NULL
);

-- Update complaints table to use category_id instead of enum
ALTER TABLE "complaints" ADD COLUMN "category_id" integer;

-- Insert default categories
INSERT INTO "categories" ("name", "description") VALUES
  ('Cleanliness', 'Issues related to coach cleanliness, toilets, and hygiene'),
  ('Food Quality', 'Problems with food quality, hygiene, and catering services'),
  ('Staff Behavior', 'Complaints about staff conduct and behavior'),
  ('Security', 'Safety concerns, theft, harassment issues'),
  ('Facilities', 'Problems with AC, lights, charging points, water, etc.'),
  ('Delays', 'Train delays, cancellations, and schedule issues'),
  ('Technical Issues', 'App problems, booking system issues, website problems'),
  ('Booking', 'Reservation problems and ticket-related issues'),
  ('Refund', 'Refund requests and cancellation issues'),
  ('Other', 'Issues that don\'t fit into other categories')
ON CONFLICT (name) DO NOTHING;

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS "idx_complaints_user_id" ON "complaints" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_complaints_status" ON "complaints" ("status");
CREATE INDEX IF NOT EXISTS "idx_complaints_category_id" ON "complaints" ("category_id");
CREATE INDEX IF NOT EXISTS "idx_complaints_created_at" ON "complaints" ("created_at");
CREATE INDEX IF NOT EXISTS "idx_complaints_assigned_user" ON "complaints" ("assigned_user_id");
CREATE INDEX IF NOT EXISTS "idx_audit_logs_actor" ON "audit_logs" ("actor_id");
CREATE INDEX IF NOT EXISTS "idx_ai_logs_complaint" ON "ai_logs" ("complaint_id");

-- Add foreign key constraint for category_id
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_category_id_fk" 
FOREIGN KEY ("category_id") REFERENCES "categories"("id");

-- Add foreign key constraints for audit_logs
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_fk" 
FOREIGN KEY ("actor_id") REFERENCES "users"("id");

-- Add foreign key constraint for ai_logs
ALTER TABLE "ai_logs" ADD CONSTRAINT "ai_logs_complaint_id_fk" 
FOREIGN KEY ("complaint_id") REFERENCES "complaints"("id");