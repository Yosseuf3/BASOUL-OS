-- READ-ONLY Production catalog snapshot rendered for isolated rehearsal.
-- Generated 2026-08-24; contains schema metadata only, no row data or secrets.
\set ON_ERROR_STOP on
set check_function_bodies = false;
create schema if not exists private;

create type "public"."account_type" as enum ('asset', 'liability', 'equity', 'revenue', 'expense');

create type "public"."contact_type" as enum ('customer', 'supplier', 'both');

create type "public"."credit_note_type" as enum ('sales', 'purchase');

create type "public"."document_status" as enum ('draft', 'approved', 'posted', 'partially_paid', 'paid', 'void');

create type "public"."item_kind" as enum ('service', 'non_stock', 'inventory');

create type "public"."journal_status" as enum ('draft', 'posted', 'reversed');

create type "public"."normal_balance" as enum ('debit', 'credit');

create type "public"."payment_direction" as enum ('inflow', 'outflow');

create type "public"."period_status" as enum ('open', 'closed');

create sequence "public"."audit_logs_id_seq" as bigint increment by 1 minvalue 1 maxvalue 9223372036854775807 start with 1 cache 1 no cycle;

create table "public"."account_groups" (
  "id" uuid default gen_random_uuid() not null,
  "organization_id" uuid not null,
  "code" text not null,
  "name_ar" text,
  "name_en" text not null,
  "type" account_type not null,
  "parent_id" uuid
);

create table "public"."accounting_locks" (
  "id" uuid default gen_random_uuid() not null,
  "organization_id" uuid not null,
  "lock_type" text not null,
  "locked_through" date not null,
  "reason" text,
  "created_at" timestamp with time zone default now() not null
);

create table "public"."accounting_settings" (
  "organization_id" uuid not null,
  "default_receivable_account_id" uuid not null,
  "default_payable_account_id" uuid not null,
  "default_sales_revenue_account_id" uuid,
  "default_purchase_expense_account_id" uuid,
  "default_cash_account_id" uuid,
  "retained_earnings_account_id" uuid,
  "created_at" timestamp with time zone default now() not null,
  "updated_at" timestamp with time zone default now() not null
);

create table "public"."accounts" (
  "id" uuid default gen_random_uuid() not null,
  "organization_id" uuid not null,
  "group_id" uuid,
  "parent_id" uuid,
  "code" text not null,
  "name_ar" text,
  "name_en" text not null,
  "type" account_type not null,
  "normal_balance" normal_balance not null,
  "currency" character(3),
  "allow_manual_posting" boolean default true not null,
  "is_control_account" boolean default false not null,
  "is_active" boolean default true not null,
  "created_at" timestamp with time zone default now() not null
);

create table "public"."app_users" (
  "id" uuid default gen_random_uuid() not null,
  "email" text not null,
  "display_name" text not null,
  "is_active" boolean default true not null,
  "created_at" timestamp with time zone default now() not null,
  "auth_user_id" uuid
);

create table "public"."audit_logs" (
  "id" bigint default nextval('audit_logs_id_seq'::regclass) not null,
  "organization_id" uuid not null,
  "actor_user_id" uuid,
  "entity_type" text not null,
  "entity_id" uuid not null,
  "action" text not null,
  "old_data" jsonb,
  "new_data" jsonb,
  "created_at" timestamp with time zone default now() not null
);

create table "public"."bank_accounts" (
  "id" uuid default gen_random_uuid() not null,
  "organization_id" uuid not null,
  "branch_id" uuid,
  "account_id" uuid not null,
  "code" text not null,
  "name" text not null,
  "iban" text,
  "bank_name" text,
  "currency" character(3) not null,
  "is_active" boolean default true not null,
  "created_at" timestamp with time zone default now() not null
);

create table "public"."bank_statement_lines" (
  "id" uuid default gen_random_uuid() not null,
  "bank_statement_id" uuid not null,
  "line_no" integer not null,
  "transaction_date" date not null,
  "value_date" date,
  "reference" text,
  "description" text,
  "amount" numeric(20,4) not null,
  "matched_journal_line_id" uuid,
  "matched_at" timestamp with time zone
);

create table "public"."bank_statements" (
  "id" uuid default gen_random_uuid() not null,
  "organization_id" uuid not null,
  "bank_account_id" uuid not null,
  "statement_reference" text,
  "starts_on" date not null,
  "ends_on" date not null,
  "opening_balance" numeric(20,4) default 0 not null,
  "closing_balance" numeric(20,4) default 0 not null,
  "status" text default 'draft'::text not null,
  "created_at" timestamp with time zone default now() not null,
  "reconciled_at" timestamp with time zone
);

create table "public"."branches" (
  "id" uuid default gen_random_uuid() not null,
  "organization_id" uuid not null,
  "code" text not null,
  "name" text not null,
  "is_active" boolean default true not null,
  "created_at" timestamp with time zone default now() not null
);

create table "public"."contacts" (
  "id" uuid default gen_random_uuid() not null,
  "organization_id" uuid not null,
  "type" contact_type not null,
  "code" text not null,
  "legal_name" text not null,
  "display_name" text not null,
  "tax_number" text,
  "email" text,
  "phone" text,
  "receivable_account_id" uuid,
  "payable_account_id" uuid,
  "is_active" boolean default true not null,
  "created_at" timestamp with time zone default now() not null,
  "address_line" text,
  "city" text,
  "region" text,
  "postal_code" text,
  "country" text,
  "additional_number" text,
  "is_vat_registered" boolean default false not null
);

create table "public"."cost_centers" (
  "id" uuid default gen_random_uuid() not null,
  "organization_id" uuid not null,
  "code" text not null,
  "name" text not null,
  "parent_id" uuid,
  "is_active" boolean default true not null
);

create table "public"."credit_note_allocations" (
  "id" uuid default gen_random_uuid() not null,
  "credit_note_id" uuid not null,
  "sales_invoice_id" uuid,
  "purchase_invoice_id" uuid,
  "allocated_amount" numeric(20,4) not null
);

create table "public"."credit_note_lines" (
  "id" uuid default gen_random_uuid() not null,
  "credit_note_id" uuid not null,
  "line_no" integer not null,
  "description" text not null,
  "account_id" uuid not null,
  "quantity" numeric(20,6) default 1 not null,
  "unit_price" numeric(20,6) not null,
  "discount_amount" numeric(20,4) default 0 not null,
  "tax_code_id" uuid,
  "cost_center_id" uuid,
  "project_id" uuid,
  "line_net" numeric(20,4) not null,
  "tax_amount" numeric(20,4) default 0 not null,
  "line_total" numeric(20,4) not null,
  "item_id" uuid
);

create table "public"."credit_notes" (
  "id" uuid default gen_random_uuid() not null,
  "organization_id" uuid not null,
  "branch_id" uuid,
  "note_no" text not null,
  "note_type" credit_note_type not null,
  "contact_id" uuid not null,
  "note_date" date not null,
  "currency" character(3) not null,
  "exchange_rate" numeric(24,10) default 1 not null,
  "status" document_status default 'draft'::document_status not null,
  "subtotal" numeric(20,4) default 0 not null,
  "tax_total" numeric(20,4) default 0 not null,
  "grand_total" numeric(20,4) default 0 not null,
  "source_sales_invoice_id" uuid,
  "source_purchase_invoice_id" uuid,
  "journal_entry_id" uuid,
  "created_at" timestamp with time zone default now() not null,
  "zatca_document_type" text,
  "zatca_uuid" uuid,
  "issued_at" timestamp with time zone,
  "seller_snapshot" jsonb,
  "buyer_snapshot" jsonb,
  "zatca_qr_payload" text,
  "zatca_compliance_version" text,
  "adjustment_kind" text default 'credit'::text not null,
  "reason" text
);

create table "public"."currencies" (
  "code" character(3) not null,
  "name" text not null,
  "decimals" smallint default 2 not null
);

create table "public"."exchange_rates" (
  "id" uuid default gen_random_uuid() not null,
  "organization_id" uuid not null,
  "rate_date" date not null,
  "from_currency" character(3) not null,
  "to_currency" character(3) not null,
  "rate" numeric(24,10) not null
);

create table "public"."fiscal_periods" (
  "id" uuid default gen_random_uuid() not null,
  "fiscal_year_id" uuid not null,
  "period_no" integer not null,
  "name" text not null,
  "starts_on" date not null,
  "ends_on" date not null,
  "status" period_status default 'open'::period_status not null,
  "closed_at" timestamp with time zone
);

create table "public"."fiscal_years" (
  "id" uuid default gen_random_uuid() not null,
  "organization_id" uuid not null,
  "name" text not null,
  "starts_on" date not null,
  "ends_on" date not null,
  "is_closed" boolean default false not null
);

create table "public"."inventory_locations" (
  "id" uuid default gen_random_uuid() not null,
  "organization_id" uuid not null,
  "branch_id" uuid,
  "code" text not null,
  "name" text not null,
  "is_default" boolean default false not null,
  "is_active" boolean default true not null,
  "created_at" timestamp with time zone default now() not null
);

create table "public"."inventory_movements" (
  "id" uuid default gen_random_uuid() not null,
  "organization_id" uuid not null,
  "item_id" uuid not null,
  "location_id" uuid not null,
  "movement_date" date not null,
  "quantity" numeric(20,6) not null,
  "unit_cost" numeric(20,4) default 0 not null,
  "source_type" text default 'adjustment'::text not null,
  "source_id" uuid,
  "reference" text,
  "notes" text,
  "created_by" uuid,
  "created_at" timestamp with time zone default now() not null
);

create table "public"."items" (
  "id" uuid default gen_random_uuid() not null,
  "organization_id" uuid not null,
  "sku" text not null,
  "barcode" text,
  "name_en" text not null,
  "name_ar" text,
  "description" text,
  "kind" item_kind default 'service'::item_kind not null,
  "uom" text default 'EA'::text not null,
  "sales_price" numeric(20,4) default 0 not null,
  "purchase_price" numeric(20,4) default 0 not null,
  "revenue_account_id" uuid,
  "expense_account_id" uuid,
  "inventory_account_id" uuid,
  "cogs_account_id" uuid,
  "sales_tax_code_id" uuid,
  "purchase_tax_code_id" uuid,
  "track_inventory" boolean default false not null,
  "is_active" boolean default true not null,
  "created_at" timestamp with time zone default now() not null,
  "updated_at" timestamp with time zone default now() not null,
  "minimum_stock" numeric(20,6) default 0 not null,
  "reorder_point" numeric(20,6) default 0 not null,
  "safety_stock" numeric(20,6) default 0 not null
);

create table "public"."journal_entries" (
  "id" uuid default gen_random_uuid() not null,
  "organization_id" uuid not null,
  "branch_id" uuid,
  "fiscal_period_id" uuid not null,
  "entry_no" bigint,
  "entry_date" date not null,
  "reference" text,
  "description" text,
  "source_type" text,
  "source_id" uuid,
  "currency" character(3) not null,
  "exchange_rate" numeric(24,10) default 1 not null,
  "status" journal_status default 'draft'::journal_status not null,
  "posted_at" timestamp with time zone,
  "posted_by" uuid,
  "reversed_entry_id" uuid,
  "created_at" timestamp with time zone default now() not null,
  "created_by" uuid
);

create table "public"."journal_lines" (
  "id" uuid default gen_random_uuid() not null,
  "journal_entry_id" uuid not null,
  "line_no" integer not null,
  "account_id" uuid not null,
  "description" text,
  "debit" numeric(20,4) default 0 not null,
  "credit" numeric(20,4) default 0 not null,
  "debit_base" numeric(20,4) default 0 not null,
  "credit_base" numeric(20,4) default 0 not null,
  "contact_id" uuid,
  "cost_center_id" uuid,
  "project_id" uuid,
  "tax_code_id" uuid
);

create table "public"."journal_number_sequences" (
  "organization_id" uuid not null,
  "last_number" bigint default 0 not null
);

create table "public"."opening_balance_batches" (
  "id" uuid default gen_random_uuid() not null,
  "organization_id" uuid not null,
  "fiscal_year_id" uuid not null,
  "effective_date" date not null,
  "reference" text,
  "status" text default 'draft'::text not null,
  "journal_entry_id" uuid,
  "created_at" timestamp with time zone default now() not null,
  "posted_at" timestamp with time zone
);

create table "public"."opening_balance_lines" (
  "id" uuid default gen_random_uuid() not null,
  "batch_id" uuid not null,
  "line_no" integer not null,
  "account_id" uuid not null,
  "debit" numeric(20,4) default 0 not null,
  "credit" numeric(20,4) default 0 not null,
  "description" text
);

create table "public"."organization_invitations" (
  "id" uuid default gen_random_uuid() not null,
  "organization_id" uuid not null,
  "email" text not null,
  "role_id" uuid not null,
  "invited_by" uuid not null,
  "token" text not null,
  "status" text default 'pending'::text not null,
  "expires_at" timestamp with time zone not null,
  "accepted_at" timestamp with time zone,
  "created_at" timestamp with time zone default now() not null
);

create table "public"."organization_users" (
  "organization_id" uuid not null,
  "user_id" uuid not null,
  "default_branch_id" uuid,
  "is_active" boolean default true not null,
  "joined_at" timestamp with time zone default now() not null
);

create table "public"."organizations" (
  "id" uuid default gen_random_uuid() not null,
  "legal_name" text not null,
  "display_name" text not null,
  "tax_number" text,
  "base_currency" character(3) not null,
  "timezone" text default 'Asia/Riyadh'::text not null,
  "created_at" timestamp with time zone default now() not null,
  "updated_at" timestamp with time zone default now() not null,
  "commercial_registration" text,
  "address_line" text,
  "city" text,
  "country" text default 'Saudi Arabia'::text,
  "phone" text,
  "email" text,
  "website" text,
  "logo_url" text,
  "invoice_footer" text,
  "region" text,
  "zatca_phase1_enabled" boolean default false not null
);

create table "public"."payment_allocations" (
  "id" uuid default gen_random_uuid() not null,
  "payment_id" uuid not null,
  "sales_invoice_id" uuid,
  "purchase_invoice_id" uuid,
  "allocated_amount" numeric(20,4) not null
);

create table "public"."payments" (
  "id" uuid default gen_random_uuid() not null,
  "organization_id" uuid not null,
  "branch_id" uuid,
  "payment_no" text not null,
  "payment_date" date not null,
  "direction" payment_direction not null,
  "contact_id" uuid,
  "bank_or_cash_account_id" uuid not null,
  "currency" character(3) not null,
  "exchange_rate" numeric(24,10) default 1 not null,
  "amount" numeric(20,4) not null,
  "status" document_status default 'draft'::document_status not null,
  "reference" text,
  "journal_entry_id" uuid,
  "created_at" timestamp with time zone default now() not null
);

create table "public"."projects" (
  "id" uuid default gen_random_uuid() not null,
  "organization_id" uuid not null,
  "code" text not null,
  "name" text not null,
  "starts_on" date,
  "ends_on" date,
  "is_active" boolean default true not null
);

create table "public"."purchase_invoice_lines" (
  "id" uuid default gen_random_uuid() not null,
  "invoice_id" uuid not null,
  "line_no" integer not null,
  "description" text not null,
  "expense_account_id" uuid not null,
  "quantity" numeric(20,6) default 1 not null,
  "unit_price" numeric(20,6) not null,
  "discount_amount" numeric(20,4) default 0 not null,
  "tax_code_id" uuid,
  "cost_center_id" uuid,
  "project_id" uuid,
  "line_net" numeric(20,4) not null,
  "tax_amount" numeric(20,4) default 0 not null,
  "line_total" numeric(20,4) not null,
  "item_id" uuid
);

create table "public"."purchase_invoices" (
  "id" uuid default gen_random_uuid() not null,
  "organization_id" uuid not null,
  "branch_id" uuid,
  "invoice_no" text not null,
  "supplier_id" uuid not null,
  "invoice_date" date not null,
  "due_date" date,
  "currency" character(3) not null,
  "exchange_rate" numeric(24,10) default 1 not null,
  "status" document_status default 'draft'::document_status not null,
  "subtotal" numeric(20,4) default 0 not null,
  "tax_total" numeric(20,4) default 0 not null,
  "grand_total" numeric(20,4) default 0 not null,
  "journal_entry_id" uuid,
  "created_at" timestamp with time zone default now() not null
);

create table "public"."roles" (
  "id" uuid default gen_random_uuid() not null,
  "organization_id" uuid not null,
  "code" text not null,
  "name" text not null,
  "is_system" boolean default false not null
);

create table "public"."sales_invoice_lines" (
  "id" uuid default gen_random_uuid() not null,
  "invoice_id" uuid not null,
  "line_no" integer not null,
  "description" text not null,
  "revenue_account_id" uuid not null,
  "quantity" numeric(20,6) default 1 not null,
  "unit_price" numeric(20,6) not null,
  "discount_amount" numeric(20,4) default 0 not null,
  "tax_code_id" uuid,
  "cost_center_id" uuid,
  "project_id" uuid,
  "line_net" numeric(20,4) not null,
  "tax_amount" numeric(20,4) default 0 not null,
  "line_total" numeric(20,4) not null,
  "item_id" uuid
);

create table "public"."sales_invoices" (
  "id" uuid default gen_random_uuid() not null,
  "organization_id" uuid not null,
  "branch_id" uuid,
  "invoice_no" text not null,
  "customer_id" uuid not null,
  "invoice_date" date not null,
  "due_date" date,
  "currency" character(3) not null,
  "exchange_rate" numeric(24,10) default 1 not null,
  "status" document_status default 'draft'::document_status not null,
  "subtotal" numeric(20,4) default 0 not null,
  "tax_total" numeric(20,4) default 0 not null,
  "grand_total" numeric(20,4) default 0 not null,
  "journal_entry_id" uuid,
  "created_at" timestamp with time zone default now() not null,
  "zatca_document_type" text default 'standard'::text not null,
  "zatca_uuid" uuid,
  "issued_at" timestamp with time zone,
  "seller_snapshot" jsonb,
  "buyer_snapshot" jsonb,
  "zatca_qr_payload" text,
  "zatca_compliance_version" text
);

create table "public"."sales_order_lines" (
  "id" uuid default gen_random_uuid() not null,
  "order_id" uuid not null,
  "line_no" integer not null,
  "description" text not null,
  "revenue_account_id" uuid not null,
  "quantity" numeric(20,6) default 1 not null,
  "unit_price" numeric(20,4) default 0 not null,
  "discount_amount" numeric(20,4) default 0 not null,
  "tax_code_id" uuid,
  "line_net" numeric(20,4) default 0 not null,
  "tax_amount" numeric(20,4) default 0 not null,
  "line_total" numeric(20,4) default 0 not null,
  "item_id" uuid
);

create table "public"."sales_orders" (
  "id" uuid default gen_random_uuid() not null,
  "organization_id" uuid not null,
  "branch_id" uuid,
  "order_no" text not null,
  "customer_id" uuid not null,
  "order_date" date not null,
  "expected_date" date,
  "currency" character(3) default 'SAR'::bpchar not null,
  "status" text default 'draft'::text not null,
  "subtotal" numeric(20,4) default 0 not null,
  "tax_total" numeric(20,4) default 0 not null,
  "grand_total" numeric(20,4) default 0 not null,
  "source_quote_id" uuid,
  "converted_invoice_id" uuid,
  "created_at" timestamp with time zone default now() not null
);

create table "public"."sales_quote_lines" (
  "id" uuid default gen_random_uuid() not null,
  "quote_id" uuid not null,
  "line_no" integer not null,
  "description" text not null,
  "revenue_account_id" uuid not null,
  "quantity" numeric(20,6) default 1 not null,
  "unit_price" numeric(20,4) default 0 not null,
  "discount_amount" numeric(20,4) default 0 not null,
  "tax_code_id" uuid,
  "line_net" numeric(20,4) default 0 not null,
  "tax_amount" numeric(20,4) default 0 not null,
  "line_total" numeric(20,4) default 0 not null,
  "item_id" uuid
);

create table "public"."sales_quotes" (
  "id" uuid default gen_random_uuid() not null,
  "organization_id" uuid not null,
  "branch_id" uuid,
  "quote_no" text not null,
  "customer_id" uuid not null,
  "quote_date" date not null,
  "valid_until" date,
  "currency" character(3) default 'SAR'::bpchar not null,
  "status" text default 'draft'::text not null,
  "subtotal" numeric(20,4) default 0 not null,
  "tax_total" numeric(20,4) default 0 not null,
  "grand_total" numeric(20,4) default 0 not null,
  "converted_order_id" uuid,
  "converted_invoice_id" uuid,
  "created_at" timestamp with time zone default now() not null
);

create table "public"."tax_codes" (
  "id" uuid default gen_random_uuid() not null,
  "organization_id" uuid not null,
  "code" text not null,
  "name" text not null,
  "rate" numeric(9,6) not null,
  "input_tax_account_id" uuid,
  "output_tax_account_id" uuid,
  "is_active" boolean default true not null
);

create table "public"."user_roles" (
  "organization_id" uuid not null,
  "user_id" uuid not null,
  "role_id" uuid not null
);

create table "public"."zatca_document_sequences" (
  "organization_id" uuid not null,
  "next_value" bigint default 1 not null,
  "updated_at" timestamp with time zone default now() not null
);

alter table "public"."account_groups" add constraint "account_groups_organization_id_code_key" UNIQUE (organization_id, code);

alter table "public"."account_groups" add constraint "account_groups_pkey" PRIMARY KEY (id);

alter table "public"."accounting_locks" add constraint "accounting_locks_organization_id_lock_type_key" UNIQUE (organization_id, lock_type);

alter table "public"."accounting_locks" add constraint "accounting_locks_pkey" PRIMARY KEY (id);

alter table "public"."accounting_settings" add constraint "accounting_settings_pkey" PRIMARY KEY (organization_id);

alter table "public"."accounts" add constraint "accounts_organization_id_code_key" UNIQUE (organization_id, code);

alter table "public"."accounts" add constraint "accounts_pkey" PRIMARY KEY (id);

alter table "public"."app_users" add constraint "app_users_auth_user_id_key" UNIQUE (auth_user_id);

alter table "public"."app_users" add constraint "app_users_email_key" UNIQUE (email);

alter table "public"."app_users" add constraint "app_users_pkey" PRIMARY KEY (id);

alter table "public"."audit_logs" add constraint "audit_logs_pkey" PRIMARY KEY (id);

alter table "public"."bank_accounts" add constraint "bank_accounts_organization_id_code_key" UNIQUE (organization_id, code);

alter table "public"."bank_accounts" add constraint "bank_accounts_pkey" PRIMARY KEY (id);

alter table "public"."bank_statement_lines" add constraint "bank_statement_lines_bank_statement_id_line_no_key" UNIQUE (bank_statement_id, line_no);

alter table "public"."bank_statement_lines" add constraint "bank_statement_lines_matched_journal_line_id_key" UNIQUE (matched_journal_line_id);

alter table "public"."bank_statement_lines" add constraint "bank_statement_lines_pkey" PRIMARY KEY (id);

alter table "public"."bank_statements" add constraint "bank_statements_pkey" PRIMARY KEY (id);

alter table "public"."branches" add constraint "branches_organization_id_code_key" UNIQUE (organization_id, code);

alter table "public"."branches" add constraint "branches_pkey" PRIMARY KEY (id);

alter table "public"."contacts" add constraint "contacts_organization_id_code_key" UNIQUE (organization_id, code);

alter table "public"."contacts" add constraint "contacts_pkey" PRIMARY KEY (id);

alter table "public"."cost_centers" add constraint "cost_centers_organization_id_code_key" UNIQUE (organization_id, code);

alter table "public"."cost_centers" add constraint "cost_centers_pkey" PRIMARY KEY (id);

alter table "public"."credit_note_allocations" add constraint "credit_note_allocations_pkey" PRIMARY KEY (id);

alter table "public"."credit_note_lines" add constraint "credit_note_lines_credit_note_id_line_no_key" UNIQUE (credit_note_id, line_no);

alter table "public"."credit_note_lines" add constraint "credit_note_lines_pkey" PRIMARY KEY (id);

alter table "public"."credit_notes" add constraint "credit_notes_organization_id_note_no_key" UNIQUE (organization_id, note_no);

alter table "public"."credit_notes" add constraint "credit_notes_pkey" PRIMARY KEY (id);

alter table "public"."currencies" add constraint "currencies_pkey" PRIMARY KEY (code);

alter table "public"."exchange_rates" add constraint "exchange_rates_organization_id_rate_date_from_currency_to_c_key" UNIQUE (organization_id, rate_date, from_currency, to_currency);

alter table "public"."exchange_rates" add constraint "exchange_rates_pkey" PRIMARY KEY (id);

alter table "public"."fiscal_periods" add constraint "fiscal_periods_fiscal_year_id_period_no_key" UNIQUE (fiscal_year_id, period_no);

alter table "public"."fiscal_periods" add constraint "fiscal_periods_pkey" PRIMARY KEY (id);

alter table "public"."fiscal_years" add constraint "fiscal_years_organization_id_starts_on_ends_on_key" UNIQUE (organization_id, starts_on, ends_on);

alter table "public"."fiscal_years" add constraint "fiscal_years_pkey" PRIMARY KEY (id);

alter table "public"."inventory_locations" add constraint "inventory_locations_organization_id_code_key" UNIQUE (organization_id, code);

alter table "public"."inventory_locations" add constraint "inventory_locations_pkey" PRIMARY KEY (id);

alter table "public"."inventory_movements" add constraint "inventory_movements_pkey" PRIMARY KEY (id);

alter table "public"."items" add constraint "items_organization_id_sku_key" UNIQUE (organization_id, sku);

alter table "public"."items" add constraint "items_pkey" PRIMARY KEY (id);

alter table "public"."journal_entries" add constraint "journal_entries_organization_id_entry_no_key" UNIQUE (organization_id, entry_no);

alter table "public"."journal_entries" add constraint "journal_entries_pkey" PRIMARY KEY (id);

alter table "public"."journal_lines" add constraint "journal_lines_journal_entry_id_line_no_key" UNIQUE (journal_entry_id, line_no);

alter table "public"."journal_lines" add constraint "journal_lines_pkey" PRIMARY KEY (id);

alter table "public"."journal_number_sequences" add constraint "journal_number_sequences_pkey" PRIMARY KEY (organization_id);

alter table "public"."opening_balance_batches" add constraint "opening_balance_batches_pkey" PRIMARY KEY (id);

alter table "public"."opening_balance_lines" add constraint "opening_balance_lines_batch_id_line_no_key" UNIQUE (batch_id, line_no);

alter table "public"."opening_balance_lines" add constraint "opening_balance_lines_pkey" PRIMARY KEY (id);

alter table "public"."organization_invitations" add constraint "organization_invitations_pkey" PRIMARY KEY (id);

alter table "public"."organization_invitations" add constraint "organization_invitations_token_key" UNIQUE (token);

alter table "public"."organization_users" add constraint "organization_users_pkey" PRIMARY KEY (organization_id, user_id);

alter table "public"."organizations" add constraint "organizations_pkey" PRIMARY KEY (id);

alter table "public"."payment_allocations" add constraint "payment_allocations_pkey" PRIMARY KEY (id);

alter table "public"."payments" add constraint "payments_organization_id_payment_no_key" UNIQUE (organization_id, payment_no);

alter table "public"."payments" add constraint "payments_pkey" PRIMARY KEY (id);

alter table "public"."projects" add constraint "projects_organization_id_code_key" UNIQUE (organization_id, code);

alter table "public"."projects" add constraint "projects_pkey" PRIMARY KEY (id);

alter table "public"."purchase_invoice_lines" add constraint "purchase_invoice_lines_invoice_id_line_no_key" UNIQUE (invoice_id, line_no);

alter table "public"."purchase_invoice_lines" add constraint "purchase_invoice_lines_pkey" PRIMARY KEY (id);

alter table "public"."purchase_invoices" add constraint "purchase_invoices_organization_id_invoice_no_key" UNIQUE (organization_id, invoice_no);

alter table "public"."purchase_invoices" add constraint "purchase_invoices_pkey" PRIMARY KEY (id);

alter table "public"."roles" add constraint "roles_organization_id_code_key" UNIQUE (organization_id, code);

