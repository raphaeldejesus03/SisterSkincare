// utils/skinAnalysis/config.ts

export const SKIN_ANALYSIS_CONFIG = {
  roboflow: {
    // API endpoint from Roboflow Universe
    baseUrl: 'https://serverless.roboflow.com',

    // Model details
    modelId: 'acne-detection-yags7',
    modelVersion: '12',

    // API key (the public one from the model page)
    // In production, move this to environment variables!
    apiKey: 'h69SIJpbrBPE6IkKJsUC',

    // Detection settings
    confidenceThreshold: 0.15,  // 15% minimum confidence - lower to catch more
    overlapThreshold: 0.5,
  },
  
  huggingFace: {
    baseUrl: 'https://api-inference.huggingface.co/models',
    apiToken: '', // Add your HF token here when ready
    acneSeverityModel: 'imfarzanansari/skintelligent-acne',
    skinTypeModel: 'anismizi/skin-type-classifier',
  },
  
  // Image settings
  image: {
    maxWidth: 640,
    maxHeight: 640,
    quality: 0.8,
  },
};

// Classes detected by skin analysis models
export const SKIN_CLASSES: Record<string, { label: string; color: string; description: string }> = {
  // Acne types
  blackheads: {
    label: 'Blackheads',
    color: '#4A4A4A',
    description: 'Open comedones - clogged pores exposed to air',
  },
  whiteheads: {
    label: 'Whiteheads',
    color: '#E8E8E8',
    description: 'Closed comedones - clogged pores under skin',
  },
  papules: {
    label: 'Papules',
    color: '#FF6B6B',
    description: 'Small red bumps - inflamed clogged pores',
  },
  pustules: {
    label: 'Pustules',
    color: '#FFD93D',
    description: 'Pimples with pus - infected papules',
  },
  nodules: {
    label: 'Nodules',
    color: '#C92A2A',
    description: 'Large, painful lumps deep under skin',
  },
  acne: {
    label: 'Acne',
    color: '#FF6B6B',
    description: 'General acne detection',
  },
  pimple: {
    label: 'Pimple',
    color: '#FF6B6B',
    description: 'Inflamed spot on skin',
  },
  // Dark spots and pigmentation
  'dark spot': {
    label: 'Dark Spots',
    color: '#8B4513',
    description: 'Post-inflammatory hyperpigmentation',
  },
  'dark-spot': {
    label: 'Dark Spots',
    color: '#8B4513',
    description: 'Post-inflammatory hyperpigmentation',
  },
  darkspot: {
    label: 'Dark Spots',
    color: '#8B4513',
    description: 'Post-inflammatory hyperpigmentation',
  },
  pigmentation: {
    label: 'Pigmentation',
    color: '#A0522D',
    description: 'Uneven skin tone or discoloration',
  },
  freckle: {
    label: 'Freckles',
    color: '#CD853F',
    description: 'Small brown spots on skin',
  },
  freckles: {
    label: 'Freckles',
    color: '#CD853F',
    description: 'Small brown spots on skin',
  },
  // Aging signs
  wrinkle: {
    label: 'Wrinkles',
    color: '#9E9E9E',
    description: 'Fine lines and creases in skin',
  },
  wrinkles: {
    label: 'Wrinkles',
    color: '#9E9E9E',
    description: 'Fine lines and creases in skin',
  },
  // Pores and texture
  pores: {
    label: 'Enlarged Pores',
    color: '#607D8B',
    description: 'Visible pores on skin surface',
  },
  'enlarged-pores': {
    label: 'Enlarged Pores',
    color: '#607D8B',
    description: 'Visible pores on skin surface',
  },
  // Skin conditions
  'dry-skin': {
    label: 'Dry Skin',
    color: '#BCAAA4',
    description: 'Flaky or rough skin patches',
  },
  'oily-skin': {
    label: 'Oily Skin',
    color: '#FFF59D',
    description: 'Excess sebum production',
  },
  eyebags: {
    label: 'Eye Bags',
    color: '#7E57C2',
    description: 'Puffiness or dark circles under eyes',
  },
  'dark-circles': {
    label: 'Dark Circles',
    color: '#5C6BC0',
    description: 'Darkened skin under eyes',
  },
  redness: {
    label: 'Redness',
    color: '#EF5350',
    description: 'Inflamed or irritated skin',
  },
};

// Severity levels for acne (used when HuggingFace is available)
export const ACNE_SEVERITY_LEVELS = {
  '-1': {
    label: 'Clear Skin',
    color: '#4CAF50',
    description: 'No visible acne',
    recommendations: ['Maintain current routine', 'Stay hydrated'],
  },
  '0': {
    label: 'Occasional Spots',
    color: '#8BC34A',
    description: 'Very few spots, mostly clear',
    recommendations: ['Gentle cleanser twice daily', 'Non-comedogenic moisturizer'],
  },
  '1': {
    label: 'Mild Acne',
    color: '#CDDC39',
    description: 'Some blackheads and whiteheads',
    recommendations: ['Salicylic acid cleanser', 'Oil-free products'],
  },
  '2': {
    label: 'Moderate Acne',
    color: '#FF9800',
    description: 'Papules and pustules present',
    recommendations: ['Benzoyl peroxide treatment', 'Consider retinoid'],
  },
  '3': {
    label: 'Severe Acne',
    color: '#F44336',
    description: 'Many inflamed lesions',
    recommendations: ['Consult dermatologist', 'Prescription treatment may help'],
  },
  '4': {
    label: 'Very Severe Acne',
    color: '#9C27B0',
    description: 'Nodules and cysts present',
    recommendations: ['See dermatologist urgently', 'Professional treatment needed'],
  },
};

// Skin types (for future HuggingFace integration)
export const SKIN_TYPES = {
  dry: {
    label: 'Dry Skin',
    description: 'Skin lacks moisture and may feel tight',
    recommendations: ['Rich, creamy moisturizers', 'Avoid harsh cleansers', 'Hydrating serums'],
  },
  oily: {
    label: 'Oily Skin',
    description: 'Excess sebum production, shiny appearance',
    recommendations: ['Gel-based moisturizers', 'Clay masks weekly', 'Niacinamide products'],
  },
  combination: {
    label: 'Combination Skin',
    description: 'Oily T-zone with dry cheeks',
    recommendations: ['Zone-specific products', 'Balanced moisturizer', 'Gentle exfoliation'],
  },
  normal: {
    label: 'Normal Skin',
    description: 'Well-balanced, not too oily or dry',
    recommendations: ['Maintain routine', 'SPF daily', 'Antioxidant serums'],
  },
};

/**
 * Get severity level based on detection count
 * Used when HuggingFace classification is not available
 */
export function getSeverityFromCount(count: number): {
  level: number;
  label: string;
  color: string;
} {
  if (count === 0) {
    return { level: 0, label: 'Clear', color: '#4CAF50' };
  } else {
    return { level: 1, label: 'Acne', color: '#FF6B6B' };
  }
}
