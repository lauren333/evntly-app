import React, { useState } from "react";
import { TextInput, Text, Alert, Image, TouchableOpacity, StyleSheet } from "react-native";
import { auth, syncUserToMongoDB } from "../firebase";
import { signInWithEmailAndPassword } from "firebase/auth";
import { Ionicons } from "@expo/vector-icons";
import {
  Glass,
  GlassBackground,
  GlassButton,
  ICE,
  ICE_TINT,
  WHITE,
  MAUVE,
  MAUVE_PLACEHOLDER,
} from "../components/Glass";

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // FOR DEV PURPOSES ONLY - SKIP LOGIN (credentials come from .env)
  // FOR DEV PURPOSES ONLY - SKIP LOGIN (credentials come from .env)
  const handleDevSkipLogin = async () => {
    const demoEmail = process.env.EXPO_PUBLIC_DEMO_EMAIL;
    const demoPassword = process.env.EXPO_PUBLIC_DEMO_PASSWORD;

    if (!demoEmail || !demoPassword) {
      Alert.alert(
        ".env not loaded",
        `email: ${demoEmail ? "found" : "missing"}\npassword: ${demoPassword ? "found" : "missing"}`
      );
      return;
    }

    try {
      const userCredential = await signInWithEmailAndPassword(auth, demoEmail, demoPassword);
      await syncUserToMongoDB(userCredential.user);
      navigation.replace("MainTabs", { screen: "Profile" });
    } catch (error) {
      Alert.alert("Dev login failed", error.message);
    }
  };

  const handleLogin = async () => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      await syncUserToMongoDB(userCredential.user);
      navigation.replace("MainTabs", { screen: "Profile" });
    } catch (error) {
      Alert.alert("Login failed", error.message);
    }
  };

  return (
    <GlassBackground style={styles.container}>
      <Image
        source={require("../assets/logo.png")}
        style={styles.logo}
        resizeMode="contain"
      />

      <Text style={styles.headerText}>Login</Text>

      <Glass style={styles.field}>
        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor={MAUVE_PLACEHOLDER}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
      </Glass>

      <Glass style={styles.field}>
        <TextInput
          style={[styles.input, { paddingRight: 54 }]}
          placeholder="Password"
          placeholderTextColor={MAUVE_PLACEHOLDER}
          value={password}
          secureTextEntry={!showPassword}
          onChangeText={setPassword}
        />
        <TouchableOpacity
          style={styles.iconButton}
          onPress={() => setShowPassword(!showPassword)}
        >
          <Ionicons
            name={showPassword ? "eye" : "eye-off"}
            size={24}
            color={ICE}
          />
        </TouchableOpacity>
      </Glass>

      <GlassButton
        title="Login"
        onPress={handleLogin}
        tint={ICE_TINT}
        textColor={WHITE}
        style={{ marginTop: 20 }}
      />

      <GlassButton
        title="Don't have an account? Register"
        onPress={() => navigation.replace("Register")}
        textColor={MAUVE}
      />

      {__DEV__ && (
        <GlassButton
          title="Skip Login (DEMO)"
          onPress={handleDevSkipLogin}
          textColor={MAUVE}
        />
      )}
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 70,
  },
  logo: {
    width: 180,
    height: 180,
    marginBottom: 20,
  },
  headerText: {
    fontSize: 26,
    fontWeight: "300",
    letterSpacing: 0.5,
    color: MAUVE,
    marginBottom: 16,
  },
  field: {
    width: "100%",
    height: 56,
    borderRadius: 28,
    marginVertical: 7,
    justifyContent: "center",
  },
  input: {
    height: 56,
    paddingHorizontal: 22,
    fontSize: 17,
    fontWeight: "400",
    color: MAUVE,
  },
  iconButton: {
    position: "absolute",
    right: 18,
    top: 16,
  },
});