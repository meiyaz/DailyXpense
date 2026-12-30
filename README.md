# DailyXpense - Your Money, Mastered. 💎

**DailyXpense** is a premium personal finance application designed to help you track expenses, manage budgets, and secure your financial data with institutional-grade privacy. Built with an "offline-first" architecture, it ensures your data is always available, syncing seamlessly to the cloud with unparalleled reliability.

---

## ✨ Key Features

### 💎 The Premium Experience
- **Immersive Onboarding**: A curated "tour" for new users to set up their identity, security, and preferences with ease.
- **Welcome Back Flow**: Personalized greetings and sound integration for a warm start to your financial review.
- **Smart Expense Tracking**: Lightning-fast, categorized logging with real-time feedback.
- **Spend Review Pro**: (Premium) Advanced AI-driven insights and visual intelligence to decode your spending habits.
- **Premium Exports**: (Premium) Generate clean, tax-ready PDF and Excel reports in seconds.
- **Receipt Scanning**: (Premium) Fills in the shop, date and total from a photo. The photo is read on the device and never uploaded.
- **Category Groups**: (Premium) Put categories into groups such as Home or Kids and see spending by group.
- **Accent Colors**: Six colors for the whole app, in light and dark mode.

Premium is free for now. There is no payment in the app.

### 🛡️ Institutional Security
- **Vault Security**: Protect your financial secrets with a private 4-digit PIN.
- **Biometric Authentication**: Access your data instantly using FaceID or Fingerprint (on supported hardware).
- **Bulletproof Transitions**: Rock-solid login and logout flows with stabilized navigation protection.

### ☁️ Robust Architecture
- **Offline-First**: Add expenses anywhere, anytime—even in a tunnel. Data syncs automatically once you're back on the grid.
- **Instant Cloud Sync**: (Premium) Keeps your data the same on all your devices.
- **Zen Design Philosophy**: A minimal, glassmorphic UI that scales beautifully from mobile screens to the web.

---

## 🛠️ Technology Stack

DailyXpense leverages the absolute cutting edge of the Expo ecosystem:

- **Core**: [React Native](https://reactnative.dev/) + [Expo SDK 54+](https://expo.dev/)
- **Navigation**: [Expo Router](https://docs.expo.dev/router/introduction/) (File-based, nested modal support)
- **Database (Local)**: SQLite via [Drizzle ORM](https://orm.drizzle.team/)
- **Server**: a few functions in `api/` on [Vercel](https://vercel.com/)
- **Database (Cloud)**: PostgreSQL on [Neon](https://neon.com/). Neon Auth sends and checks the sign-in codes
- **Styling**: [NativeWind](https://www.nativewind.dev/) (Tailwind CSS)
- **Animations**: [React Native Reanimated](https://docs.swmansion.com/react-native-reanimated/)
- **Security**: [Expo Secure Store](https://docs.expo.dev/versions/latest/sdk/secure-store/) + [Local Authentication](https://docs.expo.dev/versions/latest/sdk/local-authentication/)

---

## 🚀 Getting Started

### Prerequisites
- Node.js (LTS)
- npm or yarn
- Expo Go app on your mobile device (optional, for physical testing)

### Installation

1. **Clone & Enter**
   ```bash
   git clone https://github.com/yourusername/dailyxpense.git
   cd dailyxpense
   ```

2. **Bootstrap Dependencies**
   ```bash
   npm install
   ```

3. **Launch the Experience**
   ```bash
   npx expo start --clear
   ```
   - Press `a` (Android), `i` (iOS), or `w` (Web) to see the app in action.
   - Receipt scanning on a phone needs the built app, not Expo Go.
   - The phone app uses the live server. For another one, put `EXPO_PUBLIC_API_URL=https://your-server` in `.env`.

### Your own server

1. In the Vercel project open **Storage**, create a Neon database with **Auth** switched on, and connect it to the project.
2. In the Neon console, open **Auth > Configuration > Domains** and check that the address of your site is on the list. Codes are only sent for listed sites.
3. Deploy. The build makes the tables from `database.sql`.

To run the website and the server together on your computer, use `npx vercel dev`.

Codes come from Neon's shared address. For real use, set your own email server in the Neon console under **Auth**.

---

## 🤝 Contribution

We're building the future of personal finance. Contributions, issues, and feature requests are welcome!

## 📜 License

This project is licensed under the MIT License.
