import React from "react";
import { TextInput, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Glass, MAUVE, MAUVE_PLACEHOLDER } from "./Glass";

export default function SearchBar({ query, onChangeQuery, placeholder = "Search..." }) {
  return (
    <Glass tint="rgba(255,255,255,0.5)" style={styles.container}>
      <Ionicons
        name="search"
        size={18}
        color="rgba(74,68,83,0.6)"
        style={{ marginLeft: 14 }}
      />
      <TextInput
        style={styles.input}
        placeholder={placeholder}
        placeholderTextColor={MAUVE_PLACEHOLDER}
        value={query}
        onChangeText={onChangeQuery}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        selectionColor="#2a9fcc"
      />
      {query?.length > 0 && (
        <Pressable
          onPress={() => onChangeQuery("")}
          hitSlop={10}
          style={{ paddingRight: 14 }}
        >
          <Ionicons name="close-circle" size={18} color="rgba(74,68,83,0.45)" />
        </Pressable>
      )}
    </Glass>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 6,
    marginBottom: 10,
    marginHorizontal: 16,
    height: 44,
    borderRadius: 22,
    flexDirection: "row",
    alignItems: "center",
  },
  input: {
    flex: 1,
    height: "100%",
    paddingHorizontal: 10,
    fontSize: 15,
    fontWeight: "300",
    color: MAUVE,
  },
});