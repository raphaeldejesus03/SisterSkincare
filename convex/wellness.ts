import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// Helper to get today's date in YYYY-MM-DD format
const getTodayDate = () => {
  const now = new Date();
  return now.toISOString().split("T")[0];
};

// Helper to get date for N days ago
const getDateDaysAgo = (daysAgo: number) => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date.toISOString().split("T")[0];
};

// Get today's wellness entry for a user
export const getTodayEntry = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const today = getTodayDate();
    const entry = await ctx.db
      .query("wellnessEntries")
      .withIndex("by_user_date", (q) =>
        q.eq("userId", args.userId).eq("date", today)
      )
      .first();
    return entry;
  },
});

// Get wellness entries for the last 7 days
export const getWeeklyEntries = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const entries = [];
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    for (let i = 6; i >= 0; i--) {
      const date = getDateDaysAgo(i);
      const entry = await ctx.db
        .query("wellnessEntries")
        .withIndex("by_user_date", (q) =>
          q.eq("userId", args.userId).eq("date", date)
        )
        .first();

      const dayOfWeek = new Date(date).getDay();
      entries.push({
        day: dayNames[dayOfWeek],
        date,
        water: entry?.waterIntake ?? 0,
        sleep: entry?.sleepHours ?? 0,
        veggies: entry?.veggiesFruits ?? 0,
      });
    }

    return entries;
  },
});

// Get wellness entries for a configurable number of days
export const getEntriesByDays = query({
  args: { userId: v.string(), days: v.number() },
  handler: async (ctx, args) => {
    const entries = [];
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    for (let i = args.days - 1; i >= 0; i--) {
      const date = getDateDaysAgo(i);
      const entry = await ctx.db
        .query("wellnessEntries")
        .withIndex("by_user_date", (q) =>
          q.eq("userId", args.userId).eq("date", date)
        )
        .first();

      const dateObj = new Date(date);
      const dayOfWeek = dateObj.getDay();
      const dayOfMonth = dateObj.getDate();
      const month = dateObj.getMonth();

      // For longer ranges, show date format like "Dec 5"
      const label = args.days <= 7
        ? dayNames[dayOfWeek]
        : `${monthNames[month]} ${dayOfMonth}`;

      entries.push({
        day: label,
        date,
        water: entry?.waterIntake ?? 0,
        sleep: entry?.sleepHours ?? 0,
        veggies: entry?.veggiesFruits ?? 0,
      });
    }

    return entries;
  },
});

// Create or update today's wellness entry
export const upsertTodayEntry = mutation({
  args: {
    userId: v.string(),
    waterIntake: v.optional(v.number()),
    waterGoal: v.optional(v.number()),
    sleepHours: v.optional(v.number()),
    sleepGoal: v.optional(v.number()),
    veggiesFruits: v.optional(v.number()),
    veggiesGoal: v.optional(v.number()),
    veggiesList: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const today = getTodayDate();
    const existing = await ctx.db
      .query("wellnessEntries")
      .withIndex("by_user_date", (q) =>
        q.eq("userId", args.userId).eq("date", today)
      )
      .first();

    if (existing) {
      // Update existing entry
      await ctx.db.patch(existing._id, {
        ...(args.waterIntake !== undefined && { waterIntake: args.waterIntake }),
        ...(args.waterGoal !== undefined && { waterGoal: args.waterGoal }),
        ...(args.sleepHours !== undefined && { sleepHours: args.sleepHours }),
        ...(args.sleepGoal !== undefined && { sleepGoal: args.sleepGoal }),
        ...(args.veggiesFruits !== undefined && { veggiesFruits: args.veggiesFruits }),
        ...(args.veggiesGoal !== undefined && { veggiesGoal: args.veggiesGoal }),
        ...(args.veggiesList !== undefined && { veggiesList: args.veggiesList }),
      });
      return existing._id;
    } else {
      // Create new entry with defaults
      const newEntry = await ctx.db.insert("wellnessEntries", {
        userId: args.userId,
        date: today,
        waterIntake: args.waterIntake ?? 0,
        waterGoal: args.waterGoal ?? 8,
        sleepHours: args.sleepHours ?? 0,
        sleepGoal: args.sleepGoal ?? 8,
        veggiesFruits: args.veggiesFruits ?? 0,
        veggiesGoal: args.veggiesGoal ?? 5,
        veggiesList: args.veggiesList ?? [],
      });
      return newEntry;
    }
  },
});