alter table "public"."roles" add constraint "roles_pkey" PRIMARY KEY (id);

alter table "public"."sales_invoice_lines" add constraint "sales_invoice_lines_invoice_id_line_no_key" UNIQUE (invoice_id, line_no);

alter table "public"."sales_invoice_lines" add constraint "sales_invoice_lines_pkey" PRIMARY KEY (id);

alter table "public"."sales_invoices" add constraint "sales_invoices_organization_id_invoice_no_key" UNIQUE (organization_id, invoice_no);

alter table "public"."sales_invoices" add constraint "sales_invoices_pkey" PRIMARY KEY (id);

alter table "public"."sales_order_lines" add constraint "sales_order_lines_order_id_line_no_key" UNIQUE (order_id, line_no);

alter table "public"."sales_order_lines" add constraint "sales_order_lines_pkey" PRIMARY KEY (id);

alter table "public"."sales_orders" add constraint "sales_orders_organization_id_order_no_key" UNIQUE (organization_id, order_no);

alter table "public"."sales_orders" add constraint "sales_orders_pkey" PRIMARY KEY (id);

alter table "public"."sales_quote_lines" add constraint "sales_quote_lines_pkey" PRIMARY KEY (id);

alter table "public"."sales_quote_lines" add constraint "sales_quote_lines_quote_id_line_no_key" UNIQUE (quote_id, line_no);

alter table "public"."sales_quotes" add constraint "sales_quotes_organization_id_quote_no_key" UNIQUE (organization_id, quote_no);

alter table "public"."sales_quotes" add constraint "sales_quotes_pkey" PRIMARY KEY (id);

alter table "public"."tax_codes" add constraint "tax_codes_organization_id_code_key" UNIQUE (organization_id, code);

alter table "public"."tax_codes" add constraint "tax_codes_pkey" PRIMARY KEY (id);

alter table "public"."user_roles" add constraint "user_roles_pkey" PRIMARY KEY (organization_id, user_id, role_id);

alter table "public"."zatca_document_sequences" add constraint "zatca_document_sequences_pkey" PRIMARY KEY (organization_id);

alter table "public"."accounting_locks" add constraint "accounting_locks_lock_type_check" CHECK (lock_type = ANY (ARRAY['soft'::text, 'hard'::text]));

alter table "public"."bank_statement_lines" add constraint "bank_statement_lines_amount_check" CHECK (amount <> 0::numeric);

alter table "public"."bank_statement_lines" add constraint "bank_statement_lines_line_no_check" CHECK (line_no > 0);

alter table "public"."bank_statements" add constraint "bank_statements_check" CHECK (ends_on >= starts_on);

alter table "public"."bank_statements" add constraint "bank_statements_status_check" CHECK (status = ANY (ARRAY['draft'::text, 'reconciled'::text, 'closed'::text]));

alter table "public"."credit_note_allocations" add constraint "credit_note_allocations_allocated_amount_check" CHECK (allocated_amount > 0::numeric);

alter table "public"."credit_note_allocations" add constraint "credit_note_allocations_check" CHECK (sales_invoice_id IS NOT NULL AND purchase_invoice_id IS NULL OR sales_invoice_id IS NULL AND purchase_invoice_id IS NOT NULL);

alter table "public"."credit_note_lines" add constraint "credit_note_lines_discount_amount_check" CHECK (discount_amount >= 0::numeric);

alter table "public"."credit_note_lines" add constraint "credit_note_lines_line_net_check" CHECK (line_net >= 0::numeric);

alter table "public"."credit_note_lines" add constraint "credit_note_lines_line_no_check" CHECK (line_no > 0);

alter table "public"."credit_note_lines" add constraint "credit_note_lines_line_total_check" CHECK (line_total >= 0::numeric);

alter table "public"."credit_note_lines" add constraint "credit_note_lines_quantity_check" CHECK (quantity > 0::numeric);

alter table "public"."credit_note_lines" add constraint "credit_note_lines_tax_amount_check" CHECK (tax_amount >= 0::numeric);

alter table "public"."credit_note_lines" add constraint "credit_note_lines_unit_price_check" CHECK (unit_price >= 0::numeric);

alter table "public"."credit_notes" add constraint "credit_notes_adjustment_kind_check" CHECK (adjustment_kind = ANY (ARRAY['credit'::text, 'debit'::text]));

alter table "public"."credit_notes" add constraint "credit_notes_check" CHECK (note_type = 'sales'::credit_note_type AND source_purchase_invoice_id IS NULL OR note_type = 'purchase'::credit_note_type AND source_sales_invoice_id IS NULL);

alter table "public"."credit_notes" add constraint "credit_notes_exchange_rate_check" CHECK (exchange_rate > 0::numeric);

alter table "public"."credit_notes" add constraint "credit_notes_grand_total_check" CHECK (grand_total >= 0::numeric);

alter table "public"."credit_notes" add constraint "credit_notes_subtotal_check" CHECK (subtotal >= 0::numeric);

alter table "public"."credit_notes" add constraint "credit_notes_tax_total_check" CHECK (tax_total >= 0::numeric);

alter table "public"."credit_notes" add constraint "credit_notes_zatca_document_type_check" CHECK (zatca_document_type IS NULL OR (zatca_document_type = ANY (ARRAY['standard'::text, 'simplified'::text])));

alter table "public"."currencies" add constraint "currencies_decimals_check" CHECK (decimals >= 0 AND decimals <= 6);

alter table "public"."exchange_rates" add constraint "exchange_rates_check" CHECK (from_currency <> to_currency);

alter table "public"."exchange_rates" add constraint "exchange_rates_rate_check" CHECK (rate > 0::numeric);

alter table "public"."fiscal_periods" add constraint "fiscal_periods_check" CHECK (ends_on >= starts_on);

alter table "public"."fiscal_periods" add constraint "fiscal_periods_period_no_check" CHECK (period_no > 0);

alter table "public"."fiscal_years" add constraint "fiscal_years_check" CHECK (ends_on >= starts_on);

alter table "public"."inventory_movements" add constraint "inventory_movements_quantity_check" CHECK (quantity <> 0::numeric);

alter table "public"."items" add constraint "items_stock_thresholds_nonnegative" CHECK (minimum_stock >= 0::numeric AND reorder_point >= 0::numeric AND safety_stock >= 0::numeric);

alter table "public"."journal_entries" add constraint "journal_entries_check" CHECK (status = 'draft'::journal_status AND posted_at IS NULL OR (status = ANY (ARRAY['posted'::journal_status, 'reversed'::journal_status])) AND posted_at IS NOT NULL);

alter table "public"."journal_entries" add constraint "journal_entries_exchange_rate_check" CHECK (exchange_rate > 0::numeric);

alter table "public"."journal_lines" add constraint "journal_lines_check" CHECK (debit > 0::numeric AND credit = 0::numeric OR credit > 0::numeric AND debit = 0::numeric);

alter table "public"."journal_lines" add constraint "journal_lines_check1" CHECK (debit_base > 0::numeric AND credit_base = 0::numeric OR credit_base > 0::numeric AND debit_base = 0::numeric);

alter table "public"."journal_lines" add constraint "journal_lines_credit_base_check" CHECK (credit_base >= 0::numeric);

alter table "public"."journal_lines" add constraint "journal_lines_credit_check" CHECK (credit >= 0::numeric);

alter table "public"."journal_lines" add constraint "journal_lines_debit_base_check" CHECK (debit_base >= 0::numeric);

alter table "public"."journal_lines" add constraint "journal_lines_debit_check" CHECK (debit >= 0::numeric);

alter table "public"."journal_lines" add constraint "journal_lines_line_no_check" CHECK (line_no > 0);

alter table "public"."journal_number_sequences" add constraint "journal_number_sequences_last_number_check" CHECK (last_number >= 0);

alter table "public"."opening_balance_batches" add constraint "opening_balance_batches_status_check" CHECK (status = ANY (ARRAY['draft'::text, 'posted'::text]));

alter table "public"."opening_balance_lines" add constraint "opening_balance_lines_check" CHECK (debit > 0::numeric AND credit = 0::numeric OR credit > 0::numeric AND debit = 0::numeric);

alter table "public"."opening_balance_lines" add constraint "opening_balance_lines_credit_check" CHECK (credit >= 0::numeric);

alter table "public"."opening_balance_lines" add constraint "opening_balance_lines_debit_check" CHECK (debit >= 0::numeric);

alter table "public"."opening_balance_lines" add constraint "opening_balance_lines_line_no_check" CHECK (line_no > 0);

alter table "public"."organization_invitations" add constraint "organization_invitations_email_lower" CHECK (email = lower(email));

alter table "public"."organization_invitations" add constraint "organization_invitations_status_check" CHECK (status = ANY (ARRAY['pending'::text, 'accepted'::text, 'expired'::text, 'revoked'::text]));

alter table "public"."payment_allocations" add constraint "payment_allocations_allocated_amount_check" CHECK (allocated_amount > 0::numeric);

alter table "public"."payment_allocations" add constraint "payment_allocations_check" CHECK (sales_invoice_id IS NOT NULL AND purchase_invoice_id IS NULL OR sales_invoice_id IS NULL AND purchase_invoice_id IS NOT NULL);

alter table "public"."payments" add constraint "payments_amount_check" CHECK (amount > 0::numeric);

alter table "public"."payments" add constraint "payments_exchange_rate_check" CHECK (exchange_rate > 0::numeric);

alter table "public"."purchase_invoice_lines" add constraint "purchase_invoice_lines_discount_amount_check" CHECK (discount_amount >= 0::numeric);

alter table "public"."purchase_invoice_lines" add constraint "purchase_invoice_lines_line_net_check" CHECK (line_net >= 0::numeric);

alter table "public"."purchase_invoice_lines" add constraint "purchase_invoice_lines_line_no_check" CHECK (line_no > 0);

alter table "public"."purchase_invoice_lines" add constraint "purchase_invoice_lines_line_total_check" CHECK (line_total >= 0::numeric);

alter table "public"."purchase_invoice_lines" add constraint "purchase_invoice_lines_quantity_check" CHECK (quantity > 0::numeric);

alter table "public"."purchase_invoice_lines" add constraint "purchase_invoice_lines_tax_amount_check" CHECK (tax_amount >= 0::numeric);

alter table "public"."purchase_invoice_lines" add constraint "purchase_invoice_lines_unit_price_check" CHECK (unit_price >= 0::numeric);

alter table "public"."purchase_invoices" add constraint "purchase_invoices_check" CHECK (due_date IS NULL OR due_date >= invoice_date);

alter table "public"."purchase_invoices" add constraint "purchase_invoices_exchange_rate_check" CHECK (exchange_rate > 0::numeric);

alter table "public"."purchase_invoices" add constraint "purchase_invoices_grand_total_check" CHECK (grand_total >= 0::numeric);

alter table "public"."purchase_invoices" add constraint "purchase_invoices_subtotal_check" CHECK (subtotal >= 0::numeric);

alter table "public"."purchase_invoices" add constraint "purchase_invoices_tax_total_check" CHECK (tax_total >= 0::numeric);

alter table "public"."sales_invoice_lines" add constraint "sales_invoice_lines_discount_amount_check" CHECK (discount_amount >= 0::numeric);

alter table "public"."sales_invoice_lines" add constraint "sales_invoice_lines_line_net_check" CHECK (line_net >= 0::numeric);

alter table "public"."sales_invoice_lines" add constraint "sales_invoice_lines_line_no_check" CHECK (line_no > 0);

alter table "public"."sales_invoice_lines" add constraint "sales_invoice_lines_line_total_check" CHECK (line_total >= 0::numeric);

alter table "public"."sales_invoice_lines" add constraint "sales_invoice_lines_quantity_check" CHECK (quantity > 0::numeric);

alter table "public"."sales_invoice_lines" add constraint "sales_invoice_lines_tax_amount_check" CHECK (tax_amount >= 0::numeric);

alter table "public"."sales_invoice_lines" add constraint "sales_invoice_lines_unit_price_check" CHECK (unit_price >= 0::numeric);

alter table "public"."sales_invoices" add constraint "sales_invoices_check" CHECK (due_date IS NULL OR due_date >= invoice_date);

alter table "public"."sales_invoices" add constraint "sales_invoices_exchange_rate_check" CHECK (exchange_rate > 0::numeric);

alter table "public"."sales_invoices" add constraint "sales_invoices_grand_total_check" CHECK (grand_total >= 0::numeric);

alter table "public"."sales_invoices" add constraint "sales_invoices_subtotal_check" CHECK (subtotal >= 0::numeric);

alter table "public"."sales_invoices" add constraint "sales_invoices_tax_total_check" CHECK (tax_total >= 0::numeric);

alter table "public"."sales_invoices" add constraint "sales_invoices_zatca_document_type_check" CHECK (zatca_document_type = ANY (ARRAY['standard'::text, 'simplified'::text]));

alter table "public"."sales_orders" add constraint "sales_orders_status_check" CHECK (status = ANY (ARRAY['draft'::text, 'confirmed'::text, 'fulfilled'::text, 'cancelled'::text, 'converted'::text]));

alter table "public"."sales_quotes" add constraint "sales_quotes_status_check" CHECK (status = ANY (ARRAY['draft'::text, 'sent'::text, 'accepted'::text, 'rejected'::text, 'expired'::text, 'converted'::text]));

alter table "public"."tax_codes" add constraint "tax_codes_rate_check" CHECK (rate >= 0::numeric);

alter table "public"."zatca_document_sequences" add constraint "zatca_document_sequences_next_value_check" CHECK (next_value > 0);

alter table "public"."account_groups" add constraint "account_groups_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table "public"."account_groups" add constraint "account_groups_parent_id_fkey" FOREIGN KEY (parent_id) REFERENCES account_groups(id);

alter table "public"."accounting_locks" add constraint "accounting_locks_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table "public"."accounting_settings" add constraint "accounting_settings_default_cash_account_id_fkey" FOREIGN KEY (default_cash_account_id) REFERENCES accounts(id);

alter table "public"."accounting_settings" add constraint "accounting_settings_default_payable_account_id_fkey" FOREIGN KEY (default_payable_account_id) REFERENCES accounts(id);

alter table "public"."accounting_settings" add constraint "accounting_settings_default_purchase_expense_account_id_fkey" FOREIGN KEY (default_purchase_expense_account_id) REFERENCES accounts(id);

alter table "public"."accounting_settings" add constraint "accounting_settings_default_receivable_account_id_fkey" FOREIGN KEY (default_receivable_account_id) REFERENCES accounts(id);

alter table "public"."accounting_settings" add constraint "accounting_settings_default_sales_revenue_account_id_fkey" FOREIGN KEY (default_sales_revenue_account_id) REFERENCES accounts(id);

alter table "public"."accounting_settings" add constraint "accounting_settings_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table "public"."accounting_settings" add constraint "accounting_settings_retained_earnings_account_id_fkey" FOREIGN KEY (retained_earnings_account_id) REFERENCES accounts(id);

alter table "public"."accounts" add constraint "accounts_group_id_fkey" FOREIGN KEY (group_id) REFERENCES account_groups(id);

alter table "public"."accounts" add constraint "accounts_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table "public"."accounts" add constraint "accounts_parent_id_fkey" FOREIGN KEY (parent_id) REFERENCES accounts(id);

