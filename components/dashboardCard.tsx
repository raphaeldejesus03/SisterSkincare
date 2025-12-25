// File: components/dashboardCard.tsx
import { Ionicons } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';
import { styles } from '../constants/style';
import { colors } from '../constants/theme';

interface DashboardCardProps {
  title: string;
  icon?: string;
  onPress?: () => void;
  children: React.ReactNode;
}

export default function DashboardCard({ title, icon, onPress, children }: DashboardCardProps) {
  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
      disabled={!onPress}
    >
      <View style={styles.cardHeader}>
        {icon && (
          <Ionicons name={icon as any} size={20} color={colors.secondary} />
        )}
        <Text style={styles.cardTitle}>{title}</Text>
        {onPress && (
          <Ionicons name="chevron-forward" size={20} color={colors.secondary} />
        )}
      </View>
      <View style={styles.cardContent}>{children}</View>
    </TouchableOpacity>
  );
}