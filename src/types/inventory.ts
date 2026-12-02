export interface PartContributor {
  setNum: string;
  setName: string;
  ownedSetQuantity: number;
  availablePieceQuantity: number;
}

export interface PartComparison {
  key: string;
  partNum: string;
  partName: string;
  colorId: number;
  colorName: string;
  partImageUrl: string | null;
  available: number;
  required: number;
  used: number;
  missing: number;
  contributors: PartContributor[];
}

export interface BuildabilitySummary {
  percentage: number;
  availablePieces: number;
  requiredPieces: number;
  usedPieces: number;
  missingPieces: number;
  parts: PartComparison[];
}

