import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import './App.css'

type AuthPanel = 'login' | 'register'
type StatusLevel = 'info' | 'success' | 'error'

interface MockUser {
  id: string
  phone?: string
  email?: string
  password: string
  nickname: string
  avatar: string
  createdAt: string
}

interface MockCode {
  contact: string
  code: string
  expireAt: number
}

interface StatusMessage {
  type: StatusLevel
  text: string
}

const seedUsers: MockUser[] = [
  {
    id: 'u-1001',
    phone: '+8613712345678',
    email: 'alex@knowai.app',
    password: 'KnowAI*123',
    nickname: 'Alex',
    avatar: 'https://i.pravatar.cc/120?u=alex',
    createdAt: '2025-09-04T10:22:00.000Z',
  },
  {
    id: 'u-1002',
    phone: '+12025550123',
    email: 'maya@knowai.app',
    password: 'Password!456',
    nickname: 'Maya',
    avatar: 'https://i.pravatar.cc/120?u=maya',
    createdAt: '2025-12-18T08:13:00.000Z',
  },
]

const initialStatus: StatusMessage = {
  type: 'info',
  text: '欢迎体验 KnowAI 管理后台登录',
}

const calculateStrength = (value: string) => {
  const trimmed = value.trim()
  if (!trimmed) {
    return { label: 'Weak', score: 0, color: '#f97316' }
  }

  const checks = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/]
  const variety = checks.reduce((acc, regex) => (regex.test(trimmed) ? acc + 1 : acc), 0)
  const score = Math.min(20 * variety + Math.min(trimmed.length, 12) * 4, 100)
  if (score > 65) {
    return { label: 'Strong', score, color: '#22c55e' }
  }
  if (score > 35) {
    return { label: 'Fair', score, color: '#eab308' }
  }

  return { label: 'Weak', score, color: '#f97316' }
}

const normalizeEmail = (value: string) => value.trim().toLowerCase()

