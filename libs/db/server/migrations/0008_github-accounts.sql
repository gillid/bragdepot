CREATE TABLE "github_accounts" (
	"id_hash" "bytea" PRIMARY KEY NOT NULL,
	"week_start" timestamp with time zone NOT NULL,
	"weekly_pushes" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
