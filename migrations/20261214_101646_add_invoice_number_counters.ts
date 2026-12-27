
import {
  type MigrateDownArgs,
  type MigrateUpArgs,
  sql,
} from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE "invoice_number_counters" (
      "document_type" varchar(32) NOT NULL,
      "fiscal_year" integer NOT NULL,
      "last_number" integer NOT NULL DEFAULT 0,

      CONSTRAINT "invoice_number_counters_pkey"
        PRIMARY KEY ("document_type", "fiscal_year"),

      CONSTRAINT "invoice_number_counters_document_type_check"
        CHECK (
          "document_type" IN (
            'proforma',
            'sale',
            'purchase',
            'purchase_return',
            'sale_return',
            'scrap',
            'consignment'
          )
        ),

      CONSTRAINT "invoice_number_counters_last_number_check"
        CHECK ("last_number" >= 0)
    );
  `)

  // مقداردهی اولیه شمارنده‌ها از شماره‌های جدید موجود
  await db.execute(sql`
    INSERT INTO "invoice_number_counters" (
      "document_type",
      "fiscal_year",
      "last_number"
    )
    SELECT
      i."type"::text,
      substring(
        i."invoice_number"
        FROM '^[A-Z]{3}-([0-9]{4})-[0-9]+$'
      )::integer,
      MAX(
        substring(
          i."invoice_number"
          FROM '-([0-9]+)$'
        )::integer
      )
    FROM "invoices" i
    WHERE
      i."invoice_number" ~
        '^(PRO|SAL|PUR|PRT|SRT|SCR|CON)-[0-9]{4}-[0-9]+$'
      AND (
        (i."type" = 'proforma' AND i."invoice_number" LIKE 'PRO-%')
        OR (i."type" = 'sale' AND i."invoice_number" LIKE 'SAL-%')
        OR (i."type" = 'purchase' AND i."invoice_number" LIKE 'PUR-%')
        OR (i."type" = 'purchase_return' AND i."invoice_number" LIKE 'PRT-%')
        OR (i."type" = 'sale_return' AND i."invoice_number" LIKE 'SRT-%')
        OR (i."type" = 'scrap' AND i."invoice_number" LIKE 'SCR-%')
        OR (i."type" = 'consignment' AND i."invoice_number" LIKE 'CON-%')
      )
    GROUP BY
      i."type",
      substring(
        i."invoice_number"
        FROM '^[A-Z]{3}-([0-9]{4})-[0-9]+$'
      )
    ON CONFLICT ("document_type", "fiscal_year")
    DO UPDATE SET
      "last_number" = GREATEST(
        "invoice_number_counters"."last_number",
        EXCLUDED."last_number"
      );
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TABLE IF EXISTS "invoice_number_counters";
  `)
}
