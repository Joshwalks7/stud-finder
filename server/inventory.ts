import type { RebrickableInventoryPart } from "../src/types/rebrickable";
import type { CollectionItem } from "../src/types/collection";

export type AggregatedPartInventory = Record<string, number>;

export interface PartContributor {
    setNum: string;
    setName: string;
    ownedSetQuantity: number;
    availablePieceQuantity: number;
}

export interface AggregatedPartAvailability {
    quantity: number;
    contributors: PartContributor[];
}

export type AggregatedCollectionInventory = Record<string, AggregatedPartAvailability>;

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

export async function loadBuildableSetParts(
    setNum: string,
    apiKey: string,
): Promise<RebrickableInventoryPart[]> {
    const url = new URL(
        `https://rebrickable.com/api/v3/lego/sets/${encodeURIComponent(setNum)}/parts/`,
    );

    url.searchParams.set("page_size", "100");
    url.searchParams.set("inc_minifig_parts", "false");

    let nextUrl: string | null = url.toString();
    const results: RebrickableInventoryPart[] = [];

    while (nextUrl) {
        const rebrickableResponse = await fetch(nextUrl, {
            headers: {
                Authorization: `key ${apiKey}`,
            },
        });

        const page = await rebrickableResponse.json() as {
            next: string | null;
            results: RebrickableInventoryPart[];
        };

        if (!rebrickableResponse.ok) {
            throw new Error(`Rebrickable returned status ${rebrickableResponse.status}.`);
        }

        results.push(...page.results);
        nextUrl = page.next;
    }

    return filterBuildableParts(results);
}

export function getPartKey(part: RebrickableInventoryPart): string {
    return `${part.part.part_num}:${part.color.id}`;
}

export function filterBuildableParts(
    parts: RebrickableInventoryPart[],
): RebrickableInventoryPart[] {
    return parts.filter((part) => !part.is_spare);
}

export function aggregateParts(
    parts: RebrickableInventoryPart[],
    setQuantity = 1,
): AggregatedPartInventory {
    return parts.reduce<AggregatedPartInventory>((inventory, part) => {
        const key = getPartKey(part);
        inventory[key] = (inventory[key] ?? 0) + part.quantity * setQuantity;
        return inventory;
    }, {});
}

export async function aggregateCollectionParts(
    collection: CollectionItem[],
    loadSetParts: (setNum: string) => Promise<RebrickableInventoryPart[]>,
): Promise<AggregatedCollectionInventory> {
    const inventory: AggregatedCollectionInventory = {};

    for (const item of collection) {
        const parts = await loadSetParts(item.set.set_num);
        const setInventory = aggregateParts(parts, item.quantity);

        for (const [key, quantity] of Object.entries(setInventory)) {
            const existing = inventory[key] ?? {
                quantity: 0,
                contributors: [],
            };
            const existingContributor = existing.contributors.find(
                (contributor) => contributor.setNum === item.set.set_num,
            );

            existing.quantity += quantity;

            if (existingContributor) {
                existingContributor.availablePieceQuantity += quantity;
            } else {
                existing.contributors.push({
                    setNum: item.set.set_num,
                    setName: item.set.name,
                    ownedSetQuantity: item.quantity,
                    availablePieceQuantity: quantity,
                });
            }

            inventory[key] = existing;
        }
    }

    return inventory;
}

export function compareInventories(
    availableInventory: AggregatedCollectionInventory,
    targetParts: RebrickableInventoryPart[],
): BuildabilitySummary {
    const targetInventory = aggregateParts(targetParts);
    const parts = Object.entries(targetInventory).map(([key, required]) => {
        const availablePart = availableInventory[key];
        const available = availablePart?.quantity ?? 0;
        const used = Math.min(available, required);
        const matchingPart = targetParts.find((part) => getPartKey(part) === key);

        if (!matchingPart) {
            throw new Error(`Unable to find metadata for target part ${key}.`);
        }

        return {
            key,
            partNum: matchingPart.part.part_num,
            partName: matchingPart.part.name,
            colorId: matchingPart.color.id,
            colorName: matchingPart.color.name,
            partImageUrl: matchingPart.part.part_img_url,
            available,
            required,
            used,
            missing: required - used,
            contributors: availablePart?.contributors ?? [],
        };
    });

    const requiredPieces = parts.reduce((total, part) => total + part.required, 0);
    const usedPieces = parts.reduce((total, part) => total + part.used, 0);
    const availablePieces = parts.reduce((total, part) => total + part.available, 0);
    const missingPieces = requiredPieces - usedPieces;

    return {
        percentage: requiredPieces === 0
            ? 0
            : Math.round((usedPieces / requiredPieces) * 100),
        availablePieces,
        requiredPieces,
        usedPieces,
        missingPieces,
        parts,
    };
}
