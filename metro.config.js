const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Add resolver to exclude utils from being treated as routes
config.resolver.blockList = [
  ...config.resolver.blockList || [],
  /utils\/.*/,
];

// Enable package exports resolution for packages like convex
config.resolver.unstable_enablePackageExports = true;

module.exports = config;