// Increment water intake
export const incrementWater = mutation({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const today = getTodayDate();
    const existing = await ctx.db
      .query("wellnessEntries")
      .withIndex("by_user_date", (q) =>
        q.eq("userId", args.userId).eq("date", today)
      )
      .first();

    if (existing) {
      const newValue = existing.waterIntake < existing.waterGoal
        ? existing.waterIntake + 1
        : 0;
      await ctx.db.patch(existing._id, { waterIntake: newValue });
      return newValue;
    } else {
      // Create new entry with 1 water
      await ctx.db.insert("wellnessEntries", {
        userId: args.userId,
        date: today,
        waterIntake: 1,
        waterGoal: 8,
        sleepHours: 0,
        sleepGoal: 8,
        veggiesFruits: 0,
        veggiesGoal: 5,
        veggiesList: [],
      });
      return 1;
    }
  },
});

// Increment sleep hours
export const incrementSleep = mutation({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const today = getTodayDate();
    const existing = await ctx.db
      .query("wellnessEntries")
      .withIndex("by_user_date", (q) =>
        q.eq("userId", args.userId).eq("date", today)
      )
      .first();

    if (existing) {
      const newValue = existing.sleepHours < existing.sleepGoal
        ? existing.sleepHours + 1
        : 0;
      await ctx.db.patch(existing._id, { sleepHours: newValue });
      return newValue;
    } else {
      await ctx.db.insert("wellnessEntries", {
        userId: args.userId,
        date: today,
        waterIntake: 0,
        waterGoal: 8,
        sleepHours: 1,
        sleepGoal: 8,
        veggiesFruits: 0,
        veggiesGoal: 5,
        veggiesList: [],
      });
      return 1;
    }
  },
});

// Add veggie/fruit entry
export const addVeggieEntry = mutation({
  args: {
    userId: v.string(),
    veggieNote: v.string(),
  },
  handler: async (ctx, args) => {
    const today = getTodayDate();
    const existing = await ctx.db
      .query("wellnessEntries")
      .withIndex("by_user_date", (q) =>
        q.eq("userId", args.userId).eq("date", today)
      )
      .first();

    if (existing) {
      const newList = [...existing.veggiesList, args.veggieNote];
      const newCount = existing.veggiesFruits < existing.veggiesGoal
        ? existing.veggiesFruits + 1
        : existing.veggiesFruits;
      await ctx.db.patch(existing._id, {
        veggiesList: newList,
        veggiesFruits: newCount,
      });
      return { count: newCount, list: newList };
    } else {
      await ctx.db.insert("wellnessEntries", {
        userId: args.userId,
        date: today,
        waterIntake: 0,
        waterGoal: 8,
        sleepHours: 0,
        sleepGoal: 8,
        veggiesFruits: 1,
        veggiesGoal: 5,
        veggiesList: [args.veggieNote],
      });
      return { count: 1, list: [args.veggieNote] };
    }
  },
});

