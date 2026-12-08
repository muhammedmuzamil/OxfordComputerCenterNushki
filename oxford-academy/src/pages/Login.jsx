import { useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [userProfile, setUserProfile] = useState(null);

  async function handleLogin(e) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setErrorMsg(error.message);
      setLoading(false);
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, full_name, role')
      .eq('id', data.user.id)
      .single();

    if (profileError) {
      setErrorMsg(profileError.message);
    } else {
      setUserProfile(profile);
    }

    setLoading(false);
  }

  return (
    <div style={{ maxWidth: 380, margin: '40px auto', padding: 20 }}>
      <h2>Oxford Academy Nushki - Login</h2>

      <form onSubmit={handleLogin}>
        <div style={{ marginBottom: 12 }}>
          <label>Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{ width: '100%', padding: 8, marginTop: 4 }}
          />
        </div>

        <div style={{ marginBottom: 12 }}>
          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{ width: '100%', padding: 8, marginTop: 4 }}
          />
        </div>

        <button type="submit" disabled={loading} style={{ padding: '8px 16px' }}>
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>

      {errorMsg && <p style={{ color: 'red', marginTop: 12 }}>{errorMsg}</p>}

      {userProfile && (
        <div style={{ marginTop: 16, padding: 12, border: '1px solid #ccc' }}>
          <p><strong>Name:</strong> {userProfile.full_name}</p>
          <p><strong>Role:</strong> {userProfile.role}</p>
        </div>
      )}
    </div>
  );
}