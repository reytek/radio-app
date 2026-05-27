const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Desativa as exportações experimentais que causam erro no Windows
config.resolver.unstable_enablePackageExports = false;

module.exports = config;
