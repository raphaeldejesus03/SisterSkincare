// File: app/(tabs)/products.tsx
import { useUser } from '@clerk/clerk-expo';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from 'convex/react';
import * as Linking from 'expo-linking';
import * as Location from 'expo-location';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { api } from '../../convex/_generated/api';
import ProductCard from '../../components/ProductCard';
import { colors } from '../../constants/theme';
import { useTheme } from '../../contexts/ThemeContext';

// Extended product database with skin type suitability
// Using real product images from Open Food Facts and brand CDNs
const ALL_PRODUCTS = [
  // Cleansers
  {
    id: 1,
    name: 'Foaming Facial Cleanser',
    brand: 'CeraVe',
    type: 'Cleanser',
    price: '$12.99',
    rating: 4.5,
    sustainable: true,
    image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=200&h=200&fit=crop',
    suitableFor: { oily: true, dry: true, sensitive: true, acne: true },
    concerns: ['Dehydration', 'Acne'],
  },
  {
    id: 2,
    name: 'Effaclar Purifying Cleanser',
    brand: 'La Roche-Posay',
    type: 'Cleanser',
    price: '$15.99',
    rating: 4.6,
    sustainable: true,
    image: 'https://images.unsplash.com/photo-1570194065650-d99fb4b38b15?w=200&h=200&fit=crop',
    suitableFor: { oily: true, dry: false, sensitive: false, acne: true },
    concerns: ['Acne', 'Oiliness', 'Large Pores'],
  },
  {
    id: 3,
    name: 'Gentle Skin Cleanser',
    brand: 'Cetaphil',
    type: 'Cleanser',
    price: '$11.99',
    rating: 4.4,
    sustainable: true,
    image: 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=200&h=200&fit=crop',
    suitableFor: { oily: false, dry: true, sensitive: true, acne: false },
    concerns: ['Dehydration', 'Dryness', 'Flaking'],
  },
  // Serums
  {
    id: 4,
    name: 'Niacinamide 10% + Zinc 1%',
    brand: 'The Ordinary',
    type: 'Serum',
    price: '$8.90',
    rating: 4.7,
    sustainable: true,
    image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=200&h=200&fit=crop',
    suitableFor: { oily: true, dry: true, sensitive: false, acne: true },
    concerns: ['Acne', 'Large Pores', 'Uneven Tone', 'Oiliness'],
  },
  {
    id: 5,
    name: 'Hyaluronic Acid 2% + B5',
    brand: 'The Ordinary',
    type: 'Serum',
    price: '$7.90',
    rating: 4.8,
    sustainable: true,
    image: 'https://images.unsplash.com/photo-1617897903246-719242758050?w=200&h=200&fit=crop',
    suitableFor: { oily: true, dry: true, sensitive: true, acne: true },
    concerns: ['Dehydration', 'Fine Lines', 'Wrinkles'],
  },
  {
    id: 6,
    name: 'C E Ferulic Serum',
    brand: 'SkinCeuticals',
    type: 'Serum',
    price: '$166.00',
    rating: 4.9,
    sustainable: true,
    image: 'https://images.unsplash.com/photo-1611930022073-b7a4ba5fcccd?w=200&h=200&fit=crop',
    suitableFor: { oily: true, dry: true, sensitive: false, acne: false },
    concerns: ['Dark Spots', 'Uneven Tone', 'Dullness', 'Fine Lines'],
  },
  {
    id: 7,
    name: 'Clinical 0.3% Retinol',
    brand: 'Paula\'s Choice',
    type: 'Serum',
    price: '$36.00',
    rating: 4.6,
    sustainable: true,
    image: 'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=200&h=200&fit=crop',
    suitableFor: { oily: true, dry: false, sensitive: false, acne: true },
    concerns: ['Fine Lines', 'Wrinkles', 'Acne', 'Dark Spots'],
  },
  // Moisturizers
  {
    id: 8,
    name: 'Hydro Boost Water Gel',
    brand: 'Neutrogena',
    type: 'Moisturizer',
    price: '$19.99',
    rating: 4.3,
    sustainable: false,
    image: 'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?w=200&h=200&fit=crop',
    suitableFor: { oily: true, dry: false, sensitive: true, acne: true },
    concerns: ['Dehydration', 'Oiliness'],
  },
  {
    id: 9,
    name: 'Ultra Repair Cream',
    brand: 'First Aid Beauty',
    type: 'Moisturizer',
    price: '$38.00',
    rating: 4.7,
    sustainable: true,
    image: 'https://images.unsplash.com/photo-1612817288484-6f916006741a?w=200&h=200&fit=crop',
    suitableFor: { oily: false, dry: true, sensitive: true, acne: false },
    concerns: ['Dehydration', 'Dryness', 'Flaking', 'Redness'],
  },
  {
    id: 10,
    name: 'PM Facial Moisturizing Lotion',
    brand: 'CeraVe',
    type: 'Moisturizer',
    price: '$16.99',
    rating: 4.5,
    sustainable: true,
    image: 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=200&h=200&fit=crop',
    suitableFor: { oily: true, dry: false, sensitive: true, acne: true },
    concerns: ['Acne', 'Oiliness'],
  },
  // Sunscreens
  {
    id: 11,
    name: 'Anthelios Mineral SPF 50',
    brand: 'La Roche-Posay',
    type: 'Sunscreen',
    price: '$35.99',
    rating: 4.8,
    sustainable: true,
    image: 'https://images.unsplash.com/photo-1556227702-d1e4e7b5c232?w=200&h=200&fit=crop',
    suitableFor: { oily: true, dry: true, sensitive: true, acne: true },
    concerns: ['Sun Protection', 'Dark Spots', 'Fine Lines'],
  },
  {
    id: 12,
    name: 'Unseen Sunscreen SPF 40',
    brand: 'Supergoop!',
    type: 'Sunscreen',
    price: '$34.00',
    rating: 4.7,
    sustainable: true,
    image: 'https://images.unsplash.com/photo-1594125311687-3b1b3eefa9f2?w=200&h=200&fit=crop',
    suitableFor: { oily: true, dry: false, sensitive: false, acne: true },
    concerns: ['Sun Protection', 'Oiliness'],
  },
  {
    id: 13,
    name: 'UV Clear SPF 46',
    brand: 'EltaMD',
    type: 'Sunscreen',
    price: '$41.00',
    rating: 4.9,
    sustainable: true,
    image: '',
    suitableFor: { oily: true, dry: true, sensitive: true, acne: false },
    concerns: ['Sun Protection', 'Uneven Tone', 'Redness'],
  },
  // Pimple Patches
  {
    id: 14,
    name: 'Mighty Patch Original',
    brand: 'Hero Cosmetics',
    type: 'Pimple Patches',
    price: '$12.99',
    rating: 4.8,
    sustainable: true,
    image: '',
    suitableFor: { oily: true, dry: true, sensitive: true, acne: true },
    concerns: ['Acne', 'Breakouts'],
  },
  {
    id: 15,
    name: 'Acne Pimple Master Patch',
    brand: 'COSRX',
    type: 'Pimple Patches',
    price: '$8.99',
    rating: 4.7,
    sustainable: true,
    image: '',
    suitableFor: { oily: true, dry: true, sensitive: true, acne: true },
    concerns: ['Acne', 'Breakouts'],
  },
  // Face Masks
  {
    id: 16,
    name: 'Watermelon Glow Mask',
    brand: 'Glow Recipe',
    type: 'Face Masks',
    price: '$45.00',
    rating: 4.6,
    sustainable: true,
    image: '',
    suitableFor: { oily: true, dry: true, sensitive: false, acne: false },
    concerns: ['Dullness', 'Dehydration', 'Uneven Tone'],
  },
  {
    id: 17,
    name: 'Honey Potion Mask',
    brand: 'Farmacy',
    type: 'Face Masks',
    price: '$56.00',
    rating: 4.8,
    sustainable: true,
    image: '',
    suitableFor: { oily: false, dry: true, sensitive: true, acne: false },
    concerns: ['Dehydration', 'Dryness', 'Dullness'],
  },
  {
    id: 18,
    name: 'Aztec Secret Clay Mask',
    brand: 'Aztec Secret',
    type: 'Face Masks',
    price: '$14.99',
    rating: 4.5,
    sustainable: true,
    image: '',
    suitableFor: { oily: true, dry: false, sensitive: false, acne: true },
    concerns: ['Acne', 'Oiliness', 'Large Pores'],
  },
  // Toner
  {
    id: 19,
    name: 'Glycolic Acid 7% Toning Solution',
    brand: 'The Ordinary',
    type: 'Toner',
    price: '$8.70',
    rating: 4.6,
    sustainable: true,
    image: '',
    suitableFor: { oily: true, dry: false, sensitive: false, acne: true },
    concerns: ['Uneven Tone', 'Large Pores', 'Dullness'],
  },
  {
    id: 20,
    name: 'Hydrating Toner',
    brand: 'Klairs',
    type: 'Toner',
    price: '$22.00',
    rating: 4.7,
    sustainable: true,
    image: '',
    suitableFor: { oily: true, dry: true, sensitive: true, acne: true },
    concerns: ['Dehydration', 'Redness', 'Sensitivity'],
  },
  // Eye Cream
  {
    id: 21,
    name: 'Caffeine Solution 5%',
    brand: 'The Ordinary',
    type: 'Eye Cream',
    price: '$7.20',
    rating: 4.4,
    sustainable: true,
    image: '',
    suitableFor: { oily: true, dry: true, sensitive: true, acne: true },
    concerns: ['Dark Circles', 'Puffiness'],
  },
  {
    id: 22,
    name: 'Retinol Eye Cream',
    brand: 'CeraVe',
    type: 'Eye Cream',
    price: '$16.99',
    rating: 4.5,
    sustainable: true,
    image: '',
    suitableFor: { oily: true, dry: true, sensitive: false, acne: false },
    concerns: ['Fine Lines', 'Wrinkles', 'Dark Circles'],
  },
  // Exfoliator
  {
    id: 23,
    name: 'BHA Liquid Exfoliant',
    brand: 'Paula\'s Choice',
    type: 'Exfoliator',
    price: '$32.00',
    rating: 4.9,
    sustainable: true,
    image: '',
    suitableFor: { oily: true, dry: false, sensitive: false, acne: true },
    concerns: ['Acne', 'Large Pores', 'Blackheads'],
  },
  {
    id: 24,
    name: 'AHA 30% + BHA 2% Peeling Solution',
    brand: 'The Ordinary',
    type: 'Exfoliator',
    price: '$7.90',
    rating: 4.7,
    sustainable: true,
    image: '',
    suitableFor: { oily: true, dry: false, sensitive: false, acne: true },
    concerns: ['Uneven Tone', 'Acne Scars', 'Dullness'],
  },
  // Beauty of Joseon
  {
    id: 25,
    name: 'Glow Serum (Propolis + Niacinamide)',
    brand: 'Beauty of Joseon',
    type: 'Serum',
    price: '$17.00',
    rating: 4.8,
    sustainable: true,
    image: '',
    suitableFor: { oily: true, dry: true, sensitive: true, acne: true },
    concerns: ['Dullness', 'Uneven Tone', 'Acne', 'Dehydration'],
  },
  {
    id: 26,
    name: 'Relief Sun SPF 50+ PA++++',
    brand: 'Beauty of Joseon',
    type: 'Sunscreen',
    price: '$16.00',
    rating: 4.9,
    sustainable: true,
    image: '',
    suitableFor: { oily: true, dry: true, sensitive: true, acne: true },
    concerns: ['Sun Protection', 'Dehydration'],
  },
  {
    id: 27,
    name: 'Dynasty Cream',
    brand: 'Beauty of Joseon',
    type: 'Moisturizer',
    price: '$19.00',
    rating: 4.7,
    sustainable: true,
    image: '',
    suitableFor: { oily: false, dry: true, sensitive: true, acne: false },
    concerns: ['Dehydration', 'Dryness', 'Fine Lines'],
  },
  {
    id: 28,
    name: 'Ginseng Cleansing Oil',
    brand: 'Beauty of Joseon',
    type: 'Cleanser',
    price: '$15.00',
    rating: 4.8,
    sustainable: true,
    image: '',
    suitableFor: { oily: true, dry: true, sensitive: true, acne: true },
    concerns: ['Makeup Removal', 'Blackheads', 'Large Pores'],
  },
  {
    id: 29,
    name: 'Glow Deep Serum (Rice + Alpha-Arbutin)',
    brand: 'Beauty of Joseon',
    type: 'Serum',
    price: '$17.00',
    rating: 4.7,
    sustainable: true,
    image: '',
    suitableFor: { oily: true, dry: true, sensitive: true, acne: false },
    concerns: ['Dark Spots', 'Uneven Tone', 'Dullness'],
  },
  // Kiehl's
  {
    id: 30,
    name: 'Ultra Facial Cream',
    brand: "Kiehl's",
    type: 'Moisturizer',
    price: '$35.00',
    rating: 4.7,
    sustainable: true,
    image: '',
    suitableFor: { oily: true, dry: true, sensitive: true, acne: false },
    concerns: ['Dehydration', 'Dryness'],
  },
  {
    id: 31,
    name: 'Midnight Recovery Concentrate',
    brand: "Kiehl's",
    type: 'Serum',
    price: '$52.00',
    rating: 4.8,
    sustainable: true,
    image: '',
    suitableFor: { oily: false, dry: true, sensitive: true, acne: false },
    concerns: ['Fine Lines', 'Dullness', 'Dehydration'],
  },
  {
    id: 32,
    name: 'Calendula Herbal-Extract Toner',
    brand: "Kiehl's",
    type: 'Toner',
    price: '$45.00',
    rating: 4.6,
    sustainable: true,
    image: '',
    suitableFor: { oily: true, dry: true, sensitive: true, acne: true },
    concerns: ['Redness', 'Sensitivity', 'Dehydration'],
  },
  {
    id: 33,
    name: 'Clearly Corrective Dark Spot Solution',
    brand: "Kiehl's",
    type: 'Serum',
    price: '$58.00',
    rating: 4.7,
    sustainable: true,
    image: '',
    suitableFor: { oily: true, dry: true, sensitive: false, acne: false },
    concerns: ['Dark Spots', 'Uneven Tone', 'Dullness'],
  },
  {
    id: 34,
    name: 'Rare Earth Deep Pore Cleansing Mask',
    brand: "Kiehl's",
    type: 'Face Masks',
    price: '$38.00',
    rating: 4.5,
    sustainable: true,
    image: '',
    suitableFor: { oily: true, dry: false, sensitive: false, acne: true },
    concerns: ['Large Pores', 'Oiliness', 'Blackheads'],
  },
  // More COSRX
  {
    id: 35,
    name: 'Advanced Snail 96 Mucin Essence',
    brand: 'COSRX',
    type: 'Serum',
    price: '$21.00',
    rating: 4.8,
    sustainable: true,
    image: '',
    suitableFor: { oily: true, dry: true, sensitive: true, acne: true },
    concerns: ['Dehydration', 'Fine Lines', 'Acne Scars'],
  },
  {
    id: 36,
    name: 'Low pH Good Morning Cleanser',
    brand: 'COSRX',
    type: 'Cleanser',
    price: '$12.00',
    rating: 4.6,
    sustainable: true,
    image: '',
    suitableFor: { oily: true, dry: true, sensitive: true, acne: true },
    concerns: ['Acne', 'Oiliness'],
  },
  {
    id: 37,
    name: 'BHA Blackhead Power Liquid',
    brand: 'COSRX',
    type: 'Exfoliator',
    price: '$25.00',
    rating: 4.7,
    sustainable: true,
    image: '',
    suitableFor: { oily: true, dry: false, sensitive: false, acne: true },
    concerns: ['Blackheads', 'Large Pores', 'Acne'],
  },
  {
    id: 38,
    name: 'All in One Snail Cream',
    brand: 'COSRX',
    type: 'Moisturizer',
    price: '$26.00',
    rating: 4.7,
    sustainable: true,
    image: '',
    suitableFor: { oily: true, dry: true, sensitive: true, acne: true },
    concerns: ['Dehydration', 'Acne Scars', 'Fine Lines'],
  },
];

