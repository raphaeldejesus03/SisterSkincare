# Sister Skincare Mobile App

A React Native skincare tracking and analysis application with Tamagotchi-style gamification featuring Boosis, our beloved skincare companion.

## 📱 Project Overview

Sister Skincare helps users maintain their skincare routines through:
- **Interactive Tamagotchi Regimen**: Gamified daily skincare routine with Boosis character
- **Skin Analysis**: Camera-based skin health tracking
- **Product Recommendations**: Searchable product catalog with selection features
- **Dashboard**: Track water intake, sleep, and skincare streaks
- **Profile Management**: User profiles with Clerk authentication

---

## 🚨 CRITICAL: Development Workflow

### **NEVER PUSH DIRECTLY TO MAIN**

Always follow this workflow:

```bash
# 1. Make sure you're on main and up to date
git checkout main
git pull origin main

# 2. Create a new feature branch
# Format: feat/feature-name-yourname
# Examples:
#   feat/add-notifications-john
#   feat/fix-camera-bug-sarah
#   feat/improve-dashboard-mike
git checkout -b feat/your-feature-yourname

# 3. Make your changes and commit regularly
git add .
git commit -m "descriptive commit message"

# 4. Push your branch to remote
git push origin feat/your-feature-yourname

# 5. Create a Pull Request on GitHub
# - Go to the repository on GitHub
# - Click "New Pull Request"
# - Select your branch
# - Add description of changes
# - Request review from team members

# 6. After PR is approved and merged, delete your local branch
git checkout main
git pull origin main
git branch -d feat/your-feature-yourname
```

### Branch Naming Convention

- `feat/feature-name-yourname` - New features
- `fix/bug-description-yourname` - Bug fixes
- `refactor/what-changed-yourname` - Code refactoring
- `docs/what-docs-yourname` - Documentation updates

---

## 🛠️ Setup Instructions

### New Team Members

**👉 Complete the [ONBOARDING.md](ONBOARDING.md) checklist first!**

It includes:
- Step-by-step setup guide
- All installation commands
- First PR walkthrough
- Git workflow practice

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Expo CLI: `npm install -g expo-cli`
- iOS Simulator (Mac) or Android Studio (Windows/Mac/Linux)
- Git

### Installation

```bash
# 1. Clone the repository
git clone <repository-url>
cd sister-skincare-app

# 2. Install base dependencies
npm install

# 3. Install Expo packages
npx expo install expo-camera
npx expo install expo-asset
npx expo install expo-haptics
npx expo install expo-face-detector

# 4. Install Clerk authentication dependencies
npx expo install @clerk/clerk-expo
npx expo install expo-secure-store
npx expo install react-native-mmkv

# 5. Install TypeScript types
npm install --save-dev @types/node

# 6. Set up environment variables
# Create a .env file in the root directory
# Add your Clerk API keys (get from team lead)
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=your_key_here

# 7. Start the development server
npm start

# 8. Run on your device/simulator
# Press 'i' for iOS simulator
# Press 'a' for Android emulator
# Or scan QR code with Expo Go app
```

