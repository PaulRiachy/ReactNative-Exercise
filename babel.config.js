module.exports = function (api) {
  api.cache(false);
  return {
    presets: ['module:@react-native/babel-preset'],
    plugins: [
      ['module:react-native-dotenv', { allowlist: ['REST_COUNTRIES_API_KEY', 'CMS_URL'] }],
      'react-native-worklets/plugin',
    ],
  };
};
