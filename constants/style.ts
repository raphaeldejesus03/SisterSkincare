// File: constants/style.ts
import { StyleSheet } from 'react-native';
import { colors } from './theme';

export const styles = StyleSheet.create({
  // Container Styles
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  authContainer: {
    flex: 1,
    backgroundColor: colors.primary,
    justifyContent: 'center',
  },
  authScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 10,
  },

  // Dashboard Styles
  dashboardHeader: {
    padding: 20,
    backgroundColor: colors.primary,
  },
  greeting: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.secondary,
  },
  subGreeting: {
    fontSize: 16,
    color: colors.gray,
    marginTop: 4,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 20,
  },

  // Card Styles
  card: {
    backgroundColor: colors.white,
    marginHorizontal: 20,
    marginVertical: 10,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.secondary,
    marginLeft: 8,
    flex: 1,
  },
  cardContent: {
    paddingTop: 4,
  },
  cardDescription: {
    fontSize: 14,
    color: colors.gray,
    lineHeight: 20,
  },

  // Button Styles
  primaryButton: {
    backgroundColor: colors.accent2,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 30,
    marginVertical: 10,
    marginHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: colors.gray,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 40,
    marginVertical: 10,
    marginHorizontal: 20,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: colors.gray,
    fontSize: 16,
    fontWeight: '500',
  },
  buttonDisabled: {
    opacity: 0.5,
  },

  // Auth Styles
  logoContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoText: {
    fontSize: 42,
    fontWeight: 'bold',
    color: colors.secondary,
    letterSpacing: 2,
  },
  logoSubtext: {
    fontSize: 14,
    letterSpacing: 4,
    color: colors.secondary,
    marginTop: -5,
  },
  authForm: {
    paddingHorizontal: 30,
  },
  input: {
    backgroundColor: colors.white,
    borderRadius: 40,
    padding: 14,
    marginBottom: 22,
    fontSize: 16,
    color: colors.secondary,
    borderWidth: 1,
    borderColor: colors.lightGray,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 40,
    marginBottom: 25,
    borderWidth: 1,
    borderColor: colors.lightGray,
  },
  passwordInput: {
    flex: 1,
    padding: 14,
    fontSize: 16,
    color: colors.secondary,
  },
  passwordToggle: {
    padding: 14,
  },
  forgotPassword: {
    alignItems: 'flex-end',
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  forgotPasswordText: {
    color: colors.secondary,
    fontSize: 14,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: colors.secondary + '30',
  },
  dividerText: {
    marginHorizontal: 10,
    color: colors.secondary,
    fontSize: 14,
  },
  loginPrompt: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
  },
  loginPromptText: {
    color: colors.secondary,
    fontSize: 14,
  },
  loginLink: {
    color: colors.secondary,
    textDecorationLine: 'underline',
    fontSize: 14,
    fontWeight: '600',
  },

  // Onboarding Styles
  onboardingContainer: {
    padding: 20,
    flex: 1,
  },
  progressBar: {
    flexDirection: 'row',
    marginBottom: 20,
    marginHorizontal: 20,
    marginTop: 40,
  },
  progressSegment: {
    flex: 1,
    height: 4,
    backgroundColor: colors.lightGray,
    marginHorizontal: 2,
    borderRadius: 2,
  },
  progressSegmentActive: {
    backgroundColor: colors.accent1,
  },
  onboardingTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.secondary,
    textAlign: 'center',
    marginBottom: 10,
  },
  onboardingSubtitle: {
    fontSize: 16,
    color: colors.secondary,
    textAlign: 'center',
    marginBottom: 30,
  },
  illustrationPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 200,
    marginBottom: 40,
  },
  optionsContainer: {
    width: '100%',
    marginBottom: 40,
  },
  optionButton: {
    borderWidth: 1,
    borderColor: colors.lightGray,
    borderRadius: 30,
    paddingVertical: 14,
    paddingHorizontal: 20,
    marginVertical: 5,
    width: '100%',
  },
  optionButtonSelected: {
    backgroundColor: colors.accent1,
    borderColor: colors.accent1,
  },
  optionText: {
    color: colors.secondary,
    fontSize: 14,
  },
  optionTextSelected: {
    color: colors.white,
  },
  background: {
    flex: 1,
    resizeMode: 'cover',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chevronBackButton: {
    position: 'absolute',
    top: 80,
    left: 20,
    zIndex: 1,
  },
  headerContainer: {
    // No flexDirection row needed
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 60,
    left: 20,
    right: 20,
  },

  // Regimen Styles
  weekSelector: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: colors.primary,
  },
  dayButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  selectedDay: {
    backgroundColor: colors.accent1,
  },
  dayText: {
    fontSize: 14,
    color: colors.secondary,
  },
  selectedDayText: {
    color: colors.white,
    fontWeight: '600',
  },
  streakBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent2 + '20',
    paddingVertical: 12,
    marginHorizontal: 20,
    marginVertical: 10,
    borderRadius: 8,
  },
  streakText: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '600',
    color: colors.secondary,
  },
  taskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.lightGray,
  },
  taskText: {
    marginLeft: 12,
    fontSize: 16,
    color: colors.secondary,
    flex: 1,
  },
  completedTask: {
    textDecorationLine: 'line-through',
    color: colors.gray,
  },
  regimenList: {
    marginTop: 8,
  },
  regimenItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  regimenText: {
    marginLeft: 10,
    fontSize: 14,
    color: colors.secondary,
  },
  completedText: {
    color: colors.gray,
    textDecorationLine: 'line-through',
  },

  // Analysis Styles
  analysisHeader: {
    padding: 20,
  },
  cameraButton: {
    backgroundColor: colors.accent1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    borderRadius: 12,
    marginBottom: 12,
  },
  videoButton: {
    backgroundColor: colors.accent2,
  },
  cameraButtonText: {
    color: colors.white,
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 12,
  },
  analysisResults: {
    paddingTop: 8,
  },
  scoreContainer: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  scoreLabel: {
    fontSize: 14,
    color: colors.gray,
    marginBottom: 8,
  },
  scoreValue: {
    fontSize: 36,
    fontWeight: 'bold',
    color: colors.accent1,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.gray,
    marginTop: 16,
    marginBottom: 8,
  },
  skinTypeBadge: {
    backgroundColor: colors.accent1 + '20',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  skinTypeText: {
    color: colors.accent1,
    fontWeight: '600',
  },
  concernsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  concernBadge: {
    backgroundColor: colors.accent2 + '20',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    marginRight: 8,
    marginBottom: 8,
  },
  concernText: {
    color: colors.secondary,
    fontSize: 12,
  },
  instructionsList: {
    paddingTop: 8,
  },
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  instructionNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.accent1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  instructionNumberText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '600',
  },
  instructionText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    color: colors.secondary,
    lineHeight: 20,
  },

  // Product Styles
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  filterButton: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: colors.lightGray,
    marginRight: 8,
  },
  filterText: {
    fontSize: 14,
    color: colors.secondary,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.secondary,
    marginHorizontal: 20,
    marginTop: 12,
    marginBottom: 16,
  },
  productCard: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    marginHorizontal: 20,
    marginBottom: 12,
    borderRadius: 12,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    alignItems: 'center',
  },
  productImageContainer: {
    marginRight: 12,
  },
  productImagePlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: colors.lightGray,
    alignItems: 'center',
    justifyContent: 'center',
  },
  productInfo: {
    flex: 1,
  },
  productBrand: {
    fontSize: 12,
    color: colors.gray,
    textTransform: 'uppercase',
  },
  productName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.secondary,
    marginVertical: 4,
  },
  productMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  productPrice: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.accent1,
    marginRight: 12,
  },
  productRating: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },
  productRatingText: {
    fontSize: 12,
    color: colors.secondary,
    marginLeft: 4,
  },
  sustainableBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.success,
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 10,
  },
  sustainableText: {
    fontSize: 10,
    color: colors.white,
    fontWeight: '600',
    marginLeft: 2,
  },
  productAction: {
    padding: 8,
  },

  // Profile Styles
  profileHeader: {
    alignItems: 'center',
    paddingVertical: 30,
    backgroundColor: colors.primary,
  },
  avatarContainer: {
    marginBottom: 12,
  },
  profileName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.secondary,
  },
  profileEmail: {
    fontSize: 14,
    color: colors.gray,
    marginTop: 4,
  },
  profileItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.lightGray,
  },
  profileItemLabel: {
    fontSize: 14,
    color: colors.gray,
  },
  profileItemValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.secondary,
  },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  linkButtonText: {
    fontSize: 14,
    color: colors.accent1,
    flex: 1,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.lightGray,
  },
  settingLabel: {
    fontSize: 16,
    color: colors.secondary,
  },
  logoutButton: {
    borderWidth: 1,
    borderColor: colors.error,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 40,
    alignItems: 'center',
  },
  logoutButtonText: {
    color: colors.error,
    fontSize: 16,
    fontWeight: '500',
  },

  // Progress Circle Styles
  progressCircleContainer: {
    alignItems: 'center',
  },
  progressCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  progressValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.secondary,
  },
  progressUnit: {
    fontSize: 10,
    color: colors.gray,
  },
  progressLabel: {
    fontSize: 12,
    color: colors.gray,
    marginTop: 8,
  },

  // Weather Widget Styles
  weatherWidget: {
    backgroundColor: colors.primary,
    marginHorizontal: 20,
    marginVertical: 10,
    borderRadius: 12,
    padding: 16,
  },
  weatherInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  weatherDetails: {
    marginLeft: 16,
  },
  weatherTemp: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.secondary,
  },
  weatherCondition: {
    fontSize: 14,
    color: colors.gray,
  },
  weatherImpact: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.secondary + '20',
  },
  weatherImpactLabel: {
    fontSize: 12,
    color: colors.gray,
  },
  weatherImpactText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.accent1,
    marginTop: 4,
  },
});