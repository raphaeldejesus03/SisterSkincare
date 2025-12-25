import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // Daily wellness entries - one per user per day
  wellnessEntries: defineTable({
    userId: v.string(), // Clerk user ID
    date: v.string(), // YYYY-MM-DD format
    waterIntake: v.number(),
    waterGoal: v.number(),
    sleepHours: v.number(),
    sleepGoal: v.number(),
    veggiesFruits: v.number(),
    veggiesGoal: v.number(),
    veggiesList: v.array(v.string()), // List of logged veggies/fruits
  })
    .index("by_user", ["userId"])
    .index("by_user_date", ["userId", "date"]),

  // Skin profile from onboarding questionnaire
  // Based on validated instruments: Baumann BSTI, Fitzpatrick, DLQI
  skinProfiles: defineTable({
    userId: v.string(), // Clerk user ID
    createdAt: v.string(), // ISO timestamp
    updatedAt: v.string(), // ISO timestamp

    // Basic Info
    location: v.string(),
    age: v.number(),
    gender: v.string(), // 'female', 'male', 'non-binary', 'prefer-not-to-say'

    // Section A: Skin Type Assessment (Baumann BSTI)
    skinFeelAfterWashing: v.string(), // 'very-dry', 'smooth', 'slightly-shiny', 'shiny-all-over'
    oilinessTime: v.string(), // 'morning', 'midday', 'afternoon', 'evening', 'rarely', 'all-day'
    poreSize: v.string(), // 'small', 'medium', 'large', 'varies'

    // Section B: Skin Sensitivity
    productSensitivity: v.string(), // 'never', 'rarely', 'sometimes', 'often', 'always'
    diagnosedConditions: v.array(v.string()), // ['acne', 'rosacea', 'eczema', etc.]

    // Section C: Pigmentation & Sun Response (Fitzpatrick)
    naturalSkinColor: v.string(), // 'very-fair', 'fair', 'medium', 'tan', 'dark-brown', 'very-dark'
    sunReaction: v.string(), // 'always-burns', 'usually-burns', 'sometimes-burns', 'rarely-burns', 'very-rarely-burns', 'never-burns'
    postInflammatoryPigmentation: v.string(), // 'never', 'rarely', 'sometimes', 'often', 'always'

    // Section D: Concerns & Goals
    skinConcerns: v.array(v.string()), // Multi-select concerns
    primaryGoals: v.array(v.string()), // Up to 3 goals

    // Section E: Habits
    sunscreenUsage: v.string(), // 'daily', 'most-days', 'only-outdoors', 'rarely', 'never'
    dailyWaterIntake: v.string(), // 'excellent', 'good', 'fair', 'poor'

    // Computed Baumann Skin Type (calculated from answers)
    baumannType: v.optional(v.string()), // e.g., 'OSPT', 'DRNT', etc.
    fitzpatrickType: v.optional(v.number()), // 1-6

    // Selected Boosis companion (1-6, corresponds to skin tone)
    selectedBoosis: v.optional(v.number()), // 1-6
  })
    .index("by_user", ["userId"]),
});
