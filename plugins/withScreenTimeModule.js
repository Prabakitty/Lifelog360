const { withAppBuildGradle, withSettingsGradle } = require('@expo/config-plugins');

const withScreenTimeModule = (config) => {
  // Add module to settings.gradle
  config = withSettingsGradle(config, (config) => {
    if (!config.modResults.contents.includes('screen-time-module')) {
      config.modResults.contents += `
include ':screen-time-module'
project(':screen-time-module').projectDir = new File(rootProject.projectDir, '../modules/screen-time-module/android')
`;
    }
    return config;
  });

  // Add module dependency to app/build.gradle
  config = withAppBuildGradle(config, (config) => {
    if (!config.modResults.contents.includes('screen-time-module')) {
      config.modResults.contents = config.modResults.contents.replace(
        /dependencies\s*{/,
        `dependencies {
    implementation project(':screen-time-module')`
      );
    }
    return config;
  });

  return config;
};

module.exports = withScreenTimeModule;
