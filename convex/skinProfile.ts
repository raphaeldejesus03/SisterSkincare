// File: convex/skinProfile.ts
// Convex functions for managing skin profile data from onboarding
// Based on validated instruments: Baumann BSTI, Fitzpatrick, DLQI

import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// Scholarly References:
// - Baumann L. (2008) - The Baumann Skin Type Indicator (BSTI)
// - Fitzpatrick TB (1988) - Sun-reactive skin types I-VI
// - Finlay AY & Khan GK (1994) - Dermatology Life Quality Index (DLQI)
// - Le Fur I et al. (2001) - Circadian rhythms of skin surface properties
// - Matsui MS et al. (2016) - Biological rhythms in the skin

// Get user's skin profile
export const getSkinProfile = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const profile = await ctx.db
      .query("skinProfiles")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .first();
    return profile;
  },
});

// Create or update skin profile from onboarding
export const saveSkinProfile = mutation({
  args: {
    userId: v.string(),
    location: v.string(),
    age: v.number(),
    gender: v.string(),
    skinFeelAfterWashing: v.string(),
    oilinessTime: v.string(),
    poreSize: v.string(),
    productSensitivity: v.string(),
    diagnosedConditions: v.array(v.string()),
    naturalSkinColor: v.string(),
    sunReaction: v.string(),
    postInflammatoryPigmentation: v.string(),
    skinConcerns: v.array(v.string()),
    primaryGoals: v.array(v.string()),
    sunscreenUsage: v.string(),
    dailyWaterIntake: v.string(),
  },
  handler: async (ctx, args) => {
    const now = new Date().toISOString();

    // Calculate Baumann skin type
    const baumannType = calculateBaumannType(args);

    // Calculate Fitzpatrick phototype
    const fitzpatrickType = calculateFitzpatrickType(args.naturalSkinColor, args.sunReaction);

    // Check if profile exists
    const existing = await ctx.db
      .query("skinProfiles")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .first();

    if (existing) {
      // Update existing profile
      await ctx.db.patch(existing._id, {
        ...args,
        updatedAt: now,
        baumannType,
        fitzpatrickType,
      });
      return existing._id;
    } else {
      // Create new profile
      const id = await ctx.db.insert("skinProfiles", {
        ...args,
        createdAt: now,
        updatedAt: now,
        baumannType,
        fitzpatrickType,
      });
      return id;
    }
  },
});

// Calculate simplified Baumann Skin Type
// Full BSTI has 16 types: O/D (oily/dry) + S/R (sensitive/resistant) + P/N (pigmented/non-pigmented) + W/T (wrinkle-prone/tight)
function calculateBaumannType(args: {
  skinFeelAfterWashing: string;
  oilinessTime: string;
  poreSize: string;
  productSensitivity: string;
  postInflammatoryPigmentation: string;
}): string {
  let type = "";

  // O/D - Oily vs Dry
  const oilyScore = calculateOilyScore(args.skinFeelAfterWashing, args.oilinessTime, args.poreSize);
  type += oilyScore >= 2 ? "O" : "D";

  // S/R - Sensitive vs Resistant
  const sensitiveScore = calculateSensitiveScore(args.productSensitivity);
  type += sensitiveScore >= 2 ? "S" : "R";

  // P/N - Pigmented vs Non-pigmented
  const pigmentedScore = calculatePigmentedScore(args.postInflammatoryPigmentation);
  type += pigmentedScore >= 2 ? "P" : "N";

  // W/T - For now, we'll use a placeholder (would need more questions for full assessment)
  // Default to T (tight) for younger users
  type += "T";

  return type;
}

function calculateOilyScore(skinFeel: string, oilinessTime: string, poreSize: string): number {
  let score = 0;

  // Skin feel after washing
  if (skinFeel === "shiny-all-over") score += 3;
  else if (skinFeel === "slightly-shiny") score += 2;
  else if (skinFeel === "smooth") score += 1;
  // 'very-dry' = 0

  // Oiliness timing
  if (oilinessTime === "all-day" || oilinessTime === "morning") score += 2;
  else if (oilinessTime === "midday" || oilinessTime === "afternoon") score += 1;
  // 'evening', 'rarely' = 0

  // Pore size
  if (poreSize === "large") score += 2;
  else if (poreSize === "medium" || poreSize === "varies") score += 1;
  // 'small' = 0

  return score;
}

function calculateSensitiveScore(productSensitivity: string): number {
  switch (productSensitivity) {
    case "always": return 4;
    case "often": return 3;
    case "sometimes": return 2;
    case "rarely": return 1;
    default: return 0;
  }
}

function calculatePigmentedScore(postInflammatory: string): number {
  switch (postInflammatory) {
    case "always": return 4;
    case "often": return 3;
    case "sometimes": return 2;
    case "rarely": return 1;
    default: return 0;
  }
}

// Calculate Fitzpatrick Phototype (I-VI)
function calculateFitzpatrickType(skinColor: string, sunReaction: string): number {
  // Simplified calculation based on skin color and sun reaction
  let colorScore = 0;
  let reactionScore = 0;

  // Skin color scoring
  switch (skinColor) {
    case "very-fair": colorScore = 0; break;
    case "fair": colorScore = 1; break;
    case "medium": colorScore = 2; break;
    case "tan": colorScore = 3; break;
    case "dark-brown": colorScore = 4; break;
    case "very-dark": colorScore = 5; break;
  }

  // Sun reaction scoring
  switch (sunReaction) {
    case "always-burns": reactionScore = 0; break;
    case "usually-burns": reactionScore = 1; break;
    case "sometimes-burns": reactionScore = 2; break;
    case "rarely-burns": reactionScore = 3; break;
    case "very-rarely-burns": reactionScore = 4; break;
    case "never-burns": reactionScore = 5; break;
  }

  // Average and map to Fitzpatrick type (1-6)
  const avgScore = (colorScore + reactionScore) / 2;
  return Math.min(6, Math.max(1, Math.round(avgScore) + 1));
}

// Update selected Boosis companion
export const updateSelectedBoosis = mutation({
  args: {
    userId: v.string(),
    selectedBoosis: v.number(), // 1-6
  },
  handler: async (ctx, args) => {
    if (args.selectedBoosis < 1 || args.selectedBoosis > 6) {
      throw new Error("Invalid Boosis type. Must be 1-6.");
    }

    const existing = await ctx.db
      .query("skinProfiles")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .first();

    if (!existing) {
      throw new Error("Skin profile not found. Please complete onboarding first.");
    }

    await ctx.db.patch(existing._id, {
      selectedBoosis: args.selectedBoosis,
      updatedAt: new Date().toISOString(),
    });

    return existing._id;
  },
});

// Update specific fields of skin profile
export const updateSkinProfile = mutation({
  args: {
    userId: v.string(),
    updates: v.object({
      location: v.optional(v.string()),
      age: v.optional(v.number()),
      skinConcerns: v.optional(v.array(v.string())),
      primaryGoals: v.optional(v.array(v.string())),
      sunscreenUsage: v.optional(v.string()),
      dailyWaterIntake: v.optional(v.string()),
    }),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("skinProfiles")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .first();

    if (!existing) {
      throw new Error("Skin profile not found");
    }

    await ctx.db.patch(existing._id, {
      ...args.updates,
      updatedAt: new Date().toISOString(),
    });

    return existing._id;
  },
});
