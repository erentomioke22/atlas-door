import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_variants_discount_type" AS ENUM('percentage', 'fixed');
  CREATE TYPE "public"."enum_variants_discountstartdate_tz" AS ENUM('Asia/Tehran');
  CREATE TYPE "public"."enum_variants_discountenddate_tz" AS ENUM('Asia/Tehran');
  CREATE TYPE "public"."enum__variants_v_version_discount_type" AS ENUM('percentage', 'fixed');
  CREATE TYPE "public"."enum__variants_v_version_discountstartdate_tz" AS ENUM('Asia/Tehran');
  CREATE TYPE "public"."enum__variants_v_version_discountenddate_tz" AS ENUM('Asia/Tehran');
  CREATE TYPE "public"."enum_products_unit" AS ENUM('sqm', 'meter', 'piece', 'branch', 'kg');
  CREATE TYPE "public"."enum__products_v_version_unit" AS ENUM('sqm', 'meter', 'piece', 'branch', 'kg');
  CREATE TABLE "products_gallery" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"caption" varchar,
  	"variant_option_id" integer
  );
  
  CREATE TABLE "_products_v_version_gallery" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"caption" varchar,
  	"variant_option_id" integer,
  	"_uuid" varchar
  );
  
  ALTER TABLE "janitor_findings" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "janitor_runs" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "janitor_findings" CASCADE;
  DROP TABLE "janitor_runs" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_janitor_findings_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_janitor_runs_fk";
  
  ALTER TABLE "products" ALTER COLUMN "material" SET DATA TYPE text;
  DROP TYPE "public"."enum_products_material";
  CREATE TYPE "public"."enum_products_material" AS ENUM('aluminum', 'steel', 'stainless steel', 'ferrum', 'chromium', 'wood', 'glass', 'plastic');
  ALTER TABLE "products" ALTER COLUMN "material" SET DATA TYPE "public"."enum_products_material" USING "material"::"public"."enum_products_material";
  ALTER TABLE "_products_v" ALTER COLUMN "version_material" SET DATA TYPE text;
  DROP TYPE "public"."enum__products_v_version_material";
  CREATE TYPE "public"."enum__products_v_version_material" AS ENUM('aluminum', 'steel', 'stainless steel', 'ferrum', 'chromium', 'wood', 'glass', 'plastic');
  ALTER TABLE "_products_v" ALTER COLUMN "version_material" SET DATA TYPE "public"."enum__products_v_version_material" USING "version_material"::"public"."enum__products_v_version_material";
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_payload_jobs_log_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_log_task_slug" AS ENUM('inline', 'createCollectionExport', 'createCollectionImport');
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_log_task_slug" USING "task_slug"::"public"."enum_payload_jobs_log_task_slug";
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_payload_jobs_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_task_slug" AS ENUM('inline', 'createCollectionExport', 'createCollectionImport');
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_task_slug" USING "task_slug"::"public"."enum_payload_jobs_task_slug";
  DROP INDEX "payload_locked_documents_rels_janitor_findings_id_idx";
  DROP INDEX "payload_locked_documents_rels_janitor_runs_id_idx";
  ALTER TABLE "variants" ADD COLUMN "discount_enabled" boolean DEFAULT false;
  ALTER TABLE "variants" ADD COLUMN "discount_type" "enum_variants_discount_type" DEFAULT 'percentage';
  ALTER TABLE "variants" ADD COLUMN "discount_value" numeric;
  ALTER TABLE "variants" ADD COLUMN "discount_start_date" timestamp(3) with time zone;
  ALTER TABLE "variants" ADD COLUMN "discountstartdate_tz" "enum_variants_discountstartdate_tz" DEFAULT 'Asia/Tehran';
  ALTER TABLE "variants" ADD COLUMN "discount_end_date" timestamp(3) with time zone;
  ALTER TABLE "variants" ADD COLUMN "discountenddate_tz" "enum_variants_discountenddate_tz" DEFAULT 'Asia/Tehran';
  ALTER TABLE "_variants_v" ADD COLUMN "version_discount_enabled" boolean DEFAULT false;
  ALTER TABLE "_variants_v" ADD COLUMN "version_discount_type" "enum__variants_v_version_discount_type" DEFAULT 'percentage';
  ALTER TABLE "_variants_v" ADD COLUMN "version_discount_value" numeric;
  ALTER TABLE "_variants_v" ADD COLUMN "version_discount_start_date" timestamp(3) with time zone;
  ALTER TABLE "_variants_v" ADD COLUMN "version_discountstartdate_tz" "enum__variants_v_version_discountstartdate_tz" DEFAULT 'Asia/Tehran';
  ALTER TABLE "_variants_v" ADD COLUMN "version_discount_end_date" timestamp(3) with time zone;
  ALTER TABLE "_variants_v" ADD COLUMN "version_discountenddate_tz" "enum__variants_v_version_discountenddate_tz" DEFAULT 'Asia/Tehran';
  ALTER TABLE "products" ADD COLUMN "title" varchar;
  ALTER TABLE "products" ADD COLUMN "generate_slug" boolean DEFAULT true;
  ALTER TABLE "products" ADD COLUMN "slug" varchar;
  ALTER TABLE "products" ADD COLUMN "desc" varchar;
  ALTER TABLE "products" ADD COLUMN "category_id" integer;
  ALTER TABLE "products" ADD COLUMN "content" jsonb;
  ALTER TABLE "products" ADD COLUMN "unit" "enum_products_unit" DEFAULT 'sqm';
  ALTER TABLE "_products_v" ADD COLUMN "version_title" varchar;
  ALTER TABLE "_products_v" ADD COLUMN "version_generate_slug" boolean DEFAULT true;
  ALTER TABLE "_products_v" ADD COLUMN "version_slug" varchar;
  ALTER TABLE "_products_v" ADD COLUMN "version_desc" varchar;
  ALTER TABLE "_products_v" ADD COLUMN "version_category_id" integer;
  ALTER TABLE "_products_v" ADD COLUMN "version_content" jsonb;
  ALTER TABLE "_products_v" ADD COLUMN "version_unit" "enum__products_v_version_unit" DEFAULT 'sqm';
  ALTER TABLE "products_gallery" ADD CONSTRAINT "products_gallery_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "products_gallery" ADD CONSTRAINT "products_gallery_variant_option_id_variant_options_id_fk" FOREIGN KEY ("variant_option_id") REFERENCES "public"."variant_options"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "products_gallery" ADD CONSTRAINT "products_gallery_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_products_v_version_gallery" ADD CONSTRAINT "_products_v_version_gallery_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_products_v_version_gallery" ADD CONSTRAINT "_products_v_version_gallery_variant_option_id_variant_options_id_fk" FOREIGN KEY ("variant_option_id") REFERENCES "public"."variant_options"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_products_v_version_gallery" ADD CONSTRAINT "_products_v_version_gallery_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_products_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "products_gallery_order_idx" ON "products_gallery" USING btree ("_order");
  CREATE INDEX "products_gallery_parent_id_idx" ON "products_gallery" USING btree ("_parent_id");
  CREATE INDEX "products_gallery_image_idx" ON "products_gallery" USING btree ("image_id");
  CREATE INDEX "products_gallery_variant_option_idx" ON "products_gallery" USING btree ("variant_option_id");
  CREATE INDEX "_products_v_version_gallery_order_idx" ON "_products_v_version_gallery" USING btree ("_order");
  CREATE INDEX "_products_v_version_gallery_parent_id_idx" ON "_products_v_version_gallery" USING btree ("_parent_id");
  CREATE INDEX "_products_v_version_gallery_image_idx" ON "_products_v_version_gallery" USING btree ("image_id");
  CREATE INDEX "_products_v_version_gallery_variant_option_idx" ON "_products_v_version_gallery" USING btree ("variant_option_id");
  ALTER TABLE "products" ADD CONSTRAINT "products_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_products_v" ADD CONSTRAINT "_products_v_version_category_id_categories_id_fk" FOREIGN KEY ("version_category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  CREATE UNIQUE INDEX "products_slug_idx" ON "products" USING btree ("slug");
  CREATE INDEX "products_category_idx" ON "products" USING btree ("category_id");
  CREATE INDEX "_products_v_version_version_slug_idx" ON "_products_v" USING btree ("version_slug");
  CREATE INDEX "_products_v_version_version_category_idx" ON "_products_v" USING btree ("version_category_id");
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "janitor_findings_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "janitor_runs_id";
  DROP TYPE "public"."enum_janitor_findings_status";
  DROP TYPE "public"."enum_janitor_findings_kind";
  DROP TYPE "public"."enum_janitor_runs_mode";
  DROP TYPE "public"."enum_janitor_runs_status";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_janitor_findings_status" AS ENUM('found', 'keep', 'delete', 'deleted');
  CREATE TYPE "public"."enum_janitor_findings_kind" AS ENUM('orphan', 'missing', 'unused');
  CREATE TYPE "public"."enum_janitor_runs_mode" AS ENUM('scan', 'purge');
  CREATE TYPE "public"."enum_janitor_runs_status" AS ENUM('running', 'done', 'failed');
  ALTER TYPE "public"."enum_payload_jobs_log_task_slug" ADD VALUE 'janitor-run';
  ALTER TYPE "public"."enum_payload_jobs_task_slug" ADD VALUE 'janitor-run';
  CREATE TABLE "janitor_findings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"status" "enum_janitor_findings_status" DEFAULT 'found' NOT NULL,
  	"note" varchar,
  	"error" varchar,
  	"usage" jsonb,
  	"object_key" varchar NOT NULL,
  	"ref" varchar,
  	"kind" "enum_janitor_findings_kind" NOT NULL,
  	"collection_slug" varchar NOT NULL,
  	"document_id" varchar,
  	"size" numeric,
  	"uploaded_at" timestamp(3) with time zone,
  	"last_seen_at" timestamp(3) with time zone,
  	"run_id" integer,
  	"purged_by_id" integer,
  	"purged_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "janitor_runs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"lock" varchar,
  	"started_at" timestamp(3) with time zone NOT NULL,
  	"heartbeat_at" timestamp(3) with time zone,
  	"finished_at" timestamp(3) with time zone,
  	"mode" "enum_janitor_runs_mode" NOT NULL,
  	"status" "enum_janitor_runs_status" DEFAULT 'running' NOT NULL,
  	"scanned" numeric,
  	"orphans" numeric,
  	"missing" numeric,
  	"unused" numeric,
  	"reclaimable_bytes" numeric,
  	"deleted" numeric,
  	"failed" numeric,
  	"skipped" numeric,
  	"freed_bytes" numeric,
  	"error" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "products_gallery" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_products_v_version_gallery" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "products_gallery" CASCADE;
  DROP TABLE "_products_v_version_gallery" CASCADE;
  ALTER TABLE "products" DROP CONSTRAINT "products_category_id_categories_id_fk";
  
  ALTER TABLE "_products_v" DROP CONSTRAINT "_products_v_version_category_id_categories_id_fk";
  
  ALTER TABLE "products" ALTER COLUMN "material" SET DATA TYPE text;
  DROP TYPE "public"."enum_products_material";
  CREATE TYPE "public"."enum_products_material" AS ENUM('wood', 'metal', 'glass');
  ALTER TABLE "products" ALTER COLUMN "material" SET DATA TYPE "public"."enum_products_material" USING "material"::"public"."enum_products_material";
  ALTER TABLE "_products_v" ALTER COLUMN "version_material" SET DATA TYPE text;
  DROP TYPE "public"."enum__products_v_version_material";
  CREATE TYPE "public"."enum__products_v_version_material" AS ENUM('wood', 'metal', 'glass');
  ALTER TABLE "_products_v" ALTER COLUMN "version_material" SET DATA TYPE "public"."enum__products_v_version_material" USING "version_material"::"public"."enum__products_v_version_material";
  DROP INDEX "products_slug_idx";
  DROP INDEX "products_category_idx";
  DROP INDEX "_products_v_version_version_slug_idx";
  DROP INDEX "_products_v_version_version_category_idx";
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "janitor_findings_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "janitor_runs_id" integer;
  ALTER TABLE "janitor_findings" ADD CONSTRAINT "janitor_findings_run_id_janitor_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."janitor_runs"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "janitor_findings" ADD CONSTRAINT "janitor_findings_purged_by_id_janitor_runs_id_fk" FOREIGN KEY ("purged_by_id") REFERENCES "public"."janitor_runs"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "janitor_findings_status_idx" ON "janitor_findings" USING btree ("status");
  CREATE INDEX "janitor_findings_object_key_idx" ON "janitor_findings" USING btree ("object_key");
  CREATE INDEX "janitor_findings_kind_idx" ON "janitor_findings" USING btree ("kind");
  CREATE INDEX "janitor_findings_collection_slug_idx" ON "janitor_findings" USING btree ("collection_slug");
  CREATE INDEX "janitor_findings_run_idx" ON "janitor_findings" USING btree ("run_id");
  CREATE INDEX "janitor_findings_purged_by_idx" ON "janitor_findings" USING btree ("purged_by_id");
  CREATE INDEX "janitor_findings_updated_at_idx" ON "janitor_findings" USING btree ("updated_at");
  CREATE INDEX "janitor_findings_created_at_idx" ON "janitor_findings" USING btree ("created_at");
  CREATE UNIQUE INDEX "collectionSlug_objectKey_idx" ON "janitor_findings" USING btree ("collection_slug","object_key");
  CREATE UNIQUE INDEX "janitor_runs_lock_idx" ON "janitor_runs" USING btree ("lock");
  CREATE INDEX "janitor_runs_started_at_idx" ON "janitor_runs" USING btree ("started_at");
  CREATE INDEX "janitor_runs_heartbeat_at_idx" ON "janitor_runs" USING btree ("heartbeat_at");
  CREATE INDEX "janitor_runs_updated_at_idx" ON "janitor_runs" USING btree ("updated_at");
  CREATE INDEX "janitor_runs_created_at_idx" ON "janitor_runs" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_janitor_findings_fk" FOREIGN KEY ("janitor_findings_id") REFERENCES "public"."janitor_findings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_janitor_runs_fk" FOREIGN KEY ("janitor_runs_id") REFERENCES "public"."janitor_runs"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_janitor_findings_id_idx" ON "payload_locked_documents_rels" USING btree ("janitor_findings_id");
  CREATE INDEX "payload_locked_documents_rels_janitor_runs_id_idx" ON "payload_locked_documents_rels" USING btree ("janitor_runs_id");
  ALTER TABLE "variants" DROP COLUMN "discount_enabled";
  ALTER TABLE "variants" DROP COLUMN "discount_type";
  ALTER TABLE "variants" DROP COLUMN "discount_value";
  ALTER TABLE "variants" DROP COLUMN "discount_start_date";
  ALTER TABLE "variants" DROP COLUMN "discountstartdate_tz";
  ALTER TABLE "variants" DROP COLUMN "discount_end_date";
  ALTER TABLE "variants" DROP COLUMN "discountenddate_tz";
  ALTER TABLE "_variants_v" DROP COLUMN "version_discount_enabled";
  ALTER TABLE "_variants_v" DROP COLUMN "version_discount_type";
  ALTER TABLE "_variants_v" DROP COLUMN "version_discount_value";
  ALTER TABLE "_variants_v" DROP COLUMN "version_discount_start_date";
  ALTER TABLE "_variants_v" DROP COLUMN "version_discountstartdate_tz";
  ALTER TABLE "_variants_v" DROP COLUMN "version_discount_end_date";
  ALTER TABLE "_variants_v" DROP COLUMN "version_discountenddate_tz";
  ALTER TABLE "products" DROP COLUMN "title";
  ALTER TABLE "products" DROP COLUMN "generate_slug";
  ALTER TABLE "products" DROP COLUMN "slug";
  ALTER TABLE "products" DROP COLUMN "desc";
  ALTER TABLE "products" DROP COLUMN "category_id";
  ALTER TABLE "products" DROP COLUMN "content";
  ALTER TABLE "products" DROP COLUMN "unit";
  ALTER TABLE "_products_v" DROP COLUMN "version_title";
  ALTER TABLE "_products_v" DROP COLUMN "version_generate_slug";
  ALTER TABLE "_products_v" DROP COLUMN "version_slug";
  ALTER TABLE "_products_v" DROP COLUMN "version_desc";
  ALTER TABLE "_products_v" DROP COLUMN "version_category_id";
  ALTER TABLE "_products_v" DROP COLUMN "version_content";
  ALTER TABLE "_products_v" DROP COLUMN "version_unit";
  DROP TYPE "public"."enum_variants_discount_type";
  DROP TYPE "public"."enum_variants_discountstartdate_tz";
  DROP TYPE "public"."enum_variants_discountenddate_tz";
  DROP TYPE "public"."enum__variants_v_version_discount_type";
  DROP TYPE "public"."enum__variants_v_version_discountstartdate_tz";
  DROP TYPE "public"."enum__variants_v_version_discountenddate_tz";
  DROP TYPE "public"."enum_products_unit";
  DROP TYPE "public"."enum__products_v_version_unit";`)
}
