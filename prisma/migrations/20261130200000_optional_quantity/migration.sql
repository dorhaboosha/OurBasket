-- A product's quantity is optional: null means no set quantity (for example, a product
-- bought by the deal, in whatever amount). The CHECK constraints (1 to 999) stay; a null
-- passes them. History copies the quantity as it was, so it can be null there too.

-- AlterTable
ALTER TABLE "product" ALTER COLUMN "quantity" DROP NOT NULL,
ALTER COLUMN "quantity" DROP DEFAULT;

-- AlterTable
ALTER TABLE "purchase_record_item" ALTER COLUMN "quantity" DROP NOT NULL;
