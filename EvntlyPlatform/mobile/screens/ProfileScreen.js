import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  Pressable,
  ScrollView,
  StyleSheet,
  Platform,
  Alert,
  Modal,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { auth, db } from "../firebase";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { Ionicons } from "@expo/vector-icons";
import ReviewSection from "../components/ReviewSection";
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';
import * as Clipboard from "expo-clipboard";
import { Glass, ICE, WHITE, MAUVE } from "../components/Glass";

const API_URL = process.env.EXPO_PUBLIC_API_URL;

// Glass tints
const FIELD_TINT = "rgba(42,159,204,0.08)";
const SUBMIT_TINT = "rgba(42,159,204,0.9)";
const BADGE_TINT = "rgba(255,255,255,0.55)";
const DESTRUCTIVE = "#d9534f";

// ---------------- SHEET HELPERS ----------------
function ActionSheet({ visible, onClose, children }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        {/* Softly blurred backdrop */}
        <BlurView
          intensity={25}
          tint="light"
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
        {/* Inner Pressable swallows taps so touching the card doesn't close it */}
        <Pressable onPress={() => {}} style={styles.sheetWrap}>
          <BlurView intensity={80} tint="light" style={styles.sheet}>
            {children}
          </BlurView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function SheetRow({ label, onPress, color = MAUVE, bold = false, disabled = false, last = false }) {
  return (
    <>
      <Pressable
        onPress={onPress}
        disabled={disabled}
        style={({ pressed }) => [styles.sheetRow, pressed && styles.sheetRowPressed]}
      >
        <Text style={[styles.sheetRowText, { color }, bold && { fontWeight: "500" }]}>{label}</Text>
      </Pressable>
      {!last && <View style={styles.sheetDivider} />}
    </>
  );
}

export default function ProfileScreen({ navigation }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [username, setUsername] = useState("");
  const [preferences, setPreferences] = useState([]);
  const [accessibilityFilters, setAccessibilityFilters] = useState([]);
  const [location, setLocations] = useState([]);
  const [joinedDate, setJoinedDate] = useState("");
  const [photoUri, setPhotoUri] = useState(null);
  const [newPhotoUri, setNewPhotoUri] = useState(null);
  const [editingPhoto, setEditingPhoto] = useState(false);
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [profileModalVisible, setProfileModalVisible] = useState(false);
  const DEFAULT_PHOTO = require("../assets/DefaultPhoto.png");
  const [userReviews, setUserReviews] = useState([]);

  // ---------------- FETCH USER DATA ----------------
  useEffect(() => {
    const fetchUserData = async () => {
      const user = auth.currentUser;
      if (!user) {
        navigation.replace("Login");
        return;
      }

      setCurrentUser(user);
      setUsername(user.displayName || user.email || "");
      setJoinedDate(new Date(user.metadata.creationTime).toLocaleDateString());

      // --- Load photo from Firestore ---
      try {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists()) {
          const data = userDoc.data();
          if (data.photoBase64) setPhotoUri(data.photoBase64);
          else setPhotoUri(user.photoURL || null);
        } else {
          setPhotoUri(user.photoURL || null);
        }
      } catch (err) {
        console.warn("Error fetching Firestore photo:", err);
      }

      // --- Fetch preferences, filters, and location in parallel ---
      try {
        const token = await user.getIdToken();

        const [prefRes, filterRes, locRes] = await Promise.all([
          fetch(`${API_URL}/user/preferences`, { headers: { Authorization: `Bearer ${token}` } }),
          fetch(`${API_URL}/user/accessibility-filters`, { headers: { Authorization: `Bearer ${token}` } }),
          fetch(`${API_URL}/user/location`, { headers: { Authorization: `Bearer ${token}` } }),
        ]);

        // Parse responses safely
        const prefData = prefRes.ok ? await prefRes.json() : {};
        const filterData = filterRes.ok ? await filterRes.json() : {};
        const locData = locRes.ok ? await locRes.json() : {};

        // Set state with fallbacks to empty arrays
        setPreferences(prefData.preferences || []);
        setAccessibilityFilters(filterData.filters || []);
        setLocations(locData.location || []);
      } catch (err) {
        console.error("Failed to fetch user data:", err);
        // fallback to empty arrays so UI won't break
        setPreferences([]);
        setAccessibilityFilters([]);
        setLocations([]);
      }
    };

    fetchUserData();
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      if (userReviews.length > 0) return;
      const fetchUserReviews = async () => {
        if (!currentUser) return;

        try {
          const idToken = await currentUser.getIdToken();
          const res = await fetch(`${API_URL}/reviews/user`, {
            headers: { Authorization: `Bearer ${idToken}` },
          });

          const data = await res.json();

          if (data.reviews) {
            setUserReviews(data.reviews);
          }
        } catch (err) {
          console.error("Error fetching user reviews:", err);
        }
      };

      fetchUserReviews();
    }, [currentUser])
  );

  // ---------------- IMAGE HANDLING ----------------
  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission required", "You need to allow photo library access.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled) {
      setNewPhotoUri(result.assets[0].uri);
    }
  };

  const savePhoto = async () => {
    if (!newPhotoUri || !currentUser) return;
    setSavingPhoto(true);
    try {
      await setDoc(
        doc(db, "users", currentUser.uid),
        { photoBase64: newPhotoUri },
        { merge: true }
      );
      setPhotoUri(newPhotoUri);
      setNewPhotoUri(null);
      setEditingPhoto(false);
      Alert.alert("Profile photo saved!");
    } catch (err) {
      console.error(err);
      Alert.alert("Failed to save photo");
    } finally {
      setSavingPhoto(false);
    }
  };

  const removePhoto = async () => {
    try {
      await setDoc(
        doc(db, "users", currentUser.uid),
        { photoBase64: "" },
        { merge: true }
      );
      setPhotoUri(null);
      setEditingPhoto(false);
      Alert.alert("Photo removed!");
    } catch (err) {
      console.error("Failed to remove photo:", err);
      Alert.alert("Failed to remove photo");
    }
  };

  // ---------------- ACCOUNT HANDLERS ----------------
  const handleLogout = async () => {
    try {
      await auth.signOut();
      navigation.replace("Login");
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  const handleDeleteAccount = async () => {
    if (!currentUser) return;

    Alert.alert(
      "Delete Account",
      "Are you sure you want to permanently delete your account? This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await setDoc(doc(db, "users", currentUser.uid), {}, { merge: false });
              await currentUser.delete();
              Alert.alert("Account deleted", "Your account has been permanently deleted.");
              navigation.replace("Login");
            } catch (err) {
              console.error("Account deletion failed:", err);
              Alert.alert("Failed to delete account", err.message);
            }
          },
        },
      ]
    );
  };

  const showContactInfo = () => {
    Alert.alert(
      "Contact Support",
      "For any questions or issues, email us at:\npopupproject333@gmail.com",
      [
        {
          text: "Copy Email",
          onPress: async () => {
            await Clipboard.setStringAsync("popupproject333@gmail.com");
            Alert.alert("Copied!", "Email copied to clipboard");
          },
        },
        { text: "OK", style: "cancel" },
      ]
    );
  };

  // ---------------- UI ----------------
  return (
    <View style={styles.root}>
      {/* Pale icy backdrop */}
      <LinearGradient
        colors={["#dff1f9", "#f2f9fc", "#ffffff"]}
        locations={[0, 0.45, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <ScrollView
        contentContainerStyle={[styles.container, { paddingBottom: 60 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <View>
            <Text style={styles.username}>{username}</Text>
            <Text style={styles.joinedDate}>Joined: {joinedDate}</Text>
          </View>
          <View style={styles.headerActions}>
          {/* Edit Profile - left */}
          <Pressable
            onPress={() => setProfileModalVisible(true)}
            accessibilityLabel="Edit Profile"
          >
            <Glass interactive tint={FIELD_TINT} style={styles.settingsButton}>
              <Ionicons name="create-outline" size={22} color={MAUVE} />
            </Glass>
          </Pressable>

          {/* Settings - right */}
          <Pressable
            onPress={() => setSettingsVisible(true)}
            accessibilityLabel="Settings"
            style={({ pressed }) => (pressed ? styles.pressed : null)}
          >
            <Glass interactive tint={FIELD_TINT} style={styles.settingsButton}>
              <Ionicons name="settings-outline" size={22} color={MAUVE} />
            </Glass>
          </Pressable>
        </View>
        </View>
        {/* Profile Image */}
        <TouchableOpacity
          onPress={() => setEditingPhoto(true)}
          activeOpacity={0.8}
          style={styles.avatarWrap}
        >
          <Image
            source={photoUri ? { uri: photoUri } : DEFAULT_PHOTO}
            style={styles.profileImage}
          />
          <Glass tint={BADGE_TINT} style={styles.avatarBadge}>
            <Ionicons name="camera-outline" size={16} color={MAUVE} />
          </Glass>
        </TouchableOpacity>

        {/* Location */}
        <View style={styles.locationWrapper}>
          {location && location.length > 0 ? (
            location.map((loc, i) => (
              <Glass key={i} tint={FIELD_TINT} style={styles.locationChip}>
                <Ionicons name="location-outline" size={16} color={ICE} />
                <Text style={styles.locationText}>{loc}</Text>
              </Glass>
            ))
          ) : (
            <Text style={styles.emptyText}>No locations set.</Text>
          )}
        </View>

        {/* Preferences */}
        <Glass tint={FIELD_TINT} style={styles.panel}>
          <Text style={styles.sectionLabel}>Your Preferences</Text>
          {preferences.length > 0 ? (
            <View style={styles.tagWrap}>
              {preferences.map((pref, i) => (
                <View key={i} style={styles.tag}>
                  <Text style={styles.tagText}>{pref}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.emptyText}>No preferences set.</Text>
          )}
        </Glass>

        {/* Accessibility filters */}
        {accessibilityFilters.length > 0 && (
          <Glass tint={FIELD_TINT} style={styles.panel}>
            <Text style={styles.sectionLabel}>Accessibility Filters</Text>
            <View style={styles.tagWrap}>
              {accessibilityFilters.map((filter, i) => (
                <View key={i} style={styles.tag}>
                  <Text style={styles.tagText}>{filter}</Text>
                </View>
              ))}
            </View>
          </Glass>
        )}

        {/* Photo sheet */}
        <ActionSheet visible={editingPhoto} onClose={() => setEditingPhoto(false)}>
          <SheetRow label="Choose New Photo" onPress={pickImage} />
          {newPhotoUri && (
            <SheetRow
              label={savingPhoto ? "Saving..." : "Save Photo"}
              onPress={savePhoto}
              disabled={savingPhoto}
              color={ICE}
              bold
            />
          )}
          <SheetRow label="Remove Photo" onPress={removePhoto} color={DESTRUCTIVE} />
          <SheetRow label="Cancel" onPress={() => setEditingPhoto(false)} bold last />
        </ActionSheet>

        {/* Profile edit sheet */}
        <ActionSheet visible={profileModalVisible} onClose={() => setProfileModalVisible(false)}>
          <SheetRow
            label="Edit Event Preferences"
            onPress={() => {
              console.log("Routes:", navigation.getState().routeNames);
              setProfileModalVisible(false);
              navigation.navigate("Preferences");
            }}
          />
          <SheetRow
            label="Edit Accessibility Filters"
            onPress={() => {
              setProfileModalVisible(false);
              navigation.navigate("AccessibilityFilters");
            }}
          />
          <SheetRow
            label="Edit Default City"
            onPress={() => {
              setProfileModalVisible(false);
              navigation.navigate("Location"); // Open location/city screen
            }}
          />
          <SheetRow label="Cancel" onPress={() => setProfileModalVisible(false)} bold last />
        </ActionSheet>

        {/* Settings sheet */}
        <ActionSheet visible={settingsVisible} onClose={() => setSettingsVisible(false)}>
          <SheetRow label="Logout" onPress={handleLogout} />
          <SheetRow label="Contact Support" onPress={showContactInfo} />
          <SheetRow label="Delete Account" onPress={handleDeleteAccount} color={DESTRUCTIVE} />
          <SheetRow label="Cancel" onPress={() => setSettingsVisible(false)} bold last />
        </ActionSheet>

        <View style={{ width: "100%", marginTop: 60, padding: 16 }}>
          <ReviewSection
            reviews={userReviews}
            setReviews={setUserReviews}
            currentUserId={currentUser?.uid}
            showAddButton={true}
            user={currentUser}
            genericMode={false}
            event={{ city: location?.[0] || "" }}
            onUpdateReview={(updatedReview) => {
              setUserReviews(prev => {
                const exists = prev.some(r => r._id === updatedReview._id);

                if (exists) {
                  return prev.map(r =>
                    r._id === updatedReview._id ? updatedReview : r
                  );
                }

                return [updatedReview, ...prev]; // fallback (important)
              });
            }}
          />
        </View>
      </ScrollView>
    </View>
  );
}

// ---------------- STYLES ----------------
const styles = StyleSheet.create({
  root: { flex: 1 },
  container: {
    alignItems: "center",
    paddingTop: Platform.OS === "ios" ? 60 : 40,
    width: "100%",
  },
  pressed: { opacity: 0.7 },

  // Header
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "88%",
    alignItems: "center",
    marginBottom: 24,
  },
  username: { fontSize: 26, fontWeight: "400", letterSpacing: 0.3, color: MAUVE },
  joinedDate: { fontSize: 13, color: MAUVE, opacity: 0.55, marginTop: 2 },
  settingsButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },

  // Avatar
  avatarWrap: { marginBottom: 22 },
  profileImage: {
    width: 128,
    height: 128,
    borderRadius: 64,
    borderWidth: 3,
    borderColor: WHITE,
    shadowColor: ICE,
    shadowOpacity: 0.25,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  avatarBadge: {
    position: "absolute",
    right: 2,
    bottom: 2,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },

  // Location
  locationWrapper: {
    width: "88%",
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    marginBottom: 8,
  },
  locationChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    margin: 4,
  },
  locationText: { fontSize: 15, fontWeight: "400", color: MAUVE, marginLeft: 6 },
  emptyText: { fontSize: 14, color: MAUVE, opacity: 0.55 },

  // Panels
  panel: {
    width: "88%",
    borderRadius: 18,
    padding: 16,
    marginTop: 12,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "500",
    letterSpacing: 1.4,
    textTransform: "uppercase",
    color: MAUVE,
    opacity: 0.55,
    marginBottom: 10,
  },
  tagWrap: { flexDirection: "row", flexWrap: "wrap" },
  tag: {
    backgroundColor: "rgba(42,159,204,0.10)",
    borderWidth: 1,
    borderColor: "rgba(42,159,204,0.28)",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 6,
    marginBottom: 6,
  },
  tagText: { fontSize: 14, fontWeight: "400", color: MAUVE },

  // Edit profile button
  editProfileWrap: { width: "88%", marginTop: 20 },
  editProfileButton: {
    height: 52,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  editProfileText: {
    fontSize: 16,
    fontWeight: "500",
    letterSpacing: 0.5,
    color: WHITE,
  },

  // Frosted action sheets
  overlay: {
    flex: 1,
    backgroundColor: "rgba(40,60,80,0.18)",
    justifyContent: "center",
    alignItems: "center",
  },
  sheetWrap: { width: "82%", maxWidth: 340 },
  sheet: {
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: Platform.OS === "ios" ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.88)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.7)",
  },
  sheetRow: {
    height: 54,
    alignItems: "center",
    justifyContent: "center",
  },
  sheetRowPressed: { backgroundColor: "rgba(42,159,204,0.10)" },
  sheetRowText: { fontSize: 17, fontWeight: "400" },
  sheetDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(74,68,83,0.18)",
    marginHorizontal: 16,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
});