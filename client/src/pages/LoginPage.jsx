import { useState } from 'react'
import '../App.css'

function LoginPage() {
  const [mode, setMode] = useState('login')
  const [signupStep, setSignupStep] = useState('email')
  const [email, setEmail] = useState('')
  const [notice, setNotice] = useState('')
  const [otp, setOtp] = useState('')
  const [signupProof, setSignupProof] = useState('')

  function showLogin() {
    setMode('login')
    setSignupStep('email')
    setNotice('')
    setOtp('')
    setSignupProof('')
  }

  function showSignup() {
    setMode('signup')
    setSignupStep('email')
    setNotice('')
    setOtp('')
    setSignupProof('')
  }

  function handleLogin(event) {
    event.preventDefault()
    setNotice('The login API is not connected yet.')
  }

  async function handleSignupEmail(event) {
    event.preventDefault()
    setNotice('')
    setOtp('')
    setSignupProof('')

    try {
      const response = await fetch('http://localhost:3000/api/auth/send-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })

      const data = await response.json()

      if (!response.ok) {
        setNotice(data.message || 'Could not send verification code.')
        return
      }

      setSignupStep('verify')
      setNotice('A verification code has been sent to your email.')
    } catch {
      setNotice('Could not reach the server.')
    }
  }

  async function handleVerification(event) {
    event.preventDefault()
    setNotice('')

    try {
      const response = await fetch('http://localhost:3000/api/auth/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp }),
      })

      const data = await response.json()

      if (!response.ok) {
        setNotice(data.message || 'Invalid or expired verification code.')
        return
      }

      if (typeof data.signupProof !== 'string' || !data.signupProof) {
        setNotice('The server did not return a signup proof. Please try again.')
        return
      }

      setSignupProof(data.signupProof)
      setOtp('')
      setSignupStep('password')
      setNotice('Your email is verified. Enter a password to continue.')
    } catch {
      setNotice('Could not reach the server.')
    }
  }

  async function handleSignup(event) {
    event.preventDefault()
    if (!signupProof) {
      setNotice('Verify your email before continuing.')
      return
    }

    const formData = new FormData(event.currentTarget)
    const username = formData.get('username')
    const password = formData.get('password')

    try {
      const response = await fetch('http://localhost:3000/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, signupProof }),
      })

      const data = await response.json()

      if (!response.ok) {
        setNotice(data.message || 'Could not create account.')
        return
      }

      setSignupProof('')
      setSignupStep('email')
      setMode('login')
      setNotice(data.message)
    } catch {
      setNotice('Could not reach the server.')
    }
  }

  return (
    <main className="page">
      <section className="auth-card" aria-labelledby="page-title">
        <a className="brand" href="/" aria-label="JanConnect home">
          <span className="brand-mark" aria-hidden="true">J</span>
          <span>JanConnect</span>
        </a>

        {mode === 'login' ? (
          <>
            <div className="intro">
              <p className="eyebrow">WELCOME BACK</p>
              <h1 id="page-title">Sign in</h1>
              <p>Enter your details to continue.</p>
            </div>

            <form className="auth-form" onSubmit={handleLogin}>
              <label htmlFor="login-email">Email</label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
              />

              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                required
              />

              <button className="primary-button" type="submit">Sign in</button>
            </form>

            <p className="switch-mode">
              New to JanConnect?{' '}
              <button className="text-button" type="button" onClick={showSignup}>
                Create an account
              </button>
            </p>
          </>
        ) : (
          <>
            <div className="intro">
              <p className="eyebrow">GET STARTED</p>
              <h1 id="page-title">
                {signupStep === 'email' && 'Create account'}
                {signupStep === 'verify' && 'Verify your email'}
                {signupStep === 'password' && 'Create your account'}
              </h1>
              <p>
                {signupStep === 'email' && 'Start with your email address.'}
                {signupStep === 'verify' && `Enter the verification code for ${email}.`}
                {signupStep === 'password' && `Choose a username and password for ${email}.`}
              </p>
            </div>

            {signupStep === 'email' && (
              <form className="auth-form" onSubmit={handleSignupEmail}>
                <label htmlFor="signup-email">Email</label>
                <input
                  id="signup-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
                <p className="form-note">
                  By default, you can request a new verification code once per minute.
                </p>
                <button className="primary-button" type="submit">Continue</button>
              </form>
            )}

            {signupStep === 'verify' && (
              <form className="auth-form" onSubmit={handleVerification}>
                <label htmlFor="verification-code">Verification code</label>
                <input
                  id="verification-code"
                  name="otp"
                  value={otp}
                  onChange={(event) => setOtp(event.target.value)}
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="Enter your code"
                  required
                />
                <p className="form-note">
                  The code was sent to your email and will be checked by the server.
                </p>
                <button className="primary-button" type="submit">Continue</button>
              </form>
            )}

            {signupStep === 'password' && (
              <form className="auth-form" onSubmit={handleSignup}>
                <label htmlFor="signup-username">Username</label>
                <input
                  id="signup-username"
                  name="username"
                  type="text"
                  autoComplete="nickname"
                  placeholder="Choose a username"
                  maxLength="40"
                  required
                />
                <label htmlFor="signup-password">Password</label>
                <input
                  id="signup-password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Create a password"
                  minLength="8"
                  maxLength="128"
                  required
                />
                <button className="primary-button" type="submit">Create account</button>
              </form>
            )}

            {signupStep !== 'email' && (
              <button
                className="back-button"
                type="button"
                onClick={() => {
                  if (signupStep === 'password') {
                    setSignupProof('')
                  }
                  setSignupStep(signupStep === 'password' ? 'verify' : 'email')
                  setNotice('')
                }}
              >
                Back
              </button>
            )}

            <p className="switch-mode">
              Already have an account?{' '}
              <button className="text-button" type="button" onClick={showLogin}>
                Sign in
              </button>
            </p>
          </>
        )}

        {notice && <p className="notice" role="status">{notice}</p>}
      </section>
      <p className="page-note">A simple place to get connected.</p>
    </main>
  )
}
export default LoginPage
