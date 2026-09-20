-- CreateEnum
CREATE TYPE "metric_type" AS ENUM ('HISTOGRAM', 'COUNTER', 'GAUGE');

-- CreateTable
CREATE TABLE "metric_definitions" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "type" "metric_type" NOT NULL,
    "unit" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "metric_definitions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "metric_data_points" (
    "id" TEXT NOT NULL,
    "metricId" TEXT NOT NULL,
    "value" DOUBLE PRECISION NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL,
    "organizationId" TEXT NOT NULL,
    "labels" JSONB,

    CONSTRAINT "metric_data_points_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "metric_definitions_name_key" ON "metric_definitions"("name");

-- CreateIndex
CREATE INDEX "metric_data_points_metricId_timestamp_idx" ON "metric_data_points"("metricId", "timestamp");

-- CreateIndex
CREATE INDEX "metric_data_points_organizationId_timestamp_idx" ON "metric_data_points"("organizationId", "timestamp");

-- AddForeignKey
ALTER TABLE "metric_data_points" ADD CONSTRAINT "metric_data_points_metricId_fkey" FOREIGN KEY ("metricId") REFERENCES "metric_definitions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
