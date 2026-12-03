-- ============================================================================
-- VitriMini — Sistema de Categorias por Catálogo + RLS (Supabase)
-- Migration idempotente para dev e produção
-- ============================================================================

-- 1. Cria a tabela Category (se ainda não existir)
CREATE TABLE IF NOT EXISTS "public"."Category" (
  "id" TEXT NOT NULL,
  "catalogId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "orderIndex" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- 2. Índices e unicidade em Category
CREATE UNIQUE INDEX IF NOT EXISTS "Category_catalogId_name_key"
  ON "public"."Category"("catalogId", "name");

CREATE INDEX IF NOT EXISTS "Category_catalogId_orderIndex_idx"
  ON "public"."Category"("catalogId", "orderIndex");

-- 3. FK Category.catalogId -> Catalog.id (ON DELETE CASCADE)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'Category'
      AND constraint_name = 'Category_catalogId_fkey'
  ) THEN
    ALTER TABLE "public"."Category"
      ADD CONSTRAINT "Category_catalogId_fkey"
      FOREIGN KEY ("catalogId") REFERENCES "public"."Catalog"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- 4. Adiciona categoryId opcional em Product + índice composto
ALTER TABLE "public"."Product"
  ADD COLUMN IF NOT EXISTS "categoryId" TEXT;

CREATE INDEX IF NOT EXISTS "Product_catalogId_categoryId_orderIndex_idx"
  ON "public"."Product"("catalogId", "categoryId", "orderIndex");

-- 5. FK Product.categoryId -> Category.id (ON DELETE SET NULL — nunca apaga produto ao excluir categoria)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'Product'
      AND constraint_name = 'Product_categoryId_fkey'
  ) THEN
    ALTER TABLE "public"."Product"
      ADD CONSTRAINT "Product_categoryId_fkey"
      FOREIGN KEY ("categoryId") REFERENCES "public"."Category"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- 6. Segurança Supabase: habilita Row Level Security (default-deny para anon/authenticated)
ALTER TABLE "public"."Category" ENABLE ROW LEVEL SECURITY;