function App() {
  const [activePanel, setActivePanel] = useState<AuthPanel>('login')
  const [users, setUsers] = useState<MockUser[]>(seedUsers)
  const [statusMessage, setStatusMessage] = useState<StatusMessage>(initialStatus)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [codeTimer, setCodeTimer] = useState(0)
  const codesRef = useRef<MockCode[]>([])

  const [loginData, setLoginData] = useState({
    email: 'alex@knowai.app',
    password: 'KnowAI*123',
  })

  const [registerData, setRegisterData] = useState({
    nickname: '',
    email: '',
    emailCode: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false,
  })

  const strengthMeter = useMemo(() => calculateStrength(registerData.password), [registerData.password])

  useEffect(() => {
    if (codeTimer <= 0) {
      return undefined
    }

    const countdown = setInterval(() => {
      setCodeTimer((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)

    return () => clearInterval(countdown)
  }, [codeTimer])

  const handleSendCode = (contact: string) => {
    const normalized = normalizeEmail(contact)
    if (!normalized) {
      setStatusMessage({
        type: 'error',
        text: '请输入邮箱地址再发送验证码。',
      })
      return
    }

    if (!normalized.includes('@')) {
      setStatusMessage({ type: 'error', text: '请输入合法的邮箱地址。' })
      return
    }

    const newCode = (Math.floor(100000 + Math.random() * 900000)).toString()
    const expireAt = Date.now() + 5 * 60 * 1000

    codesRef.current = [
      ...codesRef.current.filter((item) => item.contact !== normalized),
      { contact: normalized, code: newCode, expireAt },
    ]

    setStatusMessage({
      type: 'success',
      text: `邮箱验证码 ${newCode} 已发送，仅作 Mock 展示。`,
    })
    setCodeTimer(30)
  }

  const handleLoginSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsSubmitting(true)

    setTimeout(() => {
      try {
        const email = normalizeEmail(loginData.email)
        if (!email) {
          throw new Error('请输入邮箱地址')
        }

        if (!loginData.password) {
          throw new Error('请输入密码')
        }

        const match = users.find((user) => user.email?.toLowerCase() === email)
        if (!match) {
          throw new Error('邮箱未注册，请先注册。')
        }

        if (match.password !== loginData.password) {
          throw new Error('密码错误，请重试。')
        }

        setStatusMessage({
          type: 'success',
          text: `欢迎回来 ${match.nickname}，Mock 会话即将激活。`,
        })
      } catch (error) {
        if (error instanceof Error) {
          setStatusMessage({ type: 'error', text: error.message })
        }
      } finally {
        setIsSubmitting(false)
      }
    }, 900)
  }

  const handleRegisterSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsSubmitting(true)

    setTimeout(() => {
      try {
        const nickname = registerData.nickname.trim()
        if (!nickname) {
          throw new Error('请输入昵称')
        }

        if (!registerData.password) {
          throw new Error('请输入密码')
        }

        if (registerData.password !== registerData.confirmPassword) {
          throw new Error('两次输入的密码不一致')
        }

        if (!registerData.acceptTerms) {
          throw new Error('请阅读并同意用户协议')
        }

        const contact = normalizeEmail(registerData.email)

        if (!contact) {
          throw new Error('请输入邮箱地址')
        }

        if (!contact.includes('@')) {
          throw new Error('请输入合法的邮箱')
        }

        const codeInput = registerData.emailCode
        if (!codeInput) {
          throw new Error('请输入验证码')
        }

        const record = codesRef.current.find((item) => item.contact === contact)
        if (!record) {
          throw new Error('验证码不存在，请重新获取')
        }

        if (Date.now() > record.expireAt) {
          throw new Error('验证码已过期，请重新获取')
        }

        if (record.code !== codeInput) {
          throw new Error('验证码不匹配')
        }

        const isTaken = users.some((user) => user.email?.toLowerCase() === contact)
        if (isTaken) {
          throw new Error('邮箱已被占用')
        }

        const newUser: MockUser = {
          id: `u-${Date.now()}`,
          nickname,
          avatar: `https://i.pravatar.cc/120?u=${Math.random().toString(36).slice(2)}`,
          password: registerData.password,
          email: contact,
          createdAt: new Date().toISOString(),
        }

        setUsers((prev) => [newUser, ...prev])
        setStatusMessage({
          type: 'success',
          text: `注册成功！${newUser.nickname} 已加入 Mock 用户池。`,
        })

        setRegisterData({
          nickname: '',
          email: '',
          emailCode: '',
          password: '',
          confirmPassword: '',
          acceptTerms: false,
        })
      } catch (error) {
        if (error instanceof Error) {
          setStatusMessage({ type: 'error', text: error.message })
        }
      } finally {
        setIsSubmitting(false)
      }
    }, 900)
  }

  return (
    <div className="auth-scene">
      <div className="auth-card">
        <header className="auth-card__header">
          <div>
            <p className="auth-eyebrow">KnowAI 管理后台</p>
            <h1>登录 / 注册</h1>
          </div>
          <div className="auth-panel-switch">
            <button
              type="button"
              className={activePanel === 'login' ? 'active' : ''}
              onClick={() => setActivePanel('login')}
            >
              登录
            </button>
            <button
              type="button"
              className={activePanel === 'register' ? 'active' : ''}
              onClick={() => setActivePanel('register')}
            >
              注册
            </button>
          </div>
        </header>

        <div className={`status status--${statusMessage.type}`}>
          {statusMessage.text}
        </div>

        {activePanel === 'login' ? (
          <form className="auth-form" onSubmit={handleLoginSubmit}>
            <label className="auth-field">
              <span>邮箱</span>
              <input
                type="email"
                value={loginData.email}
                placeholder="hello@knowai.app"
                onChange={(event) =>
                  setLoginData((prev) => ({ ...prev, email: event.target.value }))
                }
              />
            </label>
            <label className="auth-field">
              <span>密码</span>
              <input
                type="password"
                value={loginData.password}
                placeholder="输入密码"
                onChange={(event) =>
                  setLoginData((prev) => ({ ...prev, password: event.target.value }))
                }
              />
            </label>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.target.checked)}
              />
              <span>记住登录状态</span>
            </label>

            <button
              type="submit"
              className="auth-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? '验证中...' : '立即登录'}
            </button>

            <p className="microcopy">登录信息不会调用后端，全部由本地 Mock 服务模拟。</p>
          </form>
        ) : (
          <form className="auth-form" onSubmit={handleRegisterSubmit}>
            <label className="auth-field">
              <span>昵称</span>
              <input
                type="text"
                value={registerData.nickname}
                placeholder="输入昵称"
                onChange={(event) =>
                  setRegisterData((prev) => ({ ...prev, nickname: event.target.value }))
                }
              />
            </label>

            <label className="auth-field">
              <span>邮箱</span>
              <input
                type="email"
                value={registerData.email}
                placeholder="hello@knowai.app"
                onChange={(event) =>
                  setRegisterData((prev) => ({ ...prev, email: event.target.value }))
                }
              />
            </label>
            <label className="auth-field">
              <span>邮箱验证码</span>
              <div className="field-with-action">
                <input
                  type="text"
                  maxLength={6}
                  value={registerData.emailCode}
                  placeholder="输入验证码"
                  onChange={(event) =>
                    setRegisterData((prev) => ({ ...prev, emailCode: event.target.value }))
                  }
                />
                <button
                  type="button"
                  className="ghost"
                  onClick={() => handleSendCode(registerData.email)}
                  disabled={codeTimer > 0}
                >
                  {codeTimer > 0 ? `重新获取 ${codeTimer}s` : '发送验证码'}
                </button>
              </div>
            </label>

            <label className="auth-field">
              <span>密码</span>
              <input
                type="password"
                value={registerData.password}
                placeholder="至少 8 位，包含大小写、数字"
                onChange={(event) =>
                  setRegisterData((prev) => ({ ...prev, password: event.target.value }))
                }
              />
              <div className="password-strength">
                <div className="strength-bar">
                  <span
                    className="strength-fill"
                    style={{
                      width: `${strengthMeter.score}%`,
                      backgroundColor: strengthMeter.color,
                    }}
                  />
                </div>
                <span className="strength-text">强度：{strengthMeter.label}</span>
              </div>
            </label>

            <label className="auth-field">
              <span>确认密码</span>
              <input
                type="password"
                value={registerData.confirmPassword}
                placeholder="再次输入密码"
                onChange={(event) =>
                  setRegisterData((prev) => ({ ...prev, confirmPassword: event.target.value }))
                }
              />
            </label>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={registerData.acceptTerms}
                onChange={(event) =>
                  setRegisterData((prev) => ({ ...prev, acceptTerms: event.target.checked }))
                }
              />
              <span>我已阅读并同意 <strong>KnowAI 用户协议</strong></span>
            </label>

            <button
              type="submit"
              className="auth-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? '处理请求...' : '注册并立即登录'}
            </button>

            <p className="microcopy">Mock 数据不涉及真实账号信息，可随意填写即可预览。只保存在浏览器内存。</p>
          </form>
        )}

      </div>
    </div>
  )
}

export default App
