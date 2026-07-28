import React from 'react';
import { AuthForm } from '@/components/AuthForm';

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-bg flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans">
      <AuthForm mode="login" />
    </div>
  );
}
