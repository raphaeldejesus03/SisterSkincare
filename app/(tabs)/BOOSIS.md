# Boosis Regimen 🎮

## Overview
Interactive Tamagotchi-style skincare routine gamification featuring Boo, your skincare companion!

## Boo's States & Images

### State Map:
```
normal-state.png    → Starting state (morning)
clean-state.png     → After cleanser or serum
toner-state.png     → After toner
sunscreen-state.png → After sunscreen (morning complete)
night-state.png     → After night cream (evening complete)
unhappy-state.png   → After 12pm (needs care!)
```

## Time-Based Logic

### Morning (Before 12pm):
- **Start State**: `normal-state.png`
- **Routine**: Cleanser → Toner → Serum → Sunscreen
- **Message**: "🌅 Morning Routine"

### Afternoon (12pm - 6pm):
- **Start State**: `unhappy-state.png`
- **Routine**: Cleanser → Toner → Serum → Sunscreen (reapplication)
- **Message**: "☀️ Afternoon - Time to Reapply!"
- **Boo Says**: "Boo needs sunscreen reapplication! 😢"

### Evening (After 6pm):
- **Start State**: `unhappy-state.png`
- **Routine**: Cleanser → Toner → Retinol → Night Cream
- **Message**: "🌙 Evening Routine"
- **Boo Says**: "Boo needs their night routine! 😢"

## Product Flow

### Morning Routine:
| Step | Product   | Icon      | Boo State         |
|------|-----------|-----------|-------------------|
| 1    | Cleanser  | water     | clean-state       |
| 2    | Toner     | flask     | toner-state       |
| 3    | Serum     | sparkles  | clean-state       |
| 4    | Sunscreen | sunny     | sunscreen-state   |

### Evening Routine:
| Step | Product     | Icon  | Boo State    |
|------|-------------|-------|--------------|
| 1    | Cleanser    | water | clean-state  |
| 2    | Toner       | flask | toner-state  |
| 3    | Retinol     | moon  | clean-state  |
| 4    | Night Cream | star  | night-state  |

## Three-Button Navigation

### 1. Back Button (⬅️)
- **Icon**: `arrow-back`
- **Action**: Go to previous step
- **Behavior**: Reverts Boo to previous state
- **Disabled**: When on first step (step 0)
- **Style**: Secondary button with dark text

### 2. Apply Button (✓)
- **Icon**: `checkmark-circle`
- **Action**: Apply product to Boo AND move forward
- **Behavior**: 
  - Changes Boo's state to product's `nextState`
  - Advances to next step
- **Style**: Primary button (dark background, cream text)
- **Width**: 1.5x wider than other buttons (emphasis)

### 3. Skip Button (➡️)
- **Icon**: `arrow-forward`
- **Action**: Move to next step WITHOUT applying
- **Behavior**: 
  - Does NOT change Boo's state
  - Advances to next step
- **Disabled**: When on last step
- **Style**: Secondary button with dark text

## Progress Indicators

### Step Counter:
```
"Step 2 of 4"
```
Shows current position in routine

### Progress Dots:
- **Gray dot** (`.progressDot`): Upcoming step
- **Blue dot** (`.progressDotActive`): Current step (scaled 1.3x)
- **Dark dot** (`.progressDotComplete`): Completed step

## Boo's Messages

### State-Based Messages:
```typescript
unhappy     → "Boo needs sunscreen reapplication! 😢" (afternoon)
           → "Boo needs their night routine! 😢" (evening)
sunscreen   → "Boo is protected! ✨"
night       → "Boo is ready for bed! 💤"
clean       → "Boo feels fresh! 🧼"
toner       → "Boo is balanced! 💧"
normal      → "Boo is waiting for skincare! 👋"
```

## Completion Logic

When user reaches last step AND applies the final product:
```
currentStep === routine.length - 1 
&& 
booState === routine[routine.length - 1].nextState
```

Shows trophy card:
```
🏆 "Routine Complete! Boo is happy!"
```

## UI Components

### 1. Logo
Sister Skincare logo at top (200×90px)

### 2. Header Card
- Time of day message
- Step counter
- Dark green background with transparency

