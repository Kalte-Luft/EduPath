const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Keep legacy local credential files outside Metro's file map.
const privateEnvFiles = /(?:^|[\\/])\.env\.(?:demo|admin)\.local$/;
const defaults = [].concat(config.resolver.blockList ?? []);
config.resolver.blockList = [...defaults, privateEnvFiles];

module.exports = config;
