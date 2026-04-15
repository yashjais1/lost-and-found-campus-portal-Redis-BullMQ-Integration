import { Prisma, Role, User } from '@prisma/client';
import { logger } from '../../config/logger';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { CacheService } from '../../services/cache/cache.service';
import { buildMatchesCacheKey } from '../../services/cache/cache.keys';
import { sameZone } from '../../constants/locations';

const MATCH_LIMIT = 3;
const MINIMUM_MATCH_SCORE = 28;

const MATCH_WEIGHTS = {
  categoryExact: 30,
  categoryPartial: 18,
  brandExact: 18,
  brandPartial: 10,
  colorExact: 12,
  colorPartial: 6,
  descriptionMax: 24,
  locationExact: 25,
  locationSameZone: 10,
} as const;

const itemMatchSelect = {
  id: true,
  title: true,
  description: true,
  color: true,
  brand: true,
  campusId: true,
  categoryId: true,
  locationId: true,
  category: {
    select: { name: true },
  },
  location: {
    select: { name: true },
  },
} satisfies Prisma.ItemReportSelect;

type MatchableItem = Prisma.ItemReportGetPayload<{ select: typeof itemMatchSelect }>;

type MatchFeatures = {
  category: string | null;
  brand: string | null;
  color: string | null;
  locationName: string | null;
  descriptionTokens: string[];
  tokenSet: Set<string>;
};

export class MatchingService {
  private static async getAccessibleLostReport(actor: User, lostReportId: string) {
    const lostReport = await prisma.lostReport.findFirst({
      where: {
        id: lostReportId,
        ...(actor.role === Role.ADMIN && actor.campusId
          ? { campusId: actor.campusId }
          : actor.role === Role.USER
            ? { userId: actor.id }
            : {}),
      },
    });

    if (!lostReport) {
      throw new AppError('Lost report not found or inaccessible', 404);
    }

    return lostReport;
  }

  private static readStoredMatches(lostReportId: string) {
    return prisma.matchCandidate.findMany({
      where: { lostReportId },
      include: {
        itemReport: {
          include: {
            campus: true,
            category: true,
            location: true,
          },
        },
      },
      orderBy: { score: 'desc' },
    });
  }

  private static normalize(value?: string | null) {
    return value?.trim().toLowerCase() || null;
  }

  private static tokenize(text: string) {
    return text
      .toLowerCase()
      .split(/[\W_]+/)
      .filter(word => word.length > 2);
  }

  private static buildFeatures(entry: {
    category?: string | null;
    description: string;
    brand?: string | null;
    color?: string | null;
    locationName?: string | null;
  }): MatchFeatures {
    const descriptionTokens = this.tokenize(entry.description);

    return {
      category: this.normalize(entry.category),
      brand: this.normalize(entry.brand),
      color: this.normalize(entry.color),
      locationName: entry.locationName?.trim() || null,
      descriptionTokens,
      tokenSet: new Set(descriptionTokens),
    };
  }

  private static hasTokenOverlap(left: string | null, right: string | null) {
    if (!left || !right) {
      return false;
    }

    const leftTokens = this.tokenize(left);
    const rightTokens = new Set(this.tokenize(right));
    return leftTokens.some((token) => rightTokens.has(token));
  }

  private static scoreTextField(
    left: string | null,
    right: string | null,
    exactWeight: number,
    partialWeight: number
  ) {
    if (!left || !right) {
      return 0;
    }

    if (left === right) {
      return exactWeight;
    }

    if (
      left.includes(right)
      || right.includes(left)
      || this.hasTokenOverlap(left, right)
    ) {
      return partialWeight;
    }

    return 0;
  }

  private static scoreCategory(lostCategory: string | null, itemCategory: string | null) {
    return this.scoreTextField(
      lostCategory,
      itemCategory,
      MATCH_WEIGHTS.categoryExact,
      MATCH_WEIGHTS.categoryPartial
    );
  }

  private static scoreBrand(lostBrand: string | null, itemBrand: string | null) {
    return this.scoreTextField(
      lostBrand,
      itemBrand,
      MATCH_WEIGHTS.brandExact,
      MATCH_WEIGHTS.brandPartial
    );
  }

  private static scoreColor(lostColor: string | null, itemColor: string | null) {
    return this.scoreTextField(
      lostColor,
      itemColor,
      MATCH_WEIGHTS.colorExact,
      MATCH_WEIGHTS.colorPartial
    );
  }

  private static scoreLocation(lostLocation: string | null, itemLocation: string | null) {
    if (!lostLocation || !itemLocation) return 0;
    if (lostLocation === itemLocation) return MATCH_WEIGHTS.locationExact;
    if (sameZone(lostLocation, itemLocation)) return MATCH_WEIGHTS.locationSameZone;
    return 0;
  }

  private static scoreDescription(lostTokenSet: Set<string>, itemTokenSet: Set<string>) {
    if (lostTokenSet.size === 0 || itemTokenSet.size === 0) {
      return 0;
    }

    let overlap = 0;
    for (const token of lostTokenSet) {
      if (itemTokenSet.has(token)) {
        overlap += 1;
      }
    }

    if (overlap === 0) {
      return 0;
    }

    const ratio = overlap / Math.max(lostTokenSet.size, itemTokenSet.size);
    return Math.min(MATCH_WEIGHTS.descriptionMax, Math.round(ratio * MATCH_WEIGHTS.descriptionMax));
  }

