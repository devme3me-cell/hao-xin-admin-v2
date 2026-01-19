'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useAuth, signIn } from '../lib/auth';

export default function LoginPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Redirect to dashboard if already logged in
  useEffect(() => {
    if (!loading && user) {
      router.replace('/dashboard');
    }
  }, [user, loading, router]);

  // Handle form submission
  async function handleSubmit(e) {
    e.preventDefault();

    if (isLoading) return;

    setIsLoading(true);
    setError('');

    try {
      await signIn(email, password);
      router.replace('/dashboard');
    } catch (err) {
      const message = err?.message || '';
      if (message.includes('Invalid login credentials')) {
        setError('帳號或密碼錯誤');
      } else if (message.includes('Email not confirmed')) {
        setError('請先驗證您的電子郵件');
      } else {
        setError(message || '登入失敗，請稍後再試');
      }
      setIsLoading(false);
    }
  }

  const logoUrl = '/logo.png';

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(180deg, #000000 0%, #0a0a0a 100%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px',
    }}>
      {/* Background decorative elements */}
      <div style={{
        position: 'fixed',
        top: '-30%',
        right: '-20%',
        width: '300px',
        height: '300px',
        background: 'radial-gradient(circle, rgba(212, 175, 55, 0.12) 0%, transparent 70%)',
        borderRadius: '50%',
        pointerEvents: 'none',
        filter: 'blur(40px)',
      }} />

      {/* Login Card */}
      <div style={{
        width: '100%',
        maxWidth: '400px',
        background: 'rgba(20, 20, 20, 0.95)',
        borderRadius: '24px',
        border: '1px solid rgba(212, 175, 55, 0.15)',
        padding: '32px',
        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)',
      }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ position: 'relative', height: '60px', marginBottom: '12px' }}>
            <Image
              src={logoUrl}
              alt="壕芯實業"
              fill
              style={{ objectFit: 'contain' }}
              priority
              unoptimized
            />
          </div>
          <p style={{
            color: 'rgba(212, 175, 55, 0.5)',
            fontSize: '14px',
            margin: 0,
            letterSpacing: '3px',
          }}>
            管理系統登入
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div style={{
            padding: '12px 16px',
            background: 'rgba(244, 67, 54, 0.1)',
            border: '1px solid rgba(244, 67, 54, 0.3)',
            borderRadius: '12px',
            marginBottom: '20px',
            color: '#F44336',
            fontSize: '14px',
            textAlign: 'center',
          }}>
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit}>
          {/* Email Field */}
          <div style={{ marginBottom: '16px' }}>
            <label style={{
              display: 'block',
              color: '#D4AF37',
              fontSize: '12px',
              fontWeight: '600',
              marginBottom: '8px',
              textTransform: 'uppercase',
              letterSpacing: '1px',
            }}>
              電子郵件
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="請輸入電子郵件"
              required
              style={{
                width: '100%',
                padding: '14px 16px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(212, 175, 55, 0.2)',
                borderRadius: '12px',
                color: '#ffffff',
                fontSize: '16px',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Password Field */}
          <div style={{ marginBottom: '24px' }}>
            <label style={{
              display: 'block',
              color: '#D4AF37',
              fontSize: '12px',
              fontWeight: '600',
              marginBottom: '8px',
              textTransform: 'uppercase',
              letterSpacing: '1px',
            }}>
              密碼
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="請輸入密碼"
                required
                style={{
                  width: '100%',
                  padding: '14px 48px 14px 16px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(212, 175, 55, 0.2)',
                  borderRadius: '12px',
                  color: '#ffffff',
                  fontSize: '16px',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '8px',
                  color: 'rgba(212, 175, 55, 0.5)',
                }}
              >
                {showPassword ? '🙈' : '👁️'}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            style={{
              width: '100%',
              padding: '16px 24px',
              background: isLoading
                ? 'rgba(212, 175, 55, 0.4)'
                : 'linear-gradient(135deg, #D4AF37 0%, #E8C547 50%, #C5A028 100%)',
              border: 'none',
              borderRadius: '12px',
              color: '#000000',
              fontSize: '16px',
              fontWeight: '700',
              cursor: isLoading ? 'not-allowed' : 'pointer',
              textTransform: 'uppercase',
              letterSpacing: '2px',
            }}
          >
            {isLoading ? '登入中...' : '登入'}
          </button>
        </form>

        {/* Help Text */}
        <p style={{
          textAlign: 'center',
          color: 'rgba(255,255,255,0.4)',
          fontSize: '13px',
          marginTop: '24px',
        }}>
          需要協助？
          <span style={{ color: '#D4AF37', marginLeft: '6px' }}>聯繫管理員</span>
        </p>
      </div>

      {/* Footer */}
      <p style={{
        marginTop: '24px',
        color: 'rgba(212, 175, 55, 0.25)',
        fontSize: '11px',
      }}>
        © 2025 壕芯實業 · 保留所有權利
      </p>
    </div>
  );
}