// Update a specific goal
export const updateGoal = mutation({
  args: {
    userId: v.string(),
    goalType: v.union(v.literal("water"), v.literal("sleep"), v.literal("veggies")),
    goalValue: v.number(),
  },
  handler: async (ctx, args) => {
    const today = getTodayDate();
    const existing = await ctx.db
      .query("wellnessEntries")
      .withIndex("by_user_date", (q) =>
        q.eq("userId", args.userId).eq("date", today)
      )
      .first();

    const goalField =
      args.goalType === "water" ? "waterGoal" :
      args.goalType === "sleep" ? "sleepGoal" : "veggiesGoal";

    if (existing) {
      await ctx.db.patch(existing._id, { [goalField]: args.goalValue });
    } else {
      await ctx.db.insert("wellnessEntries", {
        userId: args.userId,
        date: today,
        waterIntake: 0,
        waterGoal: args.goalType === "water" ? args.goalValue : 8,
        sleepHours: 0,
        sleepGoal: args.goalType === "sleep" ? args.goalValue : 8,
        veggiesFruits: 0,
        veggiesGoal: args.goalType === "veggies" ? args.goalValue : 5,
        veggiesList: [],
      });
    }
  },
});

// Edit a veggie entry at a specific index
export const editVeggieEntry = mutation({
  args: {
    userId: v.string(),
    index: v.number(),
    newValue: v.string(),
  },
  handler: async (ctx, args) => {
    const today = getTodayDate();
    const existing = await ctx.db
      .query("wellnessEntries")
      .withIndex("by_user_date", (q) =>
        q.eq("userId", args.userId).eq("date", today)
      )
      .first();

    if (existing && args.index >= 0 && args.index < existing.veggiesList.length) {
      const newList = [...existing.veggiesList];
      newList[args.index] = args.newValue;
      await ctx.db.patch(existing._id, { veggiesList: newList });
      return newList;
    }
    return existing?.veggiesList ?? [];
  },
});

// Delete a veggie entry at a specific index
export const deleteVeggieEntry = mutation({
  args: {
    userId: v.string(),
    index: v.number(),
  },
  handler: async (ctx, args) => {
    const today = getTodayDate();
    const existing = await ctx.db
      .query("wellnessEntries")
      .withIndex("by_user_date", (q) =>
        q.eq("userId", args.userId).eq("date", today)
      )
      .first();

    if (existing && args.index >= 0 && args.index < existing.veggiesList.length) {
      const newList = existing.veggiesList.filter((_, i) => i !== args.index);
      const newCount = Math.max(0, existing.veggiesFruits - 1);
      await ctx.db.patch(existing._id, {
        veggiesList: newList,
        veggiesFruits: newCount,
      });
      return { list: newList, count: newCount };
    }
    return { list: existing?.veggiesList ?? [], count: existing?.veggiesFruits ?? 0 };
  },
});

// Set specific values (for direct editing)
export const setWaterIntake = mutation({
  args: {
    userId: v.string(),
    value: v.number(),
  },
  handler: async (ctx, args) => {
    const today = getTodayDate();
    const existing = await ctx.db
      .query("wellnessEntries")
      .withIndex("by_user_date", (q) =>
        q.eq("userId", args.userId).eq("date", today)
      )
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, { waterIntake: args.value });
    } else {
      await ctx.db.insert("wellnessEntries", {
        userId: args.userId,
        date: today,
        waterIntake: args.value,
        waterGoal: 8,
        sleepHours: 0,
        sleepGoal: 8,
        veggiesFruits: 0,
        veggiesGoal: 5,
        veggiesList: [],
      });
    }
  },
});

export const setSleepHours = mutation({
  args: {
    userId: v.string(),
    value: v.number(),
  },
  handler: async (ctx, args) => {
    const today = getTodayDate();
    const existing = await ctx.db
      .query("wellnessEntries")
      .withIndex("by_user_date", (q) =>
        q.eq("userId", args.userId).eq("date", today)
      )
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, { sleepHours: args.value });
    } else {
      await ctx.db.insert("wellnessEntries", {
        userId: args.userId,
        date: today,
        waterIntake: 0,
        waterGoal: 8,
        sleepHours: args.value,
        sleepGoal: 8,
        veggiesFruits: 0,
        veggiesGoal: 5,
        veggiesList: [],
      });
    }
  },
});