**Note:** Future production packages (don't install yet):
```bash
# These will be needed later
# npx expo install react-native-vision-camera
# npx expo install vision-camera-face-detector
```

---

## 📁 Project Structure

```
sister-skincare-app/
├── app/
│   ├── (auth)/              # Authentication screens
│   │   ├── login.tsx
│   │   ├── signup.tsx
│   │   └── onboarding.tsx
│   ├── (tabs)/              # Main app tabs
│   │   ├── _layout.tsx      # Tab navigation config
│   │   ├── index.tsx        # Dashboard (home)
│   │   ├── regimen.tsx      # Boosis Tamagotchi regimen
│   │   ├── analysis.tsx     # Skin analysis
│   │   ├── products.tsx     # Product search & selection
│   │   └── profile.tsx      # User profile
│   └── _layout.tsx          # Root layout
├── components/
│   ├── ProductCard.tsx      # Product card component
│   ├── DashboardCard.tsx    # Reusable card component
│   └── ...
├── constants/
│   ├── theme.ts             # Color palette & theme
│   └── style.ts             # Shared styles
├── assets/
│   ├── boo/                 # Boosis character states
│   │   ├── normal-state.png
│   │   ├── clean-state.png
│   │   ├── toner-state.png
│   │   ├── suncreen-state.png  # Note: typo in filename!
│   │   ├── night-state.png
│   │   └── unhappy-state.png
│   └── images/
│       └── Sister-Skincare-Logo-1.png
└── utils/                   # Helper functions
```

---

## 🎨 Design System

### Colors (`constants/theme.ts`)

```typescript
colors = {
  primary: '#E1E0DC',      // Background (cream)
  secondary: '#2E3326',    // Text/dark elements
  accent1: '#94D5EA',      // Blue
  accent2: '#FCC198',      // Peach
  accent3: '#EBD989',      // Yellow
  green: '#00C853',        // Success/eco
  purple: '#9C27B0',       // Purple accent
  white: '#ffffff',
  gray: '#73756eff',
  lightGray: '#ced8ceff',
  error: '#EF4444',
}
```

### Typography

- **Headers**: 24-26px, weight 700
- **Subheaders**: 18-20px, weight 700
- **Body**: 14-16px, weight 500-600
- **Small**: 12-13px, weight 500

### Spacing

- Page padding: 20px
- Card padding: 16-20px
- Element gaps: 8-12px
- Section margins: 24-32px

### Shadows

```typescript
// Standard shadow
shadowColor: colors.secondary,
shadowOffset: { width: 0, height: 2 },
shadowOpacity: 0.1,
shadowRadius: 6,
elevation: 3,
```

### Border Radius

- Small: 12px
- Medium: 16px
- Large: 20-24px

---

## 🚫 DO NOT MODIFY

### Critical Files - Ask Before Changing

1. **`app/(tabs)/_layout.tsx`** - Tab navigation structure
2. **`constants/theme.ts`** - Color system (affects entire app)
3. **`app/(tabs)/regimen.tsx`** - Complex Boosis game logic
4. **Authentication files** - Clerk integration in `(auth)/` folder
5. **Asset files** - Images in `/assets/` (especially Boosis states)

### If You Need to Change These:

1. Create a branch
2. Document WHY you need to change it
3. Test thoroughly
4. Get PR review from at least 2 team members

---

## 🎮 Feature Documentation

### Boosis Tamagotchi Regimen (`regimen.tsx`)

**How It Works:**
- Time-based routines: Morning (before 12pm), Afternoon (12pm-6pm), Evening (after 6pm)
- 6 Boosis states: normal, clean, toner, sunscreen, night, unhappy
- 3 control buttons:
  - **Back**: Returns to previous step, reverts Boosis state
  - **Apply**: Applies product, changes Boosis state, advances step
  - **Skip**: Advances step WITHOUT changing Boosis state
- Animations:
  - Pulse on state change (2-3 pulses, alternates)
  - Grow to 1.2x when routine complete

**State Flow:**
```
Morning: normal → cleanser → clean → toner → toner → serum → clean → sunscreen → sunscreen
Evening: unhappy → cleanser → clean → toner → toner → retinol → clean → night cream → night
```

**Important:**
- Don't modify BOO_IMAGES paths without updating assets
- Animation timing affects user experience
- State logic is interconnected - test thoroughly

### Product Selection (`products.tsx`)

**Features:**
- Search bar with real-time filtering
- Horizontal filter pills (All, Cleanser, Serum, Moisturizer, Sunscreen)
- Tap product to select (turns peach)
- Selected count badge at top

**State Management:**
```typescript
selectedProducts: number[]  // Array of selected product IDs
```

**Modifying:**
- Don't change ProductCard props without updating component
- Keep selection state in parent (products.tsx)
- Badge only shows when selectedProducts.length > 0

---

## 📝 Code Style Guidelines

### General Rules

1. **Use TypeScript** - No implicit `any` types
2. **Functional Components** - Use hooks, not class components
3. **Named Exports** - For utilities, default for pages/components
4. **Descriptive Names** - `handleProductSelection` not `handleClick`

### Component Structure

```typescript
// 1. Imports
import { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../constants/theme';

// 2. Types/Interfaces
interface MyComponentProps {
  title: string;
  onPress: () => void;
}

// 3. Component
export default function MyComponent({ title, onPress }: MyComponentProps) {
  // 3a. Hooks
  const [count, setCount] = useState(0);

  // 3b. Functions
  const handlePress = () => {
    setCount(count + 1);
    onPress();
  };

  // 3c. Render
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
    </View>
  );
}

// 4. Styles
const styles = StyleSheet.create({
  container: {
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
});
```

### Styling Rules

1. **Use theme colors** - Import from `constants/theme.ts`
2. **StyleSheet.create** - Always use, never inline complex styles
3. **Consistent naming** - camelCase for style names
4. **Shadow consistency** - Use standard shadow pattern
5. **Responsive** - Test on different screen sizes

### Commit Message Format

```
type: Brief description (50 chars or less)

Detailed description of what changed and why.

- Bullet points for multiple changes
- Keep it clear and concise
- Reference issues if applicable (#123)

Examples:
feat: Add search functionality to products page
fix: Resolve Boosis animation timing issue
refactor: Simplify product selection logic
docs: Update README with setup instructions
```

---

## 🧪 Testing Before PR

### Checklist

- [ ] App builds without errors (`npm start`)
- [ ] No TypeScript errors (`npm run type-check` if available)
- [ ] Tested on iOS simulator
- [ ] Tested on Android emulator (if possible)
- [ ] All existing features still work
- [ ] No console warnings or errors
- [ ] Follows code style guidelines
- [ ] Updated documentation if needed

### Testing Key Features

```bash
# Test flow:
1. Dashboard loads correctly
2. Boosis regimen works (try morning/evening)
3. Product search and selection works
4. Profile loads with user data
5. Tab navigation works smoothly
6. No crashes or freezes
```

---

## 🐛 Common Issues & Solutions

### Metro Bundler Cache Issues

```bash
# Clear cache and restart
npm start -- --reset-cache

# Or
rm -rf node_modules/.cache
npm start -c
```

### Module Not Found Errors

```bash
# Reinstall dependencies
rm -rf node_modules
npm install
```

### Image Assets Not Loading

- Check file path is correct (case-sensitive!)
- Verify image exists in `/assets/` folder
- Use `require()` not import for local images
- Restart Metro bundler after adding new images

### TypeScript Errors

- Run `npm install` to ensure types are installed
- Check import paths are correct
- Verify all props are properly typed
- Don't use `any` - fix the type properly

### Clerk Authentication Issues

- Check `.env` file has correct keys
- Verify Clerk dashboard settings
- Clear app data and re-login
- Check internet connection

---

## 📚 Additional Resources

### Learn the Stack

- [React Native Docs](https://reactnative.dev/docs/getting-started)
- [Expo Documentation](https://docs.expo.dev/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Clerk Authentication](https://clerk.com/docs)
- [React Navigation](https://reactnavigation.org/docs/getting-started)

### Design References

- [Sister Skincare Figma](link-to-figma-if-available)
- Color palette in `constants/theme.ts`
- Icon library: [Ionicons](https://ionic.io/ionicons)

---

## 👥 Team Communication

### Before Starting Work

1. Check the project board / task list
2. Comment on the issue/task you're taking
3. Update team in Slack/Discord
4. Pull latest main branch

### During Development

1. Commit regularly with clear messages
2. Push branch daily (backup!)
3. Ask questions in team chat
4. Don't struggle alone for more than 30 minutes

### Before Submitting PR

1. Test thoroughly
2. Write clear PR description
3. Add screenshots/videos if UI changes
4. Link related issues
5. Request specific reviewers

---

## 🎯 Current Sprint Focus

### In Progress
- [ ] Push notifications system
- [ ] Advanced skin analysis with ML
- [ ] Social sharing features
- [ ] Dark mode implementation

### Backlog
- [ ] Offline mode support
- [ ] Export routine history
- [ ] Custom product adding
- [ ] Wellness reminder system

### Completed ✅
- Boosis Tamagotchi regimen system
- Product search and selection
- Profile management
- Dashboard with trackers
- Unified design system
- Tab navigation with custom icons

---

## 📞 Get Help

### Stuck on Something?

1. **Check this README** - Most answers are here
2. **Search closed PRs** - Someone may have solved it
3. **Ask in team chat** - Don't struggle alone!
4. **Create a discussion** - For bigger architectural questions

---

## ⚠️ Final Reminders

1. **ALWAYS create a new branch** - Never work on main
2. **Test before pushing** - Broken code affects everyone
3. **Clear commit messages** - Future you will thank you
4. **Ask questions** - Better to ask than break something
5. **Review others' PRs** - We learn together
6. **Keep dependencies updated** - But discuss major updates first
7. **Respect the design system** - Consistency matters
8. **Have fun!** - We're building something cool! 🎉

---

## 🙏 Acknowledgments

- Team members who contributed
- Design inspiration
- Libraries and tools used

---

> 💡 **Pro Tip**: Bookmark this README! You'll refer to it often. And if something is unclear or missing, submit a PR to improve it for the next person!
