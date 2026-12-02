import { createHash } from "node:crypto";
import { DynamoDBDocumentClient, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import type { CollectionItem } from "../src/types/collection";
import type { BuildabilitySummary } from "./inventory";

const region = process.env.AWS_REGION ?? process.env.AWS_DEFAULT_REGION ?? "us-east-1";
const buildabilityCacheTableName =
  process.env.BUILDABILITY_CACHE_TABLE_NAME ?? "StudFinderBuildabilityCache";

const dynamoDb = DynamoDBDocumentClient.from(new DynamoDBClient({ region }));

interface BuildabilityCacheRecord {
  userId: string;
  targetSetNum: string;
  summary: BuildabilitySummary;
  collectionFingerprint: string;
  createdAt: string;
  updatedAt: string;
}

function isBuildabilitySummary(value: unknown): value is BuildabilitySummary {
  if (!value || typeof value !== "object") return false;

  const summary = value as Partial<BuildabilitySummary>;
  return typeof summary.percentage === "number"
    && typeof summary.availablePieces === "number"
    && typeof summary.requiredPieces === "number"
    && typeof summary.usedPieces === "number"
    && typeof summary.missingPieces === "number"
    && Array.isArray(summary.parts)
    && summary.parts.every((part) => {
      if (!part || typeof part !== "object") return false;

      const comparison = part as Partial<BuildabilitySummary["parts"][number]>;
      return typeof comparison.key === "string"
        && typeof comparison.partNum === "string"
        && typeof comparison.partName === "string"
        && typeof comparison.colorId === "number"
        && typeof comparison.colorName === "string"
        && (typeof comparison.partImageUrl === "string" || comparison.partImageUrl === null)
        && typeof comparison.available === "number"
        && typeof comparison.required === "number"
        && typeof comparison.used === "number"
        && typeof comparison.missing === "number"
        && Array.isArray(comparison.contributors)
        && comparison.contributors.every((contributor) => {
          if (!contributor || typeof contributor !== "object") return false;

          const typedContributor = contributor as {
            setNum?: unknown;
            setName?: unknown;
            ownedSetQuantity?: unknown;
            availablePieceQuantity?: unknown;
          };

          return typeof typedContributor.setNum === "string"
            && typeof typedContributor.setName === "string"
            && typeof typedContributor.ownedSetQuantity === "number"
            && typeof typedContributor.availablePieceQuantity === "number";
        });
    });
}

export function getCollectionFingerprint(collection: CollectionItem[]): string {
  const normalizedCollection = collection
    .map((item) => ({
      setNum: item.set.set_num,
      quantity: item.quantity,
    }))
    .sort((first, second) => first.setNum.localeCompare(second.setNum));

  return createHash("sha256")
    .update(JSON.stringify(normalizedCollection))
    .digest("hex");
}

export async function getCachedBuildability(
  userId: string,
  targetSetNum: string,
  collectionFingerprint: string,
): Promise<BuildabilitySummary | null> {
  const result = await dynamoDb.send(new GetCommand({
    TableName: buildabilityCacheTableName,
    Key: { userId, targetSetNum },
  }));

  const record = result.Item as Partial<BuildabilityCacheRecord> | undefined;

  if (!record
    || record.collectionFingerprint !== collectionFingerprint
    || !isBuildabilitySummary(record.summary)) {
    return null;
  }

  return record.summary;
}

export async function saveCachedBuildability(
  userId: string,
  targetSetNum: string,
  summary: BuildabilitySummary,
  collectionFingerprint: string,
): Promise<void> {
  const now = new Date().toISOString();

  await dynamoDb.send(new PutCommand({
    TableName: buildabilityCacheTableName,
    Item: {
      userId,
      targetSetNum,
      summary,
      collectionFingerprint,
      createdAt: now,
      updatedAt: now,
    } satisfies BuildabilityCacheRecord,
  }));
}