alter table "public"."app_users" add constraint "app_users_auth_user_id_fkey" FOREIGN KEY (auth_user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table "public"."audit_logs" add constraint "audit_logs_actor_user_id_fkey" FOREIGN KEY (actor_user_id) REFERENCES app_users(id);

alter table "public"."audit_logs" add constraint "audit_logs_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table "public"."bank_accounts" add constraint "bank_accounts_account_id_fkey" FOREIGN KEY (account_id) REFERENCES accounts(id);

alter table "public"."bank_accounts" add constraint "bank_accounts_branch_id_fkey" FOREIGN KEY (branch_id) REFERENCES branches(id);

alter table "public"."bank_accounts" add constraint "bank_accounts_currency_fkey" FOREIGN KEY (currency) REFERENCES currencies(code);

alter table "public"."bank_accounts" add constraint "bank_accounts_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table "public"."bank_statement_lines" add constraint "bank_statement_lines_bank_statement_id_fkey" FOREIGN KEY (bank_statement_id) REFERENCES bank_statements(id) ON DELETE CASCADE;

alter table "public"."bank_statement_lines" add constraint "bank_statement_lines_matched_journal_line_id_fkey" FOREIGN KEY (matched_journal_line_id) REFERENCES journal_lines(id);

alter table "public"."bank_statements" add constraint "bank_statements_bank_account_id_fkey" FOREIGN KEY (bank_account_id) REFERENCES bank_accounts(id);

alter table "public"."bank_statements" add constraint "bank_statements_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table "public"."branches" add constraint "branches_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table "public"."contacts" add constraint "contacts_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table "public"."contacts" add constraint "contacts_payable_account_id_fkey" FOREIGN KEY (payable_account_id) REFERENCES accounts(id);

alter table "public"."contacts" add constraint "contacts_receivable_account_id_fkey" FOREIGN KEY (receivable_account_id) REFERENCES accounts(id);

alter table "public"."cost_centers" add constraint "cost_centers_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table "public"."cost_centers" add constraint "cost_centers_parent_id_fkey" FOREIGN KEY (parent_id) REFERENCES cost_centers(id);

alter table "public"."credit_note_allocations" add constraint "credit_note_allocations_credit_note_id_fkey" FOREIGN KEY (credit_note_id) REFERENCES credit_notes(id) ON DELETE CASCADE;

alter table "public"."credit_note_allocations" add constraint "credit_note_allocations_purchase_invoice_id_fkey" FOREIGN KEY (purchase_invoice_id) REFERENCES purchase_invoices(id);

alter table "public"."credit_note_allocations" add constraint "credit_note_allocations_sales_invoice_id_fkey" FOREIGN KEY (sales_invoice_id) REFERENCES sales_invoices(id);

alter table "public"."credit_note_lines" add constraint "credit_note_lines_account_id_fkey" FOREIGN KEY (account_id) REFERENCES accounts(id);

alter table "public"."credit_note_lines" add constraint "credit_note_lines_cost_center_id_fkey" FOREIGN KEY (cost_center_id) REFERENCES cost_centers(id);

alter table "public"."credit_note_lines" add constraint "credit_note_lines_credit_note_id_fkey" FOREIGN KEY (credit_note_id) REFERENCES credit_notes(id) ON DELETE CASCADE;

alter table "public"."credit_note_lines" add constraint "credit_note_lines_item_id_fkey" FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE SET NULL;

alter table "public"."credit_note_lines" add constraint "credit_note_lines_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(id);

alter table "public"."credit_note_lines" add constraint "credit_note_lines_tax_code_id_fkey" FOREIGN KEY (tax_code_id) REFERENCES tax_codes(id);

alter table "public"."credit_notes" add constraint "credit_notes_branch_id_fkey" FOREIGN KEY (branch_id) REFERENCES branches(id);

alter table "public"."credit_notes" add constraint "credit_notes_contact_id_fkey" FOREIGN KEY (contact_id) REFERENCES contacts(id);

alter table "public"."credit_notes" add constraint "credit_notes_currency_fkey" FOREIGN KEY (currency) REFERENCES currencies(code);

alter table "public"."credit_notes" add constraint "credit_notes_journal_entry_id_fkey" FOREIGN KEY (journal_entry_id) REFERENCES journal_entries(id);

alter table "public"."credit_notes" add constraint "credit_notes_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table "public"."credit_notes" add constraint "credit_notes_source_purchase_invoice_id_fkey" FOREIGN KEY (source_purchase_invoice_id) REFERENCES purchase_invoices(id);

alter table "public"."credit_notes" add constraint "credit_notes_source_sales_invoice_id_fkey" FOREIGN KEY (source_sales_invoice_id) REFERENCES sales_invoices(id);

alter table "public"."exchange_rates" add constraint "exchange_rates_from_currency_fkey" FOREIGN KEY (from_currency) REFERENCES currencies(code);

alter table "public"."exchange_rates" add constraint "exchange_rates_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table "public"."exchange_rates" add constraint "exchange_rates_to_currency_fkey" FOREIGN KEY (to_currency) REFERENCES currencies(code);

alter table "public"."fiscal_periods" add constraint "fiscal_periods_fiscal_year_id_fkey" FOREIGN KEY (fiscal_year_id) REFERENCES fiscal_years(id);

alter table "public"."fiscal_years" add constraint "fiscal_years_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table "public"."inventory_locations" add constraint "inventory_locations_branch_id_fkey" FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL;

alter table "public"."inventory_locations" add constraint "inventory_locations_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;

alter table "public"."inventory_movements" add constraint "inventory_movements_created_by_fkey" FOREIGN KEY (created_by) REFERENCES app_users(id) ON DELETE SET NULL;

alter table "public"."inventory_movements" add constraint "inventory_movements_item_id_fkey" FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE RESTRICT;

alter table "public"."inventory_movements" add constraint "inventory_movements_location_id_fkey" FOREIGN KEY (location_id) REFERENCES inventory_locations(id) ON DELETE RESTRICT;

alter table "public"."inventory_movements" add constraint "inventory_movements_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;

alter table "public"."items" add constraint "items_cogs_account_id_fkey" FOREIGN KEY (cogs_account_id) REFERENCES accounts(id);

alter table "public"."items" add constraint "items_expense_account_id_fkey" FOREIGN KEY (expense_account_id) REFERENCES accounts(id);

alter table "public"."items" add constraint "items_inventory_account_id_fkey" FOREIGN KEY (inventory_account_id) REFERENCES accounts(id);

alter table "public"."items" add constraint "items_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;

alter table "public"."items" add constraint "items_purchase_tax_code_id_fkey" FOREIGN KEY (purchase_tax_code_id) REFERENCES tax_codes(id);

alter table "public"."items" add constraint "items_revenue_account_id_fkey" FOREIGN KEY (revenue_account_id) REFERENCES accounts(id);

alter table "public"."items" add constraint "items_sales_tax_code_id_fkey" FOREIGN KEY (sales_tax_code_id) REFERENCES tax_codes(id);

alter table "public"."journal_entries" add constraint "journal_entries_branch_id_fkey" FOREIGN KEY (branch_id) REFERENCES branches(id);

alter table "public"."journal_entries" add constraint "journal_entries_created_by_fkey" FOREIGN KEY (created_by) REFERENCES app_users(id);

alter table "public"."journal_entries" add constraint "journal_entries_currency_fkey" FOREIGN KEY (currency) REFERENCES currencies(code);

alter table "public"."journal_entries" add constraint "journal_entries_fiscal_period_id_fkey" FOREIGN KEY (fiscal_period_id) REFERENCES fiscal_periods(id);

alter table "public"."journal_entries" add constraint "journal_entries_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table "public"."journal_entries" add constraint "journal_entries_posted_by_fkey" FOREIGN KEY (posted_by) REFERENCES app_users(id);

alter table "public"."journal_entries" add constraint "journal_entries_reversed_entry_id_fkey" FOREIGN KEY (reversed_entry_id) REFERENCES journal_entries(id);

alter table "public"."journal_lines" add constraint "journal_lines_account_id_fkey" FOREIGN KEY (account_id) REFERENCES accounts(id);

alter table "public"."journal_lines" add constraint "journal_lines_contact_id_fkey" FOREIGN KEY (contact_id) REFERENCES contacts(id);

alter table "public"."journal_lines" add constraint "journal_lines_cost_center_id_fkey" FOREIGN KEY (cost_center_id) REFERENCES cost_centers(id);

alter table "public"."journal_lines" add constraint "journal_lines_journal_entry_id_fkey" FOREIGN KEY (journal_entry_id) REFERENCES journal_entries(id) ON DELETE CASCADE;

alter table "public"."journal_lines" add constraint "journal_lines_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(id);

alter table "public"."journal_lines" add constraint "journal_lines_tax_code_id_fkey" FOREIGN KEY (tax_code_id) REFERENCES tax_codes(id);

alter table "public"."journal_number_sequences" add constraint "journal_number_sequences_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table "public"."opening_balance_batches" add constraint "opening_balance_batches_fiscal_year_id_fkey" FOREIGN KEY (fiscal_year_id) REFERENCES fiscal_years(id);

alter table "public"."opening_balance_batches" add constraint "opening_balance_batches_journal_entry_id_fkey" FOREIGN KEY (journal_entry_id) REFERENCES journal_entries(id);

alter table "public"."opening_balance_batches" add constraint "opening_balance_batches_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table "public"."opening_balance_lines" add constraint "opening_balance_lines_account_id_fkey" FOREIGN KEY (account_id) REFERENCES accounts(id);

alter table "public"."opening_balance_lines" add constraint "opening_balance_lines_batch_id_fkey" FOREIGN KEY (batch_id) REFERENCES opening_balance_batches(id) ON DELETE CASCADE;

alter table "public"."organization_invitations" add constraint "organization_invitations_invited_by_fkey" FOREIGN KEY (invited_by) REFERENCES auth.users(id) ON DELETE RESTRICT;

alter table "public"."organization_invitations" add constraint "organization_invitations_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;

alter table "public"."organization_invitations" add constraint "organization_invitations_role_id_fkey" FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE RESTRICT;

alter table "public"."organization_users" add constraint "organization_users_default_branch_id_fkey" FOREIGN KEY (default_branch_id) REFERENCES branches(id);

alter table "public"."organization_users" add constraint "organization_users_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table "public"."organization_users" add constraint "organization_users_user_id_fkey" FOREIGN KEY (user_id) REFERENCES app_users(id);

alter table "public"."payment_allocations" add constraint "payment_allocations_payment_id_fkey" FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE CASCADE;

alter table "public"."payment_allocations" add constraint "payment_allocations_purchase_invoice_id_fkey" FOREIGN KEY (purchase_invoice_id) REFERENCES purchase_invoices(id);

alter table "public"."payment_allocations" add constraint "payment_allocations_sales_invoice_id_fkey" FOREIGN KEY (sales_invoice_id) REFERENCES sales_invoices(id);

alter table "public"."payments" add constraint "payments_bank_or_cash_account_id_fkey" FOREIGN KEY (bank_or_cash_account_id) REFERENCES accounts(id);

alter table "public"."payments" add constraint "payments_branch_id_fkey" FOREIGN KEY (branch_id) REFERENCES branches(id);

alter table "public"."payments" add constraint "payments_contact_id_fkey" FOREIGN KEY (contact_id) REFERENCES contacts(id);

alter table "public"."payments" add constraint "payments_currency_fkey" FOREIGN KEY (currency) REFERENCES currencies(code);

alter table "public"."payments" add constraint "payments_journal_entry_id_fkey" FOREIGN KEY (journal_entry_id) REFERENCES journal_entries(id);

alter table "public"."payments" add constraint "payments_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table "public"."projects" add constraint "projects_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table "public"."purchase_invoice_lines" add constraint "purchase_invoice_lines_cost_center_id_fkey" FOREIGN KEY (cost_center_id) REFERENCES cost_centers(id);

alter table "public"."purchase_invoice_lines" add constraint "purchase_invoice_lines_expense_account_id_fkey" FOREIGN KEY (expense_account_id) REFERENCES accounts(id);

alter table "public"."purchase_invoice_lines" add constraint "purchase_invoice_lines_invoice_id_fkey" FOREIGN KEY (invoice_id) REFERENCES purchase_invoices(id) ON DELETE CASCADE;

alter table "public"."purchase_invoice_lines" add constraint "purchase_invoice_lines_item_id_fkey" FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE SET NULL;

alter table "public"."purchase_invoice_lines" add constraint "purchase_invoice_lines_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(id);

alter table "public"."purchase_invoice_lines" add constraint "purchase_invoice_lines_tax_code_id_fkey" FOREIGN KEY (tax_code_id) REFERENCES tax_codes(id);

alter table "public"."purchase_invoices" add constraint "purchase_invoices_branch_id_fkey" FOREIGN KEY (branch_id) REFERENCES branches(id);

alter table "public"."purchase_invoices" add constraint "purchase_invoices_currency_fkey" FOREIGN KEY (currency) REFERENCES currencies(code);

alter table "public"."purchase_invoices" add constraint "purchase_invoices_journal_entry_id_fkey" FOREIGN KEY (journal_entry_id) REFERENCES journal_entries(id);

alter table "public"."purchase_invoices" add constraint "purchase_invoices_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table "public"."purchase_invoices" add constraint "purchase_invoices_supplier_id_fkey" FOREIGN KEY (supplier_id) REFERENCES contacts(id);

alter table "public"."roles" add constraint "roles_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table "public"."sales_invoice_lines" add constraint "sales_invoice_lines_cost_center_id_fkey" FOREIGN KEY (cost_center_id) REFERENCES cost_centers(id);

alter table "public"."sales_invoice_lines" add constraint "sales_invoice_lines_invoice_id_fkey" FOREIGN KEY (invoice_id) REFERENCES sales_invoices(id) ON DELETE CASCADE;

alter table "public"."sales_invoice_lines" add constraint "sales_invoice_lines_item_id_fkey" FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE SET NULL;

alter table "public"."sales_invoice_lines" add constraint "sales_invoice_lines_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(id);

alter table "public"."sales_invoice_lines" add constraint "sales_invoice_lines_revenue_account_id_fkey" FOREIGN KEY (revenue_account_id) REFERENCES accounts(id);

alter table "public"."sales_invoice_lines" add constraint "sales_invoice_lines_tax_code_id_fkey" FOREIGN KEY (tax_code_id) REFERENCES tax_codes(id);

alter table "public"."sales_invoices" add constraint "sales_invoices_branch_id_fkey" FOREIGN KEY (branch_id) REFERENCES branches(id);

alter table "public"."sales_invoices" add constraint "sales_invoices_currency_fkey" FOREIGN KEY (currency) REFERENCES currencies(code);

alter table "public"."sales_invoices" add constraint "sales_invoices_customer_id_fkey" FOREIGN KEY (customer_id) REFERENCES contacts(id);

alter table "public"."sales_invoices" add constraint "sales_invoices_journal_entry_id_fkey" FOREIGN KEY (journal_entry_id) REFERENCES journal_entries(id);

alter table "public"."sales_invoices" add constraint "sales_invoices_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table "public"."sales_order_lines" add constraint "sales_order_lines_item_id_fkey" FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE SET NULL;

alter table "public"."sales_order_lines" add constraint "sales_order_lines_order_id_fkey" FOREIGN KEY (order_id) REFERENCES sales_orders(id) ON DELETE CASCADE;

alter table "public"."sales_order_lines" add constraint "sales_order_lines_revenue_account_id_fkey" FOREIGN KEY (revenue_account_id) REFERENCES accounts(id);

alter table "public"."sales_order_lines" add constraint "sales_order_lines_tax_code_id_fkey" FOREIGN KEY (tax_code_id) REFERENCES tax_codes(id);

alter table "public"."sales_orders" add constraint "sales_orders_branch_id_fkey" FOREIGN KEY (branch_id) REFERENCES branches(id);

alter table "public"."sales_orders" add constraint "sales_orders_converted_invoice_id_fkey" FOREIGN KEY (converted_invoice_id) REFERENCES sales_invoices(id);

alter table "public"."sales_orders" add constraint "sales_orders_customer_id_fkey" FOREIGN KEY (customer_id) REFERENCES contacts(id);

alter table "public"."sales_orders" add constraint "sales_orders_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;

alter table "public"."sales_orders" add constraint "sales_orders_source_quote_id_fkey" FOREIGN KEY (source_quote_id) REFERENCES sales_quotes(id);

alter table "public"."sales_quote_lines" add constraint "sales_quote_lines_item_id_fkey" FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE SET NULL;

alter table "public"."sales_quote_lines" add constraint "sales_quote_lines_quote_id_fkey" FOREIGN KEY (quote_id) REFERENCES sales_quotes(id) ON DELETE CASCADE;

alter table "public"."sales_quote_lines" add constraint "sales_quote_lines_revenue_account_id_fkey" FOREIGN KEY (revenue_account_id) REFERENCES accounts(id);

alter table "public"."sales_quote_lines" add constraint "sales_quote_lines_tax_code_id_fkey" FOREIGN KEY (tax_code_id) REFERENCES tax_codes(id);

alter table "public"."sales_quotes" add constraint "sales_quotes_branch_id_fkey" FOREIGN KEY (branch_id) REFERENCES branches(id);

alter table "public"."sales_quotes" add constraint "sales_quotes_converted_invoice_id_fkey" FOREIGN KEY (converted_invoice_id) REFERENCES sales_invoices(id);

alter table "public"."sales_quotes" add constraint "sales_quotes_converted_order_id_fkey" FOREIGN KEY (converted_order_id) REFERENCES sales_orders(id);

alter table "public"."sales_quotes" add constraint "sales_quotes_customer_id_fkey" FOREIGN KEY (customer_id) REFERENCES contacts(id);

alter table "public"."sales_quotes" add constraint "sales_quotes_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;

alter table "public"."tax_codes" add constraint "tax_codes_input_tax_account_id_fkey" FOREIGN KEY (input_tax_account_id) REFERENCES accounts(id);

alter table "public"."tax_codes" add constraint "tax_codes_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table "public"."tax_codes" add constraint "tax_codes_output_tax_account_id_fkey" FOREIGN KEY (output_tax_account_id) REFERENCES accounts(id);

alter table "public"."user_roles" add constraint "user_roles_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id);

alter table "public"."user_roles" add constraint "user_roles_organization_id_user_id_fkey" FOREIGN KEY (organization_id, user_id) REFERENCES organization_users(organization_id, user_id);

alter table "public"."user_roles" add constraint "user_roles_role_id_fkey" FOREIGN KEY (role_id) REFERENCES roles(id);

alter table "public"."user_roles" add constraint "user_roles_user_id_fkey" FOREIGN KEY (user_id) REFERENCES app_users(id);

alter table "public"."zatca_document_sequences" add constraint "zatca_document_sequences_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;

CREATE INDEX idx_fk_account_groups_parent_id_7349029 ON public.account_groups USING btree (parent_id);

CREATE INDEX idx_fk_accounting_settings_default_cash_account_id_1168edf ON public.accounting_settings USING btree (default_cash_account_id);

CREATE INDEX idx_fk_accounting_settings_default_payable_account_id_92e6e39 ON public.accounting_settings USING btree (default_payable_account_id);

CREATE INDEX idx_fk_accounting_settings_default_purchase_expense_acc_28dcee3 ON public.accounting_settings USING btree (default_purchase_expense_account_id);

CREATE INDEX idx_fk_accounting_settings_default_receivable_account_i_f334fd0 ON public.accounting_settings USING btree (default_receivable_account_id);

CREATE INDEX idx_fk_accounting_settings_default_sales_revenue_accoun_702e52b ON public.accounting_settings USING btree (default_sales_revenue_account_id);

CREATE INDEX idx_fk_accounting_settings_retained_earnings_account_id_73091f5 ON public.accounting_settings USING btree (retained_earnings_account_id);

CREATE INDEX idx_accounts_org_type ON public.accounts USING btree (organization_id, type);

CREATE INDEX idx_fk_accounts_group_id_234a6ee ON public.accounts USING btree (group_id);

CREATE INDEX idx_fk_accounts_parent_id_437389b ON public.accounts USING btree (parent_id);

CREATE INDEX idx_app_users_auth_user_id ON public.app_users USING btree (auth_user_id);

CREATE INDEX idx_audit_entity ON public.audit_logs USING btree (organization_id, entity_type, entity_id);

CREATE INDEX idx_fk_audit_logs_actor_user_id_2890f64 ON public.audit_logs USING btree (actor_user_id);

CREATE INDEX idx_fk_bank_accounts_account_id_ce6907d ON public.bank_accounts USING btree (account_id);

CREATE INDEX idx_fk_bank_accounts_branch_id_b609024 ON public.bank_accounts USING btree (branch_id);

CREATE INDEX idx_fk_bank_accounts_currency_a62f1a3 ON public.bank_accounts USING btree (currency);

CREATE INDEX idx_fk_bank_statements_bank_account_id_8285bec ON public.bank_statements USING btree (bank_account_id);

CREATE INDEX idx_fk_bank_statements_organization_id_0504009 ON public.bank_statements USING btree (organization_id);

CREATE INDEX idx_fk_contacts_payable_account_id_7ed0cbc ON public.contacts USING btree (payable_account_id);

CREATE INDEX idx_fk_contacts_receivable_account_id_65114c7 ON public.contacts USING btree (receivable_account_id);

CREATE INDEX idx_fk_cost_centers_parent_id_9b0f493 ON public.cost_centers USING btree (parent_id);

CREATE INDEX idx_fk_credit_note_allocations_credit_note_id_8286a93 ON public.credit_note_allocations USING btree (credit_note_id);

CREATE INDEX idx_fk_credit_note_allocations_purchase_invoice_id_5dbf1b0 ON public.credit_note_allocations USING btree (purchase_invoice_id);

CREATE INDEX idx_fk_credit_note_allocations_sales_invoice_id_e6b69a6 ON public.credit_note_allocations USING btree (sales_invoice_id);

CREATE INDEX idx_fk_credit_note_lines_account_id_8a16ccb ON public.credit_note_lines USING btree (account_id);

CREATE INDEX idx_fk_credit_note_lines_cost_center_id_be19b5f ON public.credit_note_lines USING btree (cost_center_id);

CREATE INDEX idx_fk_credit_note_lines_item_id_3a98773 ON public.credit_note_lines USING btree (item_id);

CREATE INDEX idx_fk_credit_note_lines_project_id_321ed2e ON public.credit_note_lines USING btree (project_id);

CREATE INDEX idx_fk_credit_note_lines_tax_code_id_cc0f7d2 ON public.credit_note_lines USING btree (tax_code_id);

CREATE UNIQUE INDEX credit_notes_zatca_uuid_uq ON public.credit_notes USING btree (zatca_uuid) WHERE (zatca_uuid IS NOT NULL);

CREATE INDEX idx_fk_credit_notes_branch_id_2f01807 ON public.credit_notes USING btree (branch_id);

CREATE INDEX idx_fk_credit_notes_contact_id_595afbd ON public.credit_notes USING btree (contact_id);

CREATE INDEX idx_fk_credit_notes_currency_0eda666 ON public.credit_notes USING btree (currency);

CREATE INDEX idx_fk_credit_notes_journal_entry_id_4049f89 ON public.credit_notes USING btree (journal_entry_id);

CREATE INDEX idx_fk_credit_notes_source_purchase_invoice_id_1534184 ON public.credit_notes USING btree (source_purchase_invoice_id);

CREATE INDEX idx_fk_credit_notes_source_sales_invoice_id_dbe2ec2 ON public.credit_notes USING btree (source_sales_invoice_id);

CREATE INDEX idx_fk_exchange_rates_from_currency_4974a9f ON public.exchange_rates USING btree (from_currency);

CREATE INDEX idx_fk_exchange_rates_to_currency_c2b0e14 ON public.exchange_rates USING btree (to_currency);

CREATE INDEX idx_fk_inventory_locations_branch_id_d69fe70 ON public.inventory_locations USING btree (branch_id);

CREATE UNIQUE INDEX inventory_locations_one_default_per_org ON public.inventory_locations USING btree (organization_id) WHERE (is_default = true);

CREATE INDEX idx_fk_inventory_movements_created_by_39d50f6 ON public.inventory_movements USING btree (created_by);

CREATE INDEX idx_fk_inventory_movements_location_id_45b4307 ON public.inventory_movements USING btree (location_id);

CREATE INDEX idx_fk_inventory_movements_organization_id_c703c1c ON public.inventory_movements USING btree (organization_id);

CREATE INDEX inventory_movements_item_location_idx ON public.inventory_movements USING btree (item_id, location_id, movement_date);

CREATE UNIQUE INDEX inventory_movements_source_uq ON public.inventory_movements USING btree (source_type, source_id) WHERE (source_id IS NOT NULL);

CREATE INDEX idx_fk_items_cogs_account_id_4839e94 ON public.items USING btree (cogs_account_id);

CREATE INDEX idx_fk_items_expense_account_id_5f2150c ON public.items USING btree (expense_account_id);

CREATE INDEX idx_fk_items_inventory_account_id_a56b6ea ON public.items USING btree (inventory_account_id);

CREATE INDEX idx_fk_items_purchase_tax_code_id_159fc24 ON public.items USING btree (purchase_tax_code_id);

CREATE INDEX idx_fk_items_revenue_account_id_9c16a45 ON public.items USING btree (revenue_account_id);

CREATE INDEX idx_fk_items_sales_tax_code_id_16e1282 ON public.items USING btree (sales_tax_code_id);

CREATE UNIQUE INDEX items_org_barcode_uq ON public.items USING btree (organization_id, barcode) WHERE ((barcode IS NOT NULL) AND (barcode <> ''::text));

CREATE INDEX idx_fk_journal_entries_branch_id_3ca892e ON public.journal_entries USING btree (branch_id);

CREATE INDEX idx_fk_journal_entries_created_by_ee57534 ON public.journal_entries USING btree (created_by);

CREATE INDEX idx_fk_journal_entries_currency_964bc1c ON public.journal_entries USING btree (currency);

CREATE INDEX idx_fk_journal_entries_fiscal_period_id_d468e2f ON public.journal_entries USING btree (fiscal_period_id);

CREATE INDEX idx_fk_journal_entries_posted_by_84e9f7f ON public.journal_entries USING btree (posted_by);

CREATE INDEX idx_fk_journal_entries_reversed_entry_id_4918d9a ON public.journal_entries USING btree (reversed_entry_id);

CREATE INDEX idx_journal_entries_org_date ON public.journal_entries USING btree (organization_id, entry_date);

CREATE INDEX idx_journal_entries_status ON public.journal_entries USING btree (organization_id, status);

CREATE INDEX idx_fk_journal_lines_cost_center_id_4fc3c05 ON public.journal_lines USING btree (cost_center_id);

CREATE INDEX idx_fk_journal_lines_project_id_d450f01 ON public.journal_lines USING btree (project_id);

CREATE INDEX idx_fk_journal_lines_tax_code_id_a253287 ON public.journal_lines USING btree (tax_code_id);

CREATE INDEX idx_journal_lines_account ON public.journal_lines USING btree (account_id);

CREATE INDEX idx_journal_lines_contact ON public.journal_lines USING btree (contact_id);

CREATE INDEX idx_fk_opening_balance_batches_fiscal_year_id_66980d8 ON public.opening_balance_batches USING btree (fiscal_year_id);

CREATE INDEX idx_fk_opening_balance_batches_journal_entry_id_a08c938 ON public.opening_balance_batches USING btree (journal_entry_id);

CREATE INDEX idx_fk_opening_balance_batches_organization_id_70cd910 ON public.opening_balance_batches USING btree (organization_id);

CREATE INDEX idx_fk_opening_balance_lines_account_id_f300f60 ON public.opening_balance_lines USING btree (account_id);

CREATE INDEX organization_invitations_org_idx ON public.organization_invitations USING btree (organization_id, created_at DESC);

CREATE UNIQUE INDEX organization_invitations_pending_unique ON public.organization_invitations USING btree (organization_id, email) WHERE (status = 'pending'::text);

CREATE INDEX idx_fk_organization_users_default_branch_id_e860392 ON public.organization_users USING btree (default_branch_id);

CREATE INDEX idx_fk_organization_users_user_id_544ff8e ON public.organization_users USING btree (user_id);

CREATE INDEX idx_fk_payment_allocations_payment_id_984061a ON public.payment_allocations USING btree (payment_id);

CREATE INDEX idx_fk_payment_allocations_purchase_invoice_id_0befcb6 ON public.payment_allocations USING btree (purchase_invoice_id);

CREATE INDEX idx_fk_payment_allocations_sales_invoice_id_33ec1f5 ON public.payment_allocations USING btree (sales_invoice_id);

CREATE INDEX idx_fk_payments_bank_or_cash_account_id_f03f487 ON public.payments USING btree (bank_or_cash_account_id);

CREATE INDEX idx_fk_payments_branch_id_ee85e07 ON public.payments USING btree (branch_id);

CREATE INDEX idx_fk_payments_currency_8288eb4 ON public.payments USING btree (currency);

CREATE INDEX idx_fk_payments_journal_entry_id_1bc0eec ON public.payments USING btree (journal_entry_id);

CREATE INDEX idx_payments_contact ON public.payments USING btree (contact_id, payment_date);

CREATE INDEX idx_fk_purchase_invoice_lines_cost_center_id_c003c81 ON public.purchase_invoice_lines USING btree (cost_center_id);

CREATE INDEX idx_fk_purchase_invoice_lines_expense_account_id_6110f81 ON public.purchase_invoice_lines USING btree (expense_account_id);

CREATE INDEX idx_fk_purchase_invoice_lines_item_id_4859e39 ON public.purchase_invoice_lines USING btree (item_id);

CREATE INDEX idx_fk_purchase_invoice_lines_project_id_69e6b62 ON public.purchase_invoice_lines USING btree (project_id);

CREATE INDEX idx_fk_purchase_invoice_lines_tax_code_id_35109f5 ON public.purchase_invoice_lines USING btree (tax_code_id);

CREATE INDEX idx_fk_purchase_invoices_branch_id_5aca824 ON public.purchase_invoices USING btree (branch_id);

CREATE INDEX idx_fk_purchase_invoices_currency_756a239 ON public.purchase_invoices USING btree (currency);

CREATE INDEX idx_fk_purchase_invoices_journal_entry_id_3258450 ON public.purchase_invoices USING btree (journal_entry_id);

CREATE INDEX idx_purchase_invoices_supplier ON public.purchase_invoices USING btree (supplier_id, invoice_date);

CREATE INDEX idx_fk_sales_invoice_lines_cost_center_id_a4396f6 ON public.sales_invoice_lines USING btree (cost_center_id);

CREATE INDEX idx_fk_sales_invoice_lines_item_id_998749a ON public.sales_invoice_lines USING btree (item_id);

CREATE INDEX idx_fk_sales_invoice_lines_project_id_4fea1a6 ON public.sales_invoice_lines USING btree (project_id);

CREATE INDEX idx_fk_sales_invoice_lines_revenue_account_id_a188f34 ON public.sales_invoice_lines USING btree (revenue_account_id);

CREATE INDEX idx_fk_sales_invoice_lines_tax_code_id_60cab8d ON public.sales_invoice_lines USING btree (tax_code_id);

CREATE INDEX idx_fk_sales_invoices_branch_id_7bf023c ON public.sales_invoices USING btree (branch_id);

CREATE INDEX idx_fk_sales_invoices_currency_3dce18d ON public.sales_invoices USING btree (currency);

CREATE INDEX idx_fk_sales_invoices_journal_entry_id_6cbab35 ON public.sales_invoices USING btree (journal_entry_id);

CREATE INDEX idx_sales_invoices_customer ON public.sales_invoices USING btree (customer_id, invoice_date);

CREATE UNIQUE INDEX sales_invoices_zatca_uuid_uq ON public.sales_invoices USING btree (zatca_uuid) WHERE (zatca_uuid IS NOT NULL);

CREATE INDEX idx_fk_sales_order_lines_item_id_f8fe87e ON public.sales_order_lines USING btree (item_id);

CREATE INDEX idx_fk_sales_order_lines_revenue_account_id_6de7c6c ON public.sales_order_lines USING btree (revenue_account_id);

CREATE INDEX idx_fk_sales_order_lines_tax_code_id_ed8f566 ON public.sales_order_lines USING btree (tax_code_id);

CREATE INDEX idx_fk_sales_orders_branch_id_4d3416f ON public.sales_orders USING btree (branch_id);

CREATE INDEX idx_fk_sales_orders_converted_invoice_id_278acc3 ON public.sales_orders USING btree (converted_invoice_id);

CREATE INDEX idx_fk_sales_orders_customer_id_bfdafe3 ON public.sales_orders USING btree (customer_id);

CREATE INDEX idx_fk_sales_orders_source_quote_id_82c0005 ON public.sales_orders USING btree (source_quote_id);

CREATE INDEX idx_sales_orders_org_date ON public.sales_orders USING btree (organization_id, order_date DESC);

CREATE INDEX idx_fk_sales_quote_lines_item_id_cd1c5d5 ON public.sales_quote_lines USING btree (item_id);

CREATE INDEX idx_fk_sales_quote_lines_revenue_account_id_6432821 ON public.sales_quote_lines USING btree (revenue_account_id);

CREATE INDEX idx_fk_sales_quote_lines_tax_code_id_13d23bb ON public.sales_quote_lines USING btree (tax_code_id);

CREATE INDEX idx_fk_sales_quotes_branch_id_9904f28 ON public.sales_quotes USING btree (branch_id);

CREATE INDEX idx_fk_sales_quotes_converted_invoice_id_e523eeb ON public.sales_quotes USING btree (converted_invoice_id);

CREATE INDEX idx_fk_sales_quotes_converted_order_id_181b5ac ON public.sales_quotes USING btree (converted_order_id);

CREATE INDEX idx_fk_sales_quotes_customer_id_f376b03 ON public.sales_quotes USING btree (customer_id);

CREATE INDEX idx_sales_quotes_org_date ON public.sales_quotes USING btree (organization_id, quote_date DESC);

CREATE INDEX idx_fk_tax_codes_input_tax_account_id_8afff22 ON public.tax_codes USING btree (input_tax_account_id);

CREATE INDEX idx_fk_tax_codes_output_tax_account_id_fb28d4e ON public.tax_codes USING btree (output_tax_account_id);

CREATE INDEX idx_fk_user_roles_role_id_06dea2c ON public.user_roles USING btree (role_id);

CREATE INDEX idx_fk_user_roles_user_id_8e9122f ON public.user_roles USING btree (user_id);

CREATE OR REPLACE FUNCTION private.audit_row_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_temp'
AS $function$
declare
  org uuid;
  eid uuid;
  actor uuid;
begin
  org := coalesce(new.organization_id, old.organization_id);
  eid := coalesce(new.id, old.id);

  select au.id into actor
  from public.app_users au
  where au.auth_user_id = auth.uid()
  limit 1;

  insert into public.audit_logs(
    organization_id, actor_user_id, entity_type, entity_id, action, old_data, new_data
  )
  values(
    org,
    actor,
    tg_table_name,
    eid,
    lower(tg_op),
    case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) end
  );

  return case when tg_op='DELETE' then old else new end;
end;
$function$;