  private static scoreCandidate(
    lostReport: { category: { name: string } | null },
    lostFeatures: MatchFeatures,
    item: MatchableItem
  ) {
    const itemFeatures = this.buildFeatures({
      category: item.category?.name,
      description: item.description,
      brand: item.brand,
      color: item.color,
      locationName: item.location?.name,
    });
    let score = 0;

    score += this.scoreCategory(lostFeatures.category, this.normalize(item.category?.name));
    score += this.scoreBrand(lostFeatures.brand, itemFeatures.brand);
    score += this.scoreColor(lostFeatures.color, itemFeatures.color);
    score += this.scoreDescription(lostFeatures.tokenSet, itemFeatures.tokenSet);
    score += this.scoreLocation(lostFeatures.locationName, itemFeatures.locationName);

    return score;
  }

  static async invalidateStoredMatchesCache(lostReportId: string) {
    await CacheService.del(buildMatchesCacheKey(lostReportId));
  }

  static async getStoredMatches(actor: User, lostReportId: string) {
    await this.getAccessibleLostReport(actor, lostReportId);

    const cacheKey = buildMatchesCacheKey(lostReportId);
    const cachedMatches = await CacheService.get<Awaited<ReturnType<typeof this.readStoredMatches>>>(cacheKey);

    if (cachedMatches) {
      logger.info('Fetched from Cache', {
        path: '/api/v1/matches/:lostReportId',
        cacheKey,
        lostReportId,
      });
      return cachedMatches;
    }

    const matches = await this.readStoredMatches(lostReportId);
    logger.info('Fetched from DB', {
      path: '/api/v1/matches/:lostReportId',
      cacheKey,
      lostReportId,
    });
    await CacheService.set(cacheKey, matches);
    return matches;
  }

  static async processStoredMatches(lostReportId: string) {
    const lostReport = await prisma.lostReport.findUnique({
      where: { id: lostReportId },
      include: {
        category: { select: { name: true } },
        location: { select: { name: true } },
      },
    });

    if (!lostReport) {
      logger.warn('Lost report not found for async matching', {
        lostReportId,
      });
      return [];
    }

    if (lostReport.status !== 'LOST') {
      return this.readStoredMatches(lostReport.id);
    }

    const activeClaim = await prisma.claimRequest.findFirst({
      where: {
        lostReportId: lostReport.id,
        status: { in: ['SUBMITTED', 'APPROVED', 'SLOT_SELECTED', 'COMPLETED'] },
      },
    });

    if (activeClaim) {
      return this.readStoredMatches(lostReport.id);
    }

    logger.info('Matching started', {
      lostReportId: lostReport.id,
      campusId: lostReport.campusId,
    });

    const lostFeatures = this.buildFeatures({
      category: lostReport.category?.name,
      description: lostReport.description,
      brand: lostReport.brand,
      color: lostReport.color,
      locationName: lostReport.location?.name,
    });

    const potentialItems = await prisma.itemReport.findMany({
      where: {
        campusId: lostReport.campusId,
        status: 'AVAILABLE',
      },
      select: itemMatchSelect,
    });

    const matches: Array<{ item: MatchableItem; score: number }> = [];

    for (const item of potentialItems) {
      const score = this.scoreCandidate(lostReport, lostFeatures, item);
      if (score >= MINIMUM_MATCH_SCORE) {
        matches.push({ item, score });
      }
    }

    matches.sort((a, b) => b.score - a.score);
    const topMatches = matches.slice(0, MATCH_LIMIT);

    const savedMatches = await prisma.$transaction(async (tx) => {
      const topIds = topMatches.map((match) => match.item.id);

      await tx.matchCandidate.deleteMany({
        where: {
          lostReportId: lostReport.id,
          itemReportId: { notIn: topIds.length > 0 ? topIds : ['000000000000000000000000'] },
          claimRequests: { none: {} },
        },
      });

      const persisted = [];
      for (const match of topMatches) {
        const saved = await tx.matchCandidate.upsert({
          where: {
            lostReportId_itemReportId: {
              lostReportId: lostReport.id,
              itemReportId: match.item.id,
            },
          },
          update: {
            score: match.score,
            status: 'PENDING',
          },
          create: {
            lostReportId: lostReport.id,
            itemReportId: match.item.id,
            score: match.score,
            status: 'PENDING',
          },
          include: {
            itemReport: {
              include: {
                campus: true,
                category: true,
                location: true,
              },
            },
          },
        });
        persisted.push(saved);
      }

      persisted.sort((a, b) => b.score - a.score);
      return persisted;
    });

    await this.invalidateStoredMatchesCache(lostReport.id);

    if (savedMatches.length === 0) {
      logger.info('No matches found', {
        lostReportId: lostReport.id,
      });
      return savedMatches;
    }

    logger.info(`Matches found: ${savedMatches.length}`, {
      lostReportId: lostReport.id,
      count: savedMatches.length,
    });

    return savedMatches;
  }
}
