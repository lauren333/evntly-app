import React from "react";
import { View, Text, Pressable, StyleSheet, Platform } from "react-native";
import { BlurView } from "expo-blur";
import * as GlassEffect from "expo-glass-effect";
import { LinearGradient } from "expo-linear-gradient";

const hasGlass =
  Platform.OS === "ios" &&
  GlassEffect.isLiquidGlassAvailable() &&
  GlassEffect.isGlassEffectAPIAvailable();
;

// Colors
export const ICE = "#2a9fcc";
export const ICE_TINT = "rgba(42,159,204,0.55)";
export const WHITE = "#ffffff";
export const MAUVE = "#4a4453";
export const MAUVE_PLACEHOLDER = "rgba(74,68,83,0.45)";

const EDGE_CROP = 8;

export function Glass({ style, children, tint, interactive = false }) {
  const flat = StyleSheet.flatten(style) || {};
  const radii = {
    borderRadius: flat.borderRadius,
    borderTopLeftRadius: flat.borderTopLeftRadius,
    borderTopRightRadius: flat.borderTopRightRadius,
    borderBottomLeftRadius: flat.borderBottomLeftRadius,
    borderBottomRightRadius: flat.borderBottomRightRadius,
  };

  if (hasGlass) {
    return (
      <View style={[style, { overflow: "hidden" }]}>
        <GlassEffect.GlassView
          glassEffectStyle="clear"
          colorScheme="light"
          tintColor={tint}
          isInteractive={interactive}
          style={{
            position: "absolute",
            top: -EDGE_CROP,
            left: -EDGE_CROP,
            right: -EDGE_CROP,
            bottom: -EDGE_CROP,
          }}
        />
        {children}

        {/* thin dark outline */}
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            radii,
            { borderWidth: StyleSheet.hairlineWidth, borderColor: "rgba(0,0,0,0.22)" },
          ]}
        />
        {/* white highlight just inside it */}
        {/* <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            radii,
            {
              top: 0.5,
              left: 0.5,
              right: 0.5,
              bottom: 0.5,
              borderWidth: 1,
              borderColor: "rgba(255,255,255,0.75)",
            },
          ]}
        /> */}
      </View>
    );
  }

  return (
    <BlurView
      intensity={30}
      tint="light"
      style={[styles.frosted, style, tint && { backgroundColor: tint }]}
    >
      {children}
    </BlurView>
  );
}

export function GlassBackground({ style, children }) {
  return (
    <View style={[{ flex: 1 }, style]}>
      <LinearGradient
        colors={["#2f9fd0", "#97cfe8", "#ffffff"]}
        locations={[0, 0.5, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {children}
    </View>
  );
}

// Glass pill button. Pass `tint` for a colored glass.
export function GlassButton({ title, onPress, tint, textColor = MAUVE, style }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        { width: "100%", marginVertical: 8 },
        style,
        !hasGlass && pressed && { opacity: 0.75 },
      ]}
    >
      <Glass tint={tint} style={styles.button}>
        <Text style={[styles.buttonText, { color: textColor }]}>{title}</Text>
      </Glass>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  frosted: {
    backgroundColor: "rgba(255,255,255,0.25)",
    borderWidth: 1,
    borderColor: "rgba(42,159,204,0.22)",
    overflow: "hidden",
  },
  button: {
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonText: {
    fontSize: 17,
    fontWeight: "400",
    letterSpacing: 0.4,
  },
});