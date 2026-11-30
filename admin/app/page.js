
'use client';

import { useEffect, useState } from 'react';

import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from 'firebase/auth';

import {
  collection,
  getDocs,
  doc,
  updateDoc
} from 'firebase/firestore';

import { auth, db } from '../lib/firebase';

export default function Home() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');

  const [orders, setOrders] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [services, setServices] = useState([]);

  const [tab, setTab] = useState('Orders');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // CHECK LOGIN
  useEffect(() => {
    return onAuthStateChanged(auth, setUser);
  }, []);

  // LOAD DATA AFTER LOGIN
  useEffect(() => {
    if (user) refresh();
  }, [user]);

  // LOAD EACH COLLECTION SEPARATELY
  async function refresh() {
    setLoading(true);

    const collections = [
      { name: 'orders', setter: setOrders },
      { name: 'users', setter: setDealers },
      { name: 'services', setter: setServices }
    ];

    for (const item of collections) {
      try {
        const snapshot = await getDocs(
          collection(db, item.name)
        );

        let records = snapshot.docs.map(x => ({
          id: x.id,
          ...x.data()
        }));

        if (item.name === 'users') {
          records = records.filter(
            x => x.role === 'Dealer'
          );
        }

        item.setter(records);

        console.log(
          `SUCCESS: ${item.name}: ${records.length} records`
        );

      } catch (err) {
        console.error(
          `FAILED: ${item.name}`,
          err.code,
          err.message
        );

        setError(
          `${item.name}: ${err.code || err.message}`
        );
      }
    }

    setLoading(false);
  }

  // UPDATE ORDER STATUS
  async function status(id, value) {
    try {
      await updateDoc(doc(db, 'orders', id), {
        status: value
      });

      await refresh();
    } catch (err) {
      setError(err.message);
    }
  }

  // APPROVE OR REJECT DEALER
  async function approve(id, value) {
    try {
      await updateDoc(doc(db, 'users', id), {
        status: value
      });

      await refresh();
    } catch (err) {
      setError(err.message);
    }
  }

  // UPDATE SERVICE STATUS
  async function serviceStatus(id, value) {
    try {
      await updateDoc(doc(db, 'services', id), {
        status: value
      });

      await refresh();
    } catch (err) {
      setError(err.message);
    }
  }

  // LOGIN SCREEN
  if (!user) {
    return (
      <main className="wrap">
        <h1>💧 WaterCare Admin</h1>

        <div className="card" style={{ maxWidth: 420 }}>
          <h2>Admin sign in</h2>

          <p className="muted">
            Sign in with your Admin account.
          </p>

          <input
            placeholder="Email"
            value={email}
            onChange={e => setEmail(e.target.value)}
          />

          <br />

          <input
            placeholder="Password"
            type="password"
            value={pass}
            onChange={e => setPass(e.target.value)}
          />

          <br />

          <button
            onClick={async () => {
              try {
                setError('');

                await signInWithEmailAndPassword(
                  auth,
                  email.trim(),
                  pass
                );

              } catch (err) {
                setError(err.message);
              }
            }}
          >
            Sign in
          </button>

          <p>{error}</p>
        </div>
      </main>
    );
  }

  // ADMIN DASHBOARD
  return (
    <main className="wrap">

      <div className="top">
        <div>
          <h1>WaterCare Admin</h1>
          <p className="muted">
            Orders · Dealer approvals · Service desk
          </p>
        </div>

        <button onClick={() => signOut(auth)}>
          Sign out
        </button>
      </div>

      {error && (
        <div className="card">
          <p style={{ color: 'red' }}>{error}</p>
          <button onClick={() => setError('')}>
            Clear error
          </button>
        </div>
      )}

      <div className="grid">
        <div className="card">
          <h2>{orders.length}</h2>
          <p className="muted">Total orders</p>
        </div>

        <div className="card">
          <h2>
            {dealers.filter(x => x.status === 'pending').length}
          </h2>
          <p className="muted">Pending dealers</p>
        </div>

        <div className="card">
          <h2>{services.length}</h2>
          <p className="muted">Service requests</p>
        </div>
      </div>

      <button onClick={refresh} disabled={loading}>
        {loading ? 'Loading...' : 'Refresh data'}
      </button>

      <div>
        {['Orders', 'Dealers', 'Services'].map(t => (
          <button key={t} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'Orders' && (
        <div className="card">
          <h2>Manage orders</h2>

          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Total</th>
                <th>Status</th>
                <th>Update</th>
              </tr>
            </thead>

            <tbody>
              {orders.map(o => (
                <tr key={o.id}>
                  <td>{o.id.slice(-7)}</td>
                  <td>
                    {o.customerName}
                    <br />
                    <span className="muted">{o.role}</span>
                  </td>
                  <td>₹{o.total}</td>
                  <td>{o.status}</td>
                  <td>
                    <select
                      value={o.status || 'Placed'}
                      onChange={e =>
                        status(o.id, e.target.value)
                      }
                    >
                      {[
                        'Placed',
                        'Confirmed',
                        'Packed',
                        'Shipped',
                        'Delivered',
                        'Cancelled'
                      ].map(x => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'Dealers' && (
        <div className="card">
          <h2>Dealer applications</h2>

          {dealers.map(d => (
            <div className="card" key={d.id}>
              <b>{d.name}</b> · {d.email}

              <p className="muted">
                Status: {d.status}
              </p>

              {d.status === 'pending' && (
                <>
                  <button
                    onClick={() => approve(d.id, 'approved')}
                  >
                    Approve
                  </button>

                  <button
                    className="red"
                    onClick={() => approve(d.id, 'rejected')}
                  >
                    Reject
                  </button>
                </>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'Services' && (
        <div className="card">
          <h2>Service desk</h2>

          {services.map(s => (
            <div className="card" key={s.id}>
              <b>{s.name}</b>

              <p>
                {s.type} · {s.status}
              </p>

              <select
                value={s.status || 'Requested'}
                onChange={e =>
                  serviceStatus(s.id, e.target.value)
                }
              >
                {[
                  'Requested',
                  'Assigned',
                  'In progress',
                  'Completed',
                  'Cancelled'
                ].map(x => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </div>
          ))}
        </div>
      )}

    </main>
  );
}
