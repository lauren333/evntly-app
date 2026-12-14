// App.js
import React, { useEffect, useRef, useState } from "react";
import { TouchableOpacity, Text, Animated, Pressable } from "react-native";
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from '@expo/vector-icons';
import { View } from "react-native";
import { StyleSheet } from "react-native";
import { Glass, ICE, MAUVE } from "./components/Glass"; 
import { useSafeAreaInsets } from "react-native-safe-area-context";

import LoginScreen from "./screens/LoginScreen";
import RegisterScreen from "./screens/RegisterScreen";
import HomeScreen from "./screens/HomeScreen"; 
import ProfileScreen from "./screens/ProfileScreen"; 
import PreferencesScreen from "./screens/PreferencesScreen";
import EventsScreen from './screens/EventsScreen';
import EventDetailsScreen from './screens/EventDetailsScreen';
import SavedEventsScreen from './screens/SavedEventsScreen';
import LocationScreen from "./screens/LocationScreen";
import AccessibilityFiltersScreen from "./screens/AccessibilityFiltersScreen";
import SavedEventsCalendarScreen from "./screens/SavedEventsCalendarScreen";
import ReviewsScreen from './screens/ReviewsScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const BLUE = "#0492c2";

// Screens that need bottom tabs
const BAR_H = 64;
const PAD = 6;

function GlassTabBar({ state, descriptors, navigation }) {
  const [barW, setBarW] = useState(0);
  const x = useRef(new Animated.Value(0)).current;
  const count = state.routes.length;
  const itemW = barW > 0 ? (barW - PAD * 2) / count : 0;

  useEffect(() => {
    if (!itemW) return;
    Animated.spring(x, {
      toValue: state.index * itemW,
      stiffness: 220,
      damping: 20,
      mass: 0.8,
      useNativeDriver: true,
    }).start();
  }, [state.index, itemW]);

  return (
    <View
      style={{ position: "absolute", left: 28, right: 28, bottom: 8, height: BAR_H }}
      onLayout={(e) => setBarW(e.nativeEvent.layout.width)}
    >
      <Glass
        tint="rgba(255,255,255,0.15)"
        style={[StyleSheet.absoluteFill, { borderRadius: BAR_H / 2 }]}
      />

      {/* sliding capsule */}
      {itemW > 0 && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: PAD,
            bottom: PAD,
            left: PAD,
            width: itemW,
            borderRadius: (BAR_H - PAD * 2) / 2,
            backgroundColor: "rgba(120,120,128,0.22)",
            transform: [{ translateX: x }],
          }}
        />
      )}

      <View style={{ flex: 1, flexDirection: "row", paddingHorizontal: PAD }}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const { options } = descriptors[route.key];

          const onPress = () => {
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
            >
              {options.tabBarIcon?.({
                focused,
                color: focused ? ICE : "rgba(74,68,83,0.55)",
                size: 26,
              })}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <GlassTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen
        name="Events"
        component={EventsScreen}
        options={{ tabBarIcon: ({ color }) => <Ionicons name="home-outline" color={color} size={26} /> }}
      />
      <Tab.Screen
        name="ForYou"
        component={HomeScreen}
        options={{ tabBarIcon: ({ color }) => <Ionicons name="sparkles-outline" color={color} size={26} /> }}
      />
      <Tab.Screen
        name="Favorites"
        component={SavedEventsScreen}
        options={{ tabBarIcon: ({ color }) => <Ionicons name="heart-outline" color={color} size={26} /> }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ tabBarIcon: ({ color }) => <Ionicons name="person-outline" color={color} size={26} /> }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator initialRouteName="Login" screenOptions={{ animation: "none" }}>
          {/* Auth screens */}
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Register" component={RegisterScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Preferences" component={PreferencesScreen} options={{ headerShown: false }} />
          <Stack.Screen name="AccessibilityFilters" component={AccessibilityFiltersScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Location" component={LocationScreen} options={{ headerShown: false }} />

          {/* Main app with bottom tabs */}
          <Stack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />

          {/* Screens that push on top (no bottom bar) */}
          <Stack.Screen
            name="EventDetails"
            component={EventDetailsScreen}
            options={({ navigation }) => ({
              title: "Event Details",
              headerShown: true,
              headerBackTitleVisible: false,
              headerTintColor: BLUE,
              headerStyle: { backgroundColor: "#fff" },
              headerLeft: () => (
                <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginLeft: 10 }}>
                  <Ionicons name="arrow-back" size={24} color={BLUE} />
                </TouchableOpacity>
              ),
            })}
          />
          <Stack.Screen name="SavedEventsCalendar" component={SavedEventsCalendarScreen} options={{ headerShown: false }} />
          <Stack.Screen name="ReviewsScreen" component={ReviewsScreen} options={{ headerShown: false }} /> 
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}