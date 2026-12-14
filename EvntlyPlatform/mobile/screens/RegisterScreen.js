import React, { useState } from "react";
import { TextInput, Text, Alert, Image, TouchableOpacity, StyleSheet } from "react-native";
import { auth, db, syncUserToMongoDB } from "../firebase";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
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

export default function RegisterScreen({ navigation }) {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleRegister = async () => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      await updateProfile(user, { displayName: username });
      await setDoc(doc(db, "users", user.uid), { username, email });

      await syncUserToMongoDB(user);

      Alert.alert("Account created!", `Welcome ${username}`);
      navigation.replace("Preferences", { firstTime: true });
    } catch (error) {
      Alert.alert("Registration failed", error.message);
    }
  };

  return (
    <GlassBackground style={styles.container}>
      <Image
        source={require("../assets/logo.png")}
        style={styles.logo}
        resizeMode="contain"
      />

      <Text style={styles.headerText}>Register</Text>

      <Glass style={styles.field}>
        <TextInput
          style={styles.input}
          placeholder="Username"
          placeholderTextColor={MAUVE_PLACEHOLDER}
          value={username}
          onChangeText={setUsername}
        />
      </Glass>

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
        title="Register"
        onPress={handleRegister}
        tint={ICE_TINT}
        textColor={WHITE}
        style={{ marginTop: 20 }}
      />

      <GlassButton
        title="Already have an account? Login"
        onPress={() => navigation.replace("Login")}
        textColor={MAUVE}
      />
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