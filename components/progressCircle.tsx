// File: components/progressCircle.tsx
import { Text, View } from 'react-native';
import { styles } from '../constants/style';

interface ProgressCircleProps {
  value: number;
  maxValue: number;
  label: string;
  unit: string;
  color: string;
}

export default function ProgressCircle({ value, maxValue, label, unit, color }: ProgressCircleProps) {
  const percentage = (value / maxValue) * 100;
  
  return (
    <View style={styles.progressCircleContainer}>
      <View style={[styles.progressCircle, { borderColor: color }]}>
        <Text style={styles.progressValue}>{value}</Text>
        <Text style={styles.progressUnit}>{unit}</Text>
      </View>
      <Text style={styles.progressLabel}>{label}</Text>
    </View>
  );
}