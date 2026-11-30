
import React, { useEffect, useState } from 'react';
import MockPaymentScreen from './src/MockPaymentScreen';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  Alert,
  ScrollView,
  ActivityIndicator
} from 'react-native';

import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut
} from 'firebase/auth';

import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  query,
  where,
  serverTimestamp
} from 'firebase/firestore';

// IMPORTANT: App.js and firebase.js are in the same src folder.
import { auth, db } from './src/firebase';

const blue = '#1266D5';

const categoryImages = {
  Purifiers: 'https://unsplash.com/photos/Ue6zqX77Ykc/download?force=true',
  Dispensers: 'https://unsplash.com/photos/tU-7tQgL-eU/download?force=true',
  Pumps: 'https://unsplash.com/photos/M4pMX0wMeVk/download?force=true',
  Filters: 'https://unsplash.com/photos/wzcyEpk2eWw/download?force=true',
  Spares: 'https://unsplash.com/photos/pmAMt2GhIZM/download?force=true',
};

const seed = [
  ['AquaPure RO+UV 8L', 'Purifiers', 8999, 6999, 'https://images.unsplash.com/photo-1624948465027-6f9b4e1a8b2d?w=600'],
  ['AquaPure RO 7L', 'Purifiers', 7499, 5899, 'https://images.unsplash.com/photo-1581092921461-eab62e97a780?w=600'],
  ['Crystal UV 10L', 'Purifiers', 6499, 4999, 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=600'],
  ['Smart RO 12L', 'Purifiers', 11999, 9499, 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=600'],
  ['Copper RO 10L', 'Purifiers', 13999, 10999, 'https://images.unsplash.com/photo-1523362628745-0c100150b504?w=600']
];

const categories = [
  'Purifiers',
  'Dispensers',
  'Pumps',
  'Filters',
  'Spares'
];

const products = Array.from({ length: 55 }, (_, i) => {
  const b = seed[i % seed.length];
  const c = categories[i % 5];

  return {
    id: 'p' + (i + 1),
    name: i < 5
      ? b[0]
      : `${['Aqua', 'Crystal', 'Pure', 'Smart', 'Hydro'][i % 5]} ${c.slice(0, -1)} ${i + 1}`,
    category: c,
    price: b[2] + (i % 7) * 350,
    wholesalePrice: b[3] + (i % 7) * 250,
    image: categoryImages[c],
    description: 'Reliable water-care product with quality-tested components.'
  };
});

function Btn({ title, onPress, secondary = false }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        backgroundColor: secondary ? '#EAF2FF' : blue,
        padding: 13,
        borderRadius: 10,
        marginVertical: 5
      }}
    >
      <Text
        style={{
          color: secondary ? blue : 'white',
          fontWeight: '700',
          textAlign: 'center'
        }}
      >
        {title}
      </Text>
    </TouchableOpacity>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);

  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('Customer');

  const [tab, setTab] = useState('Shop');
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [busy, setBusy] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [showPayment, setShowPayment] = useState(false);

  // 1. CHECK FIREBASE LOGIN SESSION AND LOAD PROFILE

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setProfile(null);
      setBusy(true);

      if (u) {
        try {
          const snapshot = await getDoc(doc(db, 'users', u.uid));

          if (snapshot.exists()) {
            setProfile(snapshot.data());
          }
        } catch (error) {
          console.log('Profile loading error:', error.message);
          Alert.alert('Profile error', error.message);
        }
      }

      setBusy(false);
    });

    return unsubscribe;
  }, []);

  // 2. LOAD CUSTOMER ORDERS

  useEffect(() => {
    if (user) {
      loadOrders();
    } else {
      setOrders([]);
    }
  }, [user]);

  async function loadOrders() {
    if (!user) return;

    try {
      const q = query(
        collection(db, 'orders'),
        where('userId', '==', user.uid)
      );

      const snapshot = await getDocs(q);

      setOrders(
        snapshot.docs.map(x => ({
          id: x.id,
          ...x.data()
        })).sort(
          (a, b) =>
            (b.createdAt?.seconds || 0) -
            (a.createdAt?.seconds || 0)
        )
      );
    } catch (error) {
      console.log('Order loading error:', error.message);
    }
  }

  // 3. REGISTER NEW CUSTOMER OR DEALER

  async function register() {
    if (!name.trim() || !email.trim() || !pass) {
      Alert.alert('Missing details', 'Please enter your name, email and password.');
      return;
    }

    if (pass.length < 6) {
      Alert.alert('Invalid password', 'Password must contain at least 6 characters.');
      return;
    }

    try {
      setProfileLoading(true);

      const credential = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        pass
      );

      const p = {
        name: name.trim(),
        email: email.trim(),
        role,
        status: role === 'Dealer' ? 'pending' : 'active',
        createdAt: serverTimestamp()
      };

      await setDoc(doc(db, 'users', credential.user.uid), p);

      setProfile(p);

      Alert.alert(
        'Account created',
        role === 'Dealer'
          ? 'Dealer account is awaiting admin approval.'
          : 'Welcome to WaterCare!'
      );

    } catch (error) {
      Alert.alert('Registration error', error.message);
    } finally {
      setProfileLoading(false);
    }
  }

  // 4. LOGIN EXISTING ACCOUNT

  async function login() {
    if (!email.trim() || !pass) {
      Alert.alert('Missing details', 'Enter your email and password.');
      return;
    }

    try {
      setProfileLoading(true);

      await signInWithEmailAndPassword(
        auth,
        email.trim(),
        pass
      );

    } catch (error) {
      Alert.alert('Login failed', error.message);
    } finally {
      setProfileLoading(false);
    }
  }

  // 5. CREATE MISSING PROFILE FOR AN EXISTING LOGIN

  async function completeProfile() {
    if (!user) return;

    try {
      setProfileLoading(true);

      const userName =
        name.trim() || user.email?.split('@')[0] || 'WaterCare Customer';

      const p = {
        name: userName,
        email: user.email || email.trim(),
        role,
        status: role === 'Dealer' ? 'pending' : 'active',
        createdAt: serverTimestamp()
      };

      await setDoc(doc(db, 'users', user.uid), p);

      setProfile(p);

      Alert.alert(
        'Profile created',
        'Your WaterCare profile has been created successfully.'
      );

    } catch (error) {
      Alert.alert('Profile creation failed', error.message);
    } finally {
      setProfileLoading(false);
    }
  }

  // 6. SIGN OUT

  async function logout() {
    try {
      await signOut(auth);

      setProfile(null);
      setUser(null);
      setCart([]);
      setOrders([]);
      setEmail('');
      setPass('');
      setName('');
      setRole('Customer');
      setTab('Shop');

    } catch (error) {
      Alert.alert('Sign out failed', error.message);
    }
  }

  // 7. ADD PRODUCT TO CART

  function addToCart(p) {
    setCart(old => {
      const found = old.find(x => x.id === p.id);

      return found
        ? old.map(x =>
            x.id === p.id
              ? { ...x, qty: x.qty + 1 }
              : x
          )
        : [...old, { ...p, qty: 1 }];
    });
  }

  // 8. CALCULATE PRODUCT PRICE

  function price(p) {
    return profile?.role === 'Dealer'
      ? p.wholesalePrice
      : p.price;
  }

  // 9. CHECKOUT

  function checkout() {
    if (!cart.length) {
      return Alert.alert('Cart is empty');
    }

    if (!profile || !user) return;

    // Open the simulated payment screen. No order is saved until
    // the user completes the demo payment successfully.
    setShowPayment(true);
  }

  async function completeDemoOrder(payment) {
    if (!cart.length || !profile || !user) return;

    try {
      const total = cart.reduce(
        (sum, p) => sum + price(p) * p.qty,
        0
      );

      await addDoc(collection(db, 'orders'), {
        userId: user.uid,
        customerName: profile.name,
        role: profile.role,
        items: cart.map(p => ({
          productId: p.id,
          name: p.name,
          qty: p.qty,
          unitPrice: price(p)
        })),
        total,
        status: 'Placed',
        paymentStatus: 'Paid (Demo)',
        paymentId: payment.paymentId,
        paymentMethod: payment.method || 'Mock Payment',
        paymentType: 'SIMULATED - NOT A REAL PAYMENT',
        createdAt: serverTimestamp()
      });

      setCart([]);
      setShowPayment(false);
      await loadOrders();
      setTab('Orders');

      Alert.alert(
        'Demo order placed',
        'The simulated payment was successful and your order was saved. No real money was charged.'
      );
    } catch (error) {
      Alert.alert('Order saving failed', error.message);
    }
  }

  // 10. BOOK SERVICE

  async function bookService() {
    try {
      await addDoc(collection(db, 'services'), {
        userId: user.uid,
        name: profile.name,
        email: profile.email,
        type: 'Water purifier service',
        status: 'Requested',
        createdAt: serverTimestamp()
      });

      Alert.alert(
        'Request submitted',
        'Our service team will contact you.'
      );

    } catch (error) {
      Alert.alert('Service error', error.message);
    }
  }

  // LOADING SCREEN

  if (busy) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={blue} />
        <Text style={styles.muted}>Loading WaterCare...</Text>
      </SafeAreaView>
    );
  }

  // LOGIN AND REGISTRATION SCREEN

  if (!user) {
    return (
      <SafeAreaView style={styles.page}>
        <ScrollView keyboardShouldPersistTaps="handled">

          <Text style={styles.logo}>💧 WaterCare</Text>

          <Text style={styles.heading}>Welcome</Text>

          <Text style={styles.muted}>
            Sign in or create your account
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Full name (for registration)"
            value={name}
            onChangeText={setName}
          />

          <TextInput
            style={styles.input}
            placeholder="Email"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />

          <TextInput
            style={styles.input}
            placeholder="Password (6+ characters)"
            secureTextEntry
            value={pass}
            onChangeText={setPass}
          />

          <Text style={styles.productName}>Choose account type</Text>

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Btn
                title="Customer"
                secondary={role !== 'Customer'}
                onPress={() => setRole('Customer')}
              />
            </View>

            <View style={{ flex: 1 }}>
              <Btn
                title="Dealer"
                secondary={role !== 'Dealer'}
                onPress={() => setRole('Dealer')}
              />
            </View>
          </View>

          <Btn
            title={profileLoading ? 'Please wait...' : 'Login'}
            onPress={login}
          />

          <Btn
            title={profileLoading ? 'Please wait...' : 'Create account'}
            secondary
            onPress={register}
          />

        </ScrollView>
      </SafeAreaView>
    );
  }

  // MISSING PROFILE RECOVERY SCREEN

  if (!profile) {
    return (
      <SafeAreaView style={styles.page}>
        <ScrollView keyboardShouldPersistTaps="handled">

          <Text style={styles.logo}>💧 WaterCare</Text>

          <Text style={styles.heading}>Complete Your Profile</Text>

          <Text style={styles.muted}>
            Your login is successful, but your Firestore profile
            has not been created yet.
          </Text>

          <Text style={styles.productName}>
            Logged in email: {user.email}
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Your full name"
            value={name}
            onChangeText={setName}
          />

          <Text style={styles.productName}>Choose account type</Text>

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Btn
                title="Customer"
                secondary={role !== 'Customer'}
                onPress={() => setRole('Customer')}
              />
            </View>

            <View style={{ flex: 1 }}>
              <Btn
                title="Dealer"
                secondary={role !== 'Dealer'}
                onPress={() => setRole('Dealer')}
              />
            </View>
          </View>

          <Btn
            title={profileLoading ? 'Creating...' : 'Create My Profile'}
            onPress={completeProfile}
          />

          <Btn
            title="Sign Out"
            secondary
            onPress={logout}
          />

        </ScrollView>
      </SafeAreaView>
    );
  }

  // DEALER APPROVAL SCREEN

  if (profile.role === 'Dealer' && profile.status !== 'approved') {
    return (
      <SafeAreaView style={styles.center}>

        <Text style={styles.logo}>💧 WaterCare</Text>

        <Text style={styles.heading}>Dealer Application</Text>

        <Text style={styles.muted}>
          Your dealer application status: {profile.status}
        </Text>

        <Text style={styles.muted}>
          Admin approval is required before wholesale ordering.
        </Text>

        <Btn title="Sign Out" onPress={logout} />

      </SafeAreaView>
    );
  }

  // MAIN WATERCARE APPLICATION

  return (
    <SafeAreaView style={styles.page}>

      <View style={styles.header}>
        <Text style={styles.logo}>💧 WaterCare</Text>

        <Text style={styles.muted}>
          {profile.name} · {profile.role}
        </Text>
      </View>

      {/* SHOP */}

      {tab === 'Shop' && (
        <>
          <Text style={styles.heading}>Explore products</Text>

          <Text style={styles.muted}>
            55 water-care essentials
          </Text>

          <FlatList
            data={products}
            numColumns={2}
            keyExtractor={x => x.id}
            contentContainerStyle={{ paddingBottom: 80 }}

            renderItem={({ item: p }) => (
              <View style={styles.product}>

                <Image
                  source={{ uri: p.image }}
                  style={styles.productImage}
                  resizeMode="cover"
                />

                <Text style={styles.productName}>
                  {p.name}
                </Text>

                <Text style={styles.muted}>
                  {p.category}
                </Text>

                <Text style={styles.price}>
                  ₹{price(p).toLocaleString('en-IN')}
                </Text>

                {profile.role === 'Dealer' && (
                  <Text style={styles.small}>
                    Wholesale price
                  </Text>
                )}

                <Btn
                  title="Add to cart"
                  onPress={() => addToCart(p)}
                />

              </View>
            )}
          />
        </>
      )}

      {/* CART */}

      {tab === 'Cart' && (
        <ScrollView>

          {showPayment ? (
            <>
              <Btn
                title="Back to cart"
                secondary
                onPress={() => setShowPayment(false)}
              />
              <MockPaymentScreen
                amount={cart.reduce(
                  (sum, p) => sum + price(p) * p.qty,
                  0
                )}
                onSuccess={completeDemoOrder}
                onCancel={() => setShowPayment(false)}
              />
            </>
          ) : (
            <>
          <Text style={styles.heading}>
            Your cart ({cart.reduce((s, p) => s + p.qty, 0)})
          </Text>

          {cart.map(p => (
            <View style={styles.line} key={p.id}>

              <View style={{ flex: 1 }}>
                <Text style={styles.productName}>{p.name}</Text>

                <Text>
                  ₹{price(p)} × {p.qty}
                </Text>
              </View>

              <Btn title="+" onPress={() => addToCart(p)} />

              <Btn
                title="−"
                secondary
                onPress={() =>
                  setCart(c =>
                    c.flatMap(x =>
                      x.id === p.id
                        ? (x.qty > 1
                            ? [{ ...x, qty: x.qty - 1 }]
                            : [])
                        : [x]
                    )
                  )
                }
              />

            </View>
          ))}

          <Text style={styles.heading}>
            Total: ₹
            {cart.reduce(
              (s, p) => s + price(p) * p.qty,
              0
            ).toLocaleString('en-IN')}
          </Text>

          <Btn
            title="Continue to demo payment"
            onPress={checkout}
          />
            </>
          )}

        </ScrollView>
      )}

      {/* ORDERS */}

      {tab === 'Orders' && (
        <ScrollView>

          <Text style={styles.heading}>Order history</Text>

          {orders.length === 0 ? (
            <Text style={styles.muted}>No orders yet.</Text>
          ) : (
            orders.map(o => (
              <View style={styles.card} key={o.id}>

                <Text style={styles.productName}>
                  Order #{o.id.slice(-7)}
                </Text>

                <Text>
                  ₹{o.total} · {o.status}
                </Text>

                <Text style={styles.muted}>
                  {o.items?.map(
                    i => `${i.name} × ${i.qty}`
                  ).join(', ')}
                </Text>

              </View>
            ))
          )}

        </ScrollView>
      )}

      {/* SERVICE */}

      {tab === 'Service' && (
        <View>

          <Text style={styles.heading}>Book a service</Text>

          <Text style={styles.muted}>
            Request installation, repair or maintenance.
          </Text>

          <Btn
            title="Request purifier service"
            onPress={bookService}
          />

        </View>
      )}

      {/* PROFILE */}

      {tab === 'Profile' && (
        <ScrollView>

          <Text style={styles.heading}>My Account</Text>

          <View style={styles.card}>

            <Text style={styles.productName}>Personal details</Text>

            <Text style={styles.muted}>
              Name: {profile.name}
            </Text>

            <Text style={styles.muted}>
              Email: {profile.email}
            </Text>

            <Text style={styles.muted}>
              Account type: {profile.role}
            </Text>

            <Text style={styles.muted}>
              Status: {profile.status}
            </Text>

          </View>

          <Btn
            title="Sign Out"
            onPress={logout}
          />

          <Btn
            title="Register Another Account"
            secondary
            onPress={logout}
          />

        </ScrollView>
      )}

      {/* BOTTOM NAVIGATION */}

      <View style={styles.nav}>

        {['Shop', 'Cart', 'Orders', 'Service', 'Profile'].map(t => (
          <TouchableOpacity
            key={t}
            onPress={() => setTab(t)}
            style={styles.navItem}
          >
            <Text
              style={{
                color: tab === t ? blue : '#667085',
                fontWeight: tab === t ? '700' : '400'
              }}
            >
              {t === 'Cart' ? `Cart (${cart.length})` : t}
            </Text>
          </TouchableOpacity>
        ))}

      </View>

    </SafeAreaView>
  );
}

