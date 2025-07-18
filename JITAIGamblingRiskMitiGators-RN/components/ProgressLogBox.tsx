import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, TextInput } from "react-native";
import { Colors } from "@/constants/Colors";
import { Ionicons } from "@expo/vector-icons";

const StarRating = ({ rating, maxStars, onChange, disabled }: { 
  rating: number; 
  maxStars: number; 
  onChange?: (rating: number) => void;
  disabled?: boolean;
}) => {
  return (
    <View style={{ flexDirection: 'row' }}>
      {[...Array(maxStars)].map((_, index) => (
        <TouchableOpacity
          key={index}
          onPress={() => !disabled && onChange?.(index + 1)}
          disabled={disabled}
        >
          <Ionicons
            name={index < rating ? "star" : "star-outline"}
            style={{ margin: 4 }}
            size={30}
            color="gold"
          />
        </TouchableOpacity>
      ))}
    </View>
  );
};

export function ProgressLogBox({
  initialWeight,
  initialFeelBetterValue,
  date,
  viewOnly,
  onSave,
  onHistoryPress,
}: {
  initialWeight: number | null;
  initialFeelBetterValue: number;
  date: string;
  viewOnly: boolean;
  onSave: (newWeight: number | null, newFeelBetterValue: number) => void;
  onHistoryPress: () => void;
}) {
  const [weight, setWeight] = useState(initialWeight);
  const [feelBetterValue, setFeelBetterValue] = useState(initialFeelBetterValue || 0);
  const [showWeightInput, setShowWeightInput] = useState(false);

  return (
    <View style={styles.progressBox}>
	  { viewOnly ? (
		<Text style={styles.date}>{date}</Text>
	  ) : null}
      { !viewOnly ? (
		<View style={styles.header}>
		  <View style={{ flex: 1 }} />
		  
		  <TouchableOpacity onPress={onHistoryPress} style={styles.historyBtn}>
		    <Ionicons name="time-outline" size={24} color={Colors.light.primary} />
		  </TouchableOpacity>
      	</View>
	  ) : null }
      

      {/* Feel Better Rating */}
      <View style={styles.logDetail}>
        { !viewOnly ? (
			<Text style={styles.label}>How are you feeling?</Text>
		): null }
        <StarRating
          rating={feelBetterValue}
          maxStars={5}
          onChange={(rating) => !viewOnly && setFeelBetterValue(Math.round(rating))}
        />
        {viewOnly && initialWeight !== null && (
          <Text style={styles.weightText}>{initialWeight} lbs</Text>
        )}
      </View>

      {/* Collapsible Weight Input */}
      {!viewOnly && (
        <>
          <TouchableOpacity 
            style={styles.toggleButton}
            onPress={() => setShowWeightInput(!showWeightInput)}
          >
            <Ionicons 
              name={showWeightInput ? "chevron-up" : "chevron-down"} 
              size={20} 
              color={Colors.light.secondary} 
            />
            <Text style={styles.toggleButtonText}>
              {showWeightInput ? "Show Less" : "Show More"}
            </Text>
          </TouchableOpacity>

          {showWeightInput && (
            <View style={styles.weightInputContainer}>
              <Text style={styles.label}>Weight (lbs)</Text>
              <TextInput
                style={styles.input}
                value={weight?.toString() ?? ''}
                onChangeText={(text) => setWeight(Number(text) || initialWeight || 0)}
                keyboardType="numeric"
                placeholder="Weight"
              />
            </View>
          )}
        </>
      )}

      {/* Save Button */}
      { !viewOnly ? (
      <TouchableOpacity style={styles.saveButton} onPress={() => onSave(weight, feelBetterValue)}>
            <Text style={styles.saveButtonText}>Save</Text>
          </TouchableOpacity>
      ) : null }
      
    </View>
  );
}

const styles = StyleSheet.create({
  progressBox: {
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.light.white,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
    marginBottom: 10,
  },
  date: {
    fontSize: 14,
    fontWeight: "500",
    color: Colors.light.secondary,
	  marginBottom: 10,
  },
  historyBtn: {
    padding: 5,
  },
  logDetail: {
    alignItems: "center",
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.light.secondary,
    marginBottom: 5,
  },
  value: {
    fontSize: 18,
    fontWeight: "bold",
    color: Colors.light.primary,
  },
  saveButton: {
    marginTop: 15,
    backgroundColor: Colors.light.button,
    alignSelf: 'center',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: "center",
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: "bold",
    color: Colors.light.white,
  },
  toggleButton: {
    flexDirection: 'row',
    alignSelf: 'center',
    alignItems: 'center',
    padding: 10,
    marginVertical: 5,
  },
  toggleButtonText: {
    color: Colors.light.secondary,
    marginLeft: 5,
    marginTop: 1,
    fontSize: 14,
  },
  weightInputContainer: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 15,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.light.tertiary,
    borderRadius: 8,
    padding: 10,
    width: 80,
    textAlign: 'center',
    fontSize: 16,
    marginTop: 2,
  },
  weightText: {
    fontSize: 14,
    color: Colors.light.secondary,
    marginTop: 20,
    fontWeight: '400',
  },
});
