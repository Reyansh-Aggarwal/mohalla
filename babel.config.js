module.exports = function (api) {
  api.cache(true);
  return {
    // NativeWind v4: babel-preset-expo compiles JSX with nativewind's runtime
    // (jsxImportSource) so `className` reaches the CSS interop, plus the
    // `nativewind/babel` preset. react-native-worklets/plugin is required by
    // Reanimated 4 and MUST be listed last.
    presets: [
      ["babel-preset-expo", { jsxImportSource: "nativewind" }],
      "nativewind/babel",
    ],
    plugins: ["react-native-worklets/plugin"],
  };
};