// STYLES

const styles = {
  page: {
    flex: 1,
    backgroundColor: '#F7F9FC',
    padding: 16
  },

  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#F7F9FC'
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12
  },

  logo: {
    fontSize: 22,
    fontWeight: '800',
    color: blue
  },

  heading: {
    fontSize: 23,
    fontWeight: '800',
    marginVertical: 12,
    color: '#172B4D'
  },

  muted: {
    color: '#667085',
    marginBottom: 8
  },

  input: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#D8DFEA',
    padding: 13,
    borderRadius: 10,
    marginVertical: 7
  },

  product: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 9,
    margin: 5,
    flex: 1,
    borderWidth: 1,
    borderColor: '#E5EAF1'
  },

  productImage: {
    width: '100%',
    height: 155,
    borderRadius: 8,
    backgroundColor: '#EDF2F7',
    alignSelf: 'stretch'
  },

  productName: {
    fontWeight: '700',
    color: '#172B4D',
    marginTop: 6
  },

  price: {
    fontWeight: '800',
    color: blue,
    marginTop: 4
  },

  small: {
    fontSize: 11,
    color: '#16804A'
  },

  nav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderColor: '#E5EAF1',
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 14
  },

  navItem: {
    paddingHorizontal: 3
  },

  card: {
    backgroundColor: 'white',
    padding: 14,
    borderRadius: 10,
    marginVertical: 6
  },

  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'white',
    padding: 8,
    marginVertical: 4,
    borderRadius: 8
  }
};
