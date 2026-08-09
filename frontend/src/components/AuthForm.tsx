'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Shirt, Mail, Lock, Loader2, ArrowRight } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useOnboardingStore } from '@/store/onboardingStore';
import { api } from '@/lib/api';
import { WearloLogo } from '@/components/WearloLogo';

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
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="w-full max-w-md bg-white p-sp-4 sm:p-sp-5 rounded-2xl border border-hairline shadow-md relative overflow-hidden"
    >
      {/* Header Logo */}
      <div className="flex flex-col items-center text-center mb-sp-4">
        <WearloLogo variant="stacked" size="lg" showTagline={true} className="mb-3" />
        <h1 className="text-xl sm:text-2xl font-semibold text-ink tracking-tight mt-2">
          {mode === 'login' ? 'Welcome Back' : 'Create Account'}
        </h1>
        <p className="text-xs text-secondary mt-1.5 max-w-xs leading-relaxed">
          {mode === 'login'
            ? 'Sign in to access your digital wardrobe & outfit recommendations'
            : 'Start cataloging your wardrobe with automated color & background extraction'}
        </p>
      </div>

      {error && (
        <div className="mb-sp-3 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs text-center font-medium">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-sp-3 text-xs">
        {/* Email */}
        <div>
          <label className="block font-semibold text-secondary mb-1.5 uppercase tracking-wide text-[11px]">
            Email Address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-secondary absolute left-3 top-3" />
            <input
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-[#F5F5F7] border border-hairline text-xs text-ink placeholder:text-secondary/60 focus:bg-white focus:outline-none focus:border-ink transition-colors"
            />
          </div>
        </div>

        {/* Password */}
        <div>
          <label className="block font-semibold text-secondary mb-1.5 uppercase tracking-wide text-[11px]">
            Password
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-secondary absolute left-3 top-3" />
            <input
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-[#F5F5F7] border border-hairline text-xs text-ink placeholder:text-secondary/60 focus:bg-white focus:outline-none focus:border-ink transition-colors"
            />
          </div>
        </div>

        {/* Confirm Password (Register mode) */}
        {mode === 'register' && (
          <div>
            <label className="block font-semibold text-secondary mb-1.5 uppercase tracking-wide text-[11px]">
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-secondary absolute left-3 top-3" />
              <input
                type="password"
                required
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-[#F5F5F7] border border-hairline text-xs text-ink placeholder:text-secondary/60 focus:bg-white focus:outline-none focus:border-ink transition-colors"
              />
            </div>
          </div>
        )}

        {/* Temperature unit preference (Register mode) */}
        {mode === 'register' && (
          <div>
            <label className="block font-semibold text-secondary mb-1.5 uppercase tracking-wide text-[11px]">
              Temperature Units
            </label>
            <div className="grid grid-cols-2 gap-sp-1">
              <button
                type="button"
                onClick={() => setUnitPreference('C')}
                className={`py-2 rounded-lg text-xs font-semibold uppercase tracking-wider border transition-colors ${
                  unitPreference === 'C'
                    ? 'bg-ink text-white border-ink'
                    : 'bg-[#F5F5F7] text-secondary border-hairline hover:text-ink'
                }`}
              >
                Celsius (°C)
              </button>
              <button
                type="button"
                onClick={() => setUnitPreference('F')}
                className={`py-2 rounded-lg text-xs font-semibold uppercase tracking-wider border transition-colors ${
                  unitPreference === 'F'
                    ? 'bg-ink text-white border-ink'
                    : 'bg-[#F5F5F7] text-secondary border-hairline hover:text-ink'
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
          className="w-full py-3 mt-2 rounded-full bg-ink hover:bg-black text-white font-semibold text-xs uppercase tracking-wider transition-colors duration-200 flex items-center justify-center space-x-sp-1 group"
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <span>{mode === 'login' ? 'Sign In' : 'Create Account'}</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </>
          )}
        </button>
      </form>

      {/* Switch mode footer */}
      <div className="mt-sp-3 pt-sp-3 border-t border-hairline text-center text-xs text-secondary">
        {mode === 'login' ? (
          <p>
            Don't have a Wearlo account?{' '}
            <Link href="/register" className="text-ink font-semibold hover:underline">
              Create one now
            </Link>
          </p>
        ) : (
          <p>
            Already have an account?{' '}
            <Link href="/login" className="text-ink font-semibold hover:underline">
              Sign in
            </Link>
          </p>
        )}
      </div>
    </motion.div>
  );
};
