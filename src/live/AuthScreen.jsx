import React, { useState } from 'react';
import { Modal } from '../components/common.jsx';
import { signIn, signUp } from './api.js';
import { friendlyError } from './format.js';

export default function AuthScreen({ onClose, notify }) {
  const [mode, setMode] = useState('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Enter a valid email address.');
    if (password.length < 8) return setError('Password must be at least 8 characters.');
    setBusy(true);
    try {
      if (mode === 'in') {
        await signIn(email, password);
        notify('Signed in.');
        onClose();
      } else {
        const { needsConfirm } = await signUp(email, password);
        if (needsConfirm) { notify('Account created. Check your email to confirm, then sign in.'); setMode('in'); }
        else { notify('Account created.'); onClose(); }
      }
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={mode === 'in' ? 'Sign in' : 'Create account'} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <label>Email<input className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus /></label>
        <label>Password<input className="input" type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {error && <div className="form-error" role="alert">{error}</div>}
        <button className="primary wide" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'in' ? 'Sign in' : 'Create account'}</button>
        <button className="textbtn" type="button" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setError(''); }}>
          {mode === 'in' ? 'New here? Create an account' : 'Already have an account? Sign in'}
        </button>
        <p className="hint">Your password is handled by Supabase Auth. This app never stores it.</p>
      </form>
    </Modal>
  );
}
