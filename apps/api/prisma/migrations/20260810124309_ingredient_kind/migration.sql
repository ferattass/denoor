-- CreateEnum
CREATE TYPE "IngredientKind" AS ENUM ('CONSUMABLE', 'EQUIPMENT');

-- AlterTable
ALTER TABLE "Ingredient" ADD COLUMN     "kind" "IngredientKind" NOT NULL DEFAULT 'CONSUMABLE';
