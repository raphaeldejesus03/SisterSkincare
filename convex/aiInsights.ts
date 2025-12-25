// File: convex/aiInsights.ts
// Convex Action for OpenAI-powered skin insights
// Uses skin profile + wellness data + weather for personalized recommendations

"use node";

import { action } from "./_generated/server";
import { v } from "convex/values";
import OpenAI from "openai";

// Helper to get OpenAI client (initialized inside handlers to avoid module-level issues)
function getOpenAIClient() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY environment variable is not set");
  }
  return new OpenAI({ apiKey });
}

// Generate personalized AI skin insights
export const generateSkinInsights = action({
  args: {
    skinProfile: v.object({
      baumannType: v.optional(v.string()),
      fitzpatrickType: v.optional(v.number()),
      skinConcerns: v.array(v.string()),
      primaryGoals: v.array(v.string()),
      productSensitivity: v.string(),
      diagnosedConditions: v.array(v.string()),
      age: v.number(),
      location: v.string(),
    }),
    wellness: v.object({
      waterIntake: v.number(),
      waterGoal: v.number(),
      sleepHours: v.number(),
      sleepGoal: v.number(),
      veggiesFruits: v.number(),
      veggiesGoal: v.number(),
    }),
    weather: v.object({
      temperature: v.number(),
      humidity: v.number(),
      uvIndex: v.number(),
      condition: v.string(),
    }),
  },
  handler: async (ctx, args) => {
    const { skinProfile, wellness, weather } = args;

    // Calculate wellness percentages
    const waterPercent = Math.round((wellness.waterIntake / wellness.waterGoal) * 100);
    const sleepPercent = Math.round((wellness.sleepHours / wellness.sleepGoal) * 100);
    const veggiesPercent = Math.round((wellness.veggiesFruits / wellness.veggiesGoal) * 100);

    // Build the prompt
    const prompt = `You are a friendly, knowledgeable skincare advisor. Based on the following user data, provide personalized skincare insights and recommendations.

USER SKIN PROFILE:
- Baumann Skin Type: ${skinProfile.baumannType || 'Unknown'} (O=Oily, D=Dry, S=Sensitive, R=Resistant, P=Pigmented, N=Non-pigmented, W=Wrinkle-prone, T=Tight)
- Fitzpatrick Type: ${skinProfile.fitzpatrickType || 'Unknown'} (1-6 scale, sun sensitivity)
- Age: ${skinProfile.age}
- Location: ${skinProfile.location}
- Skin Concerns: ${skinProfile.skinConcerns.join(', ') || 'None specified'}
- Primary Goals: ${skinProfile.primaryGoals.join(', ') || 'None specified'}
- Product Sensitivity: ${skinProfile.productSensitivity}
- Diagnosed Conditions: ${skinProfile.diagnosedConditions.join(', ') || 'None'}

TODAY'S WELLNESS:
- Water Intake: ${wellness.waterIntake}/${wellness.waterGoal} glasses (${waterPercent}%)
- Sleep: ${wellness.sleepHours}/${wellness.sleepGoal} hours (${sleepPercent}%)
- Fruits & Veggies: ${wellness.veggiesFruits}/${wellness.veggiesGoal} servings (${veggiesPercent}%)

CURRENT WEATHER:
- Temperature: ${weather.temperature}°C
- Humidity: ${weather.humidity}%
- UV Index: ${weather.uvIndex}
- Condition: ${weather.condition}

Please provide:
1. A brief daily skin summary (2-3 sentences) based on their wellness and weather
2. One personalized tip based on their Baumann skin type
3. One weather-specific recommendation
4. A prediction for tomorrow's skin if they maintain their current habits

Keep responses concise, friendly, and actionable. Use simple language. Do not use markdown formatting.`;

    try {
      const openai = getOpenAIClient();
      const response = await openai.chat.completions.create({
        model: "gpt-5-mini",
        messages: [
          {
            role: "system",
            content: "You are a friendly skincare advisor for the Sister Skincare app. Keep responses concise, warm, and actionable. Avoid medical advice - focus on general wellness and skincare tips.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        max_tokens: 500,
        temperature: 0.7,
      });

      const content = response.choices[0]?.message?.content || "";

      // Parse the response into sections
      const sections = parseAIResponse(content);

      return {
        success: true,
        insights: sections,
        rawResponse: content,
        generatedAt: new Date().toISOString(),
      };
    } catch (error: any) {
      console.error("OpenAI API error:", error);
      return {
        success: false,
        error: error.message || "Failed to generate insights",
        insights: null,
        generatedAt: new Date().toISOString(),
      };
    }
  },
});

// Parse AI response into structured sections
function parseAIResponse(content: string): {
  dailySummary: string;
  skinTypeTip: string;
  weatherTip: string;
  tomorrowPrediction: string;
} {
  // Default fallback values
  const defaults = {
    dailySummary: "Your skin is doing well today! Keep up with your wellness routine.",
    skinTypeTip: "Remember to stay consistent with your skincare routine.",
    weatherTip: "Adjust your skincare based on today's weather conditions.",
    tomorrowPrediction: "Continue your healthy habits for great skin tomorrow!",
  };

  try {
    // Try to extract numbered sections
    const lines = content.split('\n').filter(line => line.trim());

    let dailySummary = "";
    let skinTypeTip = "";
    let weatherTip = "";
    let tomorrowPrediction = "";

    let currentSection = 0;

    for (const line of lines) {
      const trimmedLine = line.trim();

      // Check for numbered sections
      if (trimmedLine.match(/^1[\.\):]/) || trimmedLine.toLowerCase().includes('daily') || trimmedLine.toLowerCase().includes('summary')) {
        currentSection = 1;
        dailySummary = trimmedLine.replace(/^1[\.\):]\s*/, '').replace(/daily skin summary:?/i, '').trim();
      } else if (trimmedLine.match(/^2[\.\):]/) || trimmedLine.toLowerCase().includes('baumann') || trimmedLine.toLowerCase().includes('skin type tip')) {
        currentSection = 2;
        skinTypeTip = trimmedLine.replace(/^2[\.\):]\s*/, '').replace(/personalized tip:?/i, '').trim();
      } else if (trimmedLine.match(/^3[\.\):]/) || trimmedLine.toLowerCase().includes('weather')) {
        currentSection = 3;
        weatherTip = trimmedLine.replace(/^3[\.\):]\s*/, '').replace(/weather.* recommendation:?/i, '').trim();
      } else if (trimmedLine.match(/^4[\.\):]/) || trimmedLine.toLowerCase().includes('prediction') || trimmedLine.toLowerCase().includes('tomorrow')) {
        currentSection = 4;
        tomorrowPrediction = trimmedLine.replace(/^4[\.\):]\s*/, '').replace(/prediction:?/i, '').trim();
      } else if (currentSection > 0 && trimmedLine.length > 0) {
        // Continue adding to current section
        switch (currentSection) {
          case 1: dailySummary += " " + trimmedLine; break;
          case 2: skinTypeTip += " " + trimmedLine; break;
          case 3: weatherTip += " " + trimmedLine; break;
          case 4: tomorrowPrediction += " " + trimmedLine; break;
        }
      }
    }

    return {
      dailySummary: dailySummary.trim() || defaults.dailySummary,
      skinTypeTip: skinTypeTip.trim() || defaults.skinTypeTip,
      weatherTip: weatherTip.trim() || defaults.weatherTip,
      tomorrowPrediction: tomorrowPrediction.trim() || defaults.tomorrowPrediction,
    };
  } catch {
    return defaults;
  }
}

// Generate a quick daily tip (lighter weight, for frequent use)
export const generateQuickTip = action({
  args: {
    baumannType: v.optional(v.string()),
    currentConcern: v.optional(v.string()),
    weather: v.object({
      uvIndex: v.number(),
      humidity: v.number(),
    }),
  },
  handler: async (ctx, args) => {
    const { baumannType, currentConcern, weather } = args;

    const prompt = `Give one brief, actionable skincare tip (max 2 sentences) for someone with ${baumannType || 'combination'} skin type${currentConcern ? ` dealing with ${currentConcern}` : ''}. Current UV index is ${weather.uvIndex} and humidity is ${weather.humidity}%.`;

    try {
      const openai = getOpenAIClient();
      const response = await openai.chat.completions.create({
        model: "gpt-5-mini",
        messages: [
          {
            role: "system",
            content: "You are a friendly skincare advisor. Give one brief, actionable tip. No markdown.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        max_tokens: 100,
        temperature: 0.8,
      });

      return {
        success: true,
        tip: response.choices[0]?.message?.content || "Stay hydrated and protect your skin from the sun!",
      };
    } catch (error: any) {
      return {
        success: false,
        tip: "Stay hydrated and protect your skin from the sun!",
        error: error.message,
      };
    }
  },
});
