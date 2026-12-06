CREATE TYPE "public"."blocked_reason" AS ENUM('VERIFIED', 'SOLANA_TARGET_REQUIRED', 'INSUFFICIENT_DATA', 'INSUFFICIENT_QUOTE_AMOUNT', 'STALE', 'STALE_CACHE', 'LOW_LIQUIDITY', 'WIDE_SPREAD', 'STRUCTURAL_BREAK', 'CORPORATE_ACTION_PENDING', 'UNIT_UNVERIFIED', 'NO_ROUTE', 'CROSS_CHECK_FAILED', 'RATE_LIMITED', 'UPSTREAM_UNAVAILABLE', 'SCHEMA_DRIFT', 'COINGECKO_REQUIRED', 'NO_CLAIM', 'CYCLE_BUDGET_REACHED');--> statement-breakpoint
CREATE TYPE "public"."cache_status" AS ENUM('LIVE', 'CACHED', 'STALE_CACHE');--> statement-breakpoint
CREATE TYPE "public"."claim_sign" AS ENUM('positive', 'negative');--> statement-breakpoint
CREATE TYPE "public"."evidence_grade" AS ENUM('A', 'B');--> statement-breakpoint
CREATE TYPE "public"."status" AS ENUM('VERIFIED', 'SOLANA_TARGET_REQUIRED', 'INSUFFICIENT_DATA', 'INSUFFICIENT_QUOTE_AMOUNT', 'STALE', 'STALE_CACHE', 'LOW_LIQUIDITY', 'WIDE_SPREAD', 'STRUCTURAL_BREAK', 'CORPORATE_ACTION_PENDING', 'UNIT_UNVERIFIED', 'NO_ROUTE', 'CROSS_CHECK_FAILED', 'RATE_LIMITED', 'UPSTREAM_UNAVAILABLE', 'SCHEMA_DRIFT', 'COINGECKO_REQUIRED', 'NO_CLAIM');--> statement-breakpoint
CREATE TYPE "public"."watchlist_row_status" AS ENUM('monitoring', 'no-claim', 'claim-detected', 'blocked');--> statement-breakpoint
CREATE TABLE "audit_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor" text NOT NULL,
	"action" text NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" text NOT NULL,
	"at" text NOT NULL,
	"before_hash" text,
	"after_hash" text
);
--> statement-breakpoint
CREATE TABLE "canonical_rwas" (
	"id" text PRIMARY KEY NOT NULL,
	"symbol" text NOT NULL,
	"name" text NOT NULL,
	"asset_type" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "claim_editions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"claim_id" text NOT NULL,
	"publication_id" text NOT NULL,
	"edition_id" text NOT NULL,
	"evidence_bundle_hash" text NOT NULL,
	"canonical_url" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "claims" (
	"claim_id" text PRIMARY KEY NOT NULL,
	"canonical_id" text NOT NULL,
	"issuer_id" text NOT NULL,
	"formula_version" text NOT NULL,
	"cohort_hash" text NOT NULL,
	"base_hour" integer NOT NULL,
	"as_of" text NOT NULL,
	"completed_at" text NOT NULL,
	"sign" "claim_sign" NOT NULL,
	"current_divergence" double precision NOT NULL,
	"median_divergence" double precision NOT NULL,
	"mad" double precision NOT NULL,
	"robust_score" double precision NOT NULL,
	"persistence_count" integer NOT NULL,
	"evidence_grade" "evidence_grade" NOT NULL,
	"status" "status" NOT NULL,
	"counterarguments" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cohorts" (
	"cohort_hash" text PRIMARY KEY NOT NULL,
	"canonical_id" text NOT NULL,
	"issuer_token_ids" jsonb NOT NULL,
	"base_hour" integer NOT NULL,
	"formula_version" text NOT NULL,
	"created_at" text NOT NULL,
	"complete_bucket_count" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "corporate_action_checks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"issuer_id" text NOT NULL,
	"current_multiplier" double precision,
	"pending_multiplier" double precision,
	"activation_date_time" text,
	"source_url" text NOT NULL,
	"fetched_at" text NOT NULL,
	"status" text NOT NULL,
	"notes" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "editions" (
	"week_start" text PRIMARY KEY NOT NULL,
	"week_end" text NOT NULL,
	"claim" jsonb,
	"rejection" jsonb,
	"selected_from" jsonb NOT NULL,
	"reviewed_by" text,
	"reviewed_at" text,
	"published_at" text,
	"body_markdown" text NOT NULL,
	"canonical_url" text
);
--> statement-breakpoint
CREATE TABLE "evidence_bundles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"claim_id" text NOT NULL,
	"bundle_json" jsonb NOT NULL,
	"bundle_hash" text NOT NULL,
	"previous_bundle_hash" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "issuer_tokens" (
	"coin_id" text PRIMARY KEY NOT NULL,
	"issuer_id" text NOT NULL,
	"networks" jsonb NOT NULL,
	"decimals" integer NOT NULL,
	"price_unit_status" text NOT NULL,
	"gt_verified" boolean NOT NULL
);
--> statement-breakpoint
CREATE TABLE "issuers" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"terms_url" text NOT NULL,
	"terms_reviewed_at" text,
	"terms_review_status" text NOT NULL,
	"reviewer" text NOT NULL,
	"brand_color" text,
	"dark_brand_color" text
);
--> statement-breakpoint
CREATE TABLE "mint_checks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mint" text NOT NULL,
	"owner_program" text,
	"decimals" integer,
	"supply_raw" text,
	"supply_ui" double precision,
	"rpc_slot" bigint NOT NULL,
	"rpc_url_label" text NOT NULL,
	"fetched_at" text NOT NULL,
	"status" "status" NOT NULL
);
--> statement-breakpoint
CREATE TABLE "originality_scores" (
	"claim_id" text PRIMARY KEY NOT NULL,
	"answers" jsonb NOT NULL,
	"total" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "path_points" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cohort_hash" text NOT NULL,
	"snapshot_at" text NOT NULL,
	"issuer_id" text NOT NULL,
	"bucket_ms" bigint NOT NULL,
	"cumulative_return" double precision NOT NULL,
	"peer_median_return" double precision NOT NULL,
	"divergence" double precision NOT NULL
);
--> statement-breakpoint
CREATE TABLE "price_points" (
	"coin_id" text NOT NULL,
	"bucket_ms" bigint NOT NULL,
	"price_usd" double precision NOT NULL,
	"source_hash" text NOT NULL,
	CONSTRAINT "price_points_coin_id_bucket_ms_pk" PRIMARY KEY("coin_id","bucket_ms")
);
--> statement-breakpoint
CREATE TABLE "provider_cache" (
	"key" text PRIMARY KEY NOT NULL,
	"payload" jsonb NOT NULL,
	"fetched_at" text NOT NULL,
	"as_of" text NOT NULL,
	"cache_status" "cache_status" NOT NULL,
	"response_hash" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "publications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"claim_id" text NOT NULL,
	"version" integer NOT NULL,
	"created_at" text NOT NULL,
	"created_by" text NOT NULL,
	"review_status" text NOT NULL,
	"canonical_html" text NOT NULL,
	"evidence_bundle_hash" text NOT NULL,
	"embed_kind" text NOT NULL,
	CONSTRAINT "publications_claim_version_key" UNIQUE("claim_id","version")
);
--> statement-breakpoint
CREATE TABLE "quote_checks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"input_mint" text NOT NULL,
	"output_mint" text NOT NULL,
	"in_amount" text NOT NULL,
	"out_usd_value" double precision NOT NULL,
	"price_impact" double precision,
	"fee_bps" integer,
	"route_plan_summary" text NOT NULL,
	"quote_fetched_at" text NOT NULL,
	"tolerance" double precision NOT NULL,
	"difference" double precision NOT NULL,
	"status" "status" NOT NULL
);
--> statement-breakpoint
CREATE TABLE "singleflight_leases" (
	"key" text PRIMARY KEY NOT NULL,
	"holder" uuid NOT NULL,
	"expires_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "source_calls" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"provider" text NOT NULL,
	"endpoint" text NOT NULL,
	"sanitized_params" jsonb NOT NULL,
	"request_id" text NOT NULL,
	"fetched_at" text NOT NULL,
	"http_status" integer NOT NULL,
	"response_hash" text NOT NULL,
	"cache_status" "cache_status" NOT NULL,
	"rate_headers" jsonb,
	"claim_id" text
);
--> statement-breakpoint
CREATE TABLE "usage_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cycle_id" text NOT NULL,
	"rwa_id" text,
	"provider" text NOT NULL,
	"endpoint" text NOT NULL,
	"ok" boolean NOT NULL,
	"at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "watchlist_entries" (
	"rwa_id" text PRIMARY KEY NOT NULL,
	"slot" integer NOT NULL,
	"cohort_hash" text,
	"status" "watchlist_row_status" NOT NULL,
	"blocked_reason" "blocked_reason",
	"last_cycle_at" text,
	"candidate_z" double precision,
	"updated_at" text NOT NULL
);
