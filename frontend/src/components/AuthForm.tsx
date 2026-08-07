'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Shirt, Mail, Lock, Loader2, ArrowRight, Sparkles } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useOnboardingStore } from '@/store/onboardingStore';
import { api } from '@/lib/api';

interface AuthFormProps {
  mode: 'login' | 'register';
}

export const AuthForm: React.FC<AuthFormProps> = ({ mode }) => {
  const router = useRouter();
  const { setAuth } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [unitPreference, setUnitPreference] = useState('C');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'register' && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsLoading(true);

    try {
      if (mode === 'register') {
        const res = await api.post('/auth/register/', {
          email,
          password,
          confirm_password: confirmPassword,
          unit_preference: unitPreference,
        });
        setAuth(res.data.user, res.data.tokens.access, res.data.tokens.refresh);
        useOnboardingStore.getState().triggerFirstSignup();
      } else {
        const res = await api.post('/auth/login/', { email, password });
        const access = res.data.access;
        const refresh = res.data.refresh;

        // Fetch user profile
        const profileRes = await api.get('/auth/profile/', {
          headers: { Authorization: `Bearer ${access}` },
        });

        setAuth(profileRes.data, access, refresh);
      }

      router.push('/closet');
    } catch (err: any) {
      if (err.response?.data) {
        const data = err.response.data;
        if (data.detail) {
          setError(data.detail);
        } else if (data.email) {
          setError(`Email: ${data.email[0]}`);
        } else if (data.password) {
          setError(`Password: ${data.password[0]}`);
        } else if (data.non_field_errors) {
          setError(data.non_field_errors[0]);
        } else {
          setError('Authentication failed. Please check your credentials.');
        }
      } else {
        setError('Network error. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-md editorial-card p-5 sm:p-8 rounded border border-hairline shadow-sm relative overflow-hidden"
    >
      {/* Header Logo */}
      <div className="flex flex-col items-center text-center mb-8">
        <div className="w-12 h-12 rounded bg-surface border border-hairline flex items-center justify-center text-accent mb-3 shadow-sm">
          <Shirt className="w-6 h-6 stroke-[1.5]" />
        </div>
        <h1 className="text-2xl font-display font-semibold italic text-ink">
          {mode === 'login' ? 'Welcome Back' : 'Create Account'}
        </h1>
        <p className="font-mono text-xs text-taupe mt-1.5 max-w-xs">
          {mode === 'login'
            ? 'Sign in to access your digital wardrobe & outfit recommendations'
            : 'Start cataloging your wardrobe with automated color & background extraction'}
        </p>
      </div>

      {error && (
        <div className="mb-6 p-3 rounded bg-red-50 border border-red-200 text-red-700 font-mono text-xs text-center">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 font-mono text-xs">
        {/* Email */}
        <div>
          <label className="block font-bold text-taupe mb-1.5 uppercase tracking-widest text-[10px]">
            Email Address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-taupe absolute left-3 top-2.5" />
            <input
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded bg-bg border border-hairline text-xs text-ink placeholder-taupe/60 focus:outline-none focus:border-accent transition-colors"
            />
          </div>
        </div>

        {/* Password */}
        <div>
          <label className="block font-bold text-taupe mb-1.5 uppercase tracking-widest text-[10px]">
            Password
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-taupe absolute left-3 top-2.5" />
            <input
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded bg-bg border border-hairline text-xs text-ink placeholder-taupe/60 focus:outline-none focus:border-accent transition-colors"
            />
          </div>
        </div>

        {/* Confirm Password (Register mode) */}
        {mode === 'register' && (
          <div>
            <label className="block font-bold text-taupe mb-1.5 uppercase tracking-widest text-[10px]">
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-taupe absolute left-3 top-2.5" />
              <input
                type="password"
                required
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded bg-bg border border-hairline text-xs text-ink placeholder-taupe/60 focus:outline-none focus:border-accent transition-colors"
              />
            </div>
          </div>
        )}

        {/* Temperature unit preference (Register mode) */}
        {mode === 'register' && (
          <div>
            <label className="block font-bold text-taupe mb-1.5 uppercase tracking-widest text-[10px]">
              Temperature Units
            </label>
            <div className="grid grid-cols-2 gap-2 font-sans">
              <button
                type="button"
                onClick={() => setUnitPreference('C')}
                className={`py-2 rounded text-xs font-semibold uppercase tracking-wider border transition-all ${
                  unitPreference === 'C'
                    ? 'bg-accent text-white border-accent shadow-sm'
                    : 'bg-surface text-taupe border-hairline'
                }`}
              >
                Celsius (°C)
              </button>
              <button
                type="button"
                onClick={() => setUnitPreference('F')}
                className={`py-2 rounded text-xs font-semibold uppercase tracking-wider border transition-all ${
                  unitPreference === 'F'
                    ? 'bg-accent text-white border-accent shadow-sm'
                    : 'bg-surface text-taupe border-hairline'
                }`}
              >
                Fahrenheit (°F)
              </button>
            </div>
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-3 mt-2 rounded bg-accent hover:bg-accent-hover text-white font-sans font-bold text-xs uppercase tracking-widest shadow-sm transition-all duration-200 flex items-center justify-center space-x-2 group"
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <span>{mode === 'login' ? 'Sign In' : 'Create Account'}</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </>
          )}
        </button>
      </form>

      {/* Switch mode footer */}
      <div className="mt-6 pt-6 border-t border-hairline text-center font-mono text-xs text-taupe">
        {mode === 'login' ? (
          <p>
            Don't have a Wearlo account?{' '}
            <Link href="/register" className="text-accent font-bold hover:underline">
              Create one now
            </Link>
          </p>
        ) : (
          <p>
            Already have an account?{' '}
            <Link href="/login" className="text-accent font-bold hover:underline">
              Sign in
            </Link>
          </p>
        )}
      </div>
    </motion.div>
  );
};