CREATE OR REPLACE FUNCTION private.can_account_org(p_org uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'auth', 'pg_temp'
 SET row_security TO 'off'
AS $function$
  SELECT public.can_admin_org(p_org) OR public.has_org_role(p_org,'accountant')
$function$;

CREATE OR REPLACE FUNCTION private.can_admin_org(p_org uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'auth', 'pg_temp'
 SET row_security TO 'off'
AS $function$
  SELECT public.has_org_role(p_org,'owner') OR public.has_org_role(p_org,'admin')
$function$;

CREATE OR REPLACE FUNCTION private.create_organization_with_owner(p_legal_name text, p_display_name text, p_base_currency character DEFAULT 'SAR'::bpchar, p_tax_number text DEFAULT NULL::text, p_timezone text DEFAULT 'Asia/Riyadh'::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth', 'pg_temp'
AS $function$
DECLARE
  v_user_id uuid;
  v_org_id uuid;
  v_branch_id uuid;
  v_owner_role_id uuid;
  v_year_id uuid;
  v_year int := EXTRACT(YEAR FROM CURRENT_DATE)::int;
  v_month int;
  v_start date;
  v_end date;
  v_ar uuid;
  v_ap uuid;
  v_revenue uuid;
  v_expense uuid;
  v_cash uuid;
  v_retained uuid;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id INTO v_user_id
  FROM public.app_users
  WHERE auth_user_id = (SELECT auth.uid())
    AND is_active = true
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Application user profile not found';
  END IF;

  IF NULLIF(btrim(p_legal_name),'') IS NULL OR NULLIF(btrim(p_display_name),'') IS NULL THEN
    RAISE EXCEPTION 'Legal name and display name are required';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.currencies WHERE code = p_base_currency) THEN
    RAISE EXCEPTION 'Unsupported base currency %', p_base_currency;
  END IF;

  INSERT INTO public.organizations(legal_name, display_name, tax_number, base_currency, timezone)
  VALUES (btrim(p_legal_name), btrim(p_display_name), NULLIF(btrim(p_tax_number),''), p_base_currency, p_timezone)
  RETURNING id INTO v_org_id;

  INSERT INTO public.branches(organization_id, code, name)
  VALUES (v_org_id, 'HQ', 'Head Office')
  RETURNING id INTO v_branch_id;

  INSERT INTO public.organization_users(organization_id, user_id, default_branch_id, is_active)
  VALUES (v_org_id, v_user_id, v_branch_id, true);

  INSERT INTO public.roles(organization_id, code, name, is_system)
  VALUES (v_org_id, 'owner', 'Owner', true)
  RETURNING id INTO v_owner_role_id;

  INSERT INTO public.roles(organization_id, code, name, is_system) VALUES
    (v_org_id, 'admin', 'Administrator', true),
    (v_org_id, 'accountant', 'Accountant', true),
    (v_org_id, 'viewer', 'Viewer', true);

  INSERT INTO public.user_roles(organization_id, user_id, role_id)
  VALUES (v_org_id, v_user_id, v_owner_role_id);

  v_start := make_date(v_year,1,1);
  v_end := make_date(v_year,12,31);

  INSERT INTO public.fiscal_years(organization_id, name, starts_on, ends_on)
  VALUES (v_org_id, 'FY' || v_year::text, v_start, v_end)
  RETURNING id INTO v_year_id;

  FOR v_month IN 1..12 LOOP
    INSERT INTO public.fiscal_periods(fiscal_year_id, period_no, name, starts_on, ends_on)
    VALUES (
      v_year_id,
      v_month,
      to_char(make_date(v_year,v_month,1),'FMMonth YYYY'),
      make_date(v_year,v_month,1),
      (make_date(v_year,v_month,1) + interval '1 month - 1 day')::date
    );
  END LOOP;

  -- Minimal universal chart of accounts, ready for immediate posting.
  INSERT INTO public.accounts(organization_id, code, name_ar, name_en, type, normal_balance)
  VALUES (v_org_id,'1000','النقد والبنوك','Cash and Bank','asset','debit')
  RETURNING id INTO v_cash;

  INSERT INTO public.accounts(organization_id, code, name_ar, name_en, type, normal_balance, is_control_account, allow_manual_posting)
  VALUES (v_org_id,'1100','الذمم المدينة','Accounts Receivable','asset','debit',true,false)
  RETURNING id INTO v_ar;

  INSERT INTO public.accounts(organization_id, code, name_ar, name_en, type, normal_balance, is_control_account, allow_manual_posting)
  VALUES (v_org_id,'1200','ضريبة القيمة المضافة المدخلة','VAT Input','asset','debit',true,false);

  INSERT INTO public.accounts(organization_id, code, name_ar, name_en, type, normal_balance, is_control_account, allow_manual_posting)
  VALUES (v_org_id,'2100','الذمم الدائنة','Accounts Payable','liability','credit',true,false)
  RETURNING id INTO v_ap;

  INSERT INTO public.accounts(organization_id, code, name_ar, name_en, type, normal_balance, is_control_account, allow_manual_posting)
  VALUES (v_org_id,'2200','ضريبة القيمة المضافة المخرجة','VAT Output','liability','credit',true,false);

  INSERT INTO public.accounts(organization_id, code, name_ar, name_en, type, normal_balance)
  VALUES (v_org_id,'3000','حقوق الملكية','Owner Equity','equity','credit');

  INSERT INTO public.accounts(organization_id, code, name_ar, name_en, type, normal_balance)
  VALUES (v_org_id,'3200','الأرباح المبقاة','Retained Earnings','equity','credit')
  RETURNING id INTO v_retained;

  INSERT INTO public.accounts(organization_id, code, name_ar, name_en, type, normal_balance)
  VALUES (v_org_id,'4000','إيرادات المبيعات والخدمات','Sales and Service Revenue','revenue','credit')
  RETURNING id INTO v_revenue;

  INSERT INTO public.accounts(organization_id, code, name_ar, name_en, type, normal_balance)
  VALUES (v_org_id,'5000','المصروفات التشغيلية','Operating Expenses','expense','debit')
  RETURNING id INTO v_expense;

  INSERT INTO public.accounting_settings(
    organization_id,
    default_receivable_account_id,
    default_payable_account_id,
    default_sales_revenue_account_id,
    default_purchase_expense_account_id,
    default_cash_account_id,
    retained_earnings_account_id
  ) VALUES (v_org_id, v_ar, v_ap, v_revenue, v_expense, v_cash, v_retained);

  RETURN v_org_id;
END;
$function$;

CREATE OR REPLACE FUNCTION private.current_app_user_id()
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'auth', 'pg_temp'
AS $function$
  SELECT id
  FROM public.app_users
  WHERE auth_user_id = (SELECT auth.uid())
    AND is_active = true
  LIMIT 1
$function$;

CREATE OR REPLACE FUNCTION private.handle_new_auth_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth', 'pg_temp'
AS $function$
DECLARE
  v_display_name text;
BEGIN
  v_display_name := COALESCE(
    NULLIF(NEW.raw_user_meta_data ->> 'display_name',''),
    NULLIF(NEW.raw_user_meta_data ->> 'full_name',''),
    split_part(COALESCE(NEW.email, NEW.id::text), '@', 1)
  );

  INSERT INTO public.app_users(auth_user_id, email, display_name, is_active)
  VALUES (NEW.id, COALESCE(NEW.email, NEW.id::text || '@local.invalid'), v_display_name, true)
  ON CONFLICT (email) DO UPDATE
    SET auth_user_id = EXCLUDED.auth_user_id,
        display_name = COALESCE(NULLIF(public.app_users.display_name,''), EXCLUDED.display_name),
        is_active = true;

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION private.has_org_role(p_organization_id uuid, p_role_code text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'auth', 'pg_temp'
 SET row_security TO 'off'
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.roles r ON r.id = ur.role_id
    JOIN public.app_users au ON au.id = ur.user_id
    WHERE ur.organization_id = p_organization_id
      AND r.organization_id = p_organization_id
      AND r.code = p_role_code
      AND au.auth_user_id = (SELECT auth.uid())
      AND au.is_active = true
  )
$function$;

CREATE OR REPLACE FUNCTION private.is_org_member(p_org uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'auth', 'pg_temp'
 SET row_security TO 'off'
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_users ou
    JOIN public.app_users au ON au.id = ou.user_id
    WHERE ou.organization_id = p_org
      AND ou.is_active = true
      AND au.is_active = true
      AND au.auth_user_id = (SELECT auth.uid())
  )
$function$;

CREATE OR REPLACE FUNCTION public.accept_organization_invitation(p_token text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
declare
  v_inv public.organization_invitations%rowtype;
  v_user uuid := auth.uid();
  v_email text := lower(coalesce(auth.jwt()->>'email',''));
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  select * into v_inv from public.organization_invitations where token=p_token for update;
  if not found then raise exception 'Invitation not found'; end if;
  if v_inv.status <> 'pending' then raise exception 'Invitation is not pending'; end if;
  if v_inv.expires_at <= now() then
    update public.organization_invitations set status='expired' where id=v_inv.id;
    raise exception 'Invitation expired';
  end if;
  if lower(v_inv.email) <> v_email then raise exception 'Invitation email does not match signed-in user'; end if;
  if exists(select 1 from public.roles r where r.id=v_inv.role_id and r.code='owner') then raise exception 'Owner role cannot be granted by invitation'; end if;
  insert into public.organization_users(organization_id,user_id,is_active,joined_at)
  values(v_inv.organization_id,v_user,true,now())
  on conflict (organization_id,user_id) do update set is_active=true;
  insert into public.user_roles(organization_id,user_id,role_id)
  values(v_inv.organization_id,v_user,v_inv.role_id)
  on conflict do nothing;
  update public.organization_invitations set status='accepted',accepted_at=now() where id=v_inv.id;
  return v_inv.organization_id;
end;$function$;

CREATE OR REPLACE FUNCTION public.assert_accounting_date_unlocked(p_organization_id uuid, p_date date)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$ DECLARE v_locked date; BEGIN SELECT MAX(locked_through) INTO v_locked FROM accounting_locks WHERE organization_id=p_organization_id AND lock_type='hard'; IF v_locked IS NOT NULL AND p_date<=v_locked THEN RAISE EXCEPTION 'Accounting date % is hard-locked through %',p_date,v_locked; END IF; END; $function$;

CREATE OR REPLACE FUNCTION public.assert_open_period(p_organization_id uuid, p_entry_date date)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$ DECLARE v_period_id uuid; BEGIN SELECT fp.id INTO v_period_id FROM fiscal_periods fp JOIN fiscal_years fy ON fy.id=fp.fiscal_year_id WHERE fy.organization_id=p_organization_id AND fp.status='open' AND p_entry_date BETWEEN fp.starts_on AND fp.ends_on ORDER BY fp.starts_on LIMIT 1; IF v_period_id IS NULL THEN RAISE EXCEPTION 'No open fiscal period exists for date %',p_entry_date; END IF; RETURN v_period_id; END; $function$;

CREATE OR REPLACE FUNCTION public.assert_sales_credit_note_within_source(p_note_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_note public.credit_notes%rowtype;
  v_source public.sales_invoices%rowtype;
  v_prior_total numeric(20,4);
  v_line record;
  v_sold_qty numeric(20,6);
  v_prior_qty numeric(20,6);
begin
  select * into v_note from public.credit_notes where id=p_note_id;
  if not found or v_note.note_type<>'sales' or v_note.adjustment_kind<>'credit' then return; end if;
  if v_note.source_sales_invoice_id is null then raise exception 'Sales credit note must reference the original invoice'; end if;
  select * into v_source from public.sales_invoices where id=v_note.source_sales_invoice_id and organization_id=v_note.organization_id;
  if not found then raise exception 'Source sales invoice not found'; end if;
  if v_note.contact_id is distinct from v_source.customer_id then raise exception 'Sales credit note customer must match source invoice'; end if;

  select coalesce(sum(grand_total),0) into v_prior_total
  from public.credit_notes
  where organization_id=v_note.organization_id
    and note_type='sales' and adjustment_kind='credit'
    and source_sales_invoice_id=v_note.source_sales_invoice_id
    and status='posted' and id<>v_note.id;

  if v_prior_total + v_note.grand_total > v_source.grand_total + 0.0001 then
    raise exception 'Sales credit notes exceed source invoice total';
  end if;

  for v_line in select * from public.credit_note_lines where credit_note_id=v_note.id loop
    if v_line.item_id is not null then
      select coalesce(sum(quantity),0) into v_sold_qty
      from public.sales_invoice_lines
      where invoice_id=v_note.source_sales_invoice_id and item_id=v_line.item_id;
      select coalesce(sum(cnl.quantity),0) into v_prior_qty
      from public.credit_note_lines cnl
      join public.credit_notes cn on cn.id=cnl.credit_note_id
      where cn.source_sales_invoice_id=v_note.source_sales_invoice_id
        and cn.note_type='sales' and cn.adjustment_kind='credit' and cn.status='posted'
        and cn.id<>v_note.id and cnl.item_id=v_line.item_id;
    else
      select coalesce(sum(quantity),0) into v_sold_qty
      from public.sales_invoice_lines
      where invoice_id=v_note.source_sales_invoice_id
        and item_id is null
        and revenue_account_id=v_line.account_id;
      select coalesce(sum(cnl.quantity),0) into v_prior_qty
      from public.credit_note_lines cnl
      join public.credit_notes cn on cn.id=cnl.credit_note_id
      where cn.source_sales_invoice_id=v_note.source_sales_invoice_id
        and cn.note_type='sales' and cn.adjustment_kind='credit' and cn.status='posted'
        and cn.id<>v_note.id and cnl.item_id is null and cnl.account_id=v_line.account_id;
    end if;
    if v_prior_qty + v_line.quantity > v_sold_qty + 0.000001 then
      raise exception 'Returned quantity exceeds quantity sold';
    end if;
  end loop;
end;
$function$;

CREATE OR REPLACE FUNCTION public.assert_same_organization_account(p_organization_id uuid, p_account_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$ DECLARE v_org uuid; BEGIN SELECT organization_id INTO v_org FROM accounts WHERE id=p_account_id; IF v_org IS NULL OR v_org<>p_organization_id THEN RAISE EXCEPTION 'Account % does not belong to organization %',p_account_id,p_organization_id; END IF; END; $function$;

CREATE OR REPLACE FUNCTION public.can_account_org(p_org uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'private', 'public', 'auth', 'pg_temp'
AS $function$ SELECT private.can_account_org(p_org) $function$;

CREATE OR REPLACE FUNCTION public.can_admin_org(p_org uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'private', 'public', 'auth', 'pg_temp'
AS $function$ SELECT private.can_admin_org(p_org) $function$;

CREATE OR REPLACE FUNCTION public.close_fiscal_period(p_period_id uuid, p_user_id uuid DEFAULT NULL::uuid)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE v_open_drafts integer;
BEGIN
  SELECT COUNT(*) INTO v_open_drafts FROM journal_entries WHERE fiscal_period_id=p_period_id AND status='draft';
  IF v_open_drafts>0 THEN RAISE EXCEPTION 'Cannot close period with % draft journal entries',v_open_drafts; END IF;
  UPDATE fiscal_periods SET status='closed',closed_at=now() WHERE id=p_period_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Fiscal period not found'; END IF;
END; $function$;

CREATE OR REPLACE FUNCTION public.create_and_post_sales_invoice(p_organization_id uuid, p_branch_id uuid, p_customer_id uuid, p_invoice_date date, p_due_date date, p_currency text, p_document_type text, p_lines jsonb, p_user_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_invoice_id uuid;
  v_invoice_no text;
  v_temp_no text;
  v_zatca_enabled boolean;
  v_line jsonb;
  v_line_no integer := 0;
  v_item_id uuid;
  v_description text;
  v_account_id uuid;
  v_qty numeric(20,6);
  v_price numeric(20,6);
  v_discount numeric(20,4);
  v_tax_id uuid;
  v_tax_rate numeric(12,6);
  v_net numeric(20,4);
  v_tax numeric(20,4);
  v_total numeric(20,4);
  v_subtotal numeric(20,4) := 0;
  v_tax_total numeric(20,4) := 0;
  v_grand_total numeric(20,4) := 0;
  v_entry_id uuid;
  v_issued_at timestamptz;
  v_status public.document_status;
begin
  if p_invoice_date is null then raise exception 'Invoice date is required'; end if;
  if p_document_type not in ('standard','simplified') then raise exception 'Invalid sales invoice document type'; end if;
  if jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines)=0 then raise exception 'Sales invoice requires at least one line'; end if;
  if coalesce(trim(p_currency),'')='' then raise exception 'Currency is required'; end if;

  perform 1 from public.organizations where id=p_organization_id;
  if not found then raise exception 'Organization not found'; end if;
  select coalesce(zatca_phase1_enabled,false) into v_zatca_enabled from public.organizations where id=p_organization_id;

  if p_branch_id is not null then
    perform 1 from public.branches where id=p_branch_id and organization_id=p_organization_id;
    if not found then raise exception 'Branch does not belong to organization'; end if;
  end if;

  perform 1 from public.contacts where id=p_customer_id and organization_id=p_organization_id and type in ('customer','both') and is_active=true;
  if not found then raise exception 'Customer does not belong to organization or is inactive'; end if;

  v_temp_no := 'PENDING-' || replace(gen_random_uuid()::text,'-','');
  insert into public.sales_invoices(
    organization_id,branch_id,invoice_no,customer_id,invoice_date,due_date,currency,exchange_rate,status,subtotal,tax_total,grand_total,zatca_document_type
  ) values(
    p_organization_id,p_branch_id,v_temp_no,p_customer_id,p_invoice_date,p_due_date,upper(left(trim(p_currency),3)),1,'draft',0,0,0,p_document_type
  ) returning id into v_invoice_id;

  for v_line in select value from jsonb_array_elements(p_lines)
  loop
    v_line_no := v_line_no + 1;
    v_item_id := nullif(v_line->>'item_id','')::uuid;
    v_description := trim(coalesce(v_line->>'description',''));
    v_account_id := nullif(v_line->>'revenue_account_id','')::uuid;
    v_qty := coalesce((v_line->>'quantity')::numeric,0);
    v_price := coalesce((v_line->>'unit_price')::numeric,0);
    v_discount := coalesce((v_line->>'discount_amount')::numeric,0);
    v_tax_id := nullif(v_line->>'tax_code_id','')::uuid;

    if v_description='' then raise exception 'Line % requires a description',v_line_no; end if;
    if v_account_id is null then raise exception 'Line % requires a revenue account',v_line_no; end if;
    if v_qty<=0 then raise exception 'Line % quantity must be positive',v_line_no; end if;
    if v_price<0 then raise exception 'Line % unit price cannot be negative',v_line_no; end if;

    perform public.assert_same_organization_account(p_organization_id,v_account_id);

    if v_item_id is not null then
      perform 1 from public.items where id=v_item_id and organization_id=p_organization_id and is_active=true;
      if not found then raise exception 'Line % item does not belong to organization or is inactive',v_line_no; end if;
    end if;

    if v_tax_id is not null then
      select rate into v_tax_rate from public.tax_codes where id=v_tax_id and organization_id=p_organization_id and is_active=true;
      if not found then raise exception 'Line % tax code does not belong to organization or is inactive',v_line_no; end if;
    else
      v_tax_rate := 0;
    end if;

    v_discount := least(greatest(v_discount,0),round(v_qty*v_price,4));
    v_net := round((v_qty*v_price)-v_discount,4);
    v_tax := round(v_net*coalesce(v_tax_rate,0),4);
    v_total := v_net+v_tax;

    insert into public.sales_invoice_lines(
      invoice_id,line_no,item_id,description,revenue_account_id,quantity,unit_price,discount_amount,tax_code_id,line_net,tax_amount,line_total
    ) values(
      v_invoice_id,v_line_no,v_item_id,v_description,v_account_id,v_qty,v_price,v_discount,v_tax_id,v_net,v_tax,v_total
    );

    v_subtotal := v_subtotal+v_net;
    v_tax_total := v_tax_total+v_tax;
    v_grand_total := v_grand_total+v_total;
  end loop;

  update public.sales_invoices
  set subtotal=round(v_subtotal,4),tax_total=round(v_tax_total,4),grand_total=round(v_grand_total,4)
  where id=v_invoice_id;

  if v_zatca_enabled then
    perform public.zatca_assert_sales_invoice_ready(v_invoice_id);
    perform public.zatca_prepare_sales_invoice(v_invoice_id,p_user_id);
  else
    v_invoice_no := public.zatca_next_document_number(p_organization_id,'INV');
    update public.sales_invoices set invoice_no=v_invoice_no where id=v_invoice_id;
  end if;

  v_entry_id := public.post_sales_invoice(v_invoice_id,p_user_id);

  select invoice_no,issued_at,status into v_invoice_no,v_issued_at,v_status
  from public.sales_invoices where id=v_invoice_id;

  return jsonb_build_object(
    'invoice_id',v_invoice_id,
    'invoice_no',v_invoice_no,
    'issued_at',v_issued_at,
    'status',v_status,
    'journal_entry_id',v_entry_id,
    'subtotal',round(v_subtotal,4),
    'tax_total',round(v_tax_total,4),
    'grand_total',round(v_grand_total,4),
    'zatca_enabled',v_zatca_enabled
  );
end;
$function$;

CREATE OR REPLACE FUNCTION public.create_organization_with_owner(p_legal_name text, p_display_name text, p_base_currency character DEFAULT 'SAR'::bpchar, p_tax_number text DEFAULT NULL::text, p_timezone text DEFAULT 'Asia/Riyadh'::text)
 RETURNS uuid
 LANGUAGE sql
 SET search_path TO 'private', 'public', 'auth', 'pg_temp'
AS $function$
  SELECT private.create_organization_with_owner(
    p_legal_name,p_display_name,p_base_currency,p_tax_number,p_timezone
  )
$function$;

CREATE OR REPLACE FUNCTION public.current_app_user_id()
 RETURNS uuid
 LANGUAGE sql
 STABLE
 SET search_path TO 'private', 'public', 'auth', 'pg_temp'
AS $function$ SELECT private.current_app_user_id() $function$;

CREATE OR REPLACE FUNCTION public.enforce_control_account_rule()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_is_control boolean;
  v_allow_manual boolean;
  v_source_type text;
BEGIN
  SELECT is_control_account, allow_manual_posting
    INTO v_is_control, v_allow_manual
  FROM accounts
  WHERE id = NEW.account_id;

  SELECT source_type INTO v_source_type
  FROM journal_entries
  WHERE id = NEW.journal_entry_id;

  IF (v_is_control OR NOT v_allow_manual)
     AND COALESCE(v_source_type, 'manual') = 'manual' THEN
    RAISE EXCEPTION 'Manual posting is not allowed for this account';
  END IF;

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.ensure_default_inventory_location(p_organization_id uuid, p_branch_id uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_id uuid;
begin
  select id into v_id from inventory_locations where organization_id=p_organization_id and is_default=true and is_active=true limit 1;
  if v_id is not null then return v_id; end if;
  begin
    insert into inventory_locations(organization_id,branch_id,code,name,is_default,is_active)
    values(p_organization_id,p_branch_id,'MAIN','Main inventory',true,true) returning id into v_id;
  exception when unique_violation then
    select id into v_id from inventory_locations where organization_id=p_organization_id and (is_default=true or code='MAIN') order by is_default desc limit 1;
  end;
  if v_id is null then raise exception 'No inventory location is available'; end if;
  return v_id;
end $function$;

CREATE OR REPLACE FUNCTION public.has_org_role(p_organization_id uuid, p_role_code text)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'private', 'public', 'auth', 'pg_temp'
AS $function$ SELECT private.has_org_role(p_organization_id,p_role_code) $function$;

CREATE OR REPLACE FUNCTION public.is_org_member(p_org uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'private', 'public', 'auth', 'pg_temp'
AS $function$ SELECT private.is_org_member(p_org) $function$;

CREATE OR REPLACE FUNCTION public.next_journal_number(p_organization_id uuid)
 RETURNS bigint
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$ DECLARE v_no bigint; BEGIN INSERT INTO journal_number_sequences(organization_id,last_number) VALUES(p_organization_id,1) ON CONFLICT(organization_id) DO UPDATE SET last_number=journal_number_sequences.last_number+1 RETURNING last_number INTO v_no; RETURN v_no; END; $function$;

CREATE OR REPLACE FUNCTION public.post_credit_note(p_credit_note_id uuid, p_user_id uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$declare k text;begin select adjustment_kind into k from public.credit_notes where id=p_credit_note_id; if k is null then raise exception 'Credit note not found'; end if; if k<>'credit' then raise exception 'Debit notes must use post_sales_debit_note'; end if; return public.post_credit_note_core(p_credit_note_id,p_user_id); end$function$;

CREATE OR REPLACE FUNCTION public.post_credit_note_core(p_credit_note_id uuid, p_user_id uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_note credit_notes%rowtype; v_settings accounting_settings%rowtype; v_period_id uuid; v_entry_id uuid; v_entry_no bigint; v_control_account uuid; v_line record; v_line_no integer:=1; v_base numeric(20,4); v_location_id uuid; v_avg_cost numeric(20,6); v_cogs_base numeric(20,4); v_cogs_doc numeric(20,4); v_sold_qty numeric(20,6); v_prior_return_qty numeric(20,6);
begin
  select * into v_note from credit_notes where id=p_credit_note_id for update; if not found then raise exception 'Credit note not found'; end if;
  if v_note.status not in ('draft','approved') then raise exception 'Credit note cannot be posted from status %',v_note.status; end if; if v_note.journal_entry_id is not null then raise exception 'Credit note is already linked to a journal entry'; end if; if v_note.exchange_rate<=0 then raise exception 'Exchange rate must be positive'; end if;
  select * into v_settings from accounting_settings where organization_id=v_note.organization_id;
  if v_note.note_type='sales' then select coalesce(receivable_account_id,v_settings.default_receivable_account_id) into v_control_account from contacts where id=v_note.contact_id; else select coalesce(payable_account_id,v_settings.default_payable_account_id) into v_control_account from contacts where id=v_note.contact_id; end if;
  if v_control_account is null then raise exception 'Control account missing for credit note'; end if; perform assert_same_organization_account(v_note.organization_id,v_control_account);
  v_period_id:=assert_open_period(v_note.organization_id,v_note.note_date); v_entry_no:=next_journal_number(v_note.organization_id);
  insert into journal_entries(organization_id,branch_id,fiscal_period_id,entry_no,entry_date,reference,description,source_type,source_id,currency,exchange_rate,status,created_by) values(v_note.organization_id,v_note.branch_id,v_period_id,v_entry_no,v_note.note_date,v_note.note_no,'Credit note '||v_note.note_no,'credit_note',v_note.id,v_note.currency,v_note.exchange_rate,'draft',p_user_id) returning id into v_entry_id;
  if v_note.note_type='sales' then
    for v_line in select cnl.*,tc.output_tax_account_id,i.track_inventory,i.inventory_account_id,i.cogs_account_id from credit_note_lines cnl left join tax_codes tc on tc.id=cnl.tax_code_id left join items i on i.id=cnl.item_id where cnl.credit_note_id=v_note.id order by cnl.line_no loop
      perform assert_same_organization_account(v_note.organization_id,v_line.account_id); v_base:=round(v_line.line_net*v_note.exchange_rate,4); insert into journal_lines(journal_entry_id,line_no,account_id,description,debit,credit,debit_base,credit_base,cost_center_id,project_id,tax_code_id) values(v_entry_id,v_line_no,v_line.account_id,v_line.description,v_line.line_net,0,v_base,0,v_line.cost_center_id,v_line.project_id,v_line.tax_code_id); v_line_no:=v_line_no+1;
      if v_line.tax_amount>0 then if v_line.output_tax_account_id is null then raise exception 'Output tax account missing for sales credit note'; end if; perform assert_same_organization_account(v_note.organization_id,v_line.output_tax_account_id); insert into journal_lines(journal_entry_id,line_no,account_id,description,debit,credit,debit_base,credit_base,tax_code_id) values(v_entry_id,v_line_no,v_line.output_tax_account_id,'Reverse output tax',v_line.tax_amount,0,round(v_line.tax_amount*v_note.exchange_rate,4),0,v_line.tax_code_id); v_line_no:=v_line_no+1; end if;
      if coalesce(v_line.track_inventory,false) and v_note.source_sales_invoice_id is not null then
        if v_line.inventory_account_id is null or v_line.cogs_account_id is null then raise exception 'Inventory and COGS accounts are required for inventory return'; end if;
        select coalesce(sum(quantity),0) into v_sold_qty from sales_invoice_lines where invoice_id=v_note.source_sales_invoice_id and item_id=v_line.item_id;
        select coalesce(sum(cnl2.quantity),0) into v_prior_return_qty from credit_note_lines cnl2 join credit_notes cn2 on cn2.id=cnl2.credit_note_id where cn2.source_sales_invoice_id=v_note.source_sales_invoice_id and cn2.note_type='sales' and cn2.status='posted' and cn2.id<>v_note.id and cnl2.item_id=v_line.item_id;
        if v_prior_return_qty+v_line.quantity>v_sold_qty+0.000001 then raise exception 'Returned inventory quantity exceeds quantity sold'; end if;
        select coalesce(sum(abs(m.quantity)*m.unit_cost)/nullif(sum(abs(m.quantity)),0),0) into v_avg_cost from inventory_movements m join sales_invoice_lines sil on sil.id=m.source_id where m.source_type='sales_invoice_line' and sil.invoice_id=v_note.source_sales_invoice_id and sil.item_id=v_line.item_id;
        if v_avg_cost<=0 then raise exception 'Original inventory cost not found for sales return'; end if;
        perform assert_same_organization_account(v_note.organization_id,v_line.inventory_account_id); perform assert_same_organization_account(v_note.organization_id,v_line.cogs_account_id); v_location_id:=ensure_default_inventory_location(v_note.organization_id,v_note.branch_id); v_cogs_base:=round(v_line.quantity*v_avg_cost,4); v_cogs_doc:=round(v_cogs_base/v_note.exchange_rate,4);
        insert into journal_lines(journal_entry_id,line_no,account_id,description,debit,credit,debit_base,credit_base) values(v_entry_id,v_line_no,v_line.inventory_account_id,'Inventory returned - '||v_line.description,v_cogs_doc,0,v_cogs_base,0); v_line_no:=v_line_no+1;
        insert into journal_lines(journal_entry_id,line_no,account_id,description,debit,credit,debit_base,credit_base) values(v_entry_id,v_line_no,v_line.cogs_account_id,'Reverse cost of goods sold - '||v_line.description,0,v_cogs_doc,0,v_cogs_base); v_line_no:=v_line_no+1;
        insert into inventory_movements(organization_id,item_id,location_id,movement_date,quantity,unit_cost,source_type,source_id,reference,created_by) values(v_note.organization_id,v_line.item_id,v_location_id,v_note.note_date,v_line.quantity,v_avg_cost,'sales_credit_note_line',v_line.id,v_note.note_no,p_user_id) on conflict do nothing;
      end if;
    end loop;
    insert into journal_lines(journal_entry_id,line_no,account_id,description,debit,credit,debit_base,credit_base,contact_id) values(v_entry_id,v_line_no,v_control_account,'Reduce receivable',0,v_note.grand_total,0,round(v_note.grand_total*v_note.exchange_rate,4),v_note.contact_id);
  else
    for v_line in select cnl.*,tc.input_tax_account_id from credit_note_lines cnl left join tax_codes tc on tc.id=cnl.tax_code_id where cnl.credit_note_id=v_note.id order by cnl.line_no loop
      perform assert_same_organization_account(v_note.organization_id,v_line.account_id); v_base:=round(v_line.line_net*v_note.exchange_rate,4); insert into journal_lines(journal_entry_id,line_no,account_id,description,debit,credit,debit_base,credit_base,cost_center_id,project_id,tax_code_id) values(v_entry_id,v_line_no,v_line.account_id,v_line.description,0,v_line.line_net,0,v_base,v_line.cost_center_id,v_line.project_id,v_line.tax_code_id); v_line_no:=v_line_no+1;
      if v_line.tax_amount>0 then if v_line.input_tax_account_id is null then raise exception 'Input tax account missing for purchase credit note'; end if; insert into journal_lines(journal_entry_id,line_no,account_id,description,debit,credit,debit_base,credit_base,tax_code_id) values(v_entry_id,v_line_no,v_line.input_tax_account_id,'Reverse input tax',0,v_line.tax_amount,0,round(v_line.tax_amount*v_note.exchange_rate,4),v_line.tax_code_id); v_line_no:=v_line_no+1; end if;
    end loop;
    insert into journal_lines(journal_entry_id,line_no,account_id,description,debit,credit,debit_base,credit_base,contact_id) values(v_entry_id,v_line_no,v_control_account,'Reduce payable',v_note.grand_total,0,round(v_note.grand_total*v_note.exchange_rate,4),0,v_note.contact_id);
  end if;
  update journal_entries set status='posted',posted_by=p_user_id where id=v_entry_id; update credit_notes set status='posted',journal_entry_id=v_entry_id where id=v_note.id; return v_entry_id;
end $function$;

CREATE OR REPLACE FUNCTION public.post_opening_balance_batch(p_batch_id uuid, p_user_id uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$ DECLARE b opening_balance_batches%ROWTYPE; per uuid; je uuid; eno bigint; d numeric; c numeric; l record; n integer:=1; BEGIN SELECT * INTO b FROM opening_balance_batches WHERE id=p_batch_id FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Opening balance batch not found'; END IF; IF b.status<>'draft' THEN RAISE EXCEPTION 'Opening balance batch is not draft'; END IF; PERFORM assert_accounting_date_unlocked(b.organization_id,b.effective_date); SELECT COALESCE(SUM(debit),0),COALESCE(SUM(credit),0) INTO d,c FROM opening_balance_lines WHERE batch_id=b.id; IF d<>c OR d=0 THEN RAISE EXCEPTION 'Opening balance batch is not balanced'; END IF; per:=assert_open_period(b.organization_id,b.effective_date); eno:=next_journal_number(b.organization_id); INSERT INTO journal_entries(organization_id,fiscal_period_id,entry_no,entry_date,reference,description,source_type,source_id,currency,status,created_by) SELECT b.organization_id,per,eno,b.effective_date,b.reference,'Opening balance','opening_balance',b.id,o.base_currency,'draft',p_user_id FROM organizations o WHERE o.id=b.organization_id RETURNING id INTO je; FOR l IN SELECT * FROM opening_balance_lines WHERE batch_id=b.id ORDER BY line_no LOOP INSERT INTO journal_lines(journal_entry_id,line_no,account_id,description,debit,credit,debit_base,credit_base) VALUES(je,n,l.account_id,l.description,l.debit,l.credit,l.debit,l.credit); n:=n+1; END LOOP; UPDATE journal_entries SET status='posted',posted_by=p_user_id WHERE id=je; UPDATE opening_balance_batches SET status='posted',journal_entry_id=je,posted_at=now() WHERE id=b.id; RETURN je; END; $function$;

CREATE OR REPLACE FUNCTION public.post_purchase_invoice(p_invoice_id uuid, p_user_id uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
 v_invoice purchase_invoices%rowtype; v_settings accounting_settings%rowtype; v_period_id uuid; v_entry_id uuid; v_entry_no bigint; v_ap_account uuid; v_line record; v_line_no integer:=1; v_debit_base numeric(20,4); v_credit_base numeric(20,4); v_location_id uuid; v_unit_cost_base numeric(20,4);
begin
 select * into v_invoice from purchase_invoices where id=p_invoice_id for update; if not found then raise exception 'Purchase invoice not found'; end if; if v_invoice.status not in ('approved','draft') then raise exception 'Purchase invoice cannot be posted from status %',v_invoice.status; end if; if v_invoice.journal_entry_id is not null then raise exception 'Purchase invoice is already linked to a journal entry'; end if;
 select * into v_settings from accounting_settings where organization_id=v_invoice.organization_id; if not found then raise exception 'Accounting settings are missing for organization'; end if;
 select coalesce(c.payable_account_id,v_settings.default_payable_account_id) into v_ap_account from contacts c where c.id=v_invoice.supplier_id and c.organization_id=v_invoice.organization_id; if v_ap_account is null then raise exception 'No payable account configured'; end if;
 perform assert_same_organization_account(v_invoice.organization_id,v_ap_account); v_period_id:=assert_open_period(v_invoice.organization_id,v_invoice.invoice_date); v_entry_no:=next_journal_number(v_invoice.organization_id);
 insert into journal_entries(organization_id,branch_id,fiscal_period_id,entry_no,entry_date,reference,description,source_type,source_id,currency,exchange_rate,status,created_by) values(v_invoice.organization_id,v_invoice.branch_id,v_period_id,v_entry_no,v_invoice.invoice_date,v_invoice.invoice_no,'Purchase invoice '||v_invoice.invoice_no,'purchase_invoice',v_invoice.id,v_invoice.currency,v_invoice.exchange_rate,'draft',p_user_id) returning id into v_entry_id;
 for v_line in select pil.*,tc.input_tax_account_id,i.track_inventory,i.kind,i.inventory_account_id from purchase_invoice_lines pil left join tax_codes tc on tc.id=pil.tax_code_id left join items i on i.id=pil.item_id where pil.invoice_id=v_invoice.id order by pil.line_no loop
  if coalesce(v_line.track_inventory,false) and (v_line.inventory_account_id is null or v_line.expense_account_id<>v_line.inventory_account_id) then raise exception 'Inventory purchase line must post to the item inventory account'; end if;
  perform assert_same_organization_account(v_invoice.organization_id,v_line.expense_account_id); v_debit_base:=round(v_line.line_net*v_invoice.exchange_rate,4); insert into journal_lines(journal_entry_id,line_no,account_id,description,debit,credit,debit_base,credit_base,cost_center_id,project_id,tax_code_id) values(v_entry_id,v_line_no,v_line.expense_account_id,v_line.description,v_line.line_net,0,v_debit_base,0,v_line.cost_center_id,v_line.project_id,v_line.tax_code_id); v_line_no:=v_line_no+1;
  if v_line.tax_amount>0 then if v_line.input_tax_account_id is null then raise exception 'Input tax account is missing for tax code on purchase invoice'; end if; perform assert_same_organization_account(v_invoice.organization_id,v_line.input_tax_account_id); v_debit_base:=round(v_line.tax_amount*v_invoice.exchange_rate,4); insert into journal_lines(journal_entry_id,line_no,account_id,description,debit,credit,debit_base,credit_base,tax_code_id) values(v_entry_id,v_line_no,v_line.input_tax_account_id,'Input tax',v_line.tax_amount,0,v_debit_base,0,v_line.tax_code_id); v_line_no:=v_line_no+1; end if;
  if coalesce(v_line.track_inventory,false) then if v_line.quantity<=0 then raise exception 'Inventory purchase quantity must be positive'; end if; v_location_id:=ensure_default_inventory_location(v_invoice.organization_id,v_invoice.branch_id); v_unit_cost_base:=round((v_line.line_net*v_invoice.exchange_rate)/v_line.quantity,4); insert into inventory_movements(organization_id,item_id,location_id,movement_date,quantity,unit_cost,source_type,source_id,reference,created_by) values(v_invoice.organization_id,v_line.item_id,v_location_id,v_invoice.invoice_date,v_line.quantity,v_unit_cost_base,'purchase_invoice_line',v_line.id,v_invoice.invoice_no,p_user_id) on conflict do nothing; end if;
 end loop;
 v_credit_base:=round(v_invoice.grand_total*v_invoice.exchange_rate,4); insert into journal_lines(journal_entry_id,line_no,account_id,description,debit,credit,debit_base,credit_base,contact_id) values(v_entry_id,v_line_no,v_ap_account,'Accounts payable',0,v_invoice.grand_total,0,v_credit_base,v_invoice.supplier_id);
 update journal_entries set status='posted',posted_by=p_user_id where id=v_entry_id; update purchase_invoices set status='posted',journal_entry_id=v_entry_id where id=v_invoice.id; return v_entry_id;
end $function$;

CREATE OR REPLACE FUNCTION public.post_sales_debit_note(p_note_id uuid, p_user_id uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare n public.credit_notes%rowtype; settings public.accounting_settings%rowtype; period_id uuid; entry_id uuid; entry_no bigint; ar_id uuid; l record; ln integer:=1; base numeric(20,4); enabled boolean:=false;
begin
 select * into n from public.credit_notes where id=p_note_id for update; if not found then raise exception 'Debit note not found'; end if;
 if n.note_type<>'sales' or n.adjustment_kind<>'debit' then raise exception 'Document is not a sales debit note'; end if;
 if n.status not in('draft','approved') or n.journal_entry_id is not null then raise exception 'Debit note cannot be posted'; end if;
 if n.source_sales_invoice_id is null then raise exception 'Debit note must reference the original sales invoice'; end if;
 if coalesce(trim(n.reason),'')='' then raise exception 'Debit note reason is required'; end if;
 select coalesce(o.zatca_phase1_enabled,false) into enabled from public.organizations o where o.id=n.organization_id;
 if enabled then perform public.zatca_assert_sales_adjustment_note_ready(n.id); perform public.zatca_prepare_sales_credit_note(n.id,p_user_id); select * into n from public.credit_notes where id=p_note_id; end if;
 select * into settings from public.accounting_settings where organization_id=n.organization_id; if not found then raise exception 'Accounting settings missing'; end if;
 select coalesce(c.receivable_account_id,settings.default_receivable_account_id) into ar_id from public.contacts c where c.id=n.contact_id and c.organization_id=n.organization_id; if ar_id is null then raise exception 'No receivable account configured'; end if;
 perform public.assert_same_organization_account(n.organization_id,ar_id); period_id:=public.assert_open_period(n.organization_id,n.note_date); entry_no:=public.next_journal_number(n.organization_id);
 insert into public.journal_entries(organization_id,branch_id,fiscal_period_id,entry_no,entry_date,reference,description,source_type,source_id,currency,exchange_rate,status,created_by) values(n.organization_id,n.branch_id,period_id,entry_no,n.note_date,n.note_no,'Sales debit note '||n.note_no,'credit_note',n.id,n.currency,n.exchange_rate,'draft',p_user_id) returning id into entry_id;
 base:=round(n.grand_total*n.exchange_rate,4); insert into public.journal_lines(journal_entry_id,line_no,account_id,description,debit,credit,debit_base,credit_base,contact_id) values(entry_id,ln,ar_id,'Increase accounts receivable',n.grand_total,0,base,0,n.contact_id); ln:=ln+1;
 for l in select cnl.*,tc.output_tax_account_id from public.credit_note_lines cnl left join public.tax_codes tc on tc.id=cnl.tax_code_id where cnl.credit_note_id=n.id order by cnl.line_no loop
  perform public.assert_same_organization_account(n.organization_id,l.account_id); base:=round(l.line_net*n.exchange_rate,4); insert into public.journal_lines(journal_entry_id,line_no,account_id,description,debit,credit,debit_base,credit_base,cost_center_id,project_id,tax_code_id) values(entry_id,ln,l.account_id,l.description,0,l.line_net,0,base,l.cost_center_id,l.project_id,l.tax_code_id); ln:=ln+1;
  if l.tax_amount>0 then if l.output_tax_account_id is null then raise exception 'Output tax account missing for sales debit note'; end if; perform public.assert_same_organization_account(n.organization_id,l.output_tax_account_id); insert into public.journal_lines(journal_entry_id,line_no,account_id,description,debit,credit,debit_base,credit_base,tax_code_id) values(entry_id,ln,l.output_tax_account_id,'Output tax adjustment',0,l.tax_amount,0,round(l.tax_amount*n.exchange_rate,4),l.tax_code_id); ln:=ln+1; end if;
 end loop;
 update public.journal_entries set status='posted',posted_by=p_user_id,posted_at=now() where id=entry_id; update public.credit_notes set status='posted',journal_entry_id=entry_id where id=n.id; return entry_id;
end$function$;

CREATE OR REPLACE FUNCTION public.post_sales_invoice(p_invoice_id uuid, p_user_id uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
 v_invoice sales_invoices%rowtype; v_settings accounting_settings%rowtype; v_period_id uuid; v_entry_id uuid; v_entry_no bigint; v_ar_account uuid; v_line record; v_line_no integer:=1; v_debit_base numeric(20,4); v_credit_base numeric(20,4); v_location_id uuid; v_stock_qty numeric(20,6); v_stock_value numeric(24,6); v_avg_cost numeric(20,6); v_cogs_base numeric(20,4); v_cogs_doc numeric(20,4);
begin
 select * into v_invoice from sales_invoices where id=p_invoice_id for update; if not found then raise exception 'Sales invoice not found'; end if; if v_invoice.status not in ('approved','draft') then raise exception 'Sales invoice cannot be posted from status %',v_invoice.status; end if; if v_invoice.journal_entry_id is not null then raise exception 'Sales invoice is already linked to a journal entry'; end if;
 if v_invoice.exchange_rate<=0 then raise exception 'Exchange rate must be positive'; end if;
 select * into v_settings from accounting_settings where organization_id=v_invoice.organization_id; if not found then raise exception 'Accounting settings are missing for organization'; end if;
 select coalesce(c.receivable_account_id,v_settings.default_receivable_account_id) into v_ar_account from contacts c where c.id=v_invoice.customer_id and c.organization_id=v_invoice.organization_id; if v_ar_account is null then raise exception 'No receivable account configured'; end if;
 perform assert_same_organization_account(v_invoice.organization_id,v_ar_account); v_period_id:=assert_open_period(v_invoice.organization_id,v_invoice.invoice_date); v_entry_no:=next_journal_number(v_invoice.organization_id);
 insert into journal_entries(organization_id,branch_id,fiscal_period_id,entry_no,entry_date,reference,description,source_type,source_id,currency,exchange_rate,status,created_by) values(v_invoice.organization_id,v_invoice.branch_id,v_period_id,v_entry_no,v_invoice.invoice_date,v_invoice.invoice_no,'Sales invoice '||v_invoice.invoice_no,'sales_invoice',v_invoice.id,v_invoice.currency,v_invoice.exchange_rate,'draft',p_user_id) returning id into v_entry_id;
 v_debit_base:=round(v_invoice.grand_total*v_invoice.exchange_rate,4); insert into journal_lines(journal_entry_id,line_no,account_id,description,debit,credit,debit_base,credit_base,contact_id) values(v_entry_id,v_line_no,v_ar_account,'Accounts receivable',v_invoice.grand_total,0,v_debit_base,0,v_invoice.customer_id); v_line_no:=v_line_no+1;
 for v_line in select sil.*,tc.output_tax_account_id,i.track_inventory,i.inventory_account_id,i.cogs_account_id from sales_invoice_lines sil left join tax_codes tc on tc.id=sil.tax_code_id left join items i on i.id=sil.item_id where sil.invoice_id=v_invoice.id order by sil.line_no loop
  perform assert_same_organization_account(v_invoice.organization_id,v_line.revenue_account_id); v_credit_base:=round(v_line.line_net*v_invoice.exchange_rate,4); insert into journal_lines(journal_entry_id,line_no,account_id,description,debit,credit,debit_base,credit_base,cost_center_id,project_id,tax_code_id) values(v_entry_id,v_line_no,v_line.revenue_account_id,v_line.description,0,v_line.line_net,0,v_credit_base,v_line.cost_center_id,v_line.project_id,v_line.tax_code_id); v_line_no:=v_line_no+1;
  if v_line.tax_amount>0 then if v_line.output_tax_account_id is null then raise exception 'Output tax account is missing for tax code on sales invoice'; end if; perform assert_same_organization_account(v_invoice.organization_id,v_line.output_tax_account_id); v_credit_base:=round(v_line.tax_amount*v_invoice.exchange_rate,4); insert into journal_lines(journal_entry_id,line_no,account_id,description,debit,credit,debit_base,credit_base,tax_code_id) values(v_entry_id,v_line_no,v_line.output_tax_account_id,'Output tax',0,v_line.tax_amount,0,v_credit_base,v_line.tax_code_id); v_line_no:=v_line_no+1; end if;
  if coalesce(v_line.track_inventory,false) then
    if v_line.inventory_account_id is null or v_line.cogs_account_id is null then raise exception 'Inventory and COGS accounts are required for inventory item'; end if;
    perform assert_same_organization_account(v_invoice.organization_id,v_line.inventory_account_id); perform assert_same_organization_account(v_invoice.organization_id,v_line.cogs_account_id);
    v_location_id:=ensure_default_inventory_location(v_invoice.organization_id,v_invoice.branch_id);
    select coalesce(sum(quantity),0),coalesce(sum(quantity*unit_cost),0) into v_stock_qty,v_stock_value from inventory_movements where item_id=v_line.item_id and location_id=v_location_id and movement_date<=v_invoice.invoice_date;
    if v_stock_qty < v_line.quantity then raise exception 'Insufficient stock for item %, available %, required %',v_line.item_id,v_stock_qty,v_line.quantity; end if;
    if v_stock_qty<=0 then raise exception 'No stock cost available for inventory item %',v_line.item_id; end if;
    v_avg_cost:=v_stock_value/v_stock_qty; v_cogs_base:=round(v_line.quantity*v_avg_cost,4); v_cogs_doc:=round(v_cogs_base/v_invoice.exchange_rate,4);
    insert into journal_lines(journal_entry_id,line_no,account_id,description,debit,credit,debit_base,credit_base) values(v_entry_id,v_line_no,v_line.cogs_account_id,'Cost of goods sold - '||v_line.description,v_cogs_doc,0,v_cogs_base,0); v_line_no:=v_line_no+1;
    insert into journal_lines(journal_entry_id,line_no,account_id,description,debit,credit,debit_base,credit_base) values(v_entry_id,v_line_no,v_line.inventory_account_id,'Inventory issued - '||v_line.description,0,v_cogs_doc,0,v_cogs_base); v_line_no:=v_line_no+1;
    insert into inventory_movements(organization_id,item_id,location_id,movement_date,quantity,unit_cost,source_type,source_id,reference,created_by) values(v_invoice.organization_id,v_line.item_id,v_location_id,v_invoice.invoice_date,-v_line.quantity,v_avg_cost,'sales_invoice_line',v_line.id,v_invoice.invoice_no,p_user_id) on conflict do nothing;
  end if;
 end loop;
 update journal_entries set status='posted',posted_by=p_user_id where id=v_entry_id; update sales_invoices set status='posted',journal_entry_id=v_entry_id where id=v_invoice.id; return v_entry_id;
end $function$;

CREATE OR REPLACE FUNCTION public.prevent_posted_document_mutation()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF TG_OP = 'DELETE' AND OLD.status IN ('posted','paid','partially_paid') THEN
    RAISE EXCEPTION 'Posted financial documents cannot be deleted';
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.status IN ('posted','paid','partially_paid') THEN
    IF NEW.status IN ('posted','partially_paid','paid')
       AND (to_jsonb(NEW) - 'status') = (to_jsonb(OLD) - 'status')
    THEN RETURN NEW; END IF;
    RAISE EXCEPTION 'Posted financial documents are immutable; use credit note/reversal';
  END IF;

  RETURN CASE WHEN TG_OP='DELETE' THEN OLD ELSE NEW END;
END;
$function$;

CREATE OR REPLACE FUNCTION public.prevent_posted_journal_line_mutation()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_entry_id uuid;
  v_status journal_status;
BEGIN
  v_entry_id := COALESCE(NEW.journal_entry_id, OLD.journal_entry_id);

  SELECT status INTO v_status
  FROM journal_entries
  WHERE id = v_entry_id;

  IF v_status IN ('posted','reversed') THEN
    RAISE EXCEPTION 'Lines of posted/reversed journal entries are immutable';
  END IF;

  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$function$;

CREATE OR REPLACE FUNCTION public.prevent_posted_journal_mutation()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF TG_OP = 'DELETE' AND OLD.status IN ('posted','reversed') THEN
    RAISE EXCEPTION 'Posted/reversed journal entries cannot be deleted';
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.status = 'posted' THEN
    IF NEW.status = 'reversed'
       AND NEW.id = OLD.id
       AND NEW.organization_id = OLD.organization_id
       AND NEW.branch_id IS NOT DISTINCT FROM OLD.branch_id
       AND NEW.fiscal_period_id = OLD.fiscal_period_id
       AND NEW.entry_no IS NOT DISTINCT FROM OLD.entry_no
       AND NEW.entry_date = OLD.entry_date
       AND NEW.reference IS NOT DISTINCT FROM OLD.reference
       AND NEW.description IS NOT DISTINCT FROM OLD.description
       AND NEW.source_type IS NOT DISTINCT FROM OLD.source_type
       AND NEW.source_id IS NOT DISTINCT FROM OLD.source_id
       AND NEW.currency = OLD.currency
       AND NEW.exchange_rate = OLD.exchange_rate
       AND NEW.posted_at IS NOT DISTINCT FROM OLD.posted_at
       AND NEW.posted_by IS NOT DISTINCT FROM OLD.posted_by
       AND NEW.reversed_entry_id IS NOT DISTINCT FROM OLD.reversed_entry_id
       AND NEW.created_at = OLD.created_at
       AND NEW.created_by IS NOT DISTINCT FROM OLD.created_by
    THEN RETURN NEW; END IF;
    RAISE EXCEPTION 'Posted journal entries are immutable; use reversal';
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.status = 'reversed' THEN
    RAISE EXCEPTION 'Reversed journal entries are immutable';
  END IF;

  RETURN CASE WHEN TG_OP='DELETE' THEN OLD ELSE NEW END;
END;
$function$;

CREATE OR REPLACE FUNCTION public.process_purchase_credit_note_inventory()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_line record;
  v_location_id uuid;
  v_purchased_qty numeric(20,6);
  v_prior_return_qty numeric(20,6);
  v_unit_cost numeric(20,6);
begin
  if not (new.note_type='purchase' and new.adjustment_kind='credit' and new.status='posted' and old.status is distinct from 'posted') then
    return new;
  end if;
  if new.source_purchase_invoice_id is null then return new; end if;

  for v_line in
    select cnl.*, i.track_inventory, i.inventory_account_id
    from public.credit_note_lines cnl
    left join public.items i on i.id=cnl.item_id
    where cnl.credit_note_id=new.id
  loop
    if coalesce(v_line.track_inventory,false) then
      if v_line.inventory_account_id is null or v_line.account_id<>v_line.inventory_account_id then
        raise exception 'Inventory purchase return line must post to the item inventory account';
      end if;
      select coalesce(sum(quantity),0) into v_purchased_qty
      from public.purchase_invoice_lines
      where invoice_id=new.source_purchase_invoice_id and item_id=v_line.item_id;
      select coalesce(sum(cnl2.quantity),0) into v_prior_return_qty
      from public.credit_note_lines cnl2
      join public.credit_notes cn2 on cn2.id=cnl2.credit_note_id
      where cn2.source_purchase_invoice_id=new.source_purchase_invoice_id
        and cn2.note_type='purchase' and cn2.adjustment_kind='credit' and cn2.status='posted'
        and cn2.id<>new.id and cnl2.item_id=v_line.item_id;
      if v_prior_return_qty+v_line.quantity>v_purchased_qty+0.000001 then
        raise exception 'Returned purchase quantity exceeds quantity purchased';
      end if;
      select coalesce(sum(abs(m.quantity)*m.unit_cost)/nullif(sum(abs(m.quantity)),0),0) into v_unit_cost
      from public.inventory_movements m
      join public.purchase_invoice_lines pil on pil.id=m.source_id
      where m.source_type='purchase_invoice_line'
        and pil.invoice_id=new.source_purchase_invoice_id and pil.item_id=v_line.item_id;
      if v_unit_cost<=0 then raise exception 'Original purchase inventory cost not found'; end if;
      v_location_id:=public.ensure_default_inventory_location(new.organization_id,new.branch_id);
      if not exists(select 1 from public.inventory_movements where source_type='purchase_credit_note_line' and source_id=v_line.id) then
        insert into public.inventory_movements(organization_id,item_id,location_id,movement_date,quantity,unit_cost,source_type,source_id,reference,created_by)
        values(new.organization_id,v_line.item_id,v_location_id,new.note_date,-v_line.quantity,v_unit_cost,'purchase_credit_note_line',v_line.id,new.note_no,null);
      end if;
    end if;
  end loop;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.refresh_invoice_payment_status()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE v_sales uuid; v_purchase uuid; v_outstanding numeric(20,4); v_total numeric(20,4);
BEGIN
 v_sales:=COALESCE(NEW.sales_invoice_id,OLD.sales_invoice_id); v_purchase:=COALESCE(NEW.purchase_invoice_id,OLD.purchase_invoice_id);
 IF v_sales IS NOT NULL THEN SELECT grand_total,grand_total-COALESCE((SELECT SUM(pa.allocated_amount) FROM payment_allocations pa JOIN payments p ON p.id=pa.payment_id WHERE pa.sales_invoice_id=v_sales AND p.status='posted'),0) INTO v_total,v_outstanding FROM sales_invoices WHERE id=v_sales; UPDATE sales_invoices SET status=CASE WHEN v_outstanding<=0 THEN 'paid'::document_status WHEN v_outstanding<v_total THEN 'partially_paid'::document_status ELSE 'posted'::document_status END WHERE id=v_sales AND status IN ('posted','partially_paid','paid'); END IF;
 IF v_purchase IS NOT NULL THEN SELECT grand_total,grand_total-COALESCE((SELECT SUM(pa.allocated_amount) FROM payment_allocations pa JOIN payments p ON p.id=pa.payment_id WHERE pa.purchase_invoice_id=v_purchase AND p.status='posted'),0) INTO v_total,v_outstanding FROM purchase_invoices WHERE id=v_purchase; UPDATE purchase_invoices SET status=CASE WHEN v_outstanding<=0 THEN 'paid'::document_status WHEN v_outstanding<v_total THEN 'partially_paid'::document_status ELSE 'posted'::document_status END WHERE id=v_purchase AND status IN ('posted','partially_paid','paid'); END IF;
 RETURN COALESCE(NEW,OLD);
END; $function$;

CREATE OR REPLACE FUNCTION public.reverse_journal_entry(p_journal_entry_id uuid, p_reversal_date date, p_user_id uuid DEFAULT NULL::uuid, p_reason text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_original journal_entries%ROWTYPE;
  v_period_id uuid;
  v_new_id uuid;
  v_new_no bigint;
  v_line record;
BEGIN
  SELECT * INTO v_original FROM journal_entries WHERE id = p_journal_entry_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Journal entry not found'; END IF;
  IF v_original.status <> 'posted' THEN RAISE EXCEPTION 'Only posted journal entries can be reversed'; END IF;
  IF EXISTS (SELECT 1 FROM journal_entries WHERE reversed_entry_id = v_original.id) THEN RAISE EXCEPTION 'Journal entry has already been reversed'; END IF;
  v_period_id := assert_open_period(v_original.organization_id, p_reversal_date);
  v_new_no := next_journal_number(v_original.organization_id);
  INSERT INTO journal_entries(organization_id, branch_id, fiscal_period_id, entry_no, entry_date, reference, description, source_type, source_id, currency, exchange_rate, status, created_by, reversed_entry_id)
  VALUES (v_original.organization_id, v_original.branch_id, v_period_id, v_new_no, p_reversal_date, v_original.reference, 'Reversal of journal ' || COALESCE(v_original.entry_no::text, v_original.id::text) || CASE WHEN p_reason IS NOT NULL THEN ' - ' || p_reason ELSE '' END, 'journal_reversal', v_original.id, v_original.currency, v_original.exchange_rate, 'draft', p_user_id, v_original.id)
  RETURNING id INTO v_new_id;
  FOR v_line IN SELECT * FROM journal_lines WHERE journal_entry_id = v_original.id ORDER BY line_no LOOP
    INSERT INTO journal_lines(journal_entry_id, line_no, account_id, description, debit, credit, debit_base, credit_base, contact_id, cost_center_id, project_id, tax_code_id)
    VALUES(v_new_id, v_line.line_no, v_line.account_id, 'Reversal: ' || COALESCE(v_line.description,''), v_line.credit, v_line.debit, v_line.credit_base, v_line.debit_base, v_line.contact_id, v_line.cost_center_id, v_line.project_id, v_line.tax_code_id);
  END LOOP;
  UPDATE journal_entries SET status = 'posted', posted_by = p_user_id WHERE id = v_new_id;
  UPDATE journal_entries SET status = 'reversed' WHERE id = v_original.id;
  RETURN v_new_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.validate_inventory_movement_org()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare item_org uuid; loc_org uuid; tracked boolean;
begin
  select organization_id,track_inventory into item_org,tracked from items where id=new.item_id;
  select organization_id into loc_org from inventory_locations where id=new.location_id;
  if item_org is distinct from new.organization_id or loc_org is distinct from new.organization_id then raise exception 'Inventory movement references another organization'; end if;
  if not coalesce(tracked,false) then raise exception 'Inventory movement requires a tracked inventory item'; end if;
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.validate_item_org_refs()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_org uuid;
begin
  if new.revenue_account_id is not null then select organization_id into v_org from accounts where id=new.revenue_account_id; if v_org is distinct from new.organization_id then raise exception 'Revenue account belongs to another organization'; end if; end if;
  if new.expense_account_id is not null then select organization_id into v_org from accounts where id=new.expense_account_id; if v_org is distinct from new.organization_id then raise exception 'Expense account belongs to another organization'; end if; end if;
  if new.inventory_account_id is not null then select organization_id into v_org from accounts where id=new.inventory_account_id; if v_org is distinct from new.organization_id then raise exception 'Inventory account belongs to another organization'; end if; end if;
  if new.cogs_account_id is not null then select organization_id into v_org from accounts where id=new.cogs_account_id; if v_org is distinct from new.organization_id then raise exception 'COGS account belongs to another organization'; end if; end if;
  if new.sales_tax_code_id is not null then select organization_id into v_org from tax_codes where id=new.sales_tax_code_id; if v_org is distinct from new.organization_id then raise exception 'Sales tax code belongs to another organization'; end if; end if;
  if new.purchase_tax_code_id is not null then select organization_id into v_org from tax_codes where id=new.purchase_tax_code_id; if v_org is distinct from new.organization_id then raise exception 'Purchase tax code belongs to another organization'; end if; end if;
  if new.kind='inventory' then
    new.track_inventory:=true;
    if new.inventory_account_id is null or new.cogs_account_id is null then raise exception 'Inventory and COGS accounts are required for inventory items'; end if;
  else new.track_inventory:=false; end if;
  new.updated_at:=now(); return new;
end $function$;

CREATE OR REPLACE FUNCTION public.validate_journal_posting()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_period_status period_status;
  v_period_start date;
  v_period_end date;
  v_debit numeric(20,4);
  v_credit numeric(20,4);
  v_debit_base numeric(20,4);
  v_credit_base numeric(20,4);
  v_lines integer;
BEGIN
  IF NEW.status = 'posted' AND OLD.status = 'draft' THEN

    SELECT status, starts_on, ends_on
      INTO v_period_status, v_period_start, v_period_end
    FROM fiscal_periods
    WHERE id = NEW.fiscal_period_id;

    IF v_period_status <> 'open' THEN
      RAISE EXCEPTION 'Cannot post into a closed fiscal period';
    END IF;

    IF NEW.entry_date < v_period_start OR NEW.entry_date > v_period_end THEN
      RAISE EXCEPTION 'Entry date is outside its fiscal period';
    END IF;

    SELECT
      COUNT(*),
      COALESCE(SUM(debit),0),
      COALESCE(SUM(credit),0),
      COALESCE(SUM(debit_base),0),
      COALESCE(SUM(credit_base),0)
    INTO v_lines, v_debit, v_credit, v_debit_base, v_credit_base
    FROM journal_lines
    WHERE journal_entry_id = NEW.id;

    IF v_lines < 2 THEN
      RAISE EXCEPTION 'A posted journal entry must contain at least two lines';
    END IF;

    IF v_debit <> v_credit THEN
      RAISE EXCEPTION 'Journal entry is not balanced in transaction currency';
    END IF;

    IF v_debit_base <> v_credit_base THEN
      RAISE EXCEPTION 'Journal entry is not balanced in base currency';
    END IF;

    NEW.posted_at := COALESCE(NEW.posted_at, now());
  END IF;

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.zatca_assert_sales_adjustment_note_ready(p_note_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$declare r jsonb; failed text;begin r:=public.zatca_validate_sales_adjustment_note(p_note_id); if not coalesce((r->>'valid')::boolean,false) then select string_agg(x->>'code',', ') into failed from jsonb_array_elements(r->'checks') x where x->>'severity'='error' and not coalesce((x->>'ok')::boolean,false); raise exception 'ZATCA note validation failed: %',failed; end if;end$function$;

CREATE OR REPLACE FUNCTION public.zatca_assert_sales_invoice_ready(p_invoice_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$declare r jsonb; failed text;begin r:=public.zatca_validate_sales_invoice(p_invoice_id); if not coalesce((r->>'valid')::boolean,false) then select string_agg(x->>'code',', ') into failed from jsonb_array_elements(r->'checks') x where x->>'severity'='error' and not coalesce((x->>'ok')::boolean,false); raise exception 'ZATCA validation failed: %',failed; end if;end$function$;

CREATE OR REPLACE FUNCTION public.zatca_guard_credit_note_lines()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_note_id uuid; v_issued timestamptz; v_type text;
begin
  v_note_id:=case when tg_op='DELETE' then old.credit_note_id else new.credit_note_id end;
  select issued_at,note_type into v_issued,v_type from public.credit_notes where id=v_note_id;
  if v_issued is not null and v_type='sales' then raise exception 'ZATCA: lines of an issued sales credit note are immutable'; end if;
  if tg_op='DELETE' then return old; else return new; end if;
end $function$;

CREATE OR REPLACE FUNCTION public.zatca_guard_sales_credit_note()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$begin if tg_op='DELETE' then if old.issued_at is not null then raise exception 'ZATCA: issued adjustment notes cannot be deleted';end if;return old;end if;if old.issued_at is not null and old.note_type='sales' and(new.note_no is distinct from old.note_no or new.note_date is distinct from old.note_date or new.contact_id is distinct from old.contact_id or new.currency is distinct from old.currency or new.exchange_rate is distinct from old.exchange_rate or new.subtotal is distinct from old.subtotal or new.tax_total is distinct from old.tax_total or new.grand_total is distinct from old.grand_total or new.source_sales_invoice_id is distinct from old.source_sales_invoice_id or new.adjustment_kind is distinct from old.adjustment_kind or new.reason is distinct from old.reason or new.zatca_document_type is distinct from old.zatca_document_type or new.zatca_uuid is distinct from old.zatca_uuid or new.issued_at is distinct from old.issued_at or new.seller_snapshot is distinct from old.seller_snapshot or new.buyer_snapshot is distinct from old.buyer_snapshot or new.zatca_qr_payload is distinct from old.zatca_qr_payload)then raise exception 'ZATCA: issued adjustment note tax data is immutable';end if;return new;end$function$;

CREATE OR REPLACE FUNCTION public.zatca_guard_sales_invoice()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  if tg_op='DELETE' then
    if old.issued_at is not null then raise exception 'ZATCA: issued invoices cannot be deleted'; end if; return old;
  end if;
  if old.issued_at is not null and (
    new.organization_id is distinct from old.organization_id or new.branch_id is distinct from old.branch_id or new.invoice_no is distinct from old.invoice_no or new.customer_id is distinct from old.customer_id or new.invoice_date is distinct from old.invoice_date or new.due_date is distinct from old.due_date or new.currency is distinct from old.currency or new.exchange_rate is distinct from old.exchange_rate or new.subtotal is distinct from old.subtotal or new.tax_total is distinct from old.tax_total or new.grand_total is distinct from old.grand_total or new.zatca_document_type is distinct from old.zatca_document_type or new.zatca_uuid is distinct from old.zatca_uuid or new.issued_at is distinct from old.issued_at or new.seller_snapshot is distinct from old.seller_snapshot or new.buyer_snapshot is distinct from old.buyer_snapshot or new.zatca_qr_payload is distinct from old.zatca_qr_payload
  ) then raise exception 'ZATCA: issued invoice tax data is immutable; use a credit/debit note'; end if;
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.zatca_guard_sales_invoice_lines()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_invoice_id uuid; v_issued timestamptz;
begin
  v_invoice_id:=case when tg_op='DELETE' then old.invoice_id else new.invoice_id end;
  select issued_at into v_issued from public.sales_invoices where id=v_invoice_id;
  if v_issued is not null then raise exception 'ZATCA: lines of an issued invoice are immutable'; end if;
  if tg_op='DELETE' then return old; else return new; end if;
end $function$;

CREATE OR REPLACE FUNCTION public.zatca_next_document_number(p_organization_id uuid, p_prefix text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_no bigint;
begin
  if p_prefix not in ('INV','CN','DN') then raise exception 'Invalid ZATCA document prefix'; end if;
  insert into public.zatca_document_sequences(organization_id,next_value,updated_at)
  values(p_organization_id,2,now())
  on conflict(organization_id) do update set next_value=public.zatca_document_sequences.next_value+1,updated_at=now()
  returning next_value-1 into v_no;
  return p_prefix||'-'||lpad(v_no::text,9,'0');
end $function$;

CREATE OR REPLACE FUNCTION public.zatca_phase1_qr_payload(p_seller_name text, p_vat_number text, p_timestamp timestamp with time zone, p_total numeric, p_vat_total numeric)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
 select replace(encode(
   public.zatca_tlv_field(1,p_seller_name)||
   public.zatca_tlv_field(2,p_vat_number)||
   public.zatca_tlv_field(3,to_char(p_timestamp at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'))||
   public.zatca_tlv_field(4,to_char(p_total,'FM999999999999990.00'))||
   public.zatca_tlv_field(5,to_char(p_vat_total,'FM999999999999990.00')),
 'base64'),E'\n','')
$function$;

CREATE OR REPLACE FUNCTION public.zatca_phase1_readiness(p_organization_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$select jsonb_build_object('enabled',coalesce(o.zatca_phase1_enabled,false),'seller_legal_name_ok',coalesce(trim(o.legal_name),'')<>'','seller_vat_number_ok',coalesce(o.tax_number,'')~'^[0-9]{15}$','seller_address_ok',coalesce(trim(o.address_line),'')<>'' and coalesce(trim(o.city),'')<>'' and coalesce(trim(o.country),'')<>'','qr_generator_ok',to_regprocedure('public.zatca_phase1_qr_payload(text,text,timestamp with time zone,numeric,numeric)') is not null,'single_sequence_ok',to_regclass('public.zatca_document_sequences') is not null,'immutability_ok',exists(select 1 from pg_trigger where tgname in('zatca_guard_sales_invoice','zatca_guard_sales_invoice_lines','zatca_guard_sales_credit_note','zatca_guard_credit_note_lines') and not tgisinternal),'validation_layer_ok',to_regprocedure('public.zatca_validate_sales_invoice(uuid)') is not null and to_regprocedure('public.zatca_validate_sales_adjustment_note(uuid)') is not null,'credit_debit_notes_ok',to_regprocedure('public.post_sales_debit_note(uuid,uuid)') is not null,'ready',coalesce(trim(o.legal_name),'')<>'' and coalesce(o.tax_number,'')~'^[0-9]{15}$' and coalesce(trim(o.address_line),'')<>'' and coalesce(trim(o.city),'')<>'' and coalesce(trim(o.country),'')<>'') from public.organizations o where o.id=p_organization_id$function$;

CREATE OR REPLACE FUNCTION public.zatca_prepare_journal_source()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_no text; v_enabled boolean:=false; v_kind text; v_note_type text;
begin
  if new.source_type='sales_invoice' and new.source_id is not null then
    select coalesce(o.zatca_phase1_enabled,false) into v_enabled
    from public.sales_invoices si join public.organizations o on o.id=si.organization_id where si.id=new.source_id;
    if v_enabled then
      perform public.zatca_assert_sales_invoice_ready(new.source_id);
      perform public.zatca_prepare_sales_invoice(new.source_id,new.created_by);
      select invoice_no into v_no from public.sales_invoices where id=new.source_id;
      new.reference:=v_no; new.description:='Sales invoice '||v_no;
    end if;
  elsif new.source_type='credit_note' and new.source_id is not null then
    select coalesce(o.zatca_phase1_enabled,false),cn.adjustment_kind,cn.note_type
      into v_enabled,v_kind,v_note_type
    from public.credit_notes cn join public.organizations o on o.id=cn.organization_id where cn.id=new.source_id;
    if v_note_type='sales' then
      perform public.assert_sales_credit_note_within_source(new.source_id);
      if v_enabled then
        perform public.zatca_assert_sales_adjustment_note_ready(new.source_id);
        perform public.zatca_prepare_sales_credit_note(new.source_id,new.created_by);
        select note_no into v_no from public.credit_notes where id=new.source_id;
        if v_no is not null then
          new.reference:=v_no;
          new.description:=case when v_kind='debit' then 'Debit note ' else 'Credit note ' end||v_no;
        end if;
      end if;
    end if;
  end if;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.zatca_prepare_sales_credit_note(p_credit_note_id uuid, p_actor_user_id uuid DEFAULT NULL::uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$declare v_note public.credit_notes%rowtype;v_source public.sales_invoices%rowtype;v_org public.organizations%rowtype;v_customer public.contacts%rowtype;v_issued timestamptz;v_no text;v_seller jsonb;v_buyer jsonb;v_qr text;v_type text;v_prefix text;v_action text;begin select * into v_note from public.credit_notes where id=p_credit_note_id for update;if not found or v_note.note_type<>'sales' then return;end if;if v_note.issued_at is not null then return;end if;if v_note.source_sales_invoice_id is null then raise exception 'ZATCA: sales adjustment note must reference the original invoice';end if;select * into v_source from public.sales_invoices where id=v_note.source_sales_invoice_id and organization_id=v_note.organization_id;if not found or v_source.issued_at is null then raise exception 'ZATCA: source invoice must be an issued electronic invoice';end if;select * into v_org from public.organizations where id=v_note.organization_id;select * into v_customer from public.contacts where id=v_note.contact_id and organization_id=v_note.organization_id;v_type:=coalesce(v_source.zatca_document_type,'standard');v_prefix:=case when v_note.adjustment_kind='debit' then 'DN' else 'CN' end;v_action:=case when v_note.adjustment_kind='debit' then 'zatca_issue_debit_note' else 'zatca_issue_credit_note' end;v_issued:=clock_timestamp();v_no:=public.zatca_next_document_number(v_note.organization_id,v_prefix);v_seller:=coalesce(v_source.seller_snapshot,jsonb_build_object('legal_name',v_org.legal_name,'vat_number',v_org.tax_number));v_buyer:=coalesce(v_source.buyer_snapshot,jsonb_build_object('legal_name',v_customer.legal_name,'vat_number',v_customer.tax_number));v_qr:=public.zatca_phase1_qr_payload(coalesce(v_seller->>'legal_name',v_org.legal_name),coalesce(v_seller->>'vat_number',v_org.tax_number),v_issued,v_note.grand_total,v_note.tax_total);update public.credit_notes set note_no=v_no,zatca_document_type=v_type,zatca_uuid=gen_random_uuid(),issued_at=v_issued,seller_snapshot=v_seller,buyer_snapshot=v_buyer,zatca_qr_payload=v_qr,zatca_compliance_version='phase1-foundation-v1.2.2' where id=p_credit_note_id;insert into public.audit_logs(organization_id,actor_user_id,entity_type,entity_id,action,new_data)values(v_note.organization_id,p_actor_user_id,'credit_note',p_credit_note_id,v_action,jsonb_build_object('note_no',v_no,'adjustment_kind',v_note.adjustment_kind,'document_type',v_type,'source_invoice_id',v_note.source_sales_invoice_id,'issued_at',v_issued,'phase','1'));end$function$;

CREATE OR REPLACE FUNCTION public.zatca_prepare_sales_invoice(p_invoice_id uuid, p_actor_user_id uuid DEFAULT NULL::uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_inv public.sales_invoices%rowtype; v_org public.organizations%rowtype; v_customer public.contacts%rowtype; v_issued timestamptz; v_no text; v_seller jsonb; v_buyer jsonb; v_qr text;
begin
 select * into v_inv from public.sales_invoices where id=p_invoice_id for update; if not found then raise exception 'Sales invoice not found'; end if; if v_inv.issued_at is not null then return; end if;
 select * into v_org from public.organizations where id=v_inv.organization_id; select * into v_customer from public.contacts where id=v_inv.customer_id and organization_id=v_inv.organization_id; if not found then raise exception 'ZATCA: customer not found'; end if;
 if coalesce(trim(v_org.legal_name),'')='' then raise exception 'ZATCA: seller legal name is required'; end if; if coalesce(v_org.tax_number,'') !~ '^[0-9]{15}$' then raise exception 'ZATCA: seller VAT number must be 15 digits'; end if;
 if v_inv.zatca_document_type='standard' and v_customer.is_vat_registered and coalesce(v_customer.tax_number,'') !~ '^[0-9]{15}$' then raise exception 'ZATCA: VAT-registered buyer requires a 15-digit VAT number'; end if; if v_inv.zatca_document_type='standard' and coalesce(trim(v_customer.legal_name),'')='' then raise exception 'ZATCA: buyer legal name is required for a standard tax invoice'; end if;
 v_issued:=clock_timestamp(); v_no:=public.zatca_next_document_number(v_inv.organization_id,'INV');
 v_seller:=jsonb_build_object('legal_name',v_org.legal_name,'display_name',v_org.display_name,'vat_number',v_org.tax_number,'commercial_registration',v_org.commercial_registration,'address',v_org.address_line,'city',v_org.city,'region',v_org.region,'country',v_org.country,'phone',v_org.phone,'email',v_org.email);
 v_buyer:=jsonb_build_object('legal_name',v_customer.legal_name,'display_name',v_customer.display_name,'vat_number',v_customer.tax_number,'is_vat_registered',v_customer.is_vat_registered,'address',v_customer.address_line,'city',v_customer.city,'region',v_customer.region,'postal_code',v_customer.postal_code,'country',v_customer.country,'additional_number',v_customer.additional_number,'phone',v_customer.phone,'email',v_customer.email);
 v_qr:=public.zatca_phase1_qr_payload(v_org.legal_name,v_org.tax_number,v_issued,v_inv.grand_total,v_inv.tax_total);
 update public.sales_invoices set invoice_no=v_no,zatca_uuid=gen_random_uuid(),issued_at=v_issued,seller_snapshot=v_seller,buyer_snapshot=v_buyer,zatca_qr_payload=v_qr,zatca_compliance_version='phase1-foundation-v1' where id=p_invoice_id;
 insert into public.audit_logs(organization_id,actor_user_id,entity_type,entity_id,action,old_data,new_data) values(v_inv.organization_id,p_actor_user_id,'sales_invoice',p_invoice_id,'zatca_issue',jsonb_build_object('invoice_no',v_inv.invoice_no),jsonb_build_object('invoice_no',v_no,'document_type',v_inv.zatca_document_type,'issued_at',v_issued,'phase','1'));
end $function$;

CREATE OR REPLACE FUNCTION public.zatca_tlv_field(p_tag integer, p_value text)
 RETURNS bytea
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v bytea; l integer;
begin
  if p_tag<1 or p_tag>255 then raise exception 'TLV tag out of range'; end if;
  v:=convert_to(coalesce(p_value,''),'UTF8'); l:=octet_length(v);
  if l>255 then raise exception 'TLV value exceeds 255 bytes for tag %',p_tag; end if;
  return decode(lpad(to_hex(p_tag),2,'0'),'hex')||decode(lpad(to_hex(l),2,'0'),'hex')||v;
end $function$;

CREATE OR REPLACE FUNCTION public.zatca_validate_sales_adjustment_note(p_note_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
 n public.credit_notes%rowtype;
 s public.sales_invoices%rowtype;
 o public.organizations%rowtype;
 c public.contacts%rowtype;
 lc int; sn numeric; st numeric; sg numeric; checks jsonb; ok boolean;
 legacy_posted_source boolean := false;
begin
 select * into n from public.credit_notes where id=p_note_id;
 if not found then raise exception 'Adjustment note not found'; end if;
 select * into o from public.organizations where id=n.organization_id;
 select * into c from public.contacts where id=n.contact_id and organization_id=n.organization_id;
 if n.source_sales_invoice_id is not null then
   select * into s from public.sales_invoices where id=n.source_sales_invoice_id and organization_id=n.organization_id;
 end if;
 if s.id is not null then
   legacy_posted_source := s.journal_entry_id is not null
     and s.issued_at is null
     and s.zatca_uuid is null
     and s.zatca_compliance_version is null
     and s.created_at < timestamptz '2026-08-16 22:34:19+00';
 end if;
 select count(*),coalesce(sum(line_net),0),coalesce(sum(tax_amount),0),coalesce(sum(line_total),0)
 into lc,sn,st,sg from public.credit_note_lines where credit_note_id=n.id;
 checks:=jsonb_build_array(
  jsonb_build_object('code','seller_legal_name','ok',coalesce(trim(o.legal_name),'')<>'','severity','error'),
  jsonb_build_object('code','seller_vat','ok',coalesce(o.tax_number,'')~'^[0-9]{15}$','severity','error'),
  jsonb_build_object('code','seller_address','ok',coalesce(trim(o.address_line),'')<>'' and coalesce(trim(o.city),'')<>'' and coalesce(trim(o.country),'')<>'','severity','error'),
  jsonb_build_object('code','sales_note','ok',n.note_type='sales','severity','error'),
  jsonb_build_object('code','adjustment_kind','ok',n.adjustment_kind in('credit','debit'),'severity','error'),
  jsonb_build_object('code','reason','ok',coalesce(trim(n.reason),'')<>'','severity','error'),
  jsonb_build_object('code','source_invoice','ok',s.id is not null,'severity','error'),
  jsonb_build_object('code','source_invoice_issued','ok',s.id is not null and (not coalesce(o.zatca_phase1_enabled,false) or s.issued_at is not null or legacy_posted_source),'severity','error'),
  jsonb_build_object('code','source_invoice_legacy','ok',not legacy_posted_source or s.journal_entry_id is not null,'severity','control'),
  jsonb_build_object('code','document_type_inherited','ok',s.id is not null and n.zatca_document_type is not distinct from s.zatca_document_type,'severity','error'),
  jsonb_build_object('code','customer_match','ok',s.id is not null and n.contact_id=s.customer_id,'severity','error'),
  jsonb_build_object('code','buyer_vat_when_registered','ok',coalesce(s.zatca_document_type,n.zatca_document_type)='simplified' or not coalesce(c.is_vat_registered,false) or coalesce(c.tax_number,'')~'^[0-9]{15}$','severity','error'),
  jsonb_build_object('code','note_lines','ok',lc>0,'severity','error'),
  jsonb_build_object('code','header_line_totals','ok',abs(sn-n.subtotal)<=0.01 and abs(st-n.tax_total)<=0.01 and abs(sg-n.grand_total)<=0.01,'severity','error'),
  jsonb_build_object('code','single_sequence','ok',true,'severity','control'),
  jsonb_build_object('code','post_issue_immutability','ok',true,'severity','control'),
  jsonb_build_object('code','electronic_storage','ok',true,'severity','control'),
  jsonb_build_object('code','simplified_qr_on_issue','ok',coalesce(s.zatca_document_type,n.zatca_document_type)<>'simplified' or n.issued_at is null or coalesce(n.zatca_qr_payload,'')<>'','severity','error')
 );
 select bool_and(coalesce((x->>'ok')::boolean,false)) into ok from jsonb_array_elements(checks) x where x->>'severity'='error';
 return jsonb_build_object('valid',coalesce(ok,false),'note_id',n.id,'adjustment_kind',n.adjustment_kind,'enabled',coalesce(o.zatca_phase1_enabled,false),'legacy_source',legacy_posted_source,'checks',checks);
end
$function$;

CREATE OR REPLACE FUNCTION public.zatca_validate_sales_invoice(p_invoice_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v public.sales_invoices%rowtype; o public.organizations%rowtype; c public.contacts%rowtype; lc int; sn numeric; st numeric; sg numeric; checks jsonb; ok boolean;
begin
 select * into v from public.sales_invoices where id=p_invoice_id; if not found then raise exception 'Invoice not found'; end if;
 select * into o from public.organizations where id=v.organization_id;
 select * into c from public.contacts where id=v.customer_id and organization_id=v.organization_id;
 select count(*),coalesce(sum(line_net),0),coalesce(sum(tax_amount),0),coalesce(sum(line_total),0) into lc,sn,st,sg from public.sales_invoice_lines where invoice_id=v.id;
 checks:=jsonb_build_array(
  jsonb_build_object('code','seller_legal_name','ok',coalesce(trim(o.legal_name),'')<>'','severity','error'),
  jsonb_build_object('code','seller_vat','ok',coalesce(o.tax_number,'')~'^[0-9]{15}$','severity','error'),
  jsonb_build_object('code','seller_address','ok',coalesce(trim(o.address_line),'')<>'' and coalesce(trim(o.city),'')<>'' and coalesce(trim(o.country),'')<>'','severity','error'),
  jsonb_build_object('code','document_type','ok',v.zatca_document_type in('standard','simplified'),'severity','error'),
  jsonb_build_object('code','invoice_date','ok',v.invoice_date is not null,'severity','error'),
  jsonb_build_object('code','customer','ok',c.id is not null,'severity','error'),
  jsonb_build_object('code','buyer_legal_name','ok',v.zatca_document_type='simplified' or coalesce(trim(c.legal_name),'')<>'','severity','error'),
  jsonb_build_object('code','buyer_vat_when_registered','ok',v.zatca_document_type='simplified' or not coalesce(c.is_vat_registered,false) or coalesce(c.tax_number,'')~'^[0-9]{15}$','severity','error'),
  jsonb_build_object('code','invoice_lines','ok',lc>0,'severity','error'),
  jsonb_build_object('code','header_line_totals','ok',abs(sn-v.subtotal)<=0.01 and abs(st-v.tax_total)<=0.01 and abs(sg-v.grand_total)<=0.01,'severity','error'),
  jsonb_build_object('code','single_sequence','ok',true,'severity','control'),
  jsonb_build_object('code','post_issue_immutability','ok',true,'severity','control'),
  jsonb_build_object('code','electronic_storage','ok',true,'severity','control'),
  jsonb_build_object('code','simplified_qr_on_issue','ok',v.zatca_document_type<>'simplified' or v.issued_at is null or coalesce(v.zatca_qr_payload,'')<>'','severity','error')
 );
 select bool_and(coalesce((x->>'ok')::boolean,false)) into ok from jsonb_array_elements(checks) x where x->>'severity'='error';
 return jsonb_build_object('valid',coalesce(ok,false),'invoice_id',v.id,'enabled',coalesce(o.zatca_phase1_enabled,false),'checks',checks);
end$function$;

create or replace view "public"."bank_reconciliation_v" with (security_invoker=true) as
 SELECT bs.organization_id,
    bs.id AS statement_id,
    bs.bank_account_id,
    bs.starts_on,
    bs.ends_on,
    bs.opening_balance,
    bs.closing_balance,
    count(bsl.id) AS statement_lines,
    count(*) FILTER (WHERE bsl.matched_journal_line_id IS NULL) AS unmatched_lines,
    COALESCE(sum(bsl.amount) FILTER (WHERE bsl.matched_journal_line_id IS NULL), 0::numeric) AS unmatched_amount
   FROM bank_statements bs
     LEFT JOIN bank_statement_lines bsl ON bsl.bank_statement_id = bs.id
  GROUP BY bs.organization_id, bs.id, bs.bank_account_id, bs.starts_on, bs.ends_on, bs.opening_balance, bs.closing_balance;;

create or replace view "public"."general_ledger_v" with (security_invoker=true) as
 SELECT je.organization_id,
    je.entry_no,
    je.entry_date,
    je.reference,
    je.description AS journal_description,
    je.source_type,
    je.source_id,
    jl.line_no,
    jl.account_id,
    a.code AS account_code,
    a.name_ar AS account_name_ar,
    a.name_en AS account_name_en,
    jl.description AS line_description,
    jl.debit,
    jl.credit,
    jl.debit_base,
    jl.credit_base,
    jl.contact_id,
    jl.cost_center_id,
    jl.project_id
   FROM journal_entries je
     JOIN journal_lines jl ON jl.journal_entry_id = je.id
     JOIN accounts a ON a.id = jl.account_id
  WHERE je.status = ANY (ARRAY['posted'::journal_status, 'reversed'::journal_status]);;

create or replace view "public"."inventory_balance_v" with (security_invoker=true) as
 SELECT i.organization_id,
    i.id AS item_id,
    i.sku,
    i.name_en,
    i.name_ar,
    i.uom,
    l.id AS location_id,
    l.code AS location_code,
    l.name AS location_name,
    COALESCE(sum(m.quantity), 0::numeric)::numeric(20,6) AS on_hand
   FROM items i
     CROSS JOIN inventory_locations l
     LEFT JOIN inventory_movements m ON m.item_id = i.id AND m.location_id = l.id
  WHERE l.organization_id = i.organization_id AND i.track_inventory = true
  GROUP BY i.organization_id, i.id, i.sku, i.name_en, i.name_ar, i.uom, l.id, l.code, l.name;;

create or replace view "public"."purchase_invoice_balance_v" with (security_invoker=true) as
 SELECT id AS invoice_id,
    organization_id,
    invoice_no,
    supplier_id,
    invoice_date,
    due_date,
    grand_total,
    COALESCE(( SELECT sum(pa.allocated_amount) AS sum
           FROM payment_allocations pa
             JOIN payments p ON p.id = pa.payment_id
          WHERE pa.purchase_invoice_id = pi.id AND p.status = 'posted'::document_status), 0::numeric) AS paid_amount,
    COALESCE(( SELECT sum(cna.allocated_amount) AS sum
           FROM credit_note_allocations cna
             JOIN credit_notes cn ON cn.id = cna.credit_note_id
          WHERE cna.purchase_invoice_id = pi.id AND cn.status = 'posted'::document_status AND cn.note_type = 'purchase'::credit_note_type), 0::numeric) AS credited_amount,
    grand_total - COALESCE(( SELECT sum(pa.allocated_amount) AS sum
           FROM payment_allocations pa
             JOIN payments p ON p.id = pa.payment_id
          WHERE pa.purchase_invoice_id = pi.id AND p.status = 'posted'::document_status), 0::numeric) - COALESCE(( SELECT sum(cna.allocated_amount) AS sum
           FROM credit_note_allocations cna
             JOIN credit_notes cn ON cn.id = cna.credit_note_id
          WHERE cna.purchase_invoice_id = pi.id AND cn.status = 'posted'::document_status AND cn.note_type = 'purchase'::credit_note_type), 0::numeric) AS outstanding_amount
   FROM purchase_invoices pi
  WHERE status = ANY (ARRAY['posted'::document_status, 'partially_paid'::document_status, 'paid'::document_status]);;

create or replace view "public"."sales_invoice_balance_v" with (security_invoker=true) as
 SELECT id AS invoice_id,
    organization_id,
    invoice_no,
    customer_id,
    invoice_date,
    due_date,
    grand_total,
    COALESCE(( SELECT sum(pa.allocated_amount) AS sum
           FROM payment_allocations pa
             JOIN payments p ON p.id = pa.payment_id
          WHERE pa.sales_invoice_id = si.id AND p.status = 'posted'::document_status), 0::numeric) AS paid_amount,
    COALESCE(( SELECT sum(cna.allocated_amount) AS sum
           FROM credit_note_allocations cna
             JOIN credit_notes cn ON cn.id = cna.credit_note_id
          WHERE cna.sales_invoice_id = si.id AND cn.status = 'posted'::document_status AND cn.note_type = 'sales'::credit_note_type AND cn.adjustment_kind = 'credit'::text), 0::numeric) AS credited_amount,
    grand_total + COALESCE(( SELECT sum(cn.grand_total) AS sum
           FROM credit_notes cn
          WHERE cn.source_sales_invoice_id = si.id AND cn.status = 'posted'::document_status AND cn.note_type = 'sales'::credit_note_type AND cn.adjustment_kind = 'debit'::text), 0::numeric) - COALESCE(( SELECT sum(pa.allocated_amount) AS sum
           FROM payment_allocations pa
             JOIN payments p ON p.id = pa.payment_id
          WHERE pa.sales_invoice_id = si.id AND p.status = 'posted'::document_status), 0::numeric) - COALESCE(( SELECT sum(cna.allocated_amount) AS sum
           FROM credit_note_allocations cna
             JOIN credit_notes cn ON cn.id = cna.credit_note_id
          WHERE cna.sales_invoice_id = si.id AND cn.status = 'posted'::document_status AND cn.note_type = 'sales'::credit_note_type AND cn.adjustment_kind = 'credit'::text), 0::numeric) AS outstanding_amount,
    COALESCE(( SELECT sum(cn.grand_total) AS sum
           FROM credit_notes cn
          WHERE cn.source_sales_invoice_id = si.id AND cn.status = 'posted'::document_status AND cn.note_type = 'sales'::credit_note_type AND cn.adjustment_kind = 'debit'::text), 0::numeric) AS debited_amount
   FROM sales_invoices si
  WHERE status = ANY (ARRAY['posted'::document_status, 'partially_paid'::document_status, 'paid'::document_status]);;

create or replace view "public"."trial_balance_v" with (security_invoker=true) as
 SELECT je.organization_id,
    jl.account_id,
    a.code AS account_code,
    a.name_ar AS account_name_ar,
    a.name_en AS account_name_en,
    a.type,
    sum(jl.debit_base) AS total_debit,
    sum(jl.credit_base) AS total_credit,
    sum(jl.debit_base - jl.credit_base) AS net_balance
   FROM journal_entries je
     JOIN journal_lines jl ON jl.journal_entry_id = je.id
     JOIN accounts a ON a.id = jl.account_id
  WHERE je.status = ANY (ARRAY['posted'::journal_status, 'reversed'::journal_status])
  GROUP BY je.organization_id, jl.account_id, a.code, a.name_ar, a.name_en, a.type;;

create or replace view "public"."vat_transactions_v" with (security_invoker=true) as
 SELECT si.organization_id,
    si.invoice_date AS tax_date,
    'sales_invoice'::text AS source_type,
    si.id AS source_id,
    si.invoice_no AS document_no,
    si.customer_id AS contact_id,
    sil.tax_code_id,
    sil.line_net AS taxable_amount,
    sil.tax_amount,
    'output'::text AS direction
   FROM sales_invoices si
     JOIN sales_invoice_lines sil ON sil.invoice_id = si.id
  WHERE (si.status = ANY (ARRAY['posted'::document_status, 'partially_paid'::document_status, 'paid'::document_status])) AND sil.tax_code_id IS NOT NULL
UNION ALL
 SELECT cn.organization_id,
    cn.note_date AS tax_date,
    'sales_credit_note'::text AS source_type,
    cn.id AS source_id,
    cn.note_no AS document_no,
    cn.contact_id,
    cnl.tax_code_id,
    (- cnl.line_net)::numeric(20,4) AS taxable_amount,
    (- cnl.tax_amount)::numeric(20,4) AS tax_amount,
    'output'::text AS direction
   FROM credit_notes cn
     JOIN credit_note_lines cnl ON cnl.credit_note_id = cn.id
  WHERE cn.status = 'posted'::document_status AND cn.note_type = 'sales'::credit_note_type AND cn.adjustment_kind = 'credit'::text AND cnl.tax_code_id IS NOT NULL
UNION ALL
 SELECT cn.organization_id,
    cn.note_date AS tax_date,
    'sales_debit_note'::text AS source_type,
    cn.id AS source_id,
    cn.note_no AS document_no,
    cn.contact_id,
    cnl.tax_code_id,
    cnl.line_net AS taxable_amount,
    cnl.tax_amount,
    'output'::text AS direction
   FROM credit_notes cn
     JOIN credit_note_lines cnl ON cnl.credit_note_id = cn.id
  WHERE cn.status = 'posted'::document_status AND cn.note_type = 'sales'::credit_note_type AND cn.adjustment_kind = 'debit'::text AND cnl.tax_code_id IS NOT NULL
UNION ALL
 SELECT pi.organization_id,
    pi.invoice_date AS tax_date,
    'purchase_invoice'::text AS source_type,
    pi.id AS source_id,
    pi.invoice_no AS document_no,
    pi.supplier_id AS contact_id,
    pil.tax_code_id,
    pil.line_net AS taxable_amount,
    pil.tax_amount,
    'input'::text AS direction
   FROM purchase_invoices pi
     JOIN purchase_invoice_lines pil ON pil.invoice_id = pi.id
  WHERE (pi.status = ANY (ARRAY['posted'::document_status, 'partially_paid'::document_status, 'paid'::document_status])) AND pil.tax_code_id IS NOT NULL
UNION ALL
 SELECT cn.organization_id,
    cn.note_date AS tax_date,
    'purchase_credit_note'::text AS source_type,
    cn.id AS source_id,
    cn.note_no AS document_no,
    cn.contact_id,
    cnl.tax_code_id,
    (- cnl.line_net)::numeric(20,4) AS taxable_amount,
    (- cnl.tax_amount)::numeric(20,4) AS tax_amount,
    'input'::text AS direction
   FROM credit_notes cn
     JOIN credit_note_lines cnl ON cnl.credit_note_id = cn.id
  WHERE cn.status = 'posted'::document_status AND cn.note_type = 'purchase'::credit_note_type AND cn.adjustment_kind = 'credit'::text AND cnl.tax_code_id IS NOT NULL;;

create or replace view "public"."inventory_availability_v" with (security_invoker=true) as
 WITH on_hand AS (
         SELECT i.organization_id,
            i.id AS item_id,
            i.sku,
            i.name_en,
            i.name_ar,
            i.uom,
            i.minimum_stock,
            i.reorder_point,
            i.safety_stock,
            COALESCE(sum(m.quantity), 0::numeric)::numeric(20,6) AS on_hand
           FROM items i
             LEFT JOIN inventory_movements m ON m.item_id = i.id AND m.organization_id = i.organization_id
          WHERE i.track_inventory = true AND i.is_active = true
          GROUP BY i.organization_id, i.id, i.sku, i.name_en, i.name_ar, i.uom, i.minimum_stock, i.reorder_point, i.safety_stock
        ), reserved AS (
         SELECT so.organization_id,
            sol.item_id,
            COALESCE(sum(sol.quantity), 0::numeric)::numeric(20,6) AS reserved_qty
           FROM sales_orders so
             JOIN sales_order_lines sol ON sol.order_id = so.id
          WHERE so.status = 'confirmed'::text AND sol.item_id IS NOT NULL
          GROUP BY so.organization_id, sol.item_id
        )
 SELECT o.organization_id,
    o.item_id,
    o.sku,
    o.name_en,
    o.name_ar,
    o.uom,
    o.minimum_stock,
    o.reorder_point,
    o.safety_stock,
    o.on_hand,
    COALESCE(r.reserved_qty, 0::numeric)::numeric(20,6) AS reserved_qty,
    (o.on_hand - COALESCE(r.reserved_qty, 0::numeric))::numeric(20,6) AS available_qty,
        CASE
            WHEN (o.on_hand - COALESCE(r.reserved_qty, 0::numeric)) <= 0::numeric THEN 'out_of_stock'::text
            WHEN (o.on_hand - COALESCE(r.reserved_qty, 0::numeric)) <= o.safety_stock AND o.safety_stock > 0::numeric THEN 'critical'::text
            WHEN (o.on_hand - COALESCE(r.reserved_qty, 0::numeric)) <= GREATEST(o.reorder_point, o.minimum_stock) AND GREATEST(o.reorder_point, o.minimum_stock) > 0::numeric THEN 'reorder'::text
            ELSE 'healthy'::text
        END AS alert_status,
    GREATEST(GREATEST(o.minimum_stock, o.reorder_point) - (o.on_hand - COALESCE(r.reserved_qty, 0::numeric)), 0::numeric)::numeric(20,6) AS suggested_order_qty
   FROM on_hand o
     LEFT JOIN reserved r ON r.organization_id = o.organization_id AND r.item_id = o.item_id;;

create or replace view "public"."accounts_payable_aging_v" with (security_invoker=true) as
 SELECT organization_id,
    supplier_id,
    invoice_id,
    invoice_no,
    invoice_date,
    due_date,
    outstanding_amount,
        CASE
            WHEN due_date IS NULL OR CURRENT_DATE <= due_date THEN 'current'::text
            WHEN (CURRENT_DATE - due_date) >= 1 AND (CURRENT_DATE - due_date) <= 30 THEN '1-30'::text
            WHEN (CURRENT_DATE - due_date) >= 31 AND (CURRENT_DATE - due_date) <= 60 THEN '31-60'::text
            WHEN (CURRENT_DATE - due_date) >= 61 AND (CURRENT_DATE - due_date) <= 90 THEN '61-90'::text
            ELSE '90+'::text
        END AS aging_bucket
   FROM purchase_invoice_balance_v
  WHERE outstanding_amount > 0::numeric;;

create or replace view "public"."accounts_receivable_aging_v" with (security_invoker=true) as
 SELECT organization_id,
    customer_id,
    invoice_id,
    invoice_no,
    invoice_date,
    due_date,
    outstanding_amount,
        CASE
            WHEN due_date IS NULL OR CURRENT_DATE <= due_date THEN 'current'::text
            WHEN (CURRENT_DATE - due_date) >= 1 AND (CURRENT_DATE - due_date) <= 30 THEN '1-30'::text
            WHEN (CURRENT_DATE - due_date) >= 31 AND (CURRENT_DATE - due_date) <= 60 THEN '31-60'::text
            WHEN (CURRENT_DATE - due_date) >= 61 AND (CURRENT_DATE - due_date) <= 90 THEN '61-90'::text
            ELSE '90+'::text
        END AS aging_bucket
   FROM sales_invoice_balance_v
  WHERE outstanding_amount > 0::numeric;;

create or replace view "public"."balance_sheet_v" with (security_invoker=true) as
 SELECT organization_id,
    account_id,
    account_code,
    account_name_ar,
    account_name_en,
    type,
        CASE
            WHEN type = 'asset'::account_type THEN total_debit - total_credit
            WHEN type = ANY (ARRAY['liability'::account_type, 'equity'::account_type]) THEN total_credit - total_debit
            ELSE 0::numeric
        END AS amount
   FROM trial_balance_v
  WHERE type = ANY (ARRAY['asset'::account_type, 'liability'::account_type, 'equity'::account_type]);;

create or replace view "public"."income_statement_v" with (security_invoker=true) as
 SELECT organization_id,
    account_id,
    account_code,
    account_name_ar,
    account_name_en,
    type,
        CASE
            WHEN type = 'revenue'::account_type THEN total_credit - total_debit
            WHEN type = 'expense'::account_type THEN total_debit - total_credit
            ELSE 0::numeric
        END AS amount
   FROM trial_balance_v
  WHERE type = ANY (ARRAY['revenue'::account_type, 'expense'::account_type]);;

CREATE OR REPLACE FUNCTION public.create_and_post_sales_receipt(p_organization_id uuid, p_branch_id uuid, p_invoice_id uuid, p_payment_no text, p_payment_date date, p_bank_account_id uuid, p_amount numeric, p_reference text DEFAULT NULL::text, p_user_id uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_invoice sales_invoices%rowtype;
  v_outstanding numeric(20,4);
  v_payment_id uuid;
  v_entry_id uuid;
begin
  if p_payment_no is null or btrim(p_payment_no) = '' then
    raise exception 'Receipt number is required';
  end if;
  if p_payment_date is null then
    raise exception 'Payment date is required';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Payment amount must be positive';
  end if;

  select * into v_invoice
  from sales_invoices
  where id = p_invoice_id and organization_id = p_organization_id
  for update;

  if not found then
    raise exception 'Sales invoice not found';
  end if;
  if v_invoice.status not in ('posted','partially_paid') then
    raise exception 'Sales invoice cannot be collected from status %', v_invoice.status;
  end if;

  select outstanding_amount into v_outstanding
  from sales_invoice_balance_v
  where invoice_id = p_invoice_id and organization_id = p_organization_id;

  if v_outstanding is null or v_outstanding <= 0 then
    raise exception 'Sales invoice has no outstanding balance';
  end if;
  if p_amount > v_outstanding then
    raise exception 'Payment amount % exceeds outstanding balance %', p_amount, v_outstanding;
  end if;

  perform assert_same_organization_account(p_organization_id, p_bank_account_id);

  insert into payments(
    organization_id,branch_id,payment_no,payment_date,direction,contact_id,
    bank_or_cash_account_id,currency,exchange_rate,amount,status,reference
  ) values(
    p_organization_id,p_branch_id,btrim(p_payment_no),p_payment_date,'inflow',v_invoice.customer_id,
    p_bank_account_id,v_invoice.currency,1,p_amount,'draft',nullif(btrim(coalesce(p_reference,'')),'')
  ) returning id into v_payment_id;

  insert into payment_allocations(payment_id,sales_invoice_id,allocated_amount)
  values(v_payment_id,p_invoice_id,p_amount);

  v_entry_id := post_payment(v_payment_id,p_user_id);

  return v_payment_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.post_payment(p_payment_id uuid, p_user_id uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_payment payments%ROWTYPE;
  v_settings accounting_settings%ROWTYPE;
  v_period_id uuid;
  v_entry_id uuid;
  v_entry_no bigint;
  v_counter_account uuid;
  v_line1_debit numeric(20,4):=0;
  v_line1_credit numeric(20,4):=0;
  v_line2_debit numeric(20,4):=0;
  v_line2_credit numeric(20,4):=0;
  v_base numeric(20,4);
BEGIN
  SELECT * INTO v_payment FROM payments WHERE id=p_payment_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Payment not found'; END IF;
  IF v_payment.status NOT IN ('approved','draft') THEN RAISE EXCEPTION 'Payment cannot be posted from status %',v_payment.status; END IF;
  IF v_payment.journal_entry_id IS NOT NULL THEN RAISE EXCEPTION 'Payment is already linked to a journal entry'; END IF;

  SELECT * INTO v_settings FROM accounting_settings WHERE organization_id=v_payment.organization_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Accounting settings are missing for organization'; END IF;
  IF v_payment.contact_id IS NULL THEN RAISE EXCEPTION 'Payment requires a contact in v0.2'; END IF;

  IF v_payment.direction='inflow' THEN
    SELECT COALESCE(receivable_account_id,v_settings.default_receivable_account_id) INTO v_counter_account FROM contacts WHERE id=v_payment.contact_id;
    v_line1_debit:=v_payment.amount;
    v_line2_credit:=v_payment.amount;
  ELSE
    SELECT COALESCE(payable_account_id,v_settings.default_payable_account_id) INTO v_counter_account FROM contacts WHERE id=v_payment.contact_id;
    v_line1_credit:=v_payment.amount;
    v_line2_debit:=v_payment.amount;
  END IF;

  IF v_counter_account IS NULL THEN RAISE EXCEPTION 'Counter account is missing for payment'; END IF;
  PERFORM assert_same_organization_account(v_payment.organization_id,v_payment.bank_or_cash_account_id);
  PERFORM assert_same_organization_account(v_payment.organization_id,v_counter_account);

  v_period_id:=assert_open_period(v_payment.organization_id,v_payment.payment_date);
  v_entry_no:=next_journal_number(v_payment.organization_id);
  v_base:=ROUND(v_payment.amount*v_payment.exchange_rate,4);

  INSERT INTO journal_entries(organization_id,branch_id,fiscal_period_id,entry_no,entry_date,reference,description,source_type,source_id,currency,exchange_rate,status,created_by)
  VALUES(v_payment.organization_id,v_payment.branch_id,v_period_id,v_entry_no,v_payment.payment_date,v_payment.payment_no,'Payment '||v_payment.payment_no,'payment',v_payment.id,v_payment.currency,v_payment.exchange_rate,'draft',p_user_id)
  RETURNING id INTO v_entry_id;

  INSERT INTO journal_lines(journal_entry_id,line_no,account_id,description,debit,credit,debit_base,credit_base,contact_id)
  VALUES(v_entry_id,1,v_payment.bank_or_cash_account_id,'Bank/Cash',v_line1_debit,v_line1_credit,CASE WHEN v_line1_debit>0 THEN v_base ELSE 0 END,CASE WHEN v_line1_credit>0 THEN v_base ELSE 0 END,v_payment.contact_id);

  INSERT INTO journal_lines(journal_entry_id,line_no,account_id,description,debit,credit,debit_base,credit_base,contact_id)
  VALUES(v_entry_id,2,v_counter_account,'Settlement',v_line2_debit,v_line2_credit,CASE WHEN v_line2_debit>0 THEN v_base ELSE 0 END,CASE WHEN v_line2_credit>0 THEN v_base ELSE 0 END,v_payment.contact_id);

  UPDATE journal_entries SET status='posted',posted_by=p_user_id WHERE id=v_entry_id;
  UPDATE payments SET status='posted',journal_entry_id=v_entry_id WHERE id=v_payment.id;

  UPDATE sales_invoices si
  SET status = CASE
    WHEN b.outstanding_amount <= 0 THEN 'paid'::document_status
    WHEN b.outstanding_amount < b.grand_total THEN 'partially_paid'::document_status
    ELSE 'posted'::document_status
  END
  FROM sales_invoice_balance_v b
  WHERE b.invoice_id = si.id
    AND EXISTS (SELECT 1 FROM payment_allocations pa WHERE pa.payment_id=v_payment.id AND pa.sales_invoice_id=si.id)
    AND si.status IN ('posted','partially_paid','paid');

  UPDATE purchase_invoices pi
  SET status = CASE
    WHEN b.outstanding_amount <= 0 THEN 'paid'::document_status
    WHEN b.outstanding_amount < b.grand_total THEN 'partially_paid'::document_status
    ELSE 'posted'::document_status
  END
  FROM purchase_invoice_balance_v b
  WHERE b.invoice_id = pi.id
    AND EXISTS (SELECT 1 FROM payment_allocations pa WHERE pa.payment_id=v_payment.id AND pa.purchase_invoice_id=pi.id)
    AND pi.status IN ('posted','partially_paid','paid');

  RETURN v_entry_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.validate_payment_allocation()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE v_payment payments%ROWTYPE; v_total_allocated numeric(20,4); v_invoice_outstanding numeric(20,4);
BEGIN
  SELECT * INTO v_payment FROM payments WHERE id=NEW.payment_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Payment not found'; END IF;
  SELECT COALESCE(SUM(allocated_amount),0) INTO v_total_allocated FROM payment_allocations WHERE payment_id=NEW.payment_id AND id<>COALESCE(NEW.id,gen_random_uuid());
  IF v_total_allocated+NEW.allocated_amount>v_payment.amount THEN RAISE EXCEPTION 'Allocated amount exceeds payment amount'; END IF;
  IF NEW.sales_invoice_id IS NOT NULL THEN
    SELECT outstanding_amount INTO v_invoice_outstanding FROM sales_invoice_balance_v WHERE invoice_id=NEW.sales_invoice_id;
    IF v_invoice_outstanding IS NOT NULL AND NEW.allocated_amount>v_invoice_outstanding THEN RAISE EXCEPTION 'Allocation exceeds sales invoice outstanding balance'; END IF;
  END IF;
  IF NEW.purchase_invoice_id IS NOT NULL THEN
    SELECT outstanding_amount INTO v_invoice_outstanding FROM purchase_invoice_balance_v WHERE invoice_id=NEW.purchase_invoice_id;
    IF v_invoice_outstanding IS NOT NULL AND NEW.allocated_amount>v_invoice_outstanding THEN RAISE EXCEPTION 'Allocation exceeds purchase invoice outstanding balance'; END IF;
  END IF;
  RETURN NEW;
END; $function$;

CREATE TRIGGER trg_audit_accounts AFTER INSERT OR DELETE OR UPDATE ON accounts FOR EACH ROW EXECUTE FUNCTION private.audit_row_change();

CREATE TRIGGER zatca_guard_credit_note_lines BEFORE INSERT OR DELETE OR UPDATE ON credit_note_lines FOR EACH ROW EXECUTE FUNCTION zatca_guard_credit_note_lines();

CREATE TRIGGER trg_credit_note_immutable BEFORE DELETE OR UPDATE ON credit_notes FOR EACH ROW EXECUTE FUNCTION prevent_posted_document_mutation();

CREATE TRIGGER trg_purchase_credit_note_inventory BEFORE UPDATE OF status ON credit_notes FOR EACH ROW EXECUTE FUNCTION process_purchase_credit_note_inventory();

CREATE TRIGGER zatca_guard_sales_credit_note BEFORE DELETE OR UPDATE ON credit_notes FOR EACH ROW EXECUTE FUNCTION zatca_guard_sales_credit_note();

CREATE TRIGGER trg_validate_inventory_movement_org BEFORE INSERT OR UPDATE ON inventory_movements FOR EACH ROW EXECUTE FUNCTION validate_inventory_movement_org();

CREATE TRIGGER trg_validate_item_org_refs BEFORE INSERT OR UPDATE ON items FOR EACH ROW EXECUTE FUNCTION validate_item_org_refs();

CREATE TRIGGER trg_audit_journal_entries AFTER INSERT OR DELETE OR UPDATE ON journal_entries FOR EACH ROW EXECUTE FUNCTION private.audit_row_change();

CREATE TRIGGER trg_journal_immutable BEFORE DELETE OR UPDATE ON journal_entries FOR EACH ROW EXECUTE FUNCTION prevent_posted_journal_mutation();

CREATE TRIGGER trg_validate_journal_posting BEFORE UPDATE OF status ON journal_entries FOR EACH ROW EXECUTE FUNCTION validate_journal_posting();

CREATE TRIGGER zatca_prepare_source_before_journal BEFORE INSERT ON journal_entries FOR EACH ROW EXECUTE FUNCTION zatca_prepare_journal_source();

CREATE TRIGGER trg_control_account_rule BEFORE INSERT OR UPDATE ON journal_lines FOR EACH ROW EXECUTE FUNCTION enforce_control_account_rule();

CREATE TRIGGER trg_journal_lines_immutable BEFORE INSERT OR DELETE OR UPDATE ON journal_lines FOR EACH ROW EXECUTE FUNCTION prevent_posted_journal_line_mutation();

CREATE TRIGGER trg_refresh_invoice_payment_status AFTER INSERT OR DELETE OR UPDATE ON payment_allocations FOR EACH ROW EXECUTE FUNCTION refresh_invoice_payment_status();

CREATE TRIGGER trg_validate_payment_allocation BEFORE INSERT OR UPDATE ON payment_allocations FOR EACH ROW EXECUTE FUNCTION validate_payment_allocation();

CREATE TRIGGER trg_payment_immutable BEFORE DELETE OR UPDATE ON payments FOR EACH ROW EXECUTE FUNCTION prevent_posted_document_mutation();

CREATE TRIGGER trg_purchase_invoice_immutable BEFORE DELETE OR UPDATE ON purchase_invoices FOR EACH ROW EXECUTE FUNCTION prevent_posted_document_mutation();

CREATE TRIGGER zatca_guard_sales_invoice_lines BEFORE INSERT OR DELETE OR UPDATE ON sales_invoice_lines FOR EACH ROW EXECUTE FUNCTION zatca_guard_sales_invoice_lines();

CREATE TRIGGER trg_sales_invoice_immutable BEFORE DELETE OR UPDATE ON sales_invoices FOR EACH ROW EXECUTE FUNCTION prevent_posted_document_mutation();

CREATE TRIGGER zatca_guard_sales_invoice BEFORE DELETE OR UPDATE ON sales_invoices FOR EACH ROW EXECUTE FUNCTION zatca_guard_sales_invoice();

alter table "public"."account_groups" enable row level security;

alter table "public"."accounting_locks" enable row level security;

alter table "public"."accounting_settings" enable row level security;

alter table "public"."accounts" enable row level security;

alter table "public"."app_users" enable row level security;

alter table "public"."audit_logs" enable row level security;

alter table "public"."bank_accounts" enable row level security;

alter table "public"."bank_statement_lines" enable row level security;

alter table "public"."bank_statements" enable row level security;

alter table "public"."branches" enable row level security;

alter table "public"."contacts" enable row level security;

alter table "public"."cost_centers" enable row level security;

alter table "public"."credit_note_allocations" enable row level security;

alter table "public"."credit_note_lines" enable row level security;

alter table "public"."credit_notes" enable row level security;

alter table "public"."currencies" enable row level security;

alter table "public"."exchange_rates" enable row level security;

alter table "public"."fiscal_periods" enable row level security;

alter table "public"."fiscal_years" enable row level security;

alter table "public"."inventory_locations" enable row level security;

alter table "public"."inventory_movements" enable row level security;

alter table "public"."items" enable row level security;

alter table "public"."journal_entries" enable row level security;

alter table "public"."journal_lines" enable row level security;

alter table "public"."journal_number_sequences" enable row level security;

alter table "public"."opening_balance_batches" enable row level security;

alter table "public"."opening_balance_lines" enable row level security;

alter table "public"."organization_invitations" enable row level security;

alter table "public"."organization_users" enable row level security;

alter table "public"."organizations" enable row level security;

alter table "public"."payment_allocations" enable row level security;

alter table "public"."payments" enable row level security;

alter table "public"."projects" enable row level security;

alter table "public"."purchase_invoice_lines" enable row level security;

alter table "public"."purchase_invoices" enable row level security;

alter table "public"."roles" enable row level security;

alter table "public"."sales_invoice_lines" enable row level security;

alter table "public"."sales_invoices" enable row level security;

alter table "public"."sales_order_lines" enable row level security;

alter table "public"."sales_orders" enable row level security;

alter table "public"."sales_quote_lines" enable row level security;

alter table "public"."sales_quotes" enable row level security;

alter table "public"."tax_codes" enable row level security;

alter table "public"."user_roles" enable row level security;

alter table "public"."zatca_document_sequences" enable row level security;

create policy "account_groups_org_select" on "public"."account_groups" for select to "authenticated" using (private.is_org_member(organization_id));

create policy "account_groups_org_write_delete" on "public"."account_groups" for delete to "authenticated" using (private.can_account_org(organization_id));

create policy "account_groups_org_write_insert" on "public"."account_groups" for insert to "authenticated" with check (private.can_account_org(organization_id));

create policy "account_groups_org_write_update" on "public"."account_groups" for update to "authenticated" using (private.can_account_org(organization_id)) with check (private.can_account_org(organization_id));

create policy "accounting_locks_org_select" on "public"."accounting_locks" for select to "authenticated" using (private.is_org_member(organization_id));

create policy "accounting_locks_org_write_delete" on "public"."accounting_locks" for delete to "authenticated" using (private.can_admin_org(organization_id));

create policy "accounting_locks_org_write_insert" on "public"."accounting_locks" for insert to "authenticated" with check (private.can_admin_org(organization_id));

create policy "accounting_locks_org_write_update" on "public"."accounting_locks" for update to "authenticated" using (private.can_admin_org(organization_id)) with check (private.can_admin_org(organization_id));

create policy "accounting_settings_org_select" on "public"."accounting_settings" for select to "authenticated" using (private.is_org_member(organization_id));

create policy "accounting_settings_org_write_delete" on "public"."accounting_settings" for delete to "authenticated" using (private.can_admin_org(organization_id));

create policy "accounting_settings_org_write_insert" on "public"."accounting_settings" for insert to "authenticated" with check (private.can_admin_org(organization_id));

create policy "accounting_settings_org_write_update" on "public"."accounting_settings" for update to "authenticated" using (private.can_admin_org(organization_id)) with check (private.can_admin_org(organization_id));

create policy "accounts_org_select" on "public"."accounts" for select to "authenticated" using (private.is_org_member(organization_id));

create policy "accounts_org_write_delete" on "public"."accounts" for delete to "authenticated" using (private.can_account_org(organization_id));

create policy "accounts_org_write_insert" on "public"."accounts" for insert to "authenticated" with check (private.can_account_org(organization_id));

create policy "accounts_org_write_update" on "public"."accounts" for update to "authenticated" using (private.can_account_org(organization_id)) with check (private.can_account_org(organization_id));

create policy "app_users_select_self" on "public"."app_users" for select to "authenticated" using ((auth_user_id = ( SELECT auth.uid() AS uid)));

create policy "audit_logs_org_member" on "public"."audit_logs" for select to "authenticated" using (private.is_org_member(organization_id));

create policy "bank_accounts_org_select" on "public"."bank_accounts" for select to "authenticated" using (private.is_org_member(organization_id));

create policy "bank_accounts_org_write_delete" on "public"."bank_accounts" for delete to "authenticated" using (private.can_account_org(organization_id));

create policy "bank_accounts_org_write_insert" on "public"."bank_accounts" for insert to "authenticated" with check (private.can_account_org(organization_id));

create policy "bank_accounts_org_write_update" on "public"."bank_accounts" for update to "authenticated" using (private.can_account_org(organization_id)) with check (private.can_account_org(organization_id));

create policy "bank_statement_lines_org_member" on "public"."bank_statement_lines" for all to "authenticated" using ((EXISTS ( SELECT 1
   FROM bank_statements bs
  WHERE ((bs.id = bank_statement_lines.bank_statement_id) AND private.is_org_member(bs.organization_id))))) with check ((EXISTS ( SELECT 1
   FROM bank_statements bs
  WHERE ((bs.id = bank_statement_lines.bank_statement_id) AND private.is_org_member(bs.organization_id)))));

create policy "bank_statements_org_select" on "public"."bank_statements" for select to "authenticated" using (private.is_org_member(organization_id));

create policy "bank_statements_org_write_delete" on "public"."bank_statements" for delete to "authenticated" using (private.can_account_org(organization_id));

create policy "bank_statements_org_write_insert" on "public"."bank_statements" for insert to "authenticated" with check (private.can_account_org(organization_id));

create policy "bank_statements_org_write_update" on "public"."bank_statements" for update to "authenticated" using (private.can_account_org(organization_id)) with check (private.can_account_org(organization_id));

create policy "branches_org_select" on "public"."branches" for select to "authenticated" using (private.is_org_member(organization_id));

create policy "branches_org_write_delete" on "public"."branches" for delete to "authenticated" using (private.can_admin_org(organization_id));

create policy "branches_org_write_insert" on "public"."branches" for insert to "authenticated" with check (private.can_admin_org(organization_id));

create policy "branches_org_write_update" on "public"."branches" for update to "authenticated" using (private.can_admin_org(organization_id)) with check (private.can_admin_org(organization_id));

create policy "contacts_org_select" on "public"."contacts" for select to "authenticated" using (private.is_org_member(organization_id));

create policy "contacts_org_write_delete" on "public"."contacts" for delete to "authenticated" using (private.can_account_org(organization_id));

create policy "contacts_org_write_insert" on "public"."contacts" for insert to "authenticated" with check (private.can_account_org(organization_id));

create policy "contacts_org_write_update" on "public"."contacts" for update to "authenticated" using (private.can_account_org(organization_id)) with check (private.can_account_org(organization_id));

create policy "cost_centers_org_select" on "public"."cost_centers" for select to "authenticated" using (private.is_org_member(organization_id));

create policy "cost_centers_org_write_delete" on "public"."cost_centers" for delete to "authenticated" using (private.can_account_org(organization_id));

create policy "cost_centers_org_write_insert" on "public"."cost_centers" for insert to "authenticated" with check (private.can_account_org(organization_id));

create policy "cost_centers_org_write_update" on "public"."cost_centers" for update to "authenticated" using (private.can_account_org(organization_id)) with check (private.can_account_org(organization_id));

create policy "credit_note_allocations_org_member" on "public"."credit_note_allocations" for all to "authenticated" using ((EXISTS ( SELECT 1
   FROM credit_notes cn
  WHERE ((cn.id = credit_note_allocations.credit_note_id) AND private.is_org_member(cn.organization_id))))) with check ((EXISTS ( SELECT 1
   FROM credit_notes cn
  WHERE ((cn.id = credit_note_allocations.credit_note_id) AND private.is_org_member(cn.organization_id)))));

create policy "credit_note_lines_org_member" on "public"."credit_note_lines" for all to "authenticated" using ((EXISTS ( SELECT 1
   FROM credit_notes cn
  WHERE ((cn.id = credit_note_lines.credit_note_id) AND private.is_org_member(cn.organization_id))))) with check ((EXISTS ( SELECT 1
   FROM credit_notes cn
  WHERE ((cn.id = credit_note_lines.credit_note_id) AND private.is_org_member(cn.organization_id)))));

create policy "credit_notes_org_select" on "public"."credit_notes" for select to "authenticated" using (private.is_org_member(organization_id));

create policy "credit_notes_org_write_delete" on "public"."credit_notes" for delete to "authenticated" using (private.can_account_org(organization_id));

create policy "credit_notes_org_write_insert" on "public"."credit_notes" for insert to "authenticated" with check (private.can_account_org(organization_id));

create policy "credit_notes_org_write_update" on "public"."credit_notes" for update to "authenticated" using (private.can_account_org(organization_id)) with check (private.can_account_org(organization_id));

create policy "currencies_read" on "public"."currencies" for select to "authenticated" using (true);

create policy "exchange_rates_org_select" on "public"."exchange_rates" for select to "authenticated" using (private.is_org_member(organization_id));

create policy "exchange_rates_org_write_delete" on "public"."exchange_rates" for delete to "authenticated" using (private.can_account_org(organization_id));

create policy "exchange_rates_org_write_insert" on "public"."exchange_rates" for insert to "authenticated" with check (private.can_account_org(organization_id));

create policy "exchange_rates_org_write_update" on "public"."exchange_rates" for update to "authenticated" using (private.can_account_org(organization_id)) with check (private.can_account_org(organization_id));

create policy "fiscal_periods_org_select" on "public"."fiscal_periods" for select to "authenticated" using ((EXISTS ( SELECT 1
   FROM fiscal_years fy
  WHERE ((fy.id = fiscal_periods.fiscal_year_id) AND private.is_org_member(fy.organization_id)))));

create policy "fiscal_periods_org_write_delete" on "public"."fiscal_periods" for delete to "authenticated" using ((EXISTS ( SELECT 1
   FROM fiscal_years fy
  WHERE ((fy.id = fiscal_periods.fiscal_year_id) AND private.can_admin_org(fy.organization_id)))));

create policy "fiscal_periods_org_write_insert" on "public"."fiscal_periods" for insert to "authenticated" with check ((EXISTS ( SELECT 1
   FROM fiscal_years fy
  WHERE ((fy.id = fiscal_periods.fiscal_year_id) AND private.can_admin_org(fy.organization_id)))));

create policy "fiscal_periods_org_write_update" on "public"."fiscal_periods" for update to "authenticated" using ((EXISTS ( SELECT 1
   FROM fiscal_years fy
  WHERE ((fy.id = fiscal_periods.fiscal_year_id) AND private.can_admin_org(fy.organization_id))))) with check ((EXISTS ( SELECT 1
   FROM fiscal_years fy
  WHERE ((fy.id = fiscal_periods.fiscal_year_id) AND private.can_admin_org(fy.organization_id)))));

create policy "fiscal_years_org_select" on "public"."fiscal_years" for select to "authenticated" using (private.is_org_member(organization_id));

create policy "fiscal_years_org_write_delete" on "public"."fiscal_years" for delete to "authenticated" using (private.can_admin_org(organization_id));

create policy "fiscal_years_org_write_insert" on "public"."fiscal_years" for insert to "authenticated" with check (private.can_admin_org(organization_id));

create policy "fiscal_years_org_write_update" on "public"."fiscal_years" for update to "authenticated" using (private.can_admin_org(organization_id)) with check (private.can_admin_org(organization_id));

create policy "inventory_locations_org_select" on "public"."inventory_locations" for select to "authenticated" using (private.is_org_member(organization_id));

create policy "inventory_locations_org_write_delete" on "public"."inventory_locations" for delete to "authenticated" using (private.can_account_org(organization_id));

create policy "inventory_locations_org_write_insert" on "public"."inventory_locations" for insert to "authenticated" with check (private.can_account_org(organization_id));

create policy "inventory_locations_org_write_update" on "public"."inventory_locations" for update to "authenticated" using (private.can_account_org(organization_id)) with check (private.can_account_org(organization_id));

create policy "inventory_movements_org_select" on "public"."inventory_movements" for select to "authenticated" using (private.is_org_member(organization_id));

create policy "inventory_movements_org_write_delete" on "public"."inventory_movements" for delete to "authenticated" using (private.can_account_org(organization_id));

create policy "inventory_movements_org_write_insert" on "public"."inventory_movements" for insert to "authenticated" with check (private.can_account_org(organization_id));

create policy "inventory_movements_org_write_update" on "public"."inventory_movements" for update to "authenticated" using (private.can_account_org(organization_id)) with check (private.can_account_org(organization_id));

create policy "items_org_select" on "public"."items" for select to "authenticated" using (private.is_org_member(organization_id));

create policy "items_org_write_delete" on "public"."items" for delete to "authenticated" using (private.can_account_org(organization_id));

create policy "items_org_write_insert" on "public"."items" for insert to "authenticated" with check (private.can_account_org(organization_id));

create policy "items_org_write_update" on "public"."items" for update to "authenticated" using (private.can_account_org(organization_id)) with check (private.can_account_org(organization_id));

create policy "journal_entries_org_select" on "public"."journal_entries" for select to "authenticated" using (private.is_org_member(organization_id));

create policy "journal_entries_org_write_delete" on "public"."journal_entries" for delete to "authenticated" using (private.can_account_org(organization_id));

create policy "journal_entries_org_write_insert" on "public"."journal_entries" for insert to "authenticated" with check (private.can_account_org(organization_id));

create policy "journal_entries_org_write_update" on "public"."journal_entries" for update to "authenticated" using (private.can_account_org(organization_id)) with check (private.can_account_org(organization_id));

create policy "journal_lines_org_member" on "public"."journal_lines" for all to "authenticated" using ((EXISTS ( SELECT 1
   FROM journal_entries je
  WHERE ((je.id = journal_lines.journal_entry_id) AND private.is_org_member(je.organization_id))))) with check ((EXISTS ( SELECT 1
   FROM journal_entries je
  WHERE ((je.id = journal_lines.journal_entry_id) AND private.is_org_member(je.organization_id)))));

create policy "journal_sequences_org_member" on "public"."journal_number_sequences" for all to "authenticated" using (private.is_org_member(organization_id)) with check (private.is_org_member(organization_id));

create policy "opening_batches_org_member" on "public"."opening_balance_batches" for all to "authenticated" using (private.is_org_member(organization_id)) with check (private.is_org_member(organization_id));

create policy "opening_balance_lines_org_member" on "public"."opening_balance_lines" for all to "authenticated" using ((EXISTS ( SELECT 1
   FROM opening_balance_batches ob
  WHERE ((ob.id = opening_balance_lines.batch_id) AND private.is_org_member(ob.organization_id))))) with check ((EXISTS ( SELECT 1
   FROM opening_balance_batches ob
  WHERE ((ob.id = opening_balance_lines.batch_id) AND private.is_org_member(ob.organization_id)))));

create policy "team admins can create invitations" on "public"."organization_invitations" for insert to "authenticated" with check (((invited_by = auth.uid()) AND (EXISTS ( SELECT 1
   FROM (user_roles ur
     JOIN roles r ON ((r.id = ur.role_id)))
  WHERE ((ur.organization_id = organization_invitations.organization_id) AND (ur.user_id = auth.uid()) AND (r.code = ANY (ARRAY['owner'::text, 'admin'::text]))))) AND (EXISTS ( SELECT 1
   FROM roles target
  WHERE ((target.id = organization_invitations.role_id) AND (target.organization_id = organization_invitations.organization_id) AND (target.code <> 'owner'::text))))));

create policy "team admins can read invitations" on "public"."organization_invitations" for select to "authenticated" using ((EXISTS ( SELECT 1
   FROM (user_roles ur
     JOIN roles r ON ((r.id = ur.role_id)))
  WHERE ((ur.organization_id = organization_invitations.organization_id) AND (ur.user_id = auth.uid()) AND (r.code = ANY (ARRAY['owner'::text, 'admin'::text]))))));

create policy "team admins can update invitations" on "public"."organization_invitations" for update to "authenticated" using ((EXISTS ( SELECT 1
   FROM (user_roles ur
     JOIN roles r ON ((r.id = ur.role_id)))
  WHERE ((ur.organization_id = organization_invitations.organization_id) AND (ur.user_id = auth.uid()) AND (r.code = ANY (ARRAY['owner'::text, 'admin'::text])))))) with check ((EXISTS ( SELECT 1
   FROM (user_roles ur
     JOIN roles r ON ((r.id = ur.role_id)))
  WHERE ((ur.organization_id = organization_invitations.organization_id) AND (ur.user_id = auth.uid()) AND (r.code = ANY (ARRAY['owner'::text, 'admin'::text]))))));

create policy "organization_users_org_select" on "public"."organization_users" for select to "authenticated" using (private.is_org_member(organization_id));

create policy "organization_users_org_write_delete" on "public"."organization_users" for delete to "authenticated" using (private.can_admin_org(organization_id));

create policy "organization_users_org_write_insert" on "public"."organization_users" for insert to "authenticated" with check (private.can_admin_org(organization_id));

create policy "organization_users_org_write_update" on "public"."organization_users" for update to "authenticated" using (private.can_admin_org(organization_id)) with check (private.can_admin_org(organization_id));

create policy "organizations_select_member" on "public"."organizations" for select to "authenticated" using (private.is_org_member(id));

create policy "organizations_update_admin" on "public"."organizations" for update to "authenticated" using (private.can_admin_org(id)) with check (private.can_admin_org(id));

create policy "payment_allocations_org_member" on "public"."payment_allocations" for all to "authenticated" using ((EXISTS ( SELECT 1
   FROM payments p
  WHERE ((p.id = payment_allocations.payment_id) AND private.is_org_member(p.organization_id))))) with check ((EXISTS ( SELECT 1
   FROM payments p
  WHERE ((p.id = payment_allocations.payment_id) AND private.is_org_member(p.organization_id)))));

create policy "payments_org_select" on "public"."payments" for select to "authenticated" using (private.is_org_member(organization_id));

create policy "payments_org_write_delete" on "public"."payments" for delete to "authenticated" using (private.can_account_org(organization_id));

create policy "payments_org_write_insert" on "public"."payments" for insert to "authenticated" with check (private.can_account_org(organization_id));

create policy "payments_org_write_update" on "public"."payments" for update to "authenticated" using (private.can_account_org(organization_id)) with check (private.can_account_org(organization_id));

create policy "projects_org_select" on "public"."projects" for select to "authenticated" using (private.is_org_member(organization_id));

create policy "projects_org_write_delete" on "public"."projects" for delete to "authenticated" using (private.can_account_org(organization_id));

create policy "projects_org_write_insert" on "public"."projects" for insert to "authenticated" with check (private.can_account_org(organization_id));

create policy "projects_org_write_update" on "public"."projects" for update to "authenticated" using (private.can_account_org(organization_id)) with check (private.can_account_org(organization_id));

create policy "purchase_invoice_lines_org_member" on "public"."purchase_invoice_lines" for all to "authenticated" using ((EXISTS ( SELECT 1
   FROM purchase_invoices pi
  WHERE ((pi.id = purchase_invoice_lines.invoice_id) AND private.is_org_member(pi.organization_id))))) with check ((EXISTS ( SELECT 1
   FROM purchase_invoices pi
  WHERE ((pi.id = purchase_invoice_lines.invoice_id) AND private.is_org_member(pi.organization_id)))));

create policy "purchase_invoices_org_select" on "public"."purchase_invoices" for select to "authenticated" using (private.is_org_member(organization_id));

create policy "purchase_invoices_org_write_delete" on "public"."purchase_invoices" for delete to "authenticated" using (private.can_account_org(organization_id));

create policy "purchase_invoices_org_write_insert" on "public"."purchase_invoices" for insert to "authenticated" with check (private.can_account_org(organization_id));

create policy "purchase_invoices_org_write_update" on "public"."purchase_invoices" for update to "authenticated" using (private.can_account_org(organization_id)) with check (private.can_account_org(organization_id));

create policy "roles_org_select" on "public"."roles" for select to "authenticated" using (private.is_org_member(organization_id));

create policy "roles_org_write_delete" on "public"."roles" for delete to "authenticated" using (private.can_admin_org(organization_id));

create policy "roles_org_write_insert" on "public"."roles" for insert to "authenticated" with check (private.can_admin_org(organization_id));

create policy "roles_org_write_update" on "public"."roles" for update to "authenticated" using (private.can_admin_org(organization_id)) with check (private.can_admin_org(organization_id));

create policy "sales_invoice_lines_org_member" on "public"."sales_invoice_lines" for all to "authenticated" using ((EXISTS ( SELECT 1
   FROM sales_invoices si
  WHERE ((si.id = sales_invoice_lines.invoice_id) AND private.is_org_member(si.organization_id))))) with check ((EXISTS ( SELECT 1
   FROM sales_invoices si
  WHERE ((si.id = sales_invoice_lines.invoice_id) AND private.is_org_member(si.organization_id)))));

create policy "sales_invoices_org_select" on "public"."sales_invoices" for select to "authenticated" using (private.is_org_member(organization_id));

create policy "sales_invoices_org_write_delete" on "public"."sales_invoices" for delete to "authenticated" using (private.can_account_org(organization_id));

create policy "sales_invoices_org_write_insert" on "public"."sales_invoices" for insert to "authenticated" with check (private.can_account_org(organization_id));

create policy "sales_invoices_org_write_update" on "public"."sales_invoices" for update to "authenticated" using (private.can_account_org(organization_id)) with check (private.can_account_org(organization_id));

create policy "sales_order_lines_select" on "public"."sales_order_lines" for select to "authenticated" using ((EXISTS ( SELECT 1
   FROM sales_orders o
  WHERE ((o.id = sales_order_lines.order_id) AND private.is_org_member(o.organization_id)))));

create policy "sales_order_lines_write_delete" on "public"."sales_order_lines" for delete to "authenticated" using ((EXISTS ( SELECT 1
   FROM sales_orders o
  WHERE ((o.id = sales_order_lines.order_id) AND private.can_account_org(o.organization_id)))));

create policy "sales_order_lines_write_insert" on "public"."sales_order_lines" for insert to "authenticated" with check ((EXISTS ( SELECT 1
   FROM sales_orders o
  WHERE ((o.id = sales_order_lines.order_id) AND private.can_account_org(o.organization_id)))));

create policy "sales_order_lines_write_update" on "public"."sales_order_lines" for update to "authenticated" using ((EXISTS ( SELECT 1
   FROM sales_orders o
  WHERE ((o.id = sales_order_lines.order_id) AND private.can_account_org(o.organization_id))))) with check ((EXISTS ( SELECT 1
   FROM sales_orders o
  WHERE ((o.id = sales_order_lines.order_id) AND private.can_account_org(o.organization_id)))));

create policy "sales_orders_select" on "public"."sales_orders" for select to "authenticated" using (private.is_org_member(organization_id));

create policy "sales_orders_write_delete" on "public"."sales_orders" for delete to "authenticated" using (private.can_account_org(organization_id));

create policy "sales_orders_write_insert" on "public"."sales_orders" for insert to "authenticated" with check (private.can_account_org(organization_id));

create policy "sales_orders_write_update" on "public"."sales_orders" for update to "authenticated" using (private.can_account_org(organization_id)) with check (private.can_account_org(organization_id));

create policy "sales_quote_lines_select" on "public"."sales_quote_lines" for select to "authenticated" using ((EXISTS ( SELECT 1
   FROM sales_quotes q
  WHERE ((q.id = sales_quote_lines.quote_id) AND private.is_org_member(q.organization_id)))));

create policy "sales_quote_lines_write_delete" on "public"."sales_quote_lines" for delete to "authenticated" using ((EXISTS ( SELECT 1
   FROM sales_quotes q
  WHERE ((q.id = sales_quote_lines.quote_id) AND private.can_account_org(q.organization_id)))));

create policy "sales_quote_lines_write_insert" on "public"."sales_quote_lines" for insert to "authenticated" with check ((EXISTS ( SELECT 1
   FROM sales_quotes q
  WHERE ((q.id = sales_quote_lines.quote_id) AND private.can_account_org(q.organization_id)))));

create policy "sales_quote_lines_write_update" on "public"."sales_quote_lines" for update to "authenticated" using ((EXISTS ( SELECT 1
   FROM sales_quotes q
  WHERE ((q.id = sales_quote_lines.quote_id) AND private.can_account_org(q.organization_id))))) with check ((EXISTS ( SELECT 1
   FROM sales_quotes q
  WHERE ((q.id = sales_quote_lines.quote_id) AND private.can_account_org(q.organization_id)))));

create policy "sales_quotes_select" on "public"."sales_quotes" for select to "authenticated" using (private.is_org_member(organization_id));

create policy "sales_quotes_write_delete" on "public"."sales_quotes" for delete to "authenticated" using (private.can_account_org(organization_id));

create policy "sales_quotes_write_insert" on "public"."sales_quotes" for insert to "authenticated" with check (private.can_account_org(organization_id));

create policy "sales_quotes_write_update" on "public"."sales_quotes" for update to "authenticated" using (private.can_account_org(organization_id)) with check (private.can_account_org(organization_id));

create policy "tax_codes_org_select" on "public"."tax_codes" for select to "authenticated" using (private.is_org_member(organization_id));

create policy "tax_codes_org_write_delete" on "public"."tax_codes" for delete to "authenticated" using (private.can_account_org(organization_id));

create policy "tax_codes_org_write_insert" on "public"."tax_codes" for insert to "authenticated" with check (private.can_account_org(organization_id));

create policy "tax_codes_org_write_update" on "public"."tax_codes" for update to "authenticated" using (private.can_account_org(organization_id)) with check (private.can_account_org(organization_id));

create policy "user_roles_org_select" on "public"."user_roles" for select to "authenticated" using (private.is_org_member(organization_id));

create policy "user_roles_org_write_delete" on "public"."user_roles" for delete to "authenticated" using (private.can_admin_org(organization_id));

create policy "user_roles_org_write_insert" on "public"."user_roles" for insert to "authenticated" with check (private.can_admin_org(organization_id));

create policy "user_roles_org_write_update" on "public"."user_roles" for update to "authenticated" using (private.can_admin_org(organization_id)) with check (private.can_admin_org(organization_id));

create policy "zatca_document_sequences_service_only" on "public"."zatca_document_sequences" for all to "service_role" using (true) with check (true);

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."account_groups" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."account_groups" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."account_groups" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."accounting_locks" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."accounting_locks" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."accounting_locks" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."accounting_settings" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."accounting_settings" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."accounting_settings" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."accounts" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."accounts" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."accounts" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."accounts_payable_aging_v" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."accounts_payable_aging_v" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."accounts_payable_aging_v" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."accounts_receivable_aging_v" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."accounts_receivable_aging_v" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."accounts_receivable_aging_v" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."app_users" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."app_users" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."app_users" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."audit_logs" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."audit_logs" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."audit_logs" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."balance_sheet_v" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."balance_sheet_v" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."balance_sheet_v" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."bank_accounts" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."bank_accounts" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."bank_accounts" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."bank_reconciliation_v" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."bank_reconciliation_v" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."bank_reconciliation_v" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."bank_statement_lines" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."bank_statement_lines" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."bank_statement_lines" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."bank_statements" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."bank_statements" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."bank_statements" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."branches" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."branches" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."branches" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."contacts" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."contacts" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."contacts" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."cost_centers" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."cost_centers" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."cost_centers" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."credit_note_allocations" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."credit_note_allocations" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."credit_note_allocations" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."credit_note_lines" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."credit_note_lines" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."credit_note_lines" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."credit_notes" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."credit_notes" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."credit_notes" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."currencies" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."currencies" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."currencies" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."exchange_rates" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."exchange_rates" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."exchange_rates" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."fiscal_periods" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."fiscal_periods" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."fiscal_periods" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."fiscal_years" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."fiscal_years" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."fiscal_years" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."general_ledger_v" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."general_ledger_v" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."general_ledger_v" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."income_statement_v" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."income_statement_v" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."income_statement_v" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."inventory_availability_v" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."inventory_availability_v" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."inventory_availability_v" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."inventory_balance_v" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."inventory_balance_v" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."inventory_balance_v" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."inventory_locations" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."inventory_locations" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."inventory_locations" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."inventory_movements" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."inventory_movements" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."inventory_movements" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."items" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."items" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."items" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."journal_entries" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."journal_entries" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."journal_entries" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."journal_lines" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."journal_lines" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."journal_lines" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."journal_number_sequences" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."journal_number_sequences" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."journal_number_sequences" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."opening_balance_batches" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."opening_balance_batches" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."opening_balance_batches" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."opening_balance_lines" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."opening_balance_lines" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."opening_balance_lines" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."organization_invitations" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."organization_invitations" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."organization_invitations" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."organization_users" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."organization_users" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."organization_users" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."organizations" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."organizations" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."organizations" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."payment_allocations" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."payment_allocations" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."payment_allocations" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."payments" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."payments" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."payments" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."projects" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."projects" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."projects" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."purchase_invoice_balance_v" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."purchase_invoice_balance_v" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."purchase_invoice_balance_v" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."purchase_invoice_lines" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."purchase_invoice_lines" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."purchase_invoice_lines" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."purchase_invoices" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."purchase_invoices" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."purchase_invoices" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."roles" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."roles" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."roles" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."sales_invoice_balance_v" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."sales_invoice_balance_v" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."sales_invoice_balance_v" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."sales_invoice_lines" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."sales_invoice_lines" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."sales_invoice_lines" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."sales_invoices" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."sales_invoices" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."sales_invoices" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."sales_order_lines" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."sales_order_lines" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."sales_order_lines" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."sales_orders" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."sales_orders" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."sales_orders" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."sales_quote_lines" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."sales_quote_lines" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."sales_quote_lines" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."sales_quotes" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."sales_quotes" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."sales_quotes" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."tax_codes" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."tax_codes" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."tax_codes" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."trial_balance_v" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."trial_balance_v" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."trial_balance_v" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."user_roles" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."user_roles" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."user_roles" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."vat_transactions_v" to "anon";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."vat_transactions_v" to "authenticated";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."vat_transactions_v" to "service_role";

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."zatca_document_sequences" to "service_role";
