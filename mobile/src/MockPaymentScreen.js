
import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from 'react-native';

export default function MockPaymentScreen({
  amount,
  onSuccess,
  onCancel,
}) {
  const [loading, setLoading] = useState(false);

  function simulatePayment(result) {
    setLoading(true);

    setTimeout(() => {
      setLoading(false);

      if (result === 'success') {
        const payment = {
          paymentId: 'MOCK_' + Date.now(),
          amount,
          status: 'success',
          method: 'Mock UPI',
          createdAt: new Date().toISOString(),
        };

        Alert.alert('Payment Successful', 'Your demo payment was successful!', [
          {
            text: 'OK',
            onPress: () => onSuccess?.(payment),
          },
        ]);
      } else if (result === 'failure') {
        Alert.alert('Payment Failed', 'Demo payment failed. Please try again.');
      } else {
        onCancel?.();
        Alert.alert('Payment Cancelled', 'You cancelled the payment.');
      }
    }, 1200);
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>WaterCare Checkout</Text>

      <Text style={styles.amount}>
        ₹{Number(amount).toFixed(2)}
      </Text>

      <Text style={styles.subtitle}>
        Demo Payment Gateway
      </Text>

      {loading ? (
        <ActivityIndicator size="large" color="#087E8B" />
      ) : (
        <>
          <TouchableOpacity
            style={styles.success}
            onPress={() => simulatePayment('success')}
          >
            <Text style={styles.buttonText}>Simulate Successful Payment</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.failure}
            onPress={() => simulatePayment('failure')}
          >
            <Text style={styles.buttonText}>Simulate Failed Payment</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancel}
            onPress={() => simulatePayment('cancel')}
          >
            <Text style={styles.cancelText}>Cancel Payment</Text>
          </TouchableOpacity>
        </>
      )}

      <Text style={styles.note}>
        Educational demo only. No real money is charged.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 22,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    margin: 15,
    elevation: 3,
    gap: 14,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#123047',
    textAlign: 'center',
  },
  amount: {
    fontSize: 34,
    fontWeight: 'bold',
    color: '#087E8B',
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
    color: '#777',
  },
  success: {
    backgroundColor: '#087E8B',
    padding: 15,
    borderRadius: 10,
  },
  failure: {
    backgroundColor: '#D9534F',
    padding: 15,
    borderRadius: 10,
  },
  cancel: {
    padding: 13,
    borderWidth: 1,
    borderColor: '#777',
    borderRadius: 10,
  },
  buttonText: {
    color: '#FFF',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  cancelText: {
    color: '#555',
    textAlign: 'center',
  },
  note: {
    fontSize: 11,
    color: '#888',
    textAlign: 'center',
  },
});