const FILTER_OPTIONS = ['All', 'Cleanser', 'Serum', 'Moisturizer', 'Sunscreen', 'Pimple Patches', 'Face Masks', 'Toner', 'Eye Cream', 'Exfoliator'];

export default function Products() {
  const { user } = useUser();
  const userId = user?.id ?? '';
  const { colors: themeColors, isDarkMode } = useTheme();

  // Get skin profile from Convex
  const skinProfileData = useQuery(api.skinProfile.getSkinProfile, userId ? { userId } : 'skip');

  const [selectedFilter, setSelectedFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProducts, setSelectedProducts] = useState<number[]>([]);

  // Chat state
  const [showChat, setShowChat] = useState(false);
  const [chatMessages, setChatMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
  const [chatInput, setChatInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Determine skin type characteristics from Baumann type
  const skinCharacteristics = useMemo(() => {
    if (!skinProfileData?.baumannType) return null;
    const type = skinProfileData.baumannType;
    return {
      isOily: type.startsWith('O'),
      isDry: type.startsWith('D'),
      isSensitive: type.includes('S'),
      hasAcneConcern: skinProfileData.skinConcerns?.includes('Acne') || false,
    };
  }, [skinProfileData]);

  // Score and sort products based on skin profile match
  const scoredProducts = useMemo(() => {
    return ALL_PRODUCTS.map(product => {
      let score = 0;
      let matchReasons: string[] = [];

      if (skinCharacteristics) {
        // Score based on skin type match
        if (skinCharacteristics.isOily && product.suitableFor.oily) {
          score += 2;
          matchReasons.push('Good for oily skin');
        }
        if (skinCharacteristics.isDry && product.suitableFor.dry) {
          score += 2;
          matchReasons.push('Good for dry skin');
        }
        if (skinCharacteristics.isSensitive && product.suitableFor.sensitive) {
          score += 2;
          matchReasons.push('Gentle formula');
        }
        if (skinCharacteristics.hasAcneConcern && product.suitableFor.acne) {
          score += 1;
          matchReasons.push('Acne-friendly');
        }

        // Score based on concern match
        const userConcerns = skinProfileData?.skinConcerns || [];
        const matchingConcerns = product.concerns.filter(c => userConcerns.includes(c));
        score += matchingConcerns.length;
        if (matchingConcerns.length > 0) {
          matchReasons.push(`Targets: ${matchingConcerns.join(', ')}`);
        }

        // Penalize if not suitable for skin type
        if (skinCharacteristics.isOily && !product.suitableFor.oily) score -= 1;
        if (skinCharacteristics.isDry && !product.suitableFor.dry) score -= 1;
        if (skinCharacteristics.isSensitive && !product.suitableFor.sensitive) score -= 2;
      }

      return {
        ...product,
        score,
        matchReasons,
        isRecommended: score >= 2,
      };
    }).sort((a, b) => b.score - a.score);
  }, [skinCharacteristics, skinProfileData?.skinConcerns]);

  // Filter products based on search and category
  const filteredProducts = scoredProducts.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         product.brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         product.type.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = selectedFilter === 'All' || product.type === selectedFilter;
    return matchesSearch && matchesFilter;
  });

  const toggleProductSelection = (productId: number) => {
    setSelectedProducts(prev => 
      prev.includes(productId)
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
  };

  // Get personalization status message
  const getPersonalizationMessage = () => {
    if (!skinProfileData?.baumannType) {
      return 'Complete your skin assessment for personalized recommendations';
    }
    return `Personalized for your ${skinProfileData.baumannType} skin type`;
  };

  // Open maps to search for skin clinics nearby using device's current location
  const openSpaFinder = async () => {
    // Search for dermatology clinics, medical spas, and estheticians
    const query = encodeURIComponent('dermatology clinic medical spa facial esthetician');

    try {
      // Request location permission
      const { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== 'granted') {
        // Fallback to generic search if permission denied
        Alert.alert(
          'Location Permission',
          'Enable location access for better results, or we\'ll search nearby.',
          [{ text: 'OK' }]
        );
        const fallbackUrl = `https://www.google.com/maps/search/${query}`;
        Linking.openURL(fallbackUrl);
        return;
      }

      // Get current position
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const { latitude, longitude } = location.coords;

      // Open Google Maps directly for better business results
      const googleMapsUrl = `https://www.google.com/maps/search/skincare+clinic+near+me/@${latitude},${longitude},14z`;

      Linking.openURL(googleMapsUrl);
    } catch (error) {
      console.error('Error getting location:', error);
      // Fallback to generic search
      const fallbackUrl = `https://www.google.com/maps/search/skincare+clinic+near+me`;
      Linking.openURL(fallbackUrl);
    }
  };

  // Send message to AI chatbot
  const sendChatMessage = async () => {
    if (!chatInput.trim() || isLoading) return;

    const userMessage = chatInput.trim();
    setChatInput('');
    setChatMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      // Build context from skin profile and products
      const skinContext = skinProfileData?.baumannType
        ? `User's skin type: ${skinProfileData.baumannType}. Concerns: ${skinProfileData.skinConcerns?.join(', ') || 'None specified'}. Goals: ${skinProfileData.primaryGoals?.join(', ') || 'None specified'}.`
        : 'User has not completed skin assessment yet.';

      const topProducts = scoredProducts.slice(0, 5).map(p =>
        `${p.name} by ${p.brand} (${p.type}) - ${p.price}`
      ).join('; ');

      // Simple AI response based on context (in production, use actual AI API)
      const response = generateRecommendation(userMessage, skinContext, topProducts, skinProfileData);

      setChatMessages(prev => [...prev, { role: 'assistant', content: response }]);
    } catch (error) {
      setChatMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.'
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Generate AI-like recommendation based on user query and skin data
  const generateRecommendation = (
    query: string,
    skinContext: string,
    topProducts: string,
    profile: typeof skinProfileData
  ): string => {
    const queryLower = query.toLowerCase();

    // Check for specific product type queries
    if (queryLower.includes('cleanser')) {
      const cleanser = scoredProducts.find(p => p.type === 'Cleanser' && p.isRecommended);
      if (cleanser) {
        return `Based on your skin profile, I recommend the ${cleanser.name} by ${cleanser.brand} (${cleanser.price}). ${cleanser.matchReasons.join('. ')}. This cleanser would be perfect for your daily routine!`;
      }
    }

    if (queryLower.includes('serum')) {
      const serum = scoredProducts.find(p => p.type === 'Serum' && p.isRecommended);
      if (serum) {
        return `For serums, I'd suggest the ${serum.name} by ${serum.brand} (${serum.price}). ${serum.matchReasons.join('. ')}. Apply after cleansing and before moisturizer.`;
      }
    }

    if (queryLower.includes('moisturizer') || queryLower.includes('moisturiz')) {
      const moisturizer = scoredProducts.find(p => p.type === 'Moisturizer' && p.isRecommended);
      if (moisturizer) {
        return `I recommend the ${moisturizer.name} by ${moisturizer.brand} (${moisturizer.price}) for your skin type. ${moisturizer.matchReasons.join('. ')}.`;
      }
    }

    if (queryLower.includes('sunscreen') || queryLower.includes('spf')) {
      const sunscreen = scoredProducts.find(p => p.type === 'Sunscreen' && p.isRecommended);
      if (sunscreen) {
        return `Sun protection is essential! Try the ${sunscreen.name} by ${sunscreen.brand} (${sunscreen.price}). ${sunscreen.matchReasons.join('. ')}. Apply every morning as the last step of your routine.`;
      }
    }

    if (queryLower.includes('acne') || queryLower.includes('breakout') || queryLower.includes('pimple')) {
      const acneProducts = scoredProducts.filter(p => p.suitableFor.acne && p.isRecommended).slice(0, 2);
      if (acneProducts.length > 0) {
        return `For acne concerns, I recommend: ${acneProducts.map(p => `${p.name} by ${p.brand}`).join(' and ')}. Look for ingredients like niacinamide, salicylic acid, and benzoyl peroxide. Keep your routine simple and consistent!`;
      }
    }

    if (queryLower.includes('dry') || queryLower.includes('hydrat')) {
      const hydrating = scoredProducts.filter(p => p.suitableFor.dry && p.isRecommended).slice(0, 2);
      if (hydrating.length > 0) {
        return `For hydration, try: ${hydrating.map(p => `${p.name} by ${p.brand}`).join(' and ')}. Hyaluronic acid and ceramides are your best friends for dry skin!`;
      }
    }

    if (queryLower.includes('routine') || queryLower.includes('regimen')) {
      return `Based on your ${profile?.baumannType || 'skin'} profile, here's a basic routine:\n\n☀️ Morning: Cleanser → Serum → Moisturizer → Sunscreen\n🌙 Evening: Cleanser → Treatment → Moisturizer\n\nWant me to recommend specific products for any of these steps?`;
    }

    // Default response with top recommendations
    const top3 = scoredProducts.filter(p => p.isRecommended).slice(0, 3);
    if (top3.length > 0 && profile?.baumannType) {
      return `Based on your ${profile.baumannType} skin type, here are my top picks:\n\n${top3.map((p, i) => `${i + 1}. ${p.name} by ${p.brand} - ${p.price}`).join('\n')}\n\nWould you like details about any specific product or category?`;
    }

    return `I'm here to help with skincare recommendations! You can ask me about:\n\n• Specific products (cleansers, serums, moisturizers, sunscreen)\n• Skin concerns (acne, dryness, aging)\n• Building a routine\n\nWhat would you like to know?`;
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: themeColors.primary }]} contentContainerStyle={styles.content}>
      {/* Logo */}
      <Image
        source={require('../../assets/images/Sister-Skincare-Logo-1.png')}
        style={[styles.logo, isDarkMode && { tintColor: '#FFFFFF' }]}
        resizeMode="contain"
      />

      {/* Personalization Banner */}
      <View style={[styles.personalizationBanner, skinProfileData?.baumannType ? styles.personalizationActive : styles.personalizationInactive]}>
        <Ionicons
          name={skinProfileData?.baumannType ? "sparkles" : "information-circle"}
          size={18}
          color={skinProfileData?.baumannType ? colors.accent2 : themeColors.gray}
        />
        <Text style={[styles.personalizationText, { color: themeColors.gray }, skinProfileData?.baumannType && [styles.personalizationTextActive, { color: themeColors.secondary }]]}>
          {getPersonalizationMessage()}
        </Text>
      </View>

      {/* Action Buttons Row */}
      <View style={styles.actionButtonsRow}>
        {/* AI Chat Button */}
        <TouchableOpacity style={styles.chatButton} onPress={() => setShowChat(true)}>
          <Ionicons name="chatbubble-ellipses" size={20} color={colors.primary} />
          <Text style={styles.chatButtonText}>Ask AI</Text>
        </TouchableOpacity>

        {/* Spa Finder Button */}
        <TouchableOpacity style={styles.spaButton} onPress={openSpaFinder}>
          <Ionicons name="location" size={20} color={colors.secondary} />
          <Text style={styles.spaButtonText}>Find Clinics Near You</Text>
        </TouchableOpacity>
      </View>

      {/* Selected Count Badge */}
      {selectedProducts.length > 0 && (
        <View style={styles.selectedBadge}>
          <Ionicons name="cart" size={18} color={colors.accent2} />
          <Text style={[styles.selectedBadgeText, { color: themeColors.secondary }]}>
            {selectedProducts.length} selected
          </Text>
        </View>
      )}

      {/* Search Bar */}
      <View style={[styles.searchContainer, { backgroundColor: themeColors.card }]}>
        <Ionicons name="search" size={20} color={themeColors.gray} style={styles.searchIcon} />
        <TextInput
          style={[styles.searchInput, { color: themeColors.secondary }]}
          placeholder="Search products..."
          placeholderTextColor={themeColors.gray}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={20} color={themeColors.gray} />
          </TouchableOpacity>
        )}
      </View>

      {/* Filters */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.filterScrollView}
        contentContainerStyle={styles.filterContainer}
      >
        {FILTER_OPTIONS.map((filter) => (
          <TouchableOpacity
            key={filter}
            style={[
              styles.filterButton,
              selectedFilter === filter && styles.filterButtonActive,
            ]}
            onPress={() => setSelectedFilter(filter)}
          >
            <Text style={[
              styles.filterText,
              { color: themeColors.secondary },
            ]}>
              {filter}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Products List */}
      <View style={styles.productsSection}>
        <View style={styles.sectionHeader}>
          <Ionicons name="sparkles" size={20} color={colors.accent1} />
          <Text style={[styles.sectionTitle, { color: themeColors.secondary }]}>
            {searchQuery
              ? `${filteredProducts.length} Result${filteredProducts.length !== 1 ? 's' : ''}`
              : skinProfileData?.baumannType
                ? 'Recommended For Your Skin'
                : 'Recommended For You'}
          </Text>
        </View>

        {filteredProducts.length > 0 ? (
          filteredProducts.map(product => (
            <View key={product.id}>
              <ProductCard
                product={product}
                isSelected={selectedProducts.includes(product.id)}
                onPress={() => toggleProductSelection(product.id)}
              />
              {/* Match Badge for recommended products */}
              {product.isRecommended && skinProfileData?.baumannType && (
                <View style={styles.matchBadge}>
                  <Ionicons name="checkmark-circle" size={14} color={colors.accent2} />
                  <Text style={[styles.matchBadgeText, { color: themeColors.secondary }]}>
                    {product.matchReasons.slice(0, 2).join(' • ')}
                  </Text>
                </View>
              )}
            </View>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="search-outline" size={48} color={themeColors.gray} />
            <Text style={[styles.emptyText, { color: themeColors.secondary }]}>No products found</Text>
            <Text style={[styles.emptySubtext, { color: themeColors.gray }]}>Try adjusting your search or filters</Text>
          </View>
        )}
      </View>

      {/* AI Chat Modal */}
      <Modal
        visible={showChat}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowChat(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalContainer}
        >
          <View style={[styles.chatModal, { backgroundColor: themeColors.primary }]}>
            {/* Chat Header */}
            <View style={styles.chatHeader}>
              <View style={styles.chatHeaderLeft}>
                <Ionicons name="sparkles" size={24} color={colors.accent1} />
                <Text style={[styles.chatTitle, { color: themeColors.secondary }]}>Skincare AI</Text>
              </View>
              <TouchableOpacity onPress={() => setShowChat(false)}>
                <Ionicons name="close" size={28} color={themeColors.secondary} />
              </TouchableOpacity>
            </View>

            {/* Chat Messages */}
            <ScrollView style={styles.chatMessages} contentContainerStyle={styles.chatMessagesContent}>
              {chatMessages.length === 0 && (
                <View style={styles.chatWelcome}>
                  <Ionicons name="chatbubble-ellipses-outline" size={48} color={themeColors.gray} />
                  <Text style={[styles.chatWelcomeTitle, { color: themeColors.secondary }]}>Hi! I'm your skincare assistant</Text>
                  <Text style={[styles.chatWelcomeText, { color: themeColors.gray }]}>
                    Ask me about product recommendations, skincare routines, or specific concerns.
                  </Text>
                </View>
              )}
              {chatMessages.map((msg, index) => (
                <View
                  key={index}
                  style={[
                    styles.chatBubble,
                    msg.role === 'user' ? styles.userBubble : [styles.assistantBubble, { backgroundColor: themeColors.secondary + '10' }]
                  ]}
                >
                  <Text style={[
                    styles.chatBubbleText,
                    { color: themeColors.secondary },
                    msg.role === 'user' && [styles.userBubbleText, { color: themeColors.primary }]
                  ]}>
                    {msg.content}
                  </Text>
                </View>
              ))}
              {isLoading && (
                <View style={[styles.chatBubble, styles.assistantBubble]}>
                  <ActivityIndicator size="small" color={colors.accent1} />
                </View>
              )}
            </ScrollView>

            {/* Chat Input */}
            <View style={[styles.chatInputContainer, { backgroundColor: themeColors.primary, borderTopColor: themeColors.lightGray }]}>
              <TextInput
                style={[styles.chatInput, { backgroundColor: themeColors.card, color: themeColors.secondary }]}
                placeholder="Ask about skincare..."
                placeholderTextColor={themeColors.gray}
                value={chatInput}
                onChangeText={setChatInput}
                onSubmitEditing={sendChatMessage}
                returnKeyType="send"
              />
              <TouchableOpacity
                style={[styles.sendButton, !chatInput.trim() && styles.sendButtonDisabled]}
                onPress={sendChatMessage}
                disabled={!chatInput.trim() || isLoading}
              >
                <Ionicons name="send" size={20} color={chatInput.trim() ? themeColors.primary : themeColors.gray} />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary,
  },
  content: {
    padding: 20,
    paddingTop: 60,
    paddingBottom: 40,
  },
  logo: {
    width: 200,
    height: 90,
    alignSelf: 'center',
    marginBottom: 16,
  },

  // Personalization Banner
  personalizationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  personalizationActive: {
    backgroundColor: colors.accent2 + '20',
    borderWidth: 1,
    borderColor: colors.accent2,
  },
  personalizationInactive: {
    backgroundColor: colors.secondary + '10',
  },
  personalizationText: {
    fontSize: 13,
    color: colors.gray,
    fontStyle: 'italic',
  },
  personalizationTextActive: {
    color: colors.secondary,
    fontWeight: '500',
  },

  // Selected Badge
  selectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.accent2 + '30',
    borderWidth: 2,
    borderColor: colors.accent2,
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginBottom: 16,
    alignSelf: 'center',
  },
  selectedBadgeText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.secondary,
  },

  // Search Bar
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 24,
    shadowColor: colors.secondary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: colors.secondary,
    fontWeight: '500',
  },

  // Filters
  filterScrollView: {
    marginBottom: 24,
    marginHorizontal: -20,
    paddingHorizontal: 20,
  },
  filterContainer: {
    flexDirection: 'row',
    gap: 10,
    paddingRight: 20,
  },
  filterButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: colors.secondary + '15',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  filterButtonActive: {
    backgroundColor: colors.accent1 + '30',
    borderColor: colors.accent1,
  },
  filterText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.secondary,
  },
  filterTextActive: {
    color: colors.secondary,
  },

  // Products Section
  productsSection: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.secondary,
  },

  // Empty State
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 12,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.secondary,
  },
  emptySubtext: {
    fontSize: 14,
    color: colors.gray,
    fontStyle: 'italic',
  },

  // Match Badge
  matchBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.accent2 + '15',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginTop: -8,
    marginBottom: 12,
    marginLeft: 12,
    marginRight: 12,
  },
  matchBadgeText: {
    fontSize: 11,
    color: colors.secondary,
    fontWeight: '500',
  },

  // Action Buttons Row
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  chatButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.secondary,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  chatButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.primary,
  },
  spaButton: {
    flex: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.secondary,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  spaButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.secondary,
  },

  // Chat Modal
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  chatModal: {
    backgroundColor: colors.primary,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '85%',
    paddingTop: 16,
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.lightGray,
  },
  chatHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  chatTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.secondary,
  },
  chatMessages: {
    flex: 1,
  },
  chatMessagesContent: {
    padding: 20,
    paddingBottom: 10,
  },
  chatWelcome: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 12,
  },
  chatWelcomeTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.secondary,
  },
  chatWelcomeText: {
    fontSize: 14,
    color: colors.gray,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 20,
  },
  chatBubble: {
    maxWidth: '80%',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    marginBottom: 12,
  },
  userBubble: {
    backgroundColor: colors.accent1,
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  assistantBubble: {
    backgroundColor: colors.secondary + '10',
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4,
  },
  chatBubbleText: {
    fontSize: 15,
    color: colors.secondary,
    lineHeight: 22,
  },
  userBubbleText: {
    color: colors.primary,
  },
  chatInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.lightGray,
    backgroundColor: colors.primary,
    gap: 12,
  },
  chatInput: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.secondary,
  },
  sendButton: {
    backgroundColor: colors.accent1,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: colors.lightGray,
  },
});