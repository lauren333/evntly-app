import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export default function ReviewCard({ review, canEdit = false, onEdit, onDelete, isEditing, isGeneric = false }) {
  const isSpanishCity = ["Madrid", "Barcelona", "Valencia"].includes(review.city);

  const showEventName = !isGeneric && !!review.event_name;
  const showEdit = canEdit && !isEditing;

  return (
    <View style={styles.card}>
      {showEdit && (
        <TouchableOpacity style={styles.editButton} onPress={() => onEdit(review)} hitSlop={10}>
          <Text style={styles.editText}>Edit</Text>
        </TouchableOpacity>
      )}

      {/* Event name bubble (profile only) */}
      {showEventName && (
        <View style={styles.eventRow}>
          <Ionicons name="ticket-outline" size={14} color="#0492c2" />
          <Text style={styles.eventName}>{review.event_name}</Text>
        </View>
      )}

      {/* Title + stars */}
      <View style={styles.titleRow}>
        <Text style={styles.title}>{review.title}</Text>
        <View style={styles.starsRow}>
          {Array.from({ length: 5 }, (_, i) => (
            <Ionicons
              key={i}
              name={i < review.rating ? "star" : "star-outline"}
              size={16}
              color="black"
              style={{ marginRight: 2 }}
            />
          ))}
        </View>
      </View>

      <Text style={styles.comment}>{review.comment}</Text>

      {/* Date + city or username */}
      <View style={styles.userDateRow}>
        <Text style={styles.date}>{new Date(review.created_at).toLocaleDateString()}</Text>
        {isGeneric ? (
          <Text style={styles.username}>
            {review.username || (isSpanishCity ? "Anónimo" : "Anonymous")}
          </Text>
        ) : (
          !!review.city && (
            <View style={styles.cityRow}>
              <Ionicons name="location-outline" size={14} color="#555" />
              <Text style={[styles.username, { marginLeft: 3 }]}>{review.city}</Text>
            </View>
          )
        )}
      </View>

      {!isGeneric && isEditing && canEdit && (
        <TouchableOpacity onPress={() => onDelete(review)} style={styles.deleteButton}>
          <Text style={styles.deleteText}>Delete Review</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: "#fff", paddingHorizontal: 12, paddingTop: 10, paddingBottom: 14, borderRadius: 12 },
  editButton: { alignSelf: "flex-end", marginBottom: 6 }, // top right corner
  editText: { fontSize: 12, color: "#0492c2", fontWeight: "400" },
  eventRow: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start", // box is only as wide as the name
    maxWidth: "100%",
    marginBottom: 10,
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: "rgba(4, 146, 194, 0.09)",
  },
  eventName: {
    flexShrink: 1, // long names wrap inside the box
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 17,
    color: "#0492c2",
  },
  titleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { flex: 1, fontSize: 15, fontWeight: "500", color: "#222" },
  starsRow: { flexDirection: "row", marginLeft: 8 },
  comment: { fontSize: 14, fontWeight: "300", color: "#333", lineHeight: 20, marginTop: 6 },
  userDateRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 10 },
  cityRow: { flexDirection: "row", alignItems: "center" },
  username: { fontWeight: "300", fontSize: 12, color: "#555" },
  date: { fontWeight: "300", fontSize: 12, color: "#666" },
  deleteButton: { alignSelf: "flex-start", marginTop: 12 },
  deleteText: { fontSize: 13, color: "red", fontWeight: "300" },
});