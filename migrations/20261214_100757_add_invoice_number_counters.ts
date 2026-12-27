import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_invoices_items_item_category" AS ENUM('glass', 'hardware', 'service', 'other');
  CREATE TYPE "public"."enum_invoices_items_glass_type" AS ENUM('tempered', 'raw', 'laminated', 'double_glazed', 'other');
  CREATE TYPE "public"."enum_invoices_payments_type" AS ENUM('payment', 'refund');
  CREATE TYPE "public"."enum_invoices_payments_method" AS ENUM('cash', 'card_transfer', 'pos', 'bank_transfer', 'cheque', 'other');
  CREATE TYPE "public"."enum_invoices_change_history_action" AS ENUM('created', 'updated');
  CREATE TYPE "public"."enum_invoices_document_status" AS ENUM('draft', 'issued', 'cancelled');
  CREATE TYPE "public"."enum_invoices_payment_status" AS ENUM('unpaid', 'partial', 'paid', 'overdue', 'refunded');
  CREATE TYPE "public"."enum_invoices_currency" AS ENUM('toman', 'rial');
  CREATE TYPE "public"."enum__invoices_v_version_items_item_category" AS ENUM('glass', 'hardware', 'service', 'other');
  CREATE TYPE "public"."enum__invoices_v_version_items_unit" AS ENUM('متر مربع', 'متر طول', 'عدد', 'کیلوگرم', 'دستگاه', 'سرویس');
  CREATE TYPE "public"."enum__invoices_v_version_items_glass_type" AS ENUM('tempered', 'raw', 'laminated', 'double_glazed', 'other');
  CREATE TYPE "public"."enum__invoices_v_version_payments_type" AS ENUM('payment', 'refund');
  CREATE TYPE "public"."enum__invoices_v_version_payments_method" AS ENUM('cash', 'card_transfer', 'pos', 'bank_transfer', 'cheque', 'other');
  CREATE TYPE "public"."enum__invoices_v_version_change_history_action" AS ENUM('created', 'updated');
  CREATE TYPE "public"."enum__invoices_v_version_type" AS ENUM('proforma', 'sale', 'purchase', 'purchase_return', 'sale_return', 'scrap', 'consignment');
  CREATE TYPE "public"."enum__invoices_v_version_document_status" AS ENUM('draft', 'issued', 'cancelled');
  CREATE TYPE "public"."enum__invoices_v_version_payment_status" AS ENUM('unpaid', 'partial', 'paid', 'overdue', 'refunded');
  CREATE TYPE "public"."enum__invoices_v_version_currency" AS ENUM('toman', 'rial');
  CREATE TABLE "invoices_payments" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"type" "enum_invoices_payments_type" DEFAULT 'payment' NOT NULL,
  	"amount" numeric NOT NULL,
  	"payment_date" timestamp(3) with time zone NOT NULL,
  	"method" "enum_invoices_payments_method",
  	"tracking_number" varchar,
  	"description" varchar
  );
  
  CREATE TABLE "invoices_change_history" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"action" "enum_invoices_change_history_action",
  	"changed_by_id" integer,
  	"changed_at" timestamp(3) with time zone,
  	"description" varchar
  );
  
  CREATE TABLE "_invoices_v_version_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"item_category" "enum__invoices_v_version_items_item_category" DEFAULT 'other',
  	"description" varchar NOT NULL,
  	"notes" varchar,
  	"quantity" numeric DEFAULT 1 NOT NULL,
  	"unit" "enum__invoices_v_version_items_unit",
  	"unit_price" numeric DEFAULT 0 NOT NULL,
  	"glass_type" "enum__invoices_v_version_items_glass_type",
  	"thickness" numeric,
  	"width" numeric,
  	"height" numeric,
  	"glass_color" varchar,
  	"technical_description" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_invoices_v_version_payments" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"type" "enum__invoices_v_version_payments_type" DEFAULT 'payment' NOT NULL,
  	"amount" numeric NOT NULL,
  	"payment_date" timestamp(3) with time zone NOT NULL,
  	"method" "enum__invoices_v_version_payments_method",
  	"tracking_number" varchar,
  	"description" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_invoices_v_version_change_history" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"action" "enum__invoices_v_version_change_history_action",
  	"changed_by_id" integer,
  	"changed_at" timestamp(3) with time zone,
  	"description" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_invoices_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_invoice_number" varchar,
  	"version_type" "enum__invoices_v_version_type" DEFAULT 'sale' NOT NULL,
  	"version_document_status" "enum__invoices_v_version_document_status" DEFAULT 'draft' NOT NULL,
  	"version_payment_status" "enum__invoices_v_version_payment_status" DEFAULT 'unpaid',
  	"version_currency" "enum__invoices_v_version_currency" DEFAULT 'toman' NOT NULL,
  	"version_created_by_id" integer NOT NULL,
  	"version_updated_by_id" integer,
  	"version_date" timestamp(3) with time zone NOT NULL,
  	"version_due_date" timestamp(3) with time zone,
  	"version_expiry_date" timestamp(3) with time zone,
  	"version_customer_name" varchar NOT NULL,
  	"version_company_name" varchar,
  	"version_customer_phone" varchar,
  	"version_national_id" varchar,
  	"version_economic_code" varchar,
  	"version_province" varchar,
  	"version_city" varchar,
  	"version_postal_code" varchar,
  	"version_customer_address" varchar,
  	"version_subtotal" numeric,
  	"version_discount_enabled" boolean DEFAULT false,
  	"version_discount_amount" numeric DEFAULT 0,
  	"version_tax_enabled" boolean DEFAULT false,
  	"version_tax_rate" numeric DEFAULT 0,
  	"version_tax_amount" numeric,
  	"version_shipping_enabled" boolean DEFAULT false,
  	"version_shipping_amount" numeric DEFAULT 0,
  	"version_total" numeric,
  	"version_received_amount" numeric,
  	"version_refunded_amount" numeric,
  	"version_paid_amount" numeric,
  	"version_remaining_amount" numeric,
  	"version_payment_terms" varchar,
  	"version_notes" varchar,
  	"version_show_bank_info" boolean DEFAULT false,
  	"version_bank_name" varchar,
  	"version_account_owner" varchar,
  	"version_card_number" varchar,
  	"version_sheba_number" varchar,
  	"version_account_number" varchar,
  	"version_show_signatures" boolean DEFAULT true,
  	"version_seller_signature_id" integer,
  	"version_customer_signature_id" integer,
  	"version_company_stamp_id" integer,
  	"version_contract_id" integer,
  	"version_enable_public_link" boolean DEFAULT false,
  	"version_public_access_token" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "invoices_items" ALTER COLUMN "unit" SET DATA TYPE text;
  DROP TYPE "public"."enum_invoices_items_unit";
  CREATE TYPE "public"."enum_invoices_items_unit" AS ENUM('متر مربع', 'متر طول', 'عدد', 'کیلوگرم', 'دستگاه', 'سرویس');
  ALTER TABLE "invoices_items" ALTER COLUMN "unit" SET DATA TYPE "public"."enum_invoices_items_unit" USING "unit"::"public"."enum_invoices_items_unit";
  ALTER TABLE "invoices_items" ALTER COLUMN "quantity" SET DEFAULT 1;
  ALTER TABLE "invoices_items" ALTER COLUMN "unit_price" SET DEFAULT 0;
  ALTER TABLE "invoices" ALTER COLUMN "invoice_number" DROP NOT NULL;
  ALTER TABLE "invoices" ALTER COLUMN "date" SET NOT NULL;
  ALTER TABLE "invoices_items" ADD COLUMN "item_category" "enum_invoices_items_item_category" DEFAULT 'other';
  ALTER TABLE "invoices_items" ADD COLUMN "glass_type" "enum_invoices_items_glass_type";
  ALTER TABLE "invoices_items" ADD COLUMN "thickness" numeric;
  ALTER TABLE "invoices_items" ADD COLUMN "width" numeric;
  ALTER TABLE "invoices_items" ADD COLUMN "height" numeric;
  ALTER TABLE "invoices_items" ADD COLUMN "glass_color" varchar;
  ALTER TABLE "invoices_items" ADD COLUMN "technical_description" varchar;
  ALTER TABLE "invoices" ADD COLUMN "document_status" "enum_invoices_document_status" DEFAULT 'draft' NOT NULL;
  ALTER TABLE "invoices" ADD COLUMN "payment_status" "enum_invoices_payment_status" DEFAULT 'unpaid';
  ALTER TABLE "invoices" ADD COLUMN "currency" "enum_invoices_currency" DEFAULT 'toman' NOT NULL;
  ALTER TABLE "invoices" ADD COLUMN "created_by_id" integer NOT NULL;
  ALTER TABLE "invoices" ADD COLUMN "updated_by_id" integer;
  ALTER TABLE "invoices" ADD COLUMN "due_date" timestamp(3) with time zone;
  ALTER TABLE "invoices" ADD COLUMN "expiry_date" timestamp(3) with time zone;
  ALTER TABLE "invoices" ADD COLUMN "company_name" varchar;
  ALTER TABLE "invoices" ADD COLUMN "national_id" varchar;
  ALTER TABLE "invoices" ADD COLUMN "economic_code" varchar;
  ALTER TABLE "invoices" ADD COLUMN "province" varchar;
  ALTER TABLE "invoices" ADD COLUMN "city" varchar;
  ALTER TABLE "invoices" ADD COLUMN "postal_code" varchar;
  ALTER TABLE "invoices" ADD COLUMN "customer_address" varchar;
  ALTER TABLE "invoices" ADD COLUMN "subtotal" numeric;
  ALTER TABLE "invoices" ADD COLUMN "discount_enabled" boolean DEFAULT false;
  ALTER TABLE "invoices" ADD COLUMN "discount_amount" numeric DEFAULT 0;
  ALTER TABLE "invoices" ADD COLUMN "tax_enabled" boolean DEFAULT false;
  ALTER TABLE "invoices" ADD COLUMN "tax_rate" numeric DEFAULT 0;
  ALTER TABLE "invoices" ADD COLUMN "tax_amount" numeric;
  ALTER TABLE "invoices" ADD COLUMN "shipping_enabled" boolean DEFAULT false;
  ALTER TABLE "invoices" ADD COLUMN "shipping_amount" numeric DEFAULT 0;
  ALTER TABLE "invoices" ADD COLUMN "received_amount" numeric;
  ALTER TABLE "invoices" ADD COLUMN "refunded_amount" numeric;
  ALTER TABLE "invoices" ADD COLUMN "paid_amount" numeric;
  ALTER TABLE "invoices" ADD COLUMN "remaining_amount" numeric;
  ALTER TABLE "invoices" ADD COLUMN "payment_terms" varchar;
  ALTER TABLE "invoices" ADD COLUMN "notes" varchar;
  ALTER TABLE "invoices" ADD COLUMN "show_bank_info" boolean DEFAULT false;
  ALTER TABLE "invoices" ADD COLUMN "bank_name" varchar;
  ALTER TABLE "invoices" ADD COLUMN "account_owner" varchar;
  ALTER TABLE "invoices" ADD COLUMN "card_number" varchar;
  ALTER TABLE "invoices" ADD COLUMN "sheba_number" varchar;
  ALTER TABLE "invoices" ADD COLUMN "account_number" varchar;
  ALTER TABLE "invoices" ADD COLUMN "show_signatures" boolean DEFAULT true;
  ALTER TABLE "invoices" ADD COLUMN "seller_signature_id" integer;
  ALTER TABLE "invoices" ADD COLUMN "customer_signature_id" integer;
  ALTER TABLE "invoices" ADD COLUMN "company_stamp_id" integer;
  ALTER TABLE "invoices" ADD COLUMN "enable_public_link" boolean DEFAULT false;
  ALTER TABLE "invoices" ADD COLUMN "public_access_token" varchar;
  ALTER TABLE "invoices_payments" ADD CONSTRAINT "invoices_payments_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."invoices"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "invoices_change_history" ADD CONSTRAINT "invoices_change_history_changed_by_id_users_id_fk" FOREIGN KEY ("changed_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "invoices_change_history" ADD CONSTRAINT "invoices_change_history_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."invoices"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_invoices_v_version_items" ADD CONSTRAINT "_invoices_v_version_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_invoices_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_invoices_v_version_payments" ADD CONSTRAINT "_invoices_v_version_payments_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_invoices_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_invoices_v_version_change_history" ADD CONSTRAINT "_invoices_v_version_change_history_changed_by_id_users_id_fk" FOREIGN KEY ("changed_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_invoices_v_version_change_history" ADD CONSTRAINT "_invoices_v_version_change_history_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_invoices_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_invoices_v" ADD CONSTRAINT "_invoices_v_parent_id_invoices_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."invoices"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_invoices_v" ADD CONSTRAINT "_invoices_v_version_created_by_id_users_id_fk" FOREIGN KEY ("version_created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_invoices_v" ADD CONSTRAINT "_invoices_v_version_updated_by_id_users_id_fk" FOREIGN KEY ("version_updated_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_invoices_v" ADD CONSTRAINT "_invoices_v_version_seller_signature_id_media_id_fk" FOREIGN KEY ("version_seller_signature_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_invoices_v" ADD CONSTRAINT "_invoices_v_version_customer_signature_id_media_id_fk" FOREIGN KEY ("version_customer_signature_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_invoices_v" ADD CONSTRAINT "_invoices_v_version_company_stamp_id_media_id_fk" FOREIGN KEY ("version_company_stamp_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_invoices_v" ADD CONSTRAINT "_invoices_v_version_contract_id_contracts_id_fk" FOREIGN KEY ("version_contract_id") REFERENCES "public"."contracts"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "invoices_payments_order_idx" ON "invoices_payments" USING btree ("_order");
  CREATE INDEX "invoices_payments_parent_id_idx" ON "invoices_payments" USING btree ("_parent_id");
  CREATE INDEX "invoices_change_history_order_idx" ON "invoices_change_history" USING btree ("_order");
  CREATE INDEX "invoices_change_history_parent_id_idx" ON "invoices_change_history" USING btree ("_parent_id");
  CREATE INDEX "invoices_change_history_changed_by_idx" ON "invoices_change_history" USING btree ("changed_by_id");
  CREATE INDEX "_invoices_v_version_items_order_idx" ON "_invoices_v_version_items" USING btree ("_order");
  CREATE INDEX "_invoices_v_version_items_parent_id_idx" ON "_invoices_v_version_items" USING btree ("_parent_id");
  CREATE INDEX "_invoices_v_version_payments_order_idx" ON "_invoices_v_version_payments" USING btree ("_order");
  CREATE INDEX "_invoices_v_version_payments_parent_id_idx" ON "_invoices_v_version_payments" USING btree ("_parent_id");
  CREATE INDEX "_invoices_v_version_change_history_order_idx" ON "_invoices_v_version_change_history" USING btree ("_order");
  CREATE INDEX "_invoices_v_version_change_history_parent_id_idx" ON "_invoices_v_version_change_history" USING btree ("_parent_id");
  CREATE INDEX "_invoices_v_version_change_history_changed_by_idx" ON "_invoices_v_version_change_history" USING btree ("changed_by_id");
  CREATE INDEX "_invoices_v_parent_idx" ON "_invoices_v" USING btree ("parent_id");
  CREATE INDEX "_invoices_v_version_version_invoice_number_idx" ON "_invoices_v" USING btree ("version_invoice_number");
  CREATE INDEX "_invoices_v_version_version_created_by_idx" ON "_invoices_v" USING btree ("version_created_by_id");
  CREATE INDEX "_invoices_v_version_version_updated_by_idx" ON "_invoices_v" USING btree ("version_updated_by_id");
  CREATE INDEX "_invoices_v_version_version_seller_signature_idx" ON "_invoices_v" USING btree ("version_seller_signature_id");
  CREATE INDEX "_invoices_v_version_version_customer_signature_idx" ON "_invoices_v" USING btree ("version_customer_signature_id");
  CREATE INDEX "_invoices_v_version_version_company_stamp_idx" ON "_invoices_v" USING btree ("version_company_stamp_id");
  CREATE INDEX "_invoices_v_version_version_contract_idx" ON "_invoices_v" USING btree ("version_contract_id");
  CREATE INDEX "_invoices_v_version_version_public_access_token_idx" ON "_invoices_v" USING btree ("version_public_access_token");
  CREATE INDEX "_invoices_v_version_version_updated_at_idx" ON "_invoices_v" USING btree ("version_updated_at");
  CREATE INDEX "_invoices_v_version_version_created_at_idx" ON "_invoices_v" USING btree ("version_created_at");
  CREATE INDEX "_invoices_v_created_at_idx" ON "_invoices_v" USING btree ("created_at");
  CREATE INDEX "_invoices_v_updated_at_idx" ON "_invoices_v" USING btree ("updated_at");
  ALTER TABLE "invoices" ADD CONSTRAINT "invoices_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "invoices" ADD CONSTRAINT "invoices_updated_by_id_users_id_fk" FOREIGN KEY ("updated_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "invoices" ADD CONSTRAINT "invoices_seller_signature_id_media_id_fk" FOREIGN KEY ("seller_signature_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "invoices" ADD CONSTRAINT "invoices_customer_signature_id_media_id_fk" FOREIGN KEY ("customer_signature_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "invoices" ADD CONSTRAINT "invoices_company_stamp_id_media_id_fk" FOREIGN KEY ("company_stamp_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "invoices_created_by_idx" ON "invoices" USING btree ("created_by_id");
  CREATE INDEX "invoices_updated_by_idx" ON "invoices" USING btree ("updated_by_id");
  CREATE INDEX "invoices_seller_signature_idx" ON "invoices" USING btree ("seller_signature_id");
  CREATE INDEX "invoices_customer_signature_idx" ON "invoices" USING btree ("customer_signature_id");
  CREATE INDEX "invoices_company_stamp_idx" ON "invoices" USING btree ("company_stamp_id");
  CREATE UNIQUE INDEX "invoices_public_access_token_idx" ON "invoices" USING btree ("public_access_token");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "invoices_payments" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "invoices_change_history" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_invoices_v_version_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_invoices_v_version_payments" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_invoices_v_version_change_history" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_invoices_v" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "invoices_payments" CASCADE;
  DROP TABLE "invoices_change_history" CASCADE;
  DROP TABLE "_invoices_v_version_items" CASCADE;
  DROP TABLE "_invoices_v_version_payments" CASCADE;
  DROP TABLE "_invoices_v_version_change_history" CASCADE;
  DROP TABLE "_invoices_v" CASCADE;
  ALTER TABLE "invoices" DROP CONSTRAINT "invoices_created_by_id_users_id_fk";
  
  ALTER TABLE "invoices" DROP CONSTRAINT "invoices_updated_by_id_users_id_fk";
  
  ALTER TABLE "invoices" DROP CONSTRAINT "invoices_seller_signature_id_media_id_fk";
  
  ALTER TABLE "invoices" DROP CONSTRAINT "invoices_customer_signature_id_media_id_fk";
  
  ALTER TABLE "invoices" DROP CONSTRAINT "invoices_company_stamp_id_media_id_fk";
  
  ALTER TABLE "invoices_items" ALTER COLUMN "unit" SET DATA TYPE text;
  DROP TYPE "public"."enum_invoices_items_unit";
  CREATE TYPE "public"."enum_invoices_items_unit" AS ENUM('متر مربع', 'عدد', 'متر طول');
  ALTER TABLE "invoices_items" ALTER COLUMN "unit" SET DATA TYPE "public"."enum_invoices_items_unit" USING "unit"::"public"."enum_invoices_items_unit";
  DROP INDEX "invoices_created_by_idx";
  DROP INDEX "invoices_updated_by_idx";
  DROP INDEX "invoices_seller_signature_idx";
  DROP INDEX "invoices_customer_signature_idx";
  DROP INDEX "invoices_company_stamp_idx";
  DROP INDEX "invoices_public_access_token_idx";
  ALTER TABLE "invoices_items" ALTER COLUMN "quantity" DROP DEFAULT;
  ALTER TABLE "invoices_items" ALTER COLUMN "unit_price" DROP DEFAULT;
  ALTER TABLE "invoices" ALTER COLUMN "invoice_number" SET NOT NULL;
  ALTER TABLE "invoices" ALTER COLUMN "date" DROP NOT NULL;
  ALTER TABLE "invoices_items" DROP COLUMN "item_category";
  ALTER TABLE "invoices_items" DROP COLUMN "glass_type";
  ALTER TABLE "invoices_items" DROP COLUMN "thickness";
  ALTER TABLE "invoices_items" DROP COLUMN "width";
  ALTER TABLE "invoices_items" DROP COLUMN "height";
  ALTER TABLE "invoices_items" DROP COLUMN "glass_color";
  ALTER TABLE "invoices_items" DROP COLUMN "technical_description";
  ALTER TABLE "invoices" DROP COLUMN "document_status";
  ALTER TABLE "invoices" DROP COLUMN "payment_status";
  ALTER TABLE "invoices" DROP COLUMN "currency";
  ALTER TABLE "invoices" DROP COLUMN "created_by_id";
  ALTER TABLE "invoices" DROP COLUMN "updated_by_id";
  ALTER TABLE "invoices" DROP COLUMN "due_date";
  ALTER TABLE "invoices" DROP COLUMN "expiry_date";
  ALTER TABLE "invoices" DROP COLUMN "company_name";
  ALTER TABLE "invoices" DROP COLUMN "national_id";
  ALTER TABLE "invoices" DROP COLUMN "economic_code";
  ALTER TABLE "invoices" DROP COLUMN "province";
  ALTER TABLE "invoices" DROP COLUMN "city";
  ALTER TABLE "invoices" DROP COLUMN "postal_code";
  ALTER TABLE "invoices" DROP COLUMN "customer_address";
  ALTER TABLE "invoices" DROP COLUMN "subtotal";
  ALTER TABLE "invoices" DROP COLUMN "discount_enabled";
  ALTER TABLE "invoices" DROP COLUMN "discount_amount";
  ALTER TABLE "invoices" DROP COLUMN "tax_enabled";
  ALTER TABLE "invoices" DROP COLUMN "tax_rate";
  ALTER TABLE "invoices" DROP COLUMN "tax_amount";
  ALTER TABLE "invoices" DROP COLUMN "shipping_enabled";
  ALTER TABLE "invoices" DROP COLUMN "shipping_amount";
  ALTER TABLE "invoices" DROP COLUMN "received_amount";
  ALTER TABLE "invoices" DROP COLUMN "refunded_amount";
  ALTER TABLE "invoices" DROP COLUMN "paid_amount";
  ALTER TABLE "invoices" DROP COLUMN "remaining_amount";
  ALTER TABLE "invoices" DROP COLUMN "payment_terms";
  ALTER TABLE "invoices" DROP COLUMN "notes";
  ALTER TABLE "invoices" DROP COLUMN "show_bank_info";
  ALTER TABLE "invoices" DROP COLUMN "bank_name";
  ALTER TABLE "invoices" DROP COLUMN "account_owner";
  ALTER TABLE "invoices" DROP COLUMN "card_number";
  ALTER TABLE "invoices" DROP COLUMN "sheba_number";
  ALTER TABLE "invoices" DROP COLUMN "account_number";
  ALTER TABLE "invoices" DROP COLUMN "show_signatures";
  ALTER TABLE "invoices" DROP COLUMN "seller_signature_id";
  ALTER TABLE "invoices" DROP COLUMN "customer_signature_id";
  ALTER TABLE "invoices" DROP COLUMN "company_stamp_id";
  ALTER TABLE "invoices" DROP COLUMN "enable_public_link";
  ALTER TABLE "invoices" DROP COLUMN "public_access_token";
  DROP TYPE "public"."enum_invoices_items_item_category";
  DROP TYPE "public"."enum_invoices_items_glass_type";
  DROP TYPE "public"."enum_invoices_payments_type";
  DROP TYPE "public"."enum_invoices_payments_method";
  DROP TYPE "public"."enum_invoices_change_history_action";
  DROP TYPE "public"."enum_invoices_document_status";
  DROP TYPE "public"."enum_invoices_payment_status";
  DROP TYPE "public"."enum_invoices_currency";
  DROP TYPE "public"."enum__invoices_v_version_items_item_category";
  DROP TYPE "public"."enum__invoices_v_version_items_unit";
  DROP TYPE "public"."enum__invoices_v_version_items_glass_type";
  DROP TYPE "public"."enum__invoices_v_version_payments_type";
  DROP TYPE "public"."enum__invoices_v_version_payments_method";
  DROP TYPE "public"."enum__invoices_v_version_change_history_action";
  DROP TYPE "public"."enum__invoices_v_version_type";
  DROP TYPE "public"."enum__invoices_v_version_document_status";
  DROP TYPE "public"."enum__invoices_v_version_payment_status";
  DROP TYPE "public"."enum__invoices_v_version_currency";`)
}