### 3. Boo Display Card
- 200×200px Boo image
- State-based message
- Large rounded card with shadow
- Centered layout

### 4. Product Card
- Blue accent background
- Product icon (with shadow)
- Product name (24px bold)
- Instruction text (italic)
- Blue border (2px)

### 5. Navigation Buttons
- Row layout with gaps
- Shadows on all buttons
- Disabled state (40% opacity)
- Icon + text layout

### 6. Progress Dots
- Centered row
- 12px diameter circles
- Animated active state

### 7. Completion Card
- Yellow accent background
- Trophy icon
- Celebration message
- Yellow border (2px)

## Styling Details

### Colors:
- **Boo Card**: `colors.secondary + '10'` (semi-transparent dark)
- **Product Card**: `colors.accent1 + '20'` (semi-transparent blue)
- **Apply Button**: `colors.secondary` (solid dark)
- **Back/Skip Buttons**: `colors.secondary + '20'` (semi-transparent dark)
- **Completion Card**: `colors.accent3 + '30'` (semi-transparent yellow)

### Shadows:
- **Boo Card**: Large shadow (offset: 0,4 | opacity: 0.3 | radius: 8)
- **Icons**: Medium shadow (offset: 0,2 | opacity: 0.25 | radius: 3)
- **Buttons**: Small shadow (offset: 0,2 | opacity: 0.2 | radius: 4)

### Typography:
- **Time of Day**: 22px, bold
- **Boo Message**: 18px, semi-bold, italic
- **Product Name**: 24px, bold
- **Button Text**: 16px, semi-bold

## State Management

```typescript
currentStep: number  // 0 to routine.length-1
booState: BooState   // Current Boo image state
isEvening: boolean   // Determines which routine to show
```

### State Transitions:

**Apply Product:**
```typescript
setBooState(currentProduct.nextState)
setCurrentStep(currentStep + 1)
```

**Go Back:**
```typescript
setCurrentStep(currentStep - 1)
if (currentStep - 1 === 0) {
  setBooState(isEvening ? 'unhappy' : 'normal')
} else {
  setBooState(routine[currentStep - 1].nextState)
}
```

**Skip Forward:**
```typescript
setCurrentStep(currentStep + 1)
// Boo state unchanged!
```

## File Structure

```
app/
  (tabs)/
    regimen.tsx          ← Main component
assets/
  boo/
    normal-state.png
    clean-state.png
    toner-state.png
    sunscreen-state.png
    night-state.png
    unhappy-state.png
  images/
    Sister-Skincare-Logo-1.png
```

## TypeScript Types

```typescript
type ProductStep = 'cleanser' | 'toner' | 'serum' | 'sunscreen' | 'retinol' | 'nightcream'

type BooState = 'normal' | 'clean' | 'toner' | 'sunscreen' | 'night' | 'unhappy'

interface Product {
  id: ProductStep
  name: string
  icon: string        // Ionicons name
  nextState: BooState // State after applying
}
```

## Future Enhancements

### Possible Additions:
- **Persistence**: Save Boo's state to AsyncStorage
- **Streaks**: Track consecutive days of completed routines
- **Animations**: Add Boo reactions when products are applied
- **Sound Effects**: Play sounds for happy/sad Boo states
- **Achievements**: Unlock rewards for consistency
- **Custom Products**: Let users add their own products
- **Reminders**: Push notifications based on time of day
- **History**: View past routine completions

## Design Philosophy

**Gamification Elements:**
1. **Visual Feedback**: Boo's appearance changes with each step
2. **Progress Tracking**: Clear indicators of completion
3. **Emotional Connection**: Boo's messages create engagement
4. **Reward System**: Completion trophy encourages finishing
5. **Time Sensitivity**: Unhappy state motivates timely action
6. **Simple Mechanics**: Three buttons = easy to understand

**UX Principles:**
- No checkboxes (streamlined)
- No weekly calendar (focus on today)
- Clear visual hierarchy
- Consistent with app design system
- Shadows add depth and polish
- Time-based automation reduces decisions

This creates an engaging, game-like experience that makes skincare routines fun! 🎮✨