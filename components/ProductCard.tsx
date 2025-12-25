// File: components/ProductCard.tsx
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { styles } from '../constants/style';
import { colors } from '../constants/theme';

interface Product {
  id: number;
  name: string;
  brand: string;
  type: string;
  price: string;
  rating: number;
  sustainable: boolean;
  image: string;
}

interface ProductCardProps {
  product: Product;
  isSelected?: boolean;
  onPress?: () => void;
}

export default function ProductCard({ product, isSelected = false, onPress }: ProductCardProps) {
  return (
    <TouchableOpacity
      style={[
        styles.productCard,
        isSelected && localStyles.productCardSelected
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.productInfo}>
        <Text style={styles.productBrand}>{product.brand}</Text>
        <Text style={styles.productName}>{product.name}</Text>
        <View style={styles.productMeta}>
          <Text style={styles.productPrice}>{product.price}</Text>
          <View style={styles.productRating}>
            <Ionicons name="star" size={14} color={colors.accent3} />
            <Text style={styles.productRatingText}>{product.rating}</Text>
          </View>
          {product.sustainable && (
            <View style={styles.sustainableBadge}>
              <Ionicons name="leaf" size={12} color="white" />
              <Text style={styles.sustainableText}>Eco</Text>
            </View>
          )}
        </View>
      </View>
      <View style={styles.productAction}>
        <Ionicons 
          name={isSelected ? "checkmark-circle" : "add-circle"} 
          size={24} 
          color={isSelected ? colors.accent2 : colors.accent1} 
        />
      </View>
    </TouchableOpacity>
  );
}

// Local styles for selection state only
const localStyles = StyleSheet.create({
  productCardSelected: {
    backgroundColor: colors.accent2 + '30',
    borderWidth: 2,
    borderColor: colors.accent2,
  },
});